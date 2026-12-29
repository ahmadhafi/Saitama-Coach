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
 * Draws a sleek, minimal real-time joint-tracking overlay directly on top of the live camera feed.
 * Zero black-screen stickmen and zero raw developer debug HUD boxes.
 */
export function renderPoseOverlay(opts: OverlayRenderOptions): void {
  const { ctx, width, height, landmarks, analysis, mirrorX } = opts;
  ctx.clearRect(0, 0, width, height);

  if (!landmarks || landmarks.length < 33) return;

  // Exact object-fit: cover projection from video space -> canvas viewport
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

  ctx.lineCap = 'round';
  for (const [a, b] of SKELETON_CONNECTIONS) {
    const pa = toCanvas(a);
    const pb = toCanvas(b);
    if (!pa || !pb) continue;
    const lowVis = pa.vis < 0.45 || pb.vis < 0.45;
    if (lowVis) continue;
    const faultBone = hasFault && (highlighted.has(a) || highlighted.has(b));

    ctx.save();
    if (faultBone) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.92)';
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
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
    ctx.fillStyle = isFault ? '#EF4444' : '#FFFFFF';
    ctx.strokeStyle = isFault ? '#7F1D1D' : 'rgba(15, 23, 42, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, isFault ? 6.5 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
