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
}

/**
 * Draws the futuristic glowing Cyan + Electric Lime real-time joint-tracking skeleton
 * directly over the live camera feed (matching Board 1 & 2 Screen 2).
 * Fault joints illuminate in crisp signal red. Zero black-screen stickmen.
 */
export function renderPoseOverlay(opts: OverlayRenderOptions): void {
  const { ctx, width, height, landmarks, analysis, mirrorX } = opts;
  ctx.clearRect(0, 0, width, height);

  if (!landmarks || landmarks.length < 33) return;

  const vw = opts.videoWidth && opts.videoWidth > 0 ? opts.videoWidth : width;
  const vh = opts.videoHeight && opts.videoHeight > 0 ? opts.videoHeight : height;
  const coverScale = Math.max(width / vw, height / vh);
  const drawW = vw * coverScale;
  const drawH = vh * coverScale;
  const cropOffsetX = (width - drawW) * 0.5;
  const cropOffsetY = (height - drawH) * 0.5;

  const highlighted = new Set(analysis?.highlightedJoints ?? []);
  const hasFault =
    (analysis?.activeFaults.length ?? 0) > 0 ||
    (analysis?.lastRepEvent?.counted === false && highlighted.size > 0);

  const toCanvas = (idx: number) => {
    const lm = landmarks[idx];
    if (!lm) return null;
    const nx = mirrorX ? 1 - lm.x : lm.x;
    return {
      x: cropOffsetX + nx * drawW,
      y: cropOffsetY + lm.y * drawH,
      vis: lm.visibility ?? 1,
    };
  };

  // Subtle vertical posture plumb-line through shoulder/hip center (Screen 2)
  const lSh = toCanvas(LM.LEFT_SHOULDER);
  const rSh = toCanvas(LM.RIGHT_SHOULDER);
  if (lSh && rSh && lSh.vis >= 0.45 && rSh.vis >= 0.45) {
    const midX = (lSh.x + rSh.x) * 0.5;
    ctx.save();
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.26)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(midX, Math.max(0, Math.min(lSh.y, rSh.y) - 48));
    ctx.lineTo(midX, height);
    ctx.stroke();
    ctx.restore();
  }

  ctx.lineCap = 'round';
  for (const [a, b] of SKELETON_CONNECTIONS) {
    const pa = toCanvas(a);
    const pb = toCanvas(b);
    if (!pa || !pb) continue;
    if (pa.vis < 0.45 || pb.vis < 0.45) continue;
    const faultBone = hasFault && (highlighted.has(a) || highlighted.has(b));

    ctx.save();
    if (faultBone) {
      ctx.shadowColor = 'rgba(239, 68, 68, 0.85)';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.8;
    } else {
      ctx.shadowColor = 'rgba(57, 255, 20, 0.72)';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#39FF14';
      ctx.lineWidth = 2.6;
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
  ];

  for (const idx of majorJoints) {
    const p = toCanvas(idx);
    if (!p || p.vis < 0.45) continue;
    const isFault = highlighted.has(idx);
    ctx.save();
    ctx.shadowColor = isFault ? 'rgba(239, 68, 68, 0.9)' : 'rgba(57, 255, 20, 0.95)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = isFault ? '#EF4444' : '#39FF14';
    ctx.strokeStyle = '#071009';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, isFault ? 6.5 : 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}
