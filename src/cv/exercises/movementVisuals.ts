import type { CameraExerciseId } from '../types';
import { getLang, translatePhase } from '../../i18n/translations';
import { getSpriteUrl, renderDemoCanvas } from './formDemoAnimator';

export type SpriteVisualId =
  | 'cobra_stretch'
  | 'squat'
  | 'goblet_squat'
  | 'pushup'
  | 'situp'
  | 'reverse_lunge'
  | 'rdl'
  | 'overhead_press'
  | 'floor_press'
  | 'row'
  | 'curl'
  | 'tricep_ext'
  | 'lateral_raise';

export type CartoonVisualId =
  | 'child_pose'
  | 'cat_cow'
  | 'spine_twist'
  | 'quad_stretch'
  | 'hamstring_stretch'
  | 'chest_stretch'
  | 'glute_bridge'
  | 'leg_raise_2d'
  | 'flutter_kick'
  | 'mountain_climber'
  | 'plank_2d'
  | 'side_plank'
  | 'wall_sit'
  | 'superman'
  | 'jumping_jacks'
  | 'high_knees'
  | 'arm_circles'
  | 'russian_twist'
  | 'bicycle_crunch'
  | 'v_up'
  | 'chair_dip'
  | 'wrist_curl'
  | 'calf_raise'
  | 'bulgarian_split';

export type MovementVisualId = SpriteVisualId | CartoonVisualId;

const SPRITE_SET = new Set<string>([
  'cobra_stretch',
  'squat',
  'goblet_squat',
  'pushup',
  'situp',
  'reverse_lunge',
  'rdl',
  'overhead_press',
  'floor_press',
  'row',
  'curl',
  'tricep_ext',
  'lateral_raise',
]);

export function isSpriteVisual(id: MovementVisualId): id is SpriteVisualId {
  return SPRITE_SET.has(id);
}

/**
 * Resolves EVERY exercise name to its exact matching visual animation ID
 * (so Cobra Stretch ALWAYS shows Cobra Stretch, Child's Pose shows Child's Pose,
 * Glute Bridge shows Glute Bridge, Mountain Climber shows Mountain Climber, etc.).
 */
export function resolveMovementVisualId(
  exerciseName: string,
  fallbackCamId?: CameraExerciseId,
): MovementVisualId {
  const n = exerciseName.toLowerCase();

  // Exact stretches & mobility first
  if (n.includes('cobra')) return 'cobra_stretch';
  if (n.includes('child')) return 'child_pose';
  if (n.includes('cat-cow') || n.includes('cat cow')) return 'cat_cow';
  if (n.includes('lumbar') || n.includes('spine') || n.includes('side-lying')) return 'spine_twist';
  if (n.includes('quad')) return 'quad_stretch';
  if (n.includes('hamstring')) return 'hamstring_stretch';
  if (n.includes('chest opener') || n.includes('chest stretch') || n.includes('doorway') || n.includes('biceps wall') || n.includes('triceps stretch') || n.includes('full-body stretch') || n.includes('arm & wrist stretch') || n.includes('forearm') && n.includes('stretch')) {
    return 'chest_stretch';
  }

  // Exact floor & core movements
  if (n.includes('glute bridge') || n.includes('hip thrust')) return 'glute_bridge';
  if (n.includes('flutter')) return 'flutter_kick';
  if (n.includes('leg raise') || n.includes('dead bug')) return 'leg_raise_2d';
  if (n.includes('mountain climber')) return 'mountain_climber';
  if (n.includes('side plank') || n.includes('side bridge')) return 'side_plank';
  if (n.includes('plank') || n.includes('push-up hold') || n.includes('push up hold')) return 'plank_2d';
  if (n.includes('wall sit')) return 'wall_sit';
  if (n.includes('superman') || n.includes('swimmer')) return 'superman';
  if (n.includes('russian twist')) return 'russian_twist';
  if (n.includes('bicycle') || n.includes('crossover') || n.includes('knee to elbow')) return 'bicycle_crunch';
  if (n.includes('v-up') || n.includes('v up')) return 'v_up';

  // Exact warmups & cardio
  if (n.includes('jumping jack') || n.includes('side hop')) return 'jumping_jacks';
  if (n.includes('high knee')) return 'high_knees';
  if (n.includes('arm circle') || n.includes('arm swing') || n.includes('punches')) return 'arm_circles';

  // Exact dumbbell / home specials
  if (n.includes('chair') && n.includes('dip')) return 'chair_dip';
  if (n.includes('wrist') || n.includes('finger roll') || n.includes('pronation') || n.includes('fist')) return 'wrist_curl';
  if (n.includes('calf')) return 'calf_raise';
  if (n.includes('bulgarian') || n.includes('split squat')) return 'bulgarian_split';

  // Real Nano Banana 3 sprite exercises
  if (n.includes('goblet') || n.includes('sumo') || n.includes('clean & press') || n.includes('squat & overhead')) return 'goblet_squat';
  if (n.includes('lunge')) return 'reverse_lunge';
  if (n.includes('squat')) return 'squat';
  if (n.includes('rdl') || n.includes('deadlift')) return 'rdl';
  if (n.includes('floor press') || n.includes('squeeze press') || n.includes('floor fly') || n.includes('skullcrusher') || n.includes('pullover')) return 'floor_press';
  if (n.includes('push-up') || n.includes('pushup') || n.includes('push up')) return 'pushup';
  if (n.includes('overhead press') || n.includes('arnold') || n.includes('curl to press')) return 'overhead_press';
  if (n.includes('row') || n.includes('reverse fly') || n.includes('shrug')) return 'row';
  if (n.includes('tricep') || n.includes('kickback')) return 'tricep_ext';
  if (n.includes('curl') || n.includes('zottman') || n.includes('farmer') || n.includes('pinch')) return 'curl';
  if (n.includes('lateral') || n.includes('front raise')) return 'lateral_raise';
  if (n.includes('sit-up') || n.includes('situp') || n.includes('crunch') || n.includes('heel touch')) return 'situp';

  if (fallbackCamId && isSpriteVisual(fallbackCamId as MovementVisualId)) {
    return fallbackCamId as SpriteVisualId;
  }
  return 'plank_2d';
}

const extraSpriteCache = new Map<string, HTMLImageElement>();

function getExtraSprite(name: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = extraSpriteCache.get(name);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = getSpriteUrl(name as CameraExerciseId);
    extraSpriteCache.set(name, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

// ─── Leap Fitness 2D Cartoon Style Drawing Helpers (matches screenshot #1) ───

const C_SKIN = '#f3bda4';
const C_SKIN_BACK = '#dfa48a';
const C_TANK = '#3ba3e8';
const C_SHORTS = '#1e252e';
const C_SHORTS_BACK = '#11161c';
const C_HAIR = '#6b7280';
const C_SHOE = '#555e6b';
const C_MAT = '#82dafc';
const C_ARROW = '#8fd3fe';

function limb(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  w: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
}

function cartoonHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  facingRight = true,
): void {
  const dir = facingRight ? 1 : -1;
  ctx.fillStyle = C_SKIN;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Subtle nose profile bump
  ctx.beginPath();
  ctx.arc(x + dir * r * 0.92, y + r * 0.08, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // Gray hair cap (matching screenshot #1)
  ctx.fillStyle = C_HAIR;
  ctx.beginPath();
  ctx.arc(x - dir * r * 0.12, y - r * 0.16, r * 1.0, Math.PI * 0.85, Math.PI * 2.08);
  ctx.fill();
  // Sideburn / back hair
  ctx.beginPath();
  ctx.arc(x - dir * r * 0.52, y - r * 0.02, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  // Ear cutout
  ctx.fillStyle = C_SKIN;
  ctx.beginPath();
  ctx.arc(x - dir * r * 0.28, y + r * 0.1, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

function shoe(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dir = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = C_SHOE;
  ctx.beginPath();
  ctx.roundRect(dir > 0 ? -5 * s : -14 * s, -4 * s, 19 * s, 7.5 * s, 3.5 * s);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(dir > 0 ? -5 * s : -14 * s, 2.2 * s, 19 * s, 1.8 * s);
  ctx.restore();
}

function dumbbell(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-10 * s, -2 * s, 20 * s, 4 * s);
  ctx.fillStyle = '#2d333b';
  ctx.beginPath();
  ctx.roundRect(-14 * s, -6.5 * s, 5.5 * s, 13 * s, 1.5 * s);
  ctx.roundRect(8.5 * s, -6.5 * s, 5.5 * s, 13 * s, 1.5 * s);
  ctx.fill();
  ctx.restore();
}

function curvedArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  s: number,
): void {
  ctx.save();
  ctx.strokeStyle = C_ARROW;
  ctx.lineWidth = 4.2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();

  const ang = Math.atan2(y2 - cy, x2 - cx);
  ctx.translate(x2, y2);
  ctx.rotate(ang);
  ctx.fillStyle = C_ARROW;
  ctx.beginPath();
  ctx.moveTo(6 * s, 0);
  ctx.lineTo(-6 * s, -6.5 * s);
  ctx.lineTo(-6 * s, 6.5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function renderCartoonPose(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: CartoonVisualId,
  cycleT: number,
  compact: boolean,
): { phase: string; cue: string } {
  const t = ((cycleT % 1) + 1) % 1;
  const wave = 0.5 - 0.5 * Math.cos(t * Math.PI * 2); // 0 -> 1 -> 0 smooth
  const alt = Math.sin(t * Math.PI * 2); // -1 .. +1
  const s = Math.min(w / 320, h / 180);
  const cx = w * 0.5;
  const floorY = h * 0.84;
  const lang = getLang();

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Signature light-cyan mat line (exact match to screenshot #1)
  ctx.strokeStyle = C_MAT;
  ctx.lineWidth = compact ? 2.5 : 4.2 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.08, floorY);
  ctx.lineTo(w * 0.92, floorY);
  ctx.stroke();

  let phase = wave > 0.65 ? 'FULL TOP HIT' : wave < 0.2 ? 'START' : 'CONTROLLED LOWER';
  let cue = lang === 'id' ? 'Ikuti ritme dan postur dengan kontrol penuh' : 'Follow the smooth tempo with full control';

  switch (id) {
    case 'child_pose': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Duduk pinggul ke tumit — panjangkan lengan ke depan' : 'Sit hips onto heels — reach arms long forward';
      const sink = wave * 8 * s;
      const hipX = cx - 44 * s;
      const hipY = floorY - 22 * s + sink * 0.4;
      const shX = cx + 10 * s;
      const shY = floorY - 22 * s + sink;
      const kneeX = cx - 14 * s;
      const kneeY = floorY - 7 * s;
      limb(ctx, hipX - 24 * s, floorY - 6 * s, kneeX, kneeY, 13 * s, C_SKIN);
      limb(ctx, kneeX, kneeY, hipX, hipY, 16 * s, C_SHORTS);
      limb(ctx, hipX, hipY, shX, shY, 22 * s, C_TANK);
      limb(ctx, shX, shY, cx + 68 * s, floorY - 6 * s, 10 * s, C_SKIN);
      cartoonHead(ctx, shX + 18 * s, shY + 6 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, cx + 12 * s, floorY - 56 * s, cx + 38 * s, floorY - 52 * s, cx + 56 * s, floorY - 36 * s, s * 0.85);
      break;
    }

    case 'cat_cow': {
      phase = wave > 0.5 ? 'FULL TOP HIT' : 'START';
      cue = lang === 'id' ? 'Lengkungkan dan bulatkan punggung seiring napas' : 'Alternate arching and rounding spine with breath';
      const arch = (wave - 0.5) * 20 * s;
      const hipX = cx - 34 * s;
      const hipY = floorY - 52 * s;
      const shX = cx + 34 * s;
      const shY = floorY - 52 * s;
      limb(ctx, hipX - 26 * s, floorY - 6 * s, hipX, floorY - 6 * s, 11 * s, C_SKIN);
      limb(ctx, hipX, floorY - 6 * s, hipX, hipY, 15 * s, C_SHORTS);
      limb(ctx, shX, shY, shX, floorY - 6 * s, 10 * s, C_SKIN);
      // Curved spine torso
      ctx.strokeStyle = C_TANK;
      ctx.lineWidth = 20 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.quadraticCurveTo(cx, hipY - arch, shX, shY);
      ctx.stroke();
      cartoonHead(ctx, shX + 18 * s, shY - 4 * s - arch * 0.35, 12 * s, true);
      if (!compact) curvedArrow(ctx, cx, floorY - 82 * s, cx, floorY - 72 * s, cx, floorY - 58 * s - arch * 0.4, s * 0.8);
      break;
    }

    case 'glute_bridge': {
      phase = wave > 0.65 ? 'FULL TOP HIT' : 'CONTROLLED LOWER';
      cue = lang === 'id' ? 'Dorong tumit kuat — kencangkan bokong di puncak' : 'Drive through heels — squeeze glutes hard at top';
      const lift = wave * 34 * s;
      const shX = cx - 42 * s;
      const shY = floorY - 12 * s;
      const hipX = cx + 4 * s;
      const hipY = floorY - 13 * s - lift;
      const knX = cx + 44 * s;
      const knY = floorY - 48 * s;
      const ftX = cx + 56 * s;
      const ftY = floorY - 7 * s;
      limb(ctx, knX, knY, ftX, ftY, 12 * s, C_SKIN);
      shoe(ctx, ftX, ftY, s, 1);
      limb(ctx, hipX, hipY, knX, knY, 15 * s, C_SHORTS);
      limb(ctx, shX, shY, hipX, hipY, 21 * s, C_TANK);
      limb(ctx, shX + 6 * s, shY + 2 * s, cx + 12 * s, floorY - 6 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX - 20 * s, floorY - 14 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, hipX, floorY - 22 * s, hipX - 4 * s, floorY - 48 * s, hipX, floorY - 68 * s, s * 0.85);
      break;
    }

    case 'leg_raise_2d': {
      phase = wave > 0.65 ? 'FULL DRIVE' : 'CORE CONTROL';
      cue = lang === 'id' ? 'Angkat kaki lurus 90° — punggung bawah menempel' : 'Raise straight legs to 90° — lower back flat';
      const ang = (10 + wave * 76) * (Math.PI / 180);
      const shX = cx - 50 * s;
      const hipX = cx - 4 * s;
      const y = floorY - 12 * s;
      const legLen = 78 * s;
      const ftX = hipX + Math.cos(ang) * legLen;
      const ftY = y - Math.sin(ang) * legLen;
      const midX = hipX + Math.cos(ang) * (legLen * 0.45);
      const midY = y - Math.sin(ang) * (legLen * 0.45);
      limb(ctx, midX, midY, ftX, ftY, 12 * s, C_SKIN);
      shoe(ctx, ftX, ftY, s, 1);
      limb(ctx, hipX, y, midX, midY, 15 * s, C_SHORTS);
      limb(ctx, shX, y, hipX, y, 20 * s, C_TANK);
      limb(ctx, shX + 8 * s, y + 3 * s, hipX + 6 * s, y + 3 * s, 9 * s, C_SKIN);
      cartoonHead(ctx, shX - 20 * s, y - 2 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, cx + 64 * s, floorY - 26 * s, cx + 68 * s, floorY - 62 * s, cx + 32 * s, floorY - 94 * s, s * 0.85);
      break;
    }

    case 'flutter_kick': {
      phase = 'CORE CONTROL';
      cue = lang === 'id' ? 'Ayunkan kaki bergantian cepat di atas matras' : 'Rapid alternating scissor kicks just above mat';
      const shX = cx - 54 * s;
      const hipX = cx - 8 * s;
      const y = floorY - 12 * s;
      const a1 = (18 + alt * 14) * (Math.PI / 180);
      const a2 = (18 - alt * 14) * (Math.PI / 180);
      const L = 76 * s;
      // Back leg
      limb(ctx, hipX, y, hipX + Math.cos(a2) * L, y - Math.sin(a2) * L, 11.5 * s, C_SKIN_BACK);
      // Front leg
      limb(ctx, hipX, y, hipX + Math.cos(a1) * L * 0.48, y - Math.sin(a1) * L * 0.48, 15 * s, C_SHORTS);
      limb(ctx, hipX + Math.cos(a1) * L * 0.48, y - Math.sin(a1) * L * 0.48, hipX + Math.cos(a1) * L, y - Math.sin(a1) * L, 11.5 * s, C_SKIN);
      limb(ctx, shX, y, hipX, y, 20 * s, C_TANK);
      cartoonHead(ctx, shX - 20 * s, y - 4 * s, 12 * s, true);
      break;
    }

    case 'mountain_climber': {
      phase = 'DRIVE PHASE';
      cue = lang === 'id' ? 'Tarik lutut bergantian cepat ke arah dada' : 'Drive knees alternately toward chest — hips flat';
      const shX = cx + 44 * s;
      const shY = floorY - 56 * s;
      const hipX = cx - 10 * s;
      const hipY = floorY - 46 * s;
      const driveA = Math.max(0, alt);
      const driveB = Math.max(0, -alt);
      // Back leg
      const bkKnX = hipX - 22 * s + driveB * 48 * s;
      const bkKnY = floorY - 24 * s - driveB * 12 * s;
      limb(ctx, hipX, hipY, bkKnX, bkKnY, 13 * s, C_SHORTS_BACK);
      limb(ctx, bkKnX, bkKnY, bkKnX - 30 * s + driveB * 18 * s, floorY - 8 * s, 10.5 * s, C_SKIN_BACK);
      // Torso & arms
      limb(ctx, hipX, hipY, shX, shY, 20 * s, C_TANK);
      limb(ctx, shX, shY, shX + 4 * s, floorY - 6 * s, 10 * s, C_SKIN);
      // Front leg
      const frKnX = hipX - 22 * s + driveA * 48 * s;
      const frKnY = floorY - 24 * s - driveA * 12 * s;
      limb(ctx, hipX, hipY, frKnX, frKnY, 14 * s, C_SHORTS);
      limb(ctx, frKnX, frKnY, frKnX - 30 * s + driveA * 18 * s, floorY - 8 * s, 11 * s, C_SKIN);
      cartoonHead(ctx, shX + 18 * s, shY - 6 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, cx - 16 * s, floorY - 18 * s, cx + 6 * s, floorY - 22 * s, cx + 26 * s, floorY - 34 * s, s * 0.8);
      break;
    }

    case 'plank_2d': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Kencangkan perut & bokong — tubuh satu garis lurus' : 'Brace core & glutes — hold one straight line';
      const br = wave * 2.5 * s;
      const shX = cx + 44 * s;
      const shY = floorY - 36 * s - br;
      const hipX = cx - 8 * s;
      const hipY = floorY - 32 * s - br;
      const ftX = cx - 68 * s;
      const ftY = floorY - 10 * s;
      limb(ctx, hipX, hipY, (hipX + ftX) / 2, (hipY + ftY) / 2, 14 * s, C_SHORTS);
      limb(ctx, (hipX + ftX) / 2, (hipY + ftY) / 2, ftX, ftY, 11 * s, C_SKIN);
      shoe(ctx, ftX, ftY, s, 1);
      limb(ctx, hipX, hipY, shX, shY, 20 * s, C_TANK);
      limb(ctx, shX, shY, shX - 4 * s, floorY - 6 * s, 10 * s, C_SKIN);
      limb(ctx, shX - 4 * s, floorY - 6 * s, shX + 20 * s, floorY - 6 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX + 18 * s, shY - 4 * s, 12 * s, true);
      break;
    }

    case 'side_plank': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Angkat pinggul tinggi — bahu sejajar di atas siku' : 'Lift hips high — stack shoulder directly over elbow';
      const lift = wave * 5 * s;
      const shX = cx + 38 * s;
      const shY = floorY - 56 * s - lift;
      const hipX = cx - 10 * s;
      const hipY = floorY - 40 * s - lift;
      const ftX = cx - 68 * s;
      const ftY = floorY - 8 * s;
      limb(ctx, hipX, hipY, (hipX + ftX) / 2, (hipY + ftY) / 2, 14 * s, C_SHORTS);
      limb(ctx, (hipX + ftX) / 2, (hipY + ftY) / 2, ftX, ftY, 11 * s, C_SKIN);
      limb(ctx, hipX, hipY, shX, shY, 21 * s, C_TANK);
      limb(ctx, shX, shY, shX, floorY - 6 * s, 10 * s, C_SKIN);
      limb(ctx, shX, floorY - 6 * s, shX + 22 * s, floorY - 6 * s, 9 * s, C_SKIN);
      // Top arm straight up
      limb(ctx, shX - 4 * s, shY, shX - 6 * s, shY - 44 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX + 18 * s, shY - 8 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, hipX, floorY - 12 * s, hipX, floorY - 22 * s, hipX, floorY - 32 * s, s * 0.75);
      break;
    }

    case 'wall_sit': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Punggung rata di dinding — lutut 90°' : 'Back flat against wall — knees at 90 degrees';
      const wallX = cx - 32 * s;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5 * s;
      ctx.beginPath();
      ctx.moveTo(wallX, h * 0.14);
      ctx.lineTo(wallX, floorY);
      ctx.stroke();

      const hipX = wallX + 12 * s;
      const hipY = floorY - 50 * s;
      const shX = wallX + 12 * s;
      const shY = floorY - 102 * s;
      const knX = hipX + 42 * s;
      const knY = hipY;
      limb(ctx, knX, knY, knX, floorY - 8 * s, 12 * s, C_SKIN);
      shoe(ctx, knX, floorY - 8 * s, s, 1);
      limb(ctx, hipX, hipY, knX, knY, 15 * s, C_SHORTS);
      limb(ctx, shX, shY, hipX, hipY, 21 * s, C_TANK);
      limb(ctx, shX + 4 * s, shY + 6 * s, shX + 44 * s, shY + 12 * s, 10 * s, C_SKIN);
      cartoonHead(ctx, shX + 2 * s, shY - 18 * s, 12.5 * s, true);
      break;
    }

    case 'superman': {
      phase = wave > 0.65 ? 'FULL TOP HIT' : 'START';
      cue = lang === 'id' ? 'Angkat dada, lengan, dan paha bersamaan' : 'Lift chest, arms, and thighs off mat together';
      const lift = wave * 28 * s;
      const hipX = cx - 4 * s;
      const hipY = floorY - 11 * s;
      const shX = cx + 36 * s;
      const shY = floorY - 14 * s - lift;
      const ftX = cx - 64 * s;
      const ftY = floorY - 10 * s - lift * 0.85;
      limb(ctx, hipX, hipY, (hipX + ftX) / 2, (hipY + ftY) / 2, 14 * s, C_SHORTS);
      limb(ctx, (hipX + ftX) / 2, (hipY + ftY) / 2, ftX, ftY, 11 * s, C_SKIN);
      limb(ctx, hipX, hipY, shX, shY, 20 * s, C_TANK);
      limb(ctx, shX, shY, shX + 38 * s, shY - 12 * s - lift * 0.3, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX + 12 * s, shY - 12 * s, 11.5 * s, true);
      if (!compact) curvedArrow(ctx, shX + 24 * s, floorY - 18 * s, shX + 34 * s, floorY - 40 * s, shX + 26 * s, floorY - 58 * s, s * 0.8);
      break;
    }

    case 'jumping_jacks': {
      phase = wave > 0.65 ? 'FULL TOP HIT' : 'START';
      cue = lang === 'id' ? 'Lompat buka kaki sambil tepuk tangan di atas kepala' : 'Jump feet wide while sweeping hands overhead';
      const jumpY = wave * 10 * s;
      const spread = 8 * s + wave * 30 * s;
      const armAng = (-75 + wave * 150) * (Math.PI / 180);
      const hipY = floorY - 62 * s - jumpY;
      const shY = floorY - 108 * s - jumpY;
      // Legs
      limb(ctx, cx - 8 * s, hipY, cx - spread * 0.6, hipY + 28 * s, 13 * s, C_SHORTS);
      limb(ctx, cx + 8 * s, hipY, cx + spread * 0.6, hipY + 28 * s, 13 * s, C_SHORTS);
      limb(ctx, cx - spread * 0.6, hipY + 28 * s, cx - spread, floorY - 8 * s - jumpY, 10.5 * s, C_SKIN);
      limb(ctx, cx + spread * 0.6, hipY + 28 * s, cx + spread, floorY - 8 * s - jumpY, 10.5 * s, C_SKIN);
      // Torso
      ctx.fillStyle = C_TANK;
      ctx.beginPath();
      ctx.roundRect(cx - 14 * s, shY - 4 * s, 28 * s, 48 * s, 9 * s);
      ctx.fill();
      ctx.fillStyle = C_SHORTS;
      ctx.beginPath();
      ctx.roundRect(cx - 14 * s, hipY - 8 * s, 28 * s, 20 * s, 6 * s);
      ctx.fill();
      // Arms
      const armL = 44 * s;
      limb(ctx, cx - 14 * s, shY + 4 * s, cx - 14 * s - Math.cos(armAng) * armL, shY + 4 * s - Math.sin(armAng) * armL, 9.5 * s, C_SKIN);
      limb(ctx, cx + 14 * s, shY + 4 * s, cx + 14 * s + Math.cos(armAng) * armL, shY + 4 * s - Math.sin(armAng) * armL, 9.5 * s, C_SKIN);
      cartoonHead(ctx, cx, shY - 18 * s, 12.5 * s, true);
      break;
    }

    case 'high_knees': {
      phase = 'DRIVE PHASE';
      cue = lang === 'id' ? 'Angkat lutut bergantian setinggi pinggul' : 'Drive alternating knees up to hip height';
      const liftA = Math.max(0, alt);
      const liftB = Math.max(0, -alt);
      const hipY = floorY - 64 * s;
      const shY = floorY - 112 * s;
      // Back leg
      limb(ctx, cx, hipY, cx + liftB * 30 * s, hipY + 24 * s - liftB * 24 * s, 13 * s, C_SHORTS_BACK);
      limb(ctx, cx + liftB * 30 * s, hipY + 24 * s - liftB * 24 * s, cx + liftB * 22 * s, floorY - 8 * s - liftB * 28 * s, 10 * s, C_SKIN_BACK);
      // Torso
      limb(ctx, cx, shY, cx, hipY, 21 * s, C_TANK);
      // Front leg
      limb(ctx, cx, hipY, cx + liftA * 32 * s, hipY + 24 * s - liftA * 24 * s, 14 * s, C_SHORTS);
      limb(ctx, cx + liftA * 32 * s, hipY + 24 * s - liftA * 24 * s, cx + liftA * 24 * s, floorY - 8 * s - liftA * 28 * s, 11 * s, C_SKIN);
      // Arms pumping
      limb(ctx, cx, shY + 4 * s, cx + alt * 22 * s, shY + 28 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, cx + 2 * s, shY - 18 * s, 12.5 * s, true);
      break;
    }

    case 'arm_circles': {
      phase = 'CONTROLLED RAISE';
      cue = lang === 'id' ? 'Putar kedua lengan lurus memutar perlahan' : 'Make smooth controlled circles with straight arms';
      const hipY = floorY - 62 * s;
      const shY = floorY - 110 * s;
      const oy = Math.sin(t * Math.PI * 2) * 14 * s;
      const ox = Math.cos(t * Math.PI * 2) * 6 * s;
      limb(ctx, cx - 9 * s, hipY, cx - 10 * s, floorY - 8 * s, 11.5 * s, C_SKIN);
      limb(ctx, cx + 9 * s, hipY, cx + 10 * s, floorY - 8 * s, 11.5 * s, C_SKIN);
      limb(ctx, cx - 9 * s, hipY, cx - 9 * s, hipY + 26 * s, 14 * s, C_SHORTS);
      limb(ctx, cx + 9 * s, hipY, cx + 9 * s, hipY + 26 * s, 14 * s, C_SHORTS);
      ctx.fillStyle = C_TANK;
      ctx.beginPath();
      ctx.roundRect(cx - 14 * s, shY - 4 * s, 28 * s, 48 * s, 9 * s);
      ctx.fill();
      limb(ctx, cx - 14 * s, shY + 4 * s, cx - 64 * s + ox, shY + 4 * s + oy, 9.5 * s, C_SKIN);
      limb(ctx, cx + 14 * s, shY + 4 * s, cx + 64 * s - ox, shY + 4 * s - oy, 9.5 * s, C_SKIN);
      cartoonHead(ctx, cx, shY - 18 * s, 12.5 * s, true);
      break;
    }

    case 'russian_twist': {
      phase = 'CORE CONTROL';
      cue = lang === 'id' ? 'Putar dada kiri-kanan dengan perut terkunci' : 'Rotate ribcage cleanly side to side with braced core';
      const twist = alt * 26 * s;
      const hipX = cx - 4 * s;
      const hipY = floorY - 14 * s;
      const shX = hipX - 24 * s;
      const shY = floorY - 58 * s;
      const knX = hipX + 34 * s;
      const knY = floorY - 38 * s;
      limb(ctx, knX, knY, knX + 26 * s, floorY - 14 * s, 11.5 * s, C_SKIN);
      limb(ctx, hipX, hipY, knX, knY, 15 * s, C_SHORTS);
      limb(ctx, hipX, hipY, shX, shY, 21 * s, C_TANK);
      limb(ctx, shX + 4 * s, shY + 6 * s, cx + 16 * s + twist, floorY - 34 * s, 10 * s, C_SKIN);
      dumbbell(ctx, cx + 18 * s + twist, floorY - 34 * s, 0.3, s * 0.9);
      cartoonHead(ctx, shX - 6 * s, shY - 16 * s, 12 * s, true);
      break;
    }

    case 'bicycle_crunch': {
      phase = 'DRIVE PHASE';
      cue = lang === 'id' ? 'Dekatkan siku ke lutut berlawanan bergantian' : 'Rotate opposite elbow toward opposite knee';
      const hipX = cx - 4 * s;
      const y = floorY - 12 * s;
      const shX = hipX - 38 * s;
      const shY = y - 18 * s - Math.abs(alt) * 10 * s;
      const k1 = Math.max(0, alt);
      const k2 = Math.max(0, -alt);
      // Back leg
      limb(ctx, hipX, y, hipX + 52 * s - k2 * 30 * s, y - 14 * s - k2 * 22 * s, 12 * s, C_SKIN_BACK);
      // Front leg
      limb(ctx, hipX, y, hipX + 30 * s - k1 * 18 * s, y - 24 * s - k1 * 16 * s, 14 * s, C_SHORTS);
      limb(ctx, hipX + 30 * s - k1 * 18 * s, y - 24 * s - k1 * 16 * s, hipX + 62 * s - k1 * 38 * s, y - 16 * s, 11 * s, C_SKIN);
      limb(ctx, shX, shY, hipX, y, 20 * s, C_TANK);
      limb(ctx, shX + 4 * s, shY, shX + 18 * s + k1 * 14 * s, shY - 14 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX - 10 * s, shY - 12 * s, 12 * s, true);
      break;
    }

    case 'v_up': {
      phase = wave > 0.65 ? 'FULL TOP HIT' : 'START';
      cue = lang === 'id' ? 'Angkat torso dan kaki lurus bertemu membentuk huruf V' : 'Raise straight legs and torso together into a V';
      const fold = wave * 58 * (Math.PI / 180);
      const hipX = cx;
      const y = floorY - 12 * s;
      const shX = hipX - Math.cos(fold) * 48 * s;
      const shY = y - Math.sin(fold) * 48 * s;
      const ftX = hipX + Math.cos(fold) * 68 * s;
      const ftY = y - Math.sin(fold) * 68 * s;
      limb(ctx, hipX, y, hipX + Math.cos(fold) * 32 * s, y - Math.sin(fold) * 32 * s, 15 * s, C_SHORTS);
      limb(ctx, hipX + Math.cos(fold) * 32 * s, y - Math.sin(fold) * 32 * s, ftX, ftY, 11.5 * s, C_SKIN);
      limb(ctx, hipX, y, shX, shY, 20 * s, C_TANK);
      limb(ctx, shX, shY, shX + (ftX - shX) * (0.35 + wave * 0.45), shY - 6 * s - wave * 12 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX - Math.cos(fold) * 16 * s, shY - Math.sin(fold) * 16 * s - 4 * s, 12 * s, true);
      break;
    }

    case 'chair_dip': {
      phase = wave > 0.65 ? 'FULL DEPTH HIT' : 'PRESS TO LOCKOUT';
      cue = lang === 'id' ? 'Tekuk siku lurus ke belakang 90° lalu dorong naik' : 'Lower elbows straight back to 90° then press up';
      // Sturdy home chair silhouette
      const chX = cx - 54 * s;
      const seatY = floorY - 46 * s;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(chX - 24 * s, seatY, 44 * s, 8 * s);
      ctx.fillRect(chX - 24 * s, seatY - 38 * s, 8 * s, 84 * s);
      ctx.fillRect(chX + 12 * s, seatY, 7 * s, 46 * s);

      const drop = wave * 24 * s;
      const hipX = chX + 36 * s;
      const hipY = seatY + 4 * s + drop;
      const shX = hipX - 4 * s;
      const shY = hipY - 40 * s;
      const elbX = chX + 14 * s - wave * 10 * s;
      const elbY = seatY - 18 * s + drop * 0.6;
      const knX = hipX + 38 * s;
      const knY = seatY + 14 * s;
      limb(ctx, knX, knY, knX + 14 * s, floorY - 8 * s, 11.5 * s, C_SKIN);
      shoe(ctx, knX + 14 * s, floorY - 8 * s, s, 1);
      limb(ctx, hipX, hipY, knX, knY, 15 * s, C_SHORTS);
      limb(ctx, shX, shY, hipX, hipY, 20 * s, C_TANK);
      limb(ctx, shX, shY + 4 * s, elbX, elbY, 10 * s, C_SKIN);
      limb(ctx, elbX, elbY, chX + 16 * s, seatY, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX + 2 * s, shY - 16 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, hipX + 4 * s, seatY - 26 * s, hipX + 10 * s, seatY - 8 * s, hipX + 4 * s, seatY + 12 * s, s * 0.8);
      break;
    }

    case 'wrist_curl': {
      phase = wave > 0.65 ? 'FULL CONTRACTION' : 'CONTROLLED LOWER';
      cue = lang === 'id' ? 'Sandarkan lengan bawah di paha — gerak pergelangan penuh' : 'Rest forearms on thighs — full wrist range';
      // Chair seat
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 56 * s, floorY - 46 * s, 46 * s, 8 * s);
      ctx.fillRect(cx - 52 * s, floorY - 46 * s, 7 * s, 46 * s);
      ctx.fillRect(cx - 18 * s, floorY - 46 * s, 7 * s, 46 * s);

      const hipX = cx - 26 * s;
      const hipY = floorY - 52 * s;
      const shX = cx - 10 * s;
      const shY = floorY - 98 * s;
      const knX = cx + 22 * s;
      const knY = floorY - 50 * s;
      const wrX = knX + 12 * s;
      const wrY = knY - 6 * s;
      const curlY = wrY + 12 * s - wave * 24 * s;
      limb(ctx, knX, knY, knX + 2 * s, floorY - 8 * s, 12 * s, C_SKIN);
      shoe(ctx, knX + 2 * s, floorY - 8 * s, s, 1);
      limb(ctx, hipX, hipY, knX, knY, 16 * s, C_SHORTS);
      limb(ctx, hipX, hipY, shX, shY, 21 * s, C_TANK);
      limb(ctx, shX + 4 * s, shY + 6 * s, cx - 2 * s, knY - 8 * s, 10 * s, C_SKIN);
      limb(ctx, cx - 2 * s, knY - 8 * s, wrX, wrY, 9.5 * s, C_SKIN);
      limb(ctx, wrX, wrY, wrX + 12 * s, curlY, 8 * s, C_SKIN);
      dumbbell(ctx, wrX + 14 * s, curlY, 0, s * 0.95);
      cartoonHead(ctx, shX + 6 * s, shY - 17 * s, 12 * s, true);
      if (!compact) curvedArrow(ctx, wrX + 28 * s, wrY + 16 * s, wrX + 36 * s, wrY, wrX + 28 * s, wrY - 18 * s, s * 0.8);
      break;
    }

    case 'calf_raise': {
      phase = wave > 0.65 ? 'FULL TOP HIT' : 'START';
      cue = lang === 'id' ? 'Jinjit setinggi mungkin — jeda 1 detik di atas' : 'Rise high onto tiptoes — pause 1s at peak';
      const rise = wave * 14 * s;
      const hipY = floorY - 66 * s - rise;
      const shY = floorY - 114 * s - rise;
      limb(ctx, cx, hipY, cx, hipY + 26 * s, 15 * s, C_SHORTS);
      limb(ctx, cx, hipY + 26 * s, cx, floorY - 8 * s - rise, 11.5 * s, C_SKIN);
      shoe(ctx, cx + 2 * s, floorY - 7 * s - rise * 0.35, s, 1);
      limb(ctx, cx, shY, cx, hipY, 21 * s, C_TANK);
      limb(ctx, cx, shY + 6 * s, cx + 2 * s, hipY + 12 * s, 10 * s, C_SKIN);
      dumbbell(ctx, cx + 2 * s, hipY + 16 * s, 0, s);
      cartoonHead(ctx, cx + 2 * s, shY - 18 * s, 12.5 * s, true);
      if (!compact) curvedArrow(ctx, cx + 32 * s, floorY - 14 * s, cx + 38 * s, floorY - 30 * s, cx + 32 * s, floorY - 46 * s, s * 0.8);
      break;
    }

    case 'bulgarian_split': {
      phase = wave > 0.65 ? 'FULL DEPTH HIT' : 'DRIVE TO LOCKOUT';
      cue = lang === 'id' ? 'Kaki belakang di kursi — turun dalam dengan dada tegak' : 'Rear foot on chair — sink deep with tall chest';
      const chX = cx - 58 * s;
      const seatY = floorY - 42 * s;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(chX - 18 * s, seatY, 34 * s, 7 * s);
      ctx.fillRect(chX - 16 * s, seatY, 6 * s, 42 * s);
      ctx.fillRect(chX + 8 * s, seatY, 6 * s, 42 * s);

      const drop = wave * 28 * s;
      const hipX = cx - 2 * s;
      const hipY = floorY - 66 * s + drop;
      const shX = hipX + 6 * s;
      const shY = hipY - 46 * s;
      const frKnX = hipX + 34 * s;
      const frKnY = floorY - 42 * s + drop * 0.25;
      const bkKnX = hipX - 24 * s;
      const bkKnY = floorY - 38 * s + drop * 0.85;
      // Back leg resting on chair
      limb(ctx, hipX, hipY, bkKnX, bkKnY, 13 * s, C_SHORTS_BACK);
      limb(ctx, bkKnX, bkKnY, chX + 10 * s, seatY - 3 * s, 10.5 * s, C_SKIN_BACK);
      // Front leg
      limb(ctx, frKnX, frKnY, frKnX + 4 * s, floorY - 8 * s, 12 * s, C_SKIN);
      shoe(ctx, frKnX + 4 * s, floorY - 8 * s, s, 1);
      limb(ctx, hipX, hipY, frKnX, frKnY, 15 * s, C_SHORTS);
      limb(ctx, shX, shY, hipX, hipY, 20 * s, C_TANK);
      limb(ctx, shX, shY + 6 * s, shX - 2 * s, hipY + 12 * s, 9.5 * s, C_SKIN);
      dumbbell(ctx, shX - 2 * s, hipY + 16 * s, 0, s * 0.95);
      cartoonHead(ctx, shX + 2 * s, shY - 17 * s, 12 * s, true);
      break;
    }

    case 'quad_stretch': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Tarik tumit lembut ke arah bokong — lutut rapat' : 'Pull heel gently toward glute — knees together';
      const hipY = floorY - 64 * s;
      const shY = floorY - 112 * s;
      limb(ctx, cx, hipY, cx, hipY + 26 * s, 14 * s, C_SHORTS);
      limb(ctx, cx, hipY + 26 * s, cx, floorY - 8 * s, 11.5 * s, C_SKIN);
      shoe(ctx, cx, floorY - 8 * s, s, 1);
      // Bent stretching leg held by hand
      const pull = wave * 4 * s;
      limb(ctx, cx - 2 * s, hipY, cx - 4 * s, hipY + 26 * s, 13.5 * s, C_SHORTS_BACK);
      limb(ctx, cx - 4 * s, hipY + 26 * s, cx - 24 * s + pull, hipY + 6 * s, 10.5 * s, C_SKIN);
      limb(ctx, cx, shY, cx, hipY, 20 * s, C_TANK);
      limb(ctx, cx - 2 * s, shY + 6 * s, cx - 22 * s + pull, hipY + 6 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, cx + 2 * s, shY - 18 * s, 12.5 * s, true);
      break;
    }

    case 'hamstring_stretch': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Duduk kaki lurus — raih perlahan ke arah ujung kaki' : 'Sit tall with straight legs — hinge gently toward toes';
      const reach = wave * 12 * s;
      const hipX = cx - 28 * s;
      const y = floorY - 12 * s;
      const shX = hipX + 22 * s + reach;
      const shY = y - 38 * s + reach * 0.45;
      limb(ctx, hipX, y, hipX + 36 * s, y, 15 * s, C_SHORTS);
      limb(ctx, hipX + 36 * s, y, hipX + 76 * s, y, 11.5 * s, C_SKIN);
      shoe(ctx, hipX + 76 * s, y - 3 * s, s, 1);
      limb(ctx, hipX, y, shX, shY, 20 * s, C_TANK);
      limb(ctx, shX, shY, hipX + 64 * s + reach * 0.5, y - 6 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX + 14 * s, shY - 10 * s, 12 * s, true);
      break;
    }

    case 'spine_twist': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Bahu menempel matras — jatuhkan lutut lembut ke samping' : 'Keep shoulders flat — drop knees gently to the side';
      const shX = cx - 42 * s;
      const hipX = cx + 6 * s;
      const y = floorY - 12 * s;
      const sway = wave * 10 * s;
      limb(ctx, shX, y, hipX, y, 20 * s, C_TANK);
      limb(ctx, hipX, y, hipX + 32 * s, y - 22 * s + sway, 15 * s, C_SHORTS);
      limb(ctx, hipX + 32 * s, y - 22 * s + sway, hipX + 54 * s, y - 4 * s, 11.5 * s, C_SKIN);
      limb(ctx, shX + 6 * s, y - 4 * s, shX - 10 * s, y - 30 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, shX - 20 * s, y - 2 * s, 12 * s, true);
      break;
    }

    case 'chest_stretch': {
      phase = 'HOLD STEADY';
      cue = lang === 'id' ? 'Tarik bahu ke belakang dan buka dada lebar sambil bernapas' : 'Draw shoulders back and open chest wide while breathing';
      const open = wave * 12 * s;
      const hipY = floorY - 64 * s;
      const shY = floorY - 112 * s;
      limb(ctx, cx - 8 * s, hipY, cx - 8 * s, floorY - 8 * s, 11.5 * s, C_SKIN);
      limb(ctx, cx + 8 * s, hipY, cx + 8 * s, floorY - 8 * s, 11.5 * s, C_SKIN);
      limb(ctx, cx - 8 * s, hipY, cx - 8 * s, hipY + 26 * s, 14 * s, C_SHORTS);
      limb(ctx, cx + 8 * s, hipY, cx + 8 * s, hipY + 26 * s, 14 * s, C_SHORTS);
      ctx.fillStyle = C_TANK;
      ctx.beginPath();
      ctx.roundRect(cx - 14 * s, shY - 4 * s, 28 * s, 48 * s, 9 * s);
      ctx.fill();
      limb(ctx, cx - 14 * s, shY + 4 * s, cx - 44 * s - open, shY + 10 * s, 9.5 * s, C_SKIN);
      limb(ctx, cx + 14 * s, shY + 4 * s, cx + 44 * s + open, shY + 10 * s, 9.5 * s, C_SKIN);
      cartoonHead(ctx, cx, shY - 18 * s, 12.5 * s, true);
      break;
    }
  }

  return { phase, cue };
}

/**
 * Unified Exercise Visual Renderer:
 * - Draws real Nano Banana 3 sprite sheets (including Cobra Stretch + 12 core dumbbell/bodyweight sprites)
 * - Draws exact 2D Cartoon rigged animations for every stretch, hold, cardio, and accessory exercise
 * Never shows a mismatched exercise image!
 */
export function renderExerciseVisual(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  exerciseName: string,
  fallbackCamId: CameraExerciseId,
  cycleT: number,
  compact = false,
): void {
  const visId = resolveMovementVisualId(exerciseName, fallbackCamId);

  if (visId === 'cobra_stretch') {
    const img = getExtraSprite('cobra_stretch');
    const t = ((cycleT % 1) + 1) % 1;
    const fIdx = t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    if (img) {
      const col = fIdx % 2;
      const row = Math.floor(fIdx / 2);
      const cw = img.naturalWidth / 2;
      const ch = img.naturalHeight / 2;
      ctx.drawImage(img, col * cw + 4, row * ch + 4, cw - 8, ch - 8, 0, 0, width, height);
    }
    if (!compact) {
      const lang = getLang();
      const label = translatePhase('HOLD STEADY');
      ctx.save();
      ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(0, 102, 255, 0.92)';
      ctx.beginPath();
      ctx.roundRect(10, 10, tw + 18, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 19, 25);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(0, height - 28, width, 28);
      ctx.fillStyle = '#111827';
      ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(
        lang === 'id'
          ? 'Dorong dada perlahan ke atas — pinggul tetap menempel matras'
          : 'Press chest gently upward — keep hips relaxed on mat',
        12,
        height - 10,
      );
      ctx.restore();
    }
    return;
  }

  if (isSpriteVisual(visId)) {
    renderDemoCanvas(
      ctx,
      width,
      height,
      visId as CameraExerciseId,
      cycleT,
      {
        bg: '#eceff3',
        floor: '#82dafc',
        bone: '#111827',
        accent: '#0066ff',
        muted: '#8c95a2',
        text: '#111827',
        guide: '#0066ff',
      },
      compact,
    );
    return;
  }

  const { phase, cue } = renderCartoonPose(ctx, width, height, visId, cycleT, compact);
  if (!compact) {
    const label = translatePhase(phase);
    ctx.save();
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(0, 102, 255, 0.92)';
    ctx.beginPath();
    ctx.roundRect(10, 10, tw + 18, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 19, 25);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(0, height - 28, width, 28);
    ctx.fillStyle = '#111827';
    ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(cue, 12, height - 10);
    ctx.restore();
  }
}

function escAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Generates exact thumbnail markup for any exercise:
 * - Real Nano Banana 3 sprite div for sprite-backed movements (including Cobra Stretch)
 * - Crisp 2D cartoon canvas thumbnail for the 24 Leap-Fitness-style cartoon movements
 */
export function renderExerciseThumbHtml(
  exerciseName: string,
  fallbackCamId: CameraExerciseId,
  extraStyle = '',
): string {
  const visId = resolveMovementVisualId(exerciseName, fallbackCamId);
  if (isSpriteVisual(visId)) {
    const style = `background-image:url('./sprites/${visId}.jpg')${extraStyle ? `;${extraStyle}` : ''}`;
    return `<div class="hw-ex-sprite-thumb" style="${style}"></div>`;
  }
  return `<canvas class="hw-ex-cartoon-thumb" data-cv-name="${escAttr(exerciseName)}" data-cv-cam="${fallbackCamId}" width="156" height="108"${extraStyle ? ` style="${extraStyle}"` : ''}></canvas>`;
}

/**
 * Paints all 2D cartoon thumbnail canvases inside a container with their exact exercise pose.
 */
export function paintCartoonThumbnails(root: ParentNode): void {
  const canvases = root.querySelectorAll<HTMLCanvasElement>('canvas.hw-ex-cartoon-thumb');
  for (const cv of canvases) {
    const ctx2d = cv.getContext('2d');
    if (!ctx2d) continue;
    const name = cv.dataset['cvName'] ?? '';
    const cam = (cv.dataset['cvCam'] ?? 'core_hold') as CameraExerciseId;
    renderExerciseVisual(ctx2d, cv.width, cv.height, name, cam, 0.52, true);
  }
}

