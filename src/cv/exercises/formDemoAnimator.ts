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
    case 'floor_press': {
      const pose = buildPushupPose({ progress, depth: 1.0 });
      return {
        pose,
        phaseLabel: progress > 0.85 ? 'TRICEPS TO FLOOR' : 'PRESS TO LOCKOUT',
        cueText: 'Lower 3s, pause 1s, press straight up',
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
    case 'row': {
      const pose = buildRdlPose({ progress: 0.7 + progress * 0.25, depth: 0.9, kneeBendDeg: 22 });
      const pullY = (pose[LM.RIGHT_HIP]?.y ?? 0.52) - progress * 0.08;
      if (pose[LM.RIGHT_ELBOW]) pose[LM.RIGHT_ELBOW] = { ...pose[LM.RIGHT_ELBOW]!, y: pullY, x: (pose[LM.RIGHT_HIP]?.x ?? 0.48) - 0.04 };
      if (pose[LM.RIGHT_WRIST]) pose[LM.RIGHT_WRIST] = { ...pose[LM.RIGHT_WRIST]!, y: pullY + 0.09, x: (pose[LM.RIGHT_HIP]?.x ?? 0.48) + 0.04 };
      return {
        pose,
        phaseLabel: progress > 0.85 ? 'SQUEEZE AT HIP' : 'HINGED ROW',
        cueText: 'Keep spine flat — pull elbow to hip pocket',
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
      };
    }
    case 'curl': {
      const pose = buildOhpPose({ progress: 0, heightRatio: 0.5 });
      const sh = pose[LM.RIGHT_SHOULDER]!;
      const elbX = sh.x + 0.02;
      const elbY = sh.y + 0.16;
      const ang = -Math.PI / 2 + progress * 1.95; // down -> curled up
      const wristX = elbX + Math.cos(ang + Math.PI / 2) * 0.14;
      const wristY = elbY - Math.sin(ang + Math.PI / 2) * 0.14;
      pose[LM.RIGHT_ELBOW] = { ...pose[LM.RIGHT_ELBOW]!, x: elbX, y: elbY };
      pose[LM.RIGHT_WRIST] = { ...pose[LM.RIGHT_WRIST]!, x: wristX, y: wristY };
      pose[LM.LEFT_ELBOW] = { ...pose[LM.LEFT_ELBOW]!, x: (pose[LM.LEFT_SHOULDER]?.x ?? sh.x) - 0.02, y: elbY };
      pose[LM.LEFT_WRIST] = { ...pose[LM.LEFT_WRIST]!, x: (pose[LM.LEFT_SHOULDER]?.x ?? sh.x) - 0.02 - (wristX - elbX), y: wristY };
      return {
        pose,
        phaseLabel: progress > 0.85 ? 'FULL CONTRACTION' : 'PIN ELBOWS',
        cueText: 'Keep elbows pinned to sides — zero swing',
        highlightJoints: [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
    case 'tricep_ext': {
      const pose = buildOhpPose({ progress: 0.5 + progress * 0.5, heightRatio: 1.0 });
      return {
        pose,
        phaseLabel: progress > 0.85 ? 'FULL LOCKOUT' : 'CONTROLLED BEND',
        cueText: 'Keep upper arms steady — lock out cleanly',
        highlightJoints: [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
    case 'lateral_raise': {
      const pose = buildOhpPose({ progress: 0, heightRatio: 0.6 });
      const lift = progress * 1.38; // radians outward from side
      const rSh = pose[LM.RIGHT_SHOULDER]!;
      const lSh = pose[LM.LEFT_SHOULDER]!;
      const armLen = 0.15;
      pose[LM.RIGHT_ELBOW] = { ...pose[LM.RIGHT_ELBOW]!, x: rSh.x + Math.sin(lift) * armLen, y: rSh.y + Math.cos(lift) * armLen };
      pose[LM.RIGHT_WRIST] = { ...pose[LM.RIGHT_WRIST]!, x: rSh.x + Math.sin(lift) * (armLen * 1.85), y: rSh.y + Math.cos(lift) * (armLen * 1.85) };
      pose[LM.LEFT_ELBOW] = { ...pose[LM.LEFT_ELBOW]!, x: lSh.x - Math.sin(lift) * armLen, y: lSh.y + Math.cos(lift) * armLen };
      pose[LM.LEFT_WRIST] = { ...pose[LM.LEFT_WRIST]!, x: lSh.x - Math.sin(lift) * (armLen * 1.85), y: lSh.y + Math.cos(lift) * (armLen * 1.85) };
      return {
        pose,
        phaseLabel: progress > 0.85 ? 'SHOULDER HEIGHT' : 'CONTROLLED RAISE',
        cueText: 'Raise smoothly without swinging hips',
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_WRIST, LM.LEFT_WRIST],
      };
    }
    case 'leg_raise': {
      const pose = buildSitupPose({ progress, topAngleDeg: 74 });
      return {
        pose,
        phaseLabel: progress > 0.85 ? 'FULL DRIVE' : 'CORE CONTROL',
        cueText: 'Control both lift and lower cleanly',
        highlightJoints: [LM.RIGHT_HIP, LM.RIGHT_KNEE],
      };
    }
    case 'core_hold': {
      const pose = buildPushupPose({ progress: 0, depth: 1.0 });
      return {
        pose,
        phaseLabel: 'HOLD STEADY',
        cueText: 'Rigid straight line — timer counts clean form only',
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_ANKLE],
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

function drawCapsule(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  width: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

function drawDumbbell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  const barLen = 14 * scale;
  const plateW = 4.5 * scale;
  const plateH = 11 * scale;
  // Handle bar
  ctx.fillStyle = '#475569';
  ctx.fillRect(-barLen / 2, -1.8 * scale, barLen, 3.6 * scale);
  // Left & right spinlock plates
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-barLen / 2 - plateW * 0.6, -plateH / 2, plateW, plateH, 1.5 * scale);
  ctx.roundRect(barLen / 2 - plateW * 0.4, -plateH / 2, plateW, plateH, 1.5 * scale);
  ctx.fill();
  ctx.restore();
}

function drawSneaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#4b5563';
  ctx.beginPath();
  ctx.roundRect(dir > 0 ? -4 * scale : -13 * scale, -4 * scale, 17 * scale, 7.5 * scale, 3.5 * scale);
  ctx.fill();
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(dir > 0 ? -4 * scale : -13 * scale, 2 * scale, 17 * scale, 1.8 * scale);
  ctx.restore();
}

const WEIGHTED_EXERCISES = new Set<CameraExerciseId>([
  'goblet_squat',
  'rdl',
  'overhead_press',
  'floor_press',
  'row',
  'curl',
  'tricep_ext',
  'lateral_raise',
]);

/**
 * Renders an illustrated flat-vector athlete (sky-blue tank, dark shorts, rounded skin limbs,
 * dumbbells, mat line, and subtle AI posture joints) driven live by the exercise biomechanics pose.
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

  const side = Math.min(width, height) * (compact ? 0.96 : 0.92);
  const scale = side / 180;
  const offsetX = (width - side) * 0.5;
  const offsetY = (height - side) * 0.5;

  const px = (idx: number) => {
    const lm = pose[idx];
    return {
      x: offsetX + (lm?.x ?? 0.5) * side,
      y: offsetY + (lm?.y ?? 0.5) * side,
    };
  };

  // Soft sky-blue workout mat baseline (matching reference screenshot)
  const floorY = exerciseId === 'overhead_press' ? height * 0.92 : height * 0.86;
  ctx.strokeStyle = '#8ad3fa';
  ctx.lineWidth = compact ? 2 : 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width * 0.14, floorY);
  ctx.lineTo(width * 0.86, floorY);
  ctx.stroke();

  // Horizontal target depth guide line
  if (state.guideLineY !== undefined && !compact) {
    const gy = offsetY + state.guideLineY * side;
    ctx.save();
    ctx.strokeStyle = theme.guide;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(width * 0.14, gy);
    ctx.lineTo(width * 0.86, gy);
    ctx.stroke();
    ctx.restore();

    if (state.guideLabel) {
      ctx.fillStyle = theme.muted;
      ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(state.guideLabel, width * 0.14, gy - 5);
    }
  }

  const SKIN = '#f2c5ae';
  const SKIN_BACK = '#dfb099';
  const SHIRT = '#3898ec';
  const SHIRT_BACK = '#2b7cc4';
  const SHORTS = '#1f2937';
  const SHORTS_BACK = '#111827';
  const HAIR = '#5b6472';

  const rSh = px(LM.RIGHT_SHOULDER);
  const lSh = px(LM.LEFT_SHOULDER);
  const rEl = px(LM.RIGHT_ELBOW);
  const lEl = px(LM.LEFT_ELBOW);
  const rWr = px(LM.RIGHT_WRIST);
  const lWr = px(LM.LEFT_WRIST);
  const rHip = px(LM.RIGHT_HIP);
  const lHip = px(LM.LEFT_HIP);
  const rKn = px(LM.RIGHT_KNEE);
  const lKn = px(LM.LEFT_KNEE);
  const rAn = px(LM.RIGHT_ANKLE);
  const lAn = px(LM.LEFT_ANKLE);
  const nose = px(LM.NOSE);

  const isFront = exerciseId === 'lateral_raise';
  const limbW = Math.max(4.5, 11.5 * scale);
  const armW = Math.max(3.6, 8.8 * scale);
  const torsoW = Math.max(8, 20 * scale);
  const shoeDir = nose.x >= rHip.x ? 1 : -1;

  // Back arm & back leg (slightly shaded for depth)
  drawCapsule(ctx, lHip.x, lHip.y, lKn.x, lKn.y, limbW * 0.94, SHORTS_BACK);
  drawCapsule(ctx, lKn.x, lKn.y, lAn.x, lAn.y, limbW * 0.72, SKIN_BACK);
  drawSneaker(ctx, lAn.x, lAn.y, shoeDir, scale * 0.94);

  if (isFront) {
    drawCapsule(ctx, lSh.x, lSh.y, lEl.x, lEl.y, armW, SKIN_BACK);
    drawCapsule(ctx, lEl.x, lEl.y, lWr.x, lWr.y, armW * 0.85, SKIN_BACK);
  } else {
    drawCapsule(ctx, lSh.x, lSh.y, lEl.x, lEl.y, armW * 0.92, SKIN_BACK);
    drawCapsule(ctx, lEl.x, lEl.y, lWr.x, lWr.y, armW * 0.78, SKIN_BACK);
  }

  // Sculpted torso (shorts + fitted sky-blue athletic tank top)
  const midShX = (rSh.x + lSh.x) * 0.5;
  const midShY = (rSh.y + lSh.y) * 0.5;
  const midHipX = (rHip.x + lHip.x) * 0.5;
  const midHipY = (rHip.y + lHip.y) * 0.5;

  drawCapsule(ctx, midShX, midShY, midHipX, midHipY, torsoW, SHIRT);
  // Subtle shoulder strap/depth shade on back edge
  drawCapsule(ctx, lSh.x, lSh.y, lHip.x, lHip.y, torsoW * 0.42, SHIRT_BACK);
  // Dark athletic shorts pelvis band
  drawCapsule(
    ctx,
    midHipX - (isFront ? 6 * scale : 0),
    midHipY,
    midHipX + (isFront ? 6 * scale : 0),
    midHipY + 2 * scale,
    torsoW * 0.96,
    SHORTS,
  );

  // Front leg (thigh shorts + skin calf + sneaker)
  drawCapsule(ctx, rHip.x, rHip.y, rKn.x, rKn.y, limbW, SHORTS);
  drawCapsule(ctx, rKn.x, rKn.y, rAn.x, rAn.y, limbW * 0.74, SKIN);
  drawSneaker(ctx, rAn.x, rAn.y, shoeDir, scale);

  // Head + hair cap
  const headR = Math.max(4.8, 10.8 * scale);
  // Neck
  drawCapsule(ctx, midShX, midShY, nose.x, nose.y + headR * 0.55, armW * 0.92, SKIN);
  // Face
  ctx.fillStyle = SKIN;
  ctx.beginPath();
  ctx.arc(nose.x, nose.y, headR, 0, Math.PI * 2);
  ctx.fill();
  // Hair cap
  ctx.fillStyle = HAIR;
  ctx.beginPath();
  ctx.arc(nose.x - shoeDir * headR * 0.14, nose.y - headR * 0.22, headR * 0.98, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();

  // Front arm (smooth rounded skin capsule)
  drawCapsule(ctx, rSh.x, rSh.y, rEl.x, rEl.y, armW, SKIN);
  drawCapsule(ctx, rEl.x, rEl.y, rWr.x, rWr.y, armW * 0.84, SKIN);

  // Dumbbells in hands for weighted exercises
  if (WEIGHTED_EXERCISES.has(exerciseId)) {
    const rAng = Math.atan2(rWr.y - rEl.y, rWr.x - rEl.x);
    drawDumbbell(ctx, rWr.x, rWr.y, rAng + Math.PI / 2, scale * (compact ? 0.95 : 1.15));
    if (isFront || exerciseId === 'curl' || exerciseId === 'overhead_press') {
      const lAng = Math.atan2(lWr.y - lEl.y, lWr.x - lEl.x);
      drawDumbbell(ctx, lWr.x, lWr.y, lAng + Math.PI / 2, scale * (compact ? 0.95 : 1.15));
    }
  }

  // Subtle curved motion direction arrow on full view
  if (!compact) {
    const ax = rWr.x + shoeDir * 14 * scale;
    const ay = rWr.y;
    const pulse = Math.sin(cycleT * Math.PI * 2) * 10 * scale;
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 152, 236, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay + 12 * scale);
    ctx.quadraticCurveTo(ax + shoeDir * 12 * scale, ay - pulse * 0.3, ax, ay - 14 * scale);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 152, 236, 0.85)';
    ctx.beginPath();
    ctx.moveTo(ax, ay - 18 * scale);
    ctx.lineTo(ax - 4.5 * scale, ay - 10 * scale);
    ctx.lineTo(ax + 4.5 * scale, ay - 10 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle AI Posture tracking nodes (keeps the AI Coach identity intact!)
  const aiJoints = state.highlightJoints.length > 0
    ? state.highlightJoints
    : [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW, LM.RIGHT_HIP, LM.RIGHT_KNEE];
  for (const j of aiJoints) {
    const p = px(j);
    const active = state.highlightJoints.includes(j);
    ctx.fillStyle = active ? 'rgba(0, 102, 255, 0.92)' : 'rgba(0, 102, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, compact ? 2 : active ? 4.2 : 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Suppress unused warning for legacy SKELETON_CONNECTIONS import if tree-shaken
  void SKELETON_CONNECTIONS;

  if (!compact) {
    ctx.fillStyle = theme.accent;
    ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(state.phaseLabel, 12, 18);

    ctx.fillStyle = theme.text;
    ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(state.cueText, 12, height - 10);
  }

  return state;
}

/**
 * Draws a crisp front + back muscle highlight diagram for the How-To "Muscle" tab.
 */
export function renderMuscleDiagramCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  focusAreas: ReadonlyArray<string>,
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#f3f6fb';
  ctx.fillRect(0, 0, width, height);

  const f = focusAreas.join(' ').toLowerCase();
  const has = (...keys: string[]) => keys.some((k) => f.includes(k));
  const BLUE = '#0066ff';
  const BODY = '#cbd5e1';

  const drawFigure = (cx: number, isBack: boolean, label: string) => {
    const s = Math.min(width / 2.6, height * 0.78) / 140;
    const top = height * 0.14;

    // Head
    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.arc(cx, top + 12 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();

    // Torso silhouette
    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.roundRect(cx - 22 * s, top + 26 * s, 44 * s, 52 * s, 10 * s);
    ctx.fill();

    // Arms
    drawCapsule(ctx, cx - 25 * s, top + 30 * s, cx - 32 * s, top + 58 * s, 10 * s, !isBack && has('bicep', 'arm') ? BLUE : isBack && has('tricep', 'arm') ? BLUE : BODY);
    drawCapsule(ctx, cx + 25 * s, top + 30 * s, cx + 32 * s, top + 58 * s, 10 * s, !isBack && has('bicep', 'arm') ? BLUE : isBack && has('tricep', 'arm') ? BLUE : BODY);
    drawCapsule(ctx, cx - 32 * s, top + 58 * s, cx - 35 * s, top + 84 * s, 8 * s, has('forearm', 'grip', 'wrist') ? BLUE : BODY);
    drawCapsule(ctx, cx + 32 * s, top + 58 * s, cx + 35 * s, top + 84 * s, 8 * s, has('forearm', 'grip', 'wrist') ? BLUE : BODY);

    // Legs
    drawCapsule(ctx, cx - 12 * s, top + 78 * s, cx - 14 * s, top + 114 * s, 13 * s, !isBack && has('quad', 'leg', 'full') ? BLUE : isBack && has('hamstring', 'leg', 'full') ? BLUE : BODY);
    drawCapsule(ctx, cx + 12 * s, top + 78 * s, cx + 14 * s, top + 114 * s, 13 * s, !isBack && has('quad', 'leg', 'full') ? BLUE : isBack && has('hamstring', 'leg', 'full') ? BLUE : BODY);
    drawCapsule(ctx, cx - 14 * s, top + 114 * s, cx - 14 * s, top + 140 * s, 9.5 * s, has('calv', 'calf') ? BLUE : BODY);
    drawCapsule(ctx, cx + 14 * s, top + 114 * s, cx + 14 * s, top + 140 * s, 9.5 * s, has('calv', 'calf') ? BLUE : BODY);

    // Highlighted muscle zones
    if (!isBack) {
      if (has('shoulder', 'delt', 'full')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(cx - 21 * s, top + 31 * s, 7.5 * s, 0, Math.PI * 2);
        ctx.arc(cx + 21 * s, top + 31 * s, 7.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      if (has('chest', 'pec', 'full')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 18 * s, top + 30 * s, 16.5 * s, 14 * s, 4 * s);
        ctx.roundRect(cx + 1.5 * s, top + 30 * s, 16.5 * s, 14 * s, 4 * s);
        ctx.fill();
      }
      if (has('abs', 'core', 'oblique', 'full')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 11 * s, top + 47 * s, 22 * s, 26 * s, 5 * s);
        ctx.fill();
      }
    } else {
      if (has('back', 'lat', 'trap', 'posture', 'delt', 'full')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 18 * s, top + 30 * s, 36 * s, 30 * s, 6 * s);
        ctx.fill();
      }
      if (has('glute', 'leg', 'full')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 18 * s, top + 67 * s, 36 * s, 16 * s, 6 * s);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#475569';
    ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, height - 10);
  };

  drawFigure(width * 0.3, false, 'FRONT');
  drawFigure(width * 0.7, true, 'BACK');
}

