import { LM, SKELETON_CONNECTIONS } from '../landmarks';
import type { CameraExerciseId, NormalizedLandmark } from '../types';
import {
  buildLungePose,
  buildOhpPose,
  buildPushupPose,
  buildRdlPose,
  buildSitupPose,
  buildSquatPose,
} from './syntheticPoses';

export interface DemoFrameState {
  pose: NormalizedLandmark[];
  phaseLabel: string;
  cueText: string;
  highlightJoints: number[];
  guideLineY?: number; // optional horizontal reference line (e.g. knee depth)
  guideLabel?: string;
}

/**
 * Generates smooth textbook demonstration poses ("Lead by Example") for all 7 camera exercises.
 */
export function demoPoseAt(id: CameraExerciseId, cycleT: number): DemoFrameState {
  const t = ((cycleT % 1) + 1) % 1;
  // Tempo curve: pause top (0..0.15), eccentric (0.15..0.52), bottom hold (0.52..0.68), return (0.68..0.95), reset
  let progress = 0;
  let phaseLabel = 'START POSITION';
  if (t < 0.14) {
    progress = 0;
    phaseLabel = 'START';
  } else if (t < 0.52) {
    const p = (t - 0.14) / 0.38;
    progress = 0.5 - 0.5 * Math.cos(Math.PI * p);
    phaseLabel = id === 'situp' || id === 'overhead_press' ? 'DRIVE PHASE' : 'CONTROLLED LOWER';
  } else if (t < 0.68) {
    progress = 1;
    phaseLabel = id === 'situp' || id === 'overhead_press' ? 'FULL TOP HIT' : 'FULL DEPTH HIT';
  } else if (t < 0.96) {
    const p = (t - 0.68) / 0.28;
    progress = 0.5 + 0.5 * Math.cos(Math.PI * p);
    phaseLabel = id === 'situp' || id === 'overhead_press' ? 'CONTROLLED RETURN' : 'DRIVE TO LOCKOUT';
  }

  switch (id) {
    case 'squat': {
      const pose = buildSquatPose({ progress, depth: 1.0, torsoLeanDeg: 22 });
      const kneeY = pose[LM.RIGHT_KNEE]?.y ?? 0.65;
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Hip crease at knee height — heels flat' : 'Chest tall, sit hips back',
        highlightJoints: progress > 0.85 ? [LM.RIGHT_HIP, LM.RIGHT_KNEE] : [],
        guideLineY: kneeY,
        guideLabel: 'DEPTH LINE',
      };
    }
    case 'goblet_squat': {
      const pose = buildSquatPose({ progress, depth: 1.0, torsoLeanDeg: 16, gobletHold: true });
      const kneeY = pose[LM.RIGHT_KNEE]?.y ?? 0.65;
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Full depth, upright torso, bell tight' : 'Keep dumbbell glued to chest',
        highlightJoints: [LM.RIGHT_WRIST, LM.RIGHT_HIP],
        guideLineY: kneeY,
        guideLabel: 'DEPTH LINE',
      };
    }
    case 'pushup': {
      const pose = buildPushupPose({ progress, depth: 1.0 });
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Elbows 90 deg — body rigid straight' : 'Shoulders, hips, ankles in one line',
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_ANKLE],
      };
    }
    case 'situp': {
      const pose = buildSitupPose({ progress, topAngleDeg: 78 });
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Full seated top — feet stay planted' : 'Curl up cleanly without lifting feet',
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_ANKLE],
      };
    }
    case 'reverse_lunge': {
      const pose = buildLungePose({ progress, steppingLeg: 'left', depth: 1.0, torsoLeanDeg: 8 });
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Front & rear knees ~90 deg — torso tall' : 'Step back, drop straight down',
        highlightJoints: [LM.RIGHT_KNEE, LM.LEFT_KNEE],
      };
    }
    case 'rdl': {
      const pose = buildRdlPose({ progress, depth: 1.0, kneeBendDeg: 18 });
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Hips back, soft knees, bells close' : 'Hinge at hips, vertical lockout top',
        highlightJoints: [LM.RIGHT_HIP, LM.RIGHT_WRIST],
      };
    }
    case 'overhead_press': {
      const pose = buildOhpPose({ progress, heightRatio: 1.0 });
      return {
        pose,
        phaseLabel,
        cueText: progress > 0.85 ? 'Elbows locked overhead, knees straight' : 'Strict press — no leg dip or layback',
        highlightJoints: [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
  }
}

export interface DemoCanvasTheme {
  bg: string;
  floor: string;
  bone: string;
  accent: string;
  muted: string;
  text: string;
  guide: string;
}

/**
 * Renders the animated textbook form skeleton onto a canvas.
 * Clean clinical diagram aesthetic: zero neon, zero gradients, zero glow.
 */
export function renderDemoCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  exerciseId: CameraExerciseId,
  cycleT: number,
  theme: DemoCanvasTheme,
  compact = false,
): DemoFrameState {
  const state = demoPoseAt(exerciseId, cycleT);
  const { pose } = state;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle floor baseline
  const floorY = exerciseId === 'overhead_press' ? height * 0.92 : height * 0.86;
  ctx.strokeStyle = theme.floor;
  ctx.lineWidth = compact ? 1 : 1.5;
  ctx.beginPath();
  ctx.moveTo(width * 0.08, floorY);
  ctx.lineTo(width * 0.92, floorY);
  ctx.stroke();

  // Horizontal target guide line (e.g. knee depth line for squats)
  if (state.guideLineY !== undefined) {
    const gy = state.guideLineY * height;
    ctx.save();
    ctx.strokeStyle = theme.guide;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(width * 0.14, gy);
    ctx.lineTo(width * 0.86, gy);
    ctx.stroke();
    ctx.restore();

    if (!compact && state.guideLabel) {
      ctx.fillStyle = theme.muted;
      ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(state.guideLabel, width * 0.14, gy - 5);
    }
  }

  // Fit square normalized pose cleanly centered inside possibly rectangular canvas
  const side = Math.min(width, height) * 0.92;
  const offsetX = (width - side) * 0.5;
  const offsetY = (height - side) * 0.5;

  const px = (idx: number) => {
    const lm = pose[idx];
    return {
      x: offsetX + (lm?.x ?? 0.5) * side,
      y: offsetY + (lm?.y ?? 0.5) * side,
    };
  };

  // For reverse lunge render back leg muted first so front leg stands out clearly
  const isLunge = exerciseId === 'reverse_lunge';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const [a, b] of SKELETON_CONNECTIONS) {
    const pa = px(a);
    const pb = px(b);
    const isBackLungeLeg =
      isLunge && (a === LM.LEFT_HIP || a === LM.LEFT_KNEE || a === LM.LEFT_ANKLE || b === LM.LEFT_KNEE || b === LM.LEFT_ANKLE);
    ctx.strokeStyle = isBackLungeLeg ? theme.muted : theme.bone;
    ctx.lineWidth = compact ? (isBackLungeLeg ? 2 : 2.8) : isBackLungeLeg ? 2.5 : 4;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }

  // Draw head circle centered from nose/ears
  const nose = px(LM.NOSE);
  const headR = compact ? 5 : 10;
  ctx.fillStyle = theme.bone;
  ctx.beginPath();
  ctx.arc(nose.x, nose.y, headR, 0, Math.PI * 2);
  ctx.fill();

  // Draw dumbbell block for weighted exercises
  if (exerciseId === 'goblet_squat' || exerciseId === 'rdl' || exerciseId === 'overhead_press') {
    const w = px(LM.RIGHT_WRIST);
    const bw = compact ? 8 : 16;
    const bh = compact ? 5 : 9;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(w.x - bw / 2, w.y - bh / 2, bw, bh);
  }

  // Draw key joint nodes
  const keyJoints = [
    LM.RIGHT_SHOULDER,
    LM.RIGHT_ELBOW,
    LM.RIGHT_WRIST,
    LM.RIGHT_HIP,
    LM.RIGHT_KNEE,
    LM.RIGHT_ANKLE,
    ...(isLunge ? [LM.LEFT_KNEE, LM.LEFT_ANKLE] : []),
  ];

  for (const j of keyJoints) {
    const p = px(j);
    const isHighlighted = state.highlightJoints.includes(j);
    ctx.fillStyle = isHighlighted ? theme.accent : theme.bone;
    ctx.beginPath();
    ctx.arc(p.x, p.y, compact ? (isHighlighted ? 3.5 : 2.2) : isHighlighted ? 5.5 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp top-left phase text label
  ctx.fillStyle = theme.accent;
  ctx.font = compact
    ? '700 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    : '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(state.phaseLabel, compact ? 6 : 12, compact ? 13 : 19);

  if (!compact) {
    ctx.fillStyle = theme.text;
    ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(state.cueText, 12, height - 12);
  }

  return state;
}
