import { LM, SKELETON_CONNECTIONS } from './landmarks';
import type { FrameAnalysis, NormalizedLandmark } from './types';

export interface OverlayRenderOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  videoWidth?: number;
  videoHeight?: number;
  landmarks: ReadonlyArray<NormalizedLandmark> | null;
  analysis: FrameAnalysis | null;
  mirrorX: boolean;
  debugEnabled: boolean;
  fps: number;
  inferenceMs: number;
  delegate: 'GPU' | 'CPU' | null;
  rustWasm?: boolean;
  has3DWorld?: boolean;
  isSimulation?: boolean;
}

/**
 * Draws the live skeleton overlay, fault highlights, joint degree labels,
 * and optional technical debug telemetry HUD onto the overlay canvas.
 * Projects landmarks using exact object-fit: cover coordinates so the skeleton
 * locks pixel-accurately onto the video feed on portrait Android screens.
 */
export function renderPoseOverlay(opts: OverlayRenderOptions): void {
  const { ctx, width, height, landmarks, analysis, mirrorX, debugEnabled } = opts;
  ctx.clearRect(0, 0, width, height);

  if (opts.isSimulation) {
    ctx.fillStyle = '#101214';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#282D34';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width * 0.08, height * 0.87);
    ctx.lineTo(width * 0.92, height * 0.87);
    ctx.stroke();
  }

  // Exact object-fit: cover projection from video space -> canvas viewport
  const vw = opts.videoWidth && opts.videoWidth > 0 ? opts.videoWidth : width;
  const vh = opts.videoHeight && opts.videoHeight > 0 ? opts.videoHeight : height;
  const coverScale = Math.max(width / vw, height / vh);
  const drawW = vw * coverScale;
  const drawH = vh * coverScale;
  const cropOffsetX = (width - drawW) * 0.5;
  const cropOffsetY = (height - drawH) * 0.5;

  if (landmarks && landmarks.length >= 33) {
    const highlighted = new Set(analysis?.highlightedJoints ?? []);
    const hasFault =
      (analysis?.activeFaults.length ?? 0) > 0 ||
      (analysis?.lastRepEvent?.counted === false && highlighted.size > 0);

    const toCanvas = (idx: number) => {
      const lm = landmarks[idx];
      if (!lm) return null;
      const nx = mirrorX ? 1 - lm.x : lm.x;
      if (opts.isSimulation) {
        const side = Math.min(width, height) * 0.92;
        return {
          x: (width - side) * 0.5 + nx * side,
          y: (height - side) * 0.5 + lm.y * side,
          vis: lm.visibility ?? 1,
        };
      }
      return {
        x: cropOffsetX + nx * drawW,
        y: cropOffsetY + lm.y * drawH,
        vis: lm.visibility ?? 1,
      };
    };

    ctx.lineCap = 'round';
    for (const [a, b] of SKELETON_CONNECTIONS) {
      const pa = toCanvas(a);
      const pb = toCanvas(b);
      if (!pa || !pb) continue;
      const lowVis = pa.vis < 0.45 || pb.vis < 0.45;
      const faultBone = hasFault && (highlighted.has(a) || highlighted.has(b));

      ctx.save();
      if (lowVis) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = 'rgba(154, 161, 172, 0.55)';
        ctx.lineWidth = 2;
      } else if (faultBone) {
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 4;
      } else {
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 3;
      }
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.restore();
    }

    const majorJoints = [
      LM.LEFT_SHOULDER,
      LM.RIGHT_SHOULDER,
      LM.LEFT_ELBOW,
      LM.RIGHT_ELBOW,
      LM.LEFT_WRIST,
      LM.RIGHT_WRIST,
      LM.LEFT_HIP,
      LM.RIGHT_HIP,
      LM.LEFT_KNEE,
      LM.RIGHT_KNEE,
      LM.LEFT_ANKLE,
      LM.RIGHT_ANKLE,
      LM.LEFT_HEEL,
      LM.RIGHT_HEEL,
    ];

    for (const idx of majorJoints) {
      const p = toCanvas(idx);
      if (!p) continue;
      const isFault = highlighted.has(idx);
      ctx.fillStyle = isFault ? '#DC2626' : p.vis < 0.45 ? '#9AA1AC' : '#FFFFFF';
      ctx.strokeStyle = '#101214';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isFault ? 6.5 : 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (debugEnabled && analysis) {
      const angleAnchorMap: Record<string, number> = {
        knee: analysis.detectedSide === 'left' ? LM.LEFT_KNEE : LM.RIGHT_KNEE,
        frontKnee: LM.RIGHT_KNEE,
        rearKnee: LM.LEFT_KNEE,
        hip: analysis.detectedSide === 'left' ? LM.LEFT_HIP : LM.RIGHT_HIP,
        elbow: analysis.detectedSide === 'left' ? LM.LEFT_ELBOW : LM.RIGHT_ELBOW,
        shoulder: analysis.detectedSide === 'left' ? LM.LEFT_SHOULDER : LM.RIGHT_SHOULDER,
        plank: analysis.detectedSide === 'left' ? LM.LEFT_HIP : LM.RIGHT_HIP,
        torsoTilt: analysis.detectedSide === 'left' ? LM.LEFT_HIP : LM.RIGHT_HIP,
      };

      ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      for (const [label, deg] of Object.entries(analysis.angles)) {
        const idx = angleAnchorMap[label];
        if (idx === undefined) continue;
        const p = toCanvas(idx);
        if (!p) continue;
        const txt = `${label}:${Math.round(deg)}d`;
        const tx = Math.min(Math.max(p.x + 10, 6), width - 108);
        const ty = Math.min(Math.max(p.y - 8, 16), height - 10);
        const tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(16, 18, 20, 0.84)';
        ctx.fillRect(tx - 4, ty - 12, tw + 8, 16);
        ctx.fillStyle = '#F1F3F5';
        ctx.fillText(txt, tx, ty);
      }
    }
  }

  if (debugEnabled) {
    const lines: string[] = [
      `MODEL: FULL (${opts.has3DWorld ? '3D' : '2D'}) | WASM: ${opts.rustWasm ? 'RUST' : 'JS'}`,
      `MODE: ${opts.isSimulation ? 'SIMULATION' : 'CAMERA'} | DEG: ${opts.delegate ?? 'N/A'}`,
      `FPS: ${opts.fps.toFixed(1)} | INF: ${opts.inferenceMs.toFixed(1)}ms | VID: ${vw}x${vh}`,
    ];
    if (analysis) {
      lines.push(`PHASE: ${analysis.phase} | SIDE: ${analysis.detectedSide.toUpperCase()}`);
      lines.push(`VALID: ${analysis.validReps} | REJECTED: ${analysis.rejectedReps}`);
      const angleStr = Object.entries(analysis.angles)
        .map(([k, v]) => `${k}=${v}`)
        .join(' ');
      if (angleStr) lines.push(`ANG: ${angleStr}`);
      const metStr = Object.entries(analysis.metrics)
        .map(([k, v]) => `${k}=${v}`)
        .join(' ');
      if (metStr) lines.push(`MET: ${metStr}`);
      if (analysis.lastRepEvent) {
        lines.push(
          `LAST: ${analysis.lastRepEvent.counted ? 'COUNTED' : `REJECT(${analysis.lastRepEvent.fault?.code ?? 'ERR'})`}`,
        );
      }
    } else {
      lines.push('PHASE: WAITING FOR FRAME');
    }

    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    const boxW = Math.min(width - 16, 310);
    const boxH = lines.length * 16 + 12;
    ctx.fillStyle = 'rgba(16, 18, 20, 0.86)';
    ctx.fillRect(8, 8, boxW, boxH);
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, boxW, boxH);
    ctx.fillStyle = '#F1F3F5';
    lines.forEach((line, i) => {
      ctx.fillText(line, 15, 24 + i * 16);
    });
  }
}
