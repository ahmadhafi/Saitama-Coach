import { resolveAppBaseUrl } from '../../utils/baseUrl';
import type { CameraExerciseId } from '../types';
import { getLang, translatePhase } from '../../i18n/translations';
import { demoPoseAt } from './formDemoAnimator';

/**
 * Every single visual ID corresponds 1-to-1 with a real photorealistic
 * Nano Banana 3 studio 2x2 keyframe sprite sheet in public/sprites/<id>.jpg.
 * Zero stickmen and zero flat 2D cartoons anywhere in the app.
 */
export type SpriteVisualId =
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
  | 'lateral_raise'
  | 'plank_hold'
  | 'cobra_stretch'
  | 'child_pose'
  | 'glute_bridge'
  | 'leg_raise'
  | 'russian_twist'
  | 'jumping_jacks'
  | 'high_knees'
  | 'mountain_climber'
  | 'burpee'
  | 'skater_hop'
  | 'butt_kicks'
  | 'side_lying_stretch'
  | 'side_plank'
  | 'superman'
  | 'quad_stretch'
  | 'hamstring_stretch'
  | 'wrist_curl'
  | 'chair_dip'
  | 'calf_raise'
  | 'wall_sit'
  | 'bicycle_crunch'
  | 'chest_stretch'
  | 'bulgarian_split';

export type MovementVisualId = SpriteVisualId;

export const ALL_SPRITE_VISUAL_IDS: ReadonlyArray<SpriteVisualId> = [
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
  'plank_hold',
  'cobra_stretch',
  'child_pose',
  'glute_bridge',
  'leg_raise',
  'russian_twist',
  'jumping_jacks',
  'high_knees',
  'mountain_climber',
  'burpee',
  'skater_hop',
  'butt_kicks',
  'side_lying_stretch',
  'side_plank',
  'superman',
  'quad_stretch',
  'hamstring_stretch',
  'wrist_curl',
  'chair_dip',
  'calf_raise',
  'wall_sit',
  'bicycle_crunch',
  'chest_stretch',
  'bulgarian_split',
];

const SPRITE_SET = new Set<string>(ALL_SPRITE_VISUAL_IDS);

export function isSpriteVisual(id: MovementVisualId): id is SpriteVisualId {
  return SPRITE_SET.has(id);
}

/**
 * Resolves EVERY exercise name (strength, dumbbell, stretch, mobility, core, and aerobic)
 * to its exact matching photorealistic Nano Banana 3 studio sprite sheet (36 unique sheets).
 */
export function resolveMovementVisualId(
  exerciseName: string,
  fallbackCamId?: CameraExerciseId,
): SpriteVisualId {
  const n = exerciseName.toLowerCase();

  // Exact stretches & mobility (each with its own dedicated Nano Banana 3 studio sprite!)
  if (n.includes('side-lying') || n.includes('side lying') || n.includes('lumbar') || n.includes('spine twist')) {
    return 'side_lying_stretch';
  }
  if (n.includes('cobra')) return 'cobra_stretch';
  if (n.includes('child') || n.includes('cat-cow') || n.includes('cat cow')) return 'child_pose';
  if (n.includes('hamstring stretch')) return 'hamstring_stretch';
  if (n.includes('quad stretch')) return 'quad_stretch';
  if (n.includes('chest opener') || n.includes('chest stretch') || n.includes('doorway')) {
    return 'chest_stretch';
  }
  if (n.includes('tricep') && n.includes('stretch')) return 'tricep_ext';

  // Exact aerobic & cardio movements
  if (n.includes('burpee') || n.includes('squat thrust')) return 'burpee';
  if (n.includes('skater') || n.includes('step-touch') || n.includes('step touch') || n.includes('side hop') || n.includes('shuffle')) {
    return 'skater_hop';
  }
  if (n.includes('butt kick') || n.includes('heel kick') || n.includes('jog')) return 'butt_kicks';
  if (n.includes('jumping jack') || n.includes('step jack') || n.includes('star jump')) return 'jumping_jacks';
  if (n.includes('high knee') || n.includes('march') || n.includes('knee-to-elbow') || n.includes('knee to elbow')) {
    return 'high_knees';
  }
  if (n.includes('mountain climber')) return 'mountain_climber';

  // Exact core, glutes & specialized home exercises
  if (n.includes('side plank') || n.includes('side bridge')) return 'side_plank';
  if (n.includes('superman') || n.includes('swimmer')) return 'superman';
  if (n.includes('bicycle') || n.includes('crossover crunch')) return 'bicycle_crunch';
  if (n.includes('glute bridge') || n.includes('hip thrust')) return 'glute_bridge';
  if (n.includes('russian twist')) return 'russian_twist';
  if (n.includes('leg raise') || n.includes('flutter') || n.includes('scissor')) return 'leg_raise';
  if (n.includes('plank') || n.includes('push-up hold') || n.includes('push up hold')) return 'plank_hold';

  // Exact specialized dumbbell & bodyweight strength movements
  if (n.includes('chair') && n.includes('dip')) return 'chair_dip';
  if (n.includes('wrist curl') || n.includes('wrist') && n.includes('curl')) return 'wrist_curl';
  if (n.includes('calf')) return 'calf_raise';
  if (n.includes('wall sit')) return 'wall_sit';
  if (n.includes('bulgarian') || n.includes('split squat')) return 'bulgarian_split';

  // Core dumbbell & bodyweight strength movements
  if (n.includes('goblet') || n.includes('sumo') || n.includes('clean & press') || n.includes('squat & overhead')) {
    return 'goblet_squat';
  }
  if (n.includes('lunge')) return 'reverse_lunge';
  if (n.includes('squat')) return 'squat';
  if (n.includes('rdl') || n.includes('deadlift')) return 'rdl';
  if (n.includes('floor press') || n.includes('squeeze press') || n.includes('floor fly') || n.includes('skullcrusher') || n.includes('pullover')) {
    return 'floor_press';
  }
  if (n.includes('push-up') || n.includes('pushup') || n.includes('push up')) return 'pushup';
  if (n.includes('overhead press') || n.includes('arnold') || n.includes('curl to press')) return 'overhead_press';
  if (n.includes('row') || n.includes('reverse fly') || n.includes('shrug')) return 'row';
  if (n.includes('tricep') || n.includes('kickback') || n.includes('dip')) return 'tricep_ext';
  if (n.includes('curl') || n.includes('zottman') || n.includes('farmer') || n.includes('pinch')) return 'curl';
  if (n.includes('lateral') || n.includes('front raise')) return 'lateral_raise';
  if (n.includes('sit-up') || n.includes('situp') || n.includes('crunch') || n.includes('heel touch') || n.includes('v-up') || n.includes('v up')) {
    return 'situp';
  }

  if (fallbackCamId === 'core_hold') return 'plank_hold';
  if (fallbackCamId && SPRITE_SET.has(fallbackCamId)) {
    return fallbackCamId as SpriteVisualId;
  }
  return 'plank_hold';
}

export function getVisualSpriteUrl(visId: SpriteVisualId): string {
  if (typeof window === 'undefined') return `./sprites/${visId}.jpg`;
  return `${resolveAppBaseUrl()}sprites/${visId}.jpg`;
}

const spriteCache = new Map<SpriteVisualId, HTMLImageElement>();

function getVisualSpriteImage(visId: SpriteVisualId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = spriteCache.get(visId);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = getVisualSpriteUrl(visId);
    spriteCache.set(visId, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

interface VisualCueMeta {
  phases: [string, string, string, string];
  cueId: string;
  cueEn: string;
}

const VISUAL_CUES: Partial<Record<SpriteVisualId, VisualCueMeta>> = {
  plank_hold: {
    phases: ['START POSITION', 'HOLD STEADY', 'CORE CONTROL', 'HOLD STEADY'],
    cueId: 'Kencangkan perut & bokong — jaga tubuh satu garis lurus',
    cueEn: 'Brace core & glutes — hold one rigid straight line',
  },
  cobra_stretch: {
    phases: ['START POSITION', 'CONTROLLED RAISE', 'HOLD STEADY', 'CONTROLLED RETURN'],
    cueId: 'Dorong dada perlahan ke atas — pinggul tetap rileks di matras',
    cueEn: 'Press chest gently upward — keep hips relaxed on mat',
  },
  child_pose: {
    phases: ['START POSITION', 'CONTROLLED LOWER', 'HOLD STEADY', 'CONTROLLED RETURN'],
    cueId: 'Duduk perlahan ke tumit — panjangkan lengan & tarik napas dalam',
    cueEn: 'Sit hips back to heels — reach arms long and breathe deeply',
  },
  side_lying_stretch: {
    phases: ['START POSITION', 'CONTROLLED RAISE', 'HOLD STEADY', 'CONTROLLED RETURN'],
    cueId: 'Buka lengan atas perlahan ke belakang — jaga lutut tetap rapat di matras',
    cueEn: 'Open top arm slowly backward — keep knees stacked on the mat',
  },
  side_plank: {
    phases: ['START POSITION', 'DRIVE PHASE', 'HOLD STEADY', 'CORE CONTROL'],
    cueId: 'Angkat pinggul membentuk garis lurus diagonal — kencangkan perut samping',
    cueEn: 'Lift hips into one straight diagonal line — brace obliques tight',
  },
  superman: {
    phases: ['START POSITION', 'CONTROLLED RAISE', 'FULL TOP HIT', 'CONTROLLED LOWER'],
    cueId: 'Angkat dada, lengan & paha bersamaan — jaga leher tetap netral',
    cueEn: 'Lift chest, arms & thighs together — keep neck neutral looking down',
  },
  quad_stretch: {
    phases: ['START POSITION', 'CONTROLLED RAISE', 'HOLD STEADY', 'CONTROLLED RETURN'],
    cueId: 'Tarik tumit lembut ke arah bokong — rapatkan lutut & tegakkan dada',
    cueEn: 'Pull heel gently toward glute — keep knees together and chest tall',
  },
  hamstring_stretch: {
    phases: ['START POSITION', 'CONTROLLED LOWER', 'HOLD STEADY', 'CONTROLLED RETURN'],
    cueId: 'Condongkan tubuh ke depan dari pinggul dengan punggung tetap panjang',
    cueEn: 'Hinge gently forward from hips with a long spine toward ankles',
  },
  wrist_curl: {
    phases: ['START POSITION', 'DRIVE PHASE', 'FULL CONTRACTION', 'CONTROLLED LOWER'],
    cueId: 'Tumpu lengan bawah rapat di paha — gerakkan hanya pergelangan tangan',
    cueEn: 'Rest forearms flat on thighs — curl strictly through wrists only',
  },
  chair_dip: {
    phases: ['START POSITION', 'CONTROLLED LOWER', 'FULL DEPTH HIT', 'PRESS TO LOCKOUT'],
    cueId: 'Tekuk siku lurus ke belakang hingga 90° — jaga punggung dekat kursi',
    cueEn: 'Bend elbows straight back to 90° — keep torso close to the chair',
  },
  calf_raise: {
    phases: ['START POSITION', 'DRIVE PHASE', 'FULL CONTRACTION', 'CONTROLLED LOWER'],
    cueId: 'Jinjit setinggi mungkin, tahan 1 detik di puncak, lalu turun perlahan',
    cueEn: 'Rise high onto tiptoes, pause 1s at peak squeeze, lower slowly',
  },
  wall_sit: {
    phases: ['START POSITION', 'CONTROLLED LOWER', 'HOLD STEADY', 'DRIVE TO LOCKOUT'],
    cueId: 'Tempel punggung rata di dinding — tekuk lutut 90° sejajar lantai',
    cueEn: 'Press back flat against wall — hold thighs parallel at 90 degrees',
  },
  bicycle_crunch: {
    phases: ['START POSITION', 'CORE CONTROL', 'START POSITION', 'CORE CONTROL'],
    cueId: 'Putar siku ke lutut berlawanan sambil meluruskan kaki satunya rendah',
    cueEn: 'Twist opposite elbow to knee while extending the other leg low',
  },
  chest_stretch: {
    phases: ['START POSITION', 'CONTROLLED RAISE', 'HOLD STEADY', 'CONTROLLED RETURN'],
    cueId: 'Tautkan tangan di belakang punggung — buka dada lebar & tarik napas dalam',
    cueEn: 'Clasp hands behind back — open chest wide and squeeze shoulder blades',
  },
  bulgarian_split: {
    phases: ['START POSITION', 'CONTROLLED LOWER', 'FULL DEPTH HIT', 'DRIVE TO LOCKOUT'],
    cueId: 'Turunkan pinggul lurus ke bawah hingga paha depan sejajar lantai',
    cueEn: 'Lower hips straight down until front thigh is parallel to floor',
  },
  glute_bridge: {
    phases: ['START POSITION', 'DRIVE PHASE', 'FULL TOP HIT', 'CONTROLLED RETURN'],
    cueId: 'Dorong lewat tumit — kencangkan bokong 2 detik di puncak',
    cueEn: 'Drive through heels — squeeze glutes hard for 2s at top',
  },
  leg_raise: {
    phases: ['START POSITION', 'CONTROLLED RAISE', 'FULL TOP HIT', 'CONTROLLED LOWER'],
    cueId: 'Angkat kedua kaki lurus ke 90° — punggung bawah tetap menempel matras',
    cueEn: 'Lift straight legs to 90° — keep lower back pressed flat',
  },
  russian_twist: {
    phases: ['START POSITION', 'CORE CONTROL', 'START POSITION', 'CORE CONTROL'],
    cueId: 'Putar dada kanan & kiri perlahan — jaga perut tetap kencang',
    cueEn: 'Rotate ribcage smoothly side to side — keep chest tall',
  },
  jumping_jacks: {
    phases: ['START', 'DRIVE PHASE', 'FULL TOP HIT', 'CONTROLLED RETURN'],
    cueId: 'Mendarat lembut di ujung kaki — tepuk tangan penuh di atas kepala',
    cueEn: 'Land softly on balls of feet — reach arms fully overhead',
  },
  high_knees: {
    phases: ['START', 'DRIVE PHASE', 'FULL DRIVE', 'DRIVE PHASE'],
    cueId: 'Angkat lutut setinggi pinggul bergantian — ayunkan lengan aktif',
    cueEn: 'Drive knees briskly to hip height — pump opposite arms',
  },
  mountain_climber: {
    phases: ['START', 'DRIVE PHASE', 'FULL DRIVE', 'DRIVE PHASE'],
    cueId: 'Tarik lutut cepat ke arah dada — pinggul tetap sejajar rata',
    cueEn: 'Drive knees rapidly toward chest — keep hips flat and steady',
  },
  burpee: {
    phases: ['START', 'CONTROLLED LOWER', 'HOLD STEADY', 'FULL DRIVE'],
    cueId: 'Turun squat rapi, lurus ke plank, lalu dorong berdiri penuh ke atas',
    cueEn: 'Clean squat to rigid plank — explode smoothly upward',
  },
  skater_hop: {
    phases: ['START', 'DRIVE PHASE', 'FULL DRIVE', 'DRIVE PHASE'],
    cueId: 'Lompat menyamping lembut kiri-kanan — jaga keseimbangan pinggul',
    cueEn: 'Bound smoothly side to side — absorb softly on landing leg',
  },
  butt_kicks: {
    phases: ['START', 'DRIVE PHASE', 'FULL DRIVE', 'DRIVE PHASE'],
    cueId: 'Tendang tumit cepat ke arah bokong — badan tetap tegak & ringan',
    cueEn: 'Kick heels briskly toward glutes — stay light and upright',
  },
};

function drawSpriteCell(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cellIdx: number,
  width: number,
  height: number,
  alpha: number,
): void {
  const col = cellIdx % 2;
  const row = Math.floor(cellIdx / 2);
  const cellW = img.naturalWidth / 2;
  const cellH = img.naturalHeight / 2;
  const padX = cellW * 0.02;
  const padY = cellH * 0.02;
  const sx = col * cellW + padX;
  const sy = row * cellH + padY;
  const sw = cellW - padX * 2;
  const sh = cellH - padY * 2;

  const srcAspect = sw / sh;
  const dstAspect = width / height;
  let dx = 0;
  let dy = 0;
  let dw = width;
  let dh = height;

  if (dstAspect > srcAspect) {
    dh = height;
    dw = dh * srcAspect;
    dx = (width - dw) * 0.5;
  } else {
    dw = width;
    dh = dw / srcAspect;
    dy = (height - dh) * 0.5;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
}

/**
 * Unified Photorealistic Exercise Visual Renderer (Pic 2 Studio Style):
 * Smoothly crossfades across all 4 Nano Banana 3 studio keyframe poses with
 * top-left blue phase badge, top-right 4-phase rhythm dots, and bottom cue bar.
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
  const img = getVisualSpriteImage(visId);
  const t = ((cycleT % 1) + 1) % 1;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, width, height);

  let fromIdx = 0;
  let toIdx = 0;
  let blend = 0;

  if (t < 0.15) {
    fromIdx = 0;
    toIdx = 0;
    blend = 0;
  } else if (t < 0.34) {
    fromIdx = 0;
    toIdx = 1;
    blend = (t - 0.15) / 0.19;
  } else if (t < 0.52) {
    fromIdx = 1;
    toIdx = 2;
    blend = (t - 0.34) / 0.18;
  } else if (t < 0.68) {
    fromIdx = 2;
    toIdx = 2;
    blend = 0;
  } else if (t < 0.84) {
    fromIdx = 2;
    toIdx = 3;
    blend = (t - 0.68) / 0.16;
  } else {
    fromIdx = 3;
    toIdx = 0;
    blend = (t - 0.84) / 0.16;
  }

  const smoothBlend = 0.5 - 0.5 * Math.cos(Math.PI * blend);

  if (img) {
    drawSpriteCell(ctx, img, fromIdx, width, height, 1);
    if (toIdx !== fromIdx && smoothBlend > 0.01) {
      drawSpriteCell(ctx, img, toIdx, width, height, smoothBlend);
    }
  } else {
    ctx.fillStyle = '#e5e9f0';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      getLang() === 'id' ? 'Memuat animasi 3D...' : 'Loading 3D guide...',
      width / 2,
      height / 2,
    );
    ctx.textAlign = 'left';
  }

  if (!compact) {
    const activePhaseIdx = blend > 0.5 ? toIdx : fromIdx;
    const customMeta = VISUAL_CUES[visId];
    let phaseLabel: string;
    let cueText: string;

    if (customMeta) {
      phaseLabel = translatePhase(customMeta.phases[activePhaseIdx] ?? 'HOLD STEADY');
      cueText = getLang() === 'id' ? customMeta.cueId : customMeta.cueEn;
    } else {
      const state = demoPoseAt(fallbackCamId, cycleT);
      phaseLabel = translatePhase(state.phaseLabel);
      cueText = state.cueText;
    }

    ctx.save();
    // Top-left crisp blue phase pill (exact Pic 2 style)
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const textW = ctx.measureText(phaseLabel).width;
    ctx.fillStyle = 'rgba(0, 102, 255, 0.92)';
    ctx.beginPath();
    ctx.roundRect(10, 10, textW + 18, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(phaseLabel, 19, 25);

    // Top-right 4-phase rhythm dots (exact Pic 2 style)
    const dotStartX = width - 54;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === activePhaseIdx ? '#0066ff' : 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(dotStartX + i * 12, 21, i === activePhaseIdx ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom subtle frosted bar with form cue (auto-fit so 390px mobile screens never clip mid-word)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(0, height - 30, width, 30);
    ctx.fillStyle = '#111827';
    const maxCaptionW = Math.max(120, width - 24);
    let fontSize = 11.5;
    ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    if (ctx.measureText(cueText).width > maxCaptionW) {
      fontSize = 10.5;
      ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    }
    let fitted = cueText;
    while (fitted.length > 10 && ctx.measureText(fitted).width > maxCaptionW) {
      fitted = `${fitted.slice(0, -2).trimEnd()}…`;
    }
    ctx.fillText(fitted, 12, height - 11);
    ctx.restore();
  }
}

/**
 * Generates photorealistic Nano Banana 3 studio thumbnail markup for every exercise.
 */
export function renderExerciseThumbHtml(
  exerciseName: string,
  fallbackCamId: CameraExerciseId,
  extraStyle = '',
): string {
  const visId = resolveMovementVisualId(exerciseName, fallbackCamId);
  const style = `background-image:url('./sprites/${visId}.jpg')${extraStyle ? `;${extraStyle}` : ''}`;
  return `<div class="hw-ex-sprite-thumb" style="${style}"></div>`;
}

/**
 * Kept as a no-op compatibility export since all thumbnails now use crisp photorealistic sprites.
 */
export function paintCartoonThumbnails(_root: ParentNode): void {
  // All thumbnails are photorealistic Nano Banana 3 sprite sheets.
}
