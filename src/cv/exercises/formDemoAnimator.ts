import { LM } from '../landmarks';
import { resolveAppBaseUrl } from '../poseEngine';
import type { CameraExerciseId, NormalizedLandmark } from '../types';
import { getLang, translatePhase } from '../../i18n/translations';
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
  guideLineY?: number;
  guideLabel?: string;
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

const spriteCache = new Map<CameraExerciseId, HTMLImageElement>();

export function getSpriteUrl(exerciseId: CameraExerciseId): string {
  if (typeof window === 'undefined') return `./sprites/${exerciseId}.jpg`;
  return `${resolveAppBaseUrl()}sprites/${exerciseId}.jpg`;
}

export function getSpriteImage(exerciseId: CameraExerciseId): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = spriteCache.get(exerciseId);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = getSpriteUrl(exerciseId);
    spriteCache.set(exerciseId, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * Biomechanical pose metadata & phase cues for all 14 AI camera exercise families.
 */
export function demoPoseAt(id: CameraExerciseId, cycleT: number): DemoFrameState {
  const t = ((cycleT % 1) + 1) % 1;
  const lang = getLang();
  let progress = 0;
  let phaseLabel = 'START';
  if (t < 0.16) {
    progress = 0;
    phaseLabel = 'START';
  } else if (t < 0.52) {
    const p = (t - 0.16) / 0.36;
    progress = 0.5 - 0.5 * Math.cos(Math.PI * p);
    phaseLabel = id === 'situp' || id === 'overhead_press' || id === 'curl' || id === 'lateral_raise' || id === 'row'
      ? 'DRIVE PHASE'
      : 'CONTROLLED LOWER';
  } else if (t < 0.68) {
    progress = 1;
    phaseLabel = id === 'situp' || id === 'overhead_press' || id === 'curl' || id === 'lateral_raise' || id === 'row'
      ? 'FULL TOP HIT'
      : 'FULL DEPTH HIT';
  } else {
    const p = (t - 0.68) / 0.32;
    progress = 0.5 + 0.5 * Math.cos(Math.PI * p);
    phaseLabel = id === 'situp' || id === 'overhead_press' || id === 'curl' || id === 'lateral_raise' || id === 'row'
      ? 'CONTROLLED RETURN'
      : 'DRIVE TO LOCKOUT';
  }

  const cue = (idText: string, enText: string) => (lang === 'id' ? idText : enText);

  switch (id) {
    case 'squat': {
      const pose = buildSquatPose({ progress, depth: 1.0, torsoLeanDeg: 22 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Pinggul sejajar lutut — tumit menempel rata', 'Hip crease to knee level — heels flat'),
        highlightJoints: [LM.RIGHT_HIP, LM.RIGHT_KNEE],
      };
    }
    case 'goblet_squat': {
      const pose = buildSquatPose({ progress, depth: 1.0, torsoLeanDeg: 16, gobletHold: true });
      return {
        pose,
        phaseLabel,
        cueText: cue('Tahan dumbbell rapat di dada — punggung tegak', 'Keep dumbbell tight at chest — upright torso'),
        highlightJoints: [LM.RIGHT_WRIST, LM.RIGHT_HIP],
      };
    }
    case 'pushup': {
      const pose = buildPushupPose({ progress, depth: 1.0 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Tubuh lurus seperti papan — siku 90° di bawah', 'Rigid straight plank — 90° elbows at bottom'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_ANKLE],
      };
    }
    case 'situp': {
      const pose = buildSitupPose({ progress, topAngleDeg: 78 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Bangun penuh dengan otot perut — kaki tetap rata', 'Full seated top — feet stay planted flat'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_ANKLE],
      };
    }
    case 'reverse_lunge': {
      const pose = buildLungePose({ progress, steppingLeg: 'left', depth: 1.0, torsoLeanDeg: 8 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Kedua lutut ~90° — badan tetap tegak', 'Both knees ~90° — torso tall and stable'),
        highlightJoints: [LM.RIGHT_KNEE, LM.LEFT_KNEE],
      };
    }
    case 'rdl': {
      const pose = buildRdlPose({ progress, depth: 1.0, kneeBendDeg: 18 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Dorong pinggul ke belakang — punggung lurus', 'Hinge hips back — flat neutral spine'),
        highlightJoints: [LM.RIGHT_HIP, LM.RIGHT_WRIST],
      };
    }
    case 'overhead_press': {
      const pose = buildOhpPose({ progress, heightRatio: 1.0 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Dorong lurus di atas kepala — jangan melengkungkan punggung', 'Lock out overhead — brace core, no layback'),
        highlightJoints: [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
    case 'floor_press': {
      const pose = buildPushupPose({ progress, depth: 1.0 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Turunkan 3 detik ke lantai — dorong penuh ke atas', 'Lower 3s to floor touch — press to lockout'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
      };
    }
    case 'row': {
      const pose = buildRdlPose({ progress: 0.75, depth: 0.9, kneeBendDeg: 22 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Condong 45° — tarik siku kuat ke arah pinggul', 'Hinge 45° — pull elbows toward hips'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_ELBOW],
      };
    }
    case 'curl': {
      const pose = buildOhpPose({ progress: 0, heightRatio: 0.5 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Kunci siku di sisi tubuh — angkat tanpa mengayun', 'Pin elbows to ribs — zero torso swing'),
        highlightJoints: [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
    case 'tricep_ext': {
      const pose = buildOhpPose({ progress: 0.5 + progress * 0.5, heightRatio: 1.0 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Lengan atas tegak — tekuk dalam lalu luruskan penuh', 'Keep upper arms vertical — full lockout'),
        highlightJoints: [LM.RIGHT_ELBOW, LM.RIGHT_WRIST],
      };
    }
    case 'lateral_raise': {
      const pose = buildOhpPose({ progress: 0, heightRatio: 0.6 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Angkat sejajar bahu dengan kontrol — jangan mengayun', 'Raise smoothly to shoulder height — no swing'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_WRIST],
      };
    }
    case 'leg_raise': {
      const pose = buildSitupPose({ progress, topAngleDeg: 74 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Kontrol penuh saat angkat dan turun — punggung menempel', 'Control lift and lower — keep lower back flat'),
        highlightJoints: [LM.RIGHT_HIP, LM.RIGHT_KNEE],
      };
    }
    case 'core_hold':
    case 'wall_sit': {
      const pose = buildPushupPose({ progress: 0, depth: 1.0 });
      return {
        pose,
        phaseLabel: 'HOLD STEADY',
        cueText: cue('Tahan postur stabil — AI menghitung detik saat posisi benar', 'Hold steady posture — timer counts clean form'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_ANKLE],
      };
    }
    case 'jumping_jacks':
    case 'high_knees':
    case 'glute_bridge':
    case 'burpee':
    case 'calf_raise':
    default: {
      const pose = buildOhpPose({ progress, heightRatio: 0.9 });
      return {
        pose,
        phaseLabel,
        cueText: cue('Lakukan gerakan penuh dengan kontrol & ritme stabil', 'Complete full range of motion with steady control'),
        highlightJoints: [LM.RIGHT_SHOULDER, LM.RIGHT_HIP, LM.RIGHT_ANKLE],
      };
    }
  }
}

const FRAME_COORDS: ReadonlyArray<[number, number]> = [
  [0, 0], // Frame 0: Start (top-left)
  [1, 0], // Frame 1: Mid / Eccentric (top-right)
  [0, 1], // Frame 2: Peak / Full Depth (bottom-left)
  [1, 1], // Frame 3: Return / Drive (bottom-right)
];

function drawSpriteCell(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  frameIndex: number,
  width: number,
  height: number,
  alpha: number,
): void {
  const [col, row] = FRAME_COORDS[frameIndex % 4]!;
  const cellW = img.naturalWidth / 2;
  const cellH = img.naturalHeight / 2;
  // Trim 6px from each cell edge so adjacent panel seams never show
  const padX = Math.max(4, cellW * 0.014);
  const padY = Math.max(4, cellH * 0.016);
  const sx = col * cellW + padX;
  const sy = row * cellH + padY;
  const sw = cellW - padX * 2;
  const sh = cellH - padY * 2;

  // Preserve 16:9 aspect ratio cleanly (cover horizontally on wide canvas, contain safely without cropping head/feet)
  const srcAspect = sw / sh;
  const dstAspect = width / height;
  let dw = width;
  let dh = height;
  let dx = 0;
  let dy = 0;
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
 * Renders the 3D realistic studio athlete animation using smooth crossfade sequencing
 * across the 4 Nano Banana 3 keyframe poses (Start -> Mid -> Peak -> Return -> loop).
 * Zero stickmen — crystal-clear anatomical gym form!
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
  const t = ((cycleT % 1) + 1) % 1;
  const img = getSpriteImage(exerciseId);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, width, height);

  // Determine current & next keyframe + eased crossfade blend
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
    // Clean studio loading shimmer while 30KB JPEG decodes
    ctx.fillStyle = '#e5e9f0';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(getLang() === 'id' ? 'Memuat animasi 3D...' : 'Loading 3D guide...', width / 2, height / 2);
    ctx.textAlign = 'left';
  }

  if (!compact) {
    const activePhaseIdx = blend > 0.5 ? toIdx : fromIdx;
    const phaseText = translatePhase(state.phaseLabel);

    // Top-left crisp phase badge
    ctx.save();
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const textW = ctx.measureText(phaseText).width;
    ctx.fillStyle = 'rgba(0, 102, 255, 0.92)';
    ctx.beginPath();
    ctx.roundRect(10, 10, textW + 18, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(phaseText, 19, 25);

    // Top-right 4-phase rhythm dots
    const dotStartX = width - 54;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === activePhaseIdx ? '#0066ff' : 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.arc(dotStartX + i * 12, 21, i === activePhaseIdx ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom subtle frosted bar with form cue
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillRect(0, height - 28, width, 28);
    ctx.fillStyle = '#111827';
    ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(state.cueText, 12, height - 10);
    ctx.restore();
  }

  void theme;
  return state;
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
  const lang = getLang();

  const drawFigure = (cx: number, isBack: boolean, label: string) => {
    const s = Math.min(width / 2.6, height * 0.78) / 140;
    const top = height * 0.14;

    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.arc(cx, top + 12 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.roundRect(cx - 22 * s, top + 26 * s, 44 * s, 52 * s, 10 * s);
    ctx.fill();

    drawCapsule(ctx, cx - 25 * s, top + 30 * s, cx - 32 * s, top + 58 * s, 10 * s, !isBack && has('bicep', 'arm', 'bisep') ? BLUE : isBack && has('tricep', 'arm', 'trisep') ? BLUE : BODY);
    drawCapsule(ctx, cx + 25 * s, top + 30 * s, cx + 32 * s, top + 58 * s, 10 * s, !isBack && has('bicep', 'arm', 'bisep') ? BLUE : isBack && has('tricep', 'arm', 'trisep') ? BLUE : BODY);
    drawCapsule(ctx, cx - 32 * s, top + 58 * s, cx - 35 * s, top + 84 * s, 8 * s, has('forearm', 'grip', 'wrist', 'lengan bawah') ? BLUE : BODY);
    drawCapsule(ctx, cx + 32 * s, top + 58 * s, cx + 35 * s, top + 84 * s, 8 * s, has('forearm', 'grip', 'wrist', 'lengan bawah') ? BLUE : BODY);

    drawCapsule(ctx, cx - 12 * s, top + 78 * s, cx - 14 * s, top + 114 * s, 13 * s, !isBack && has('quad', 'leg', 'full', 'paha') ? BLUE : isBack && has('hamstring', 'leg', 'full', 'paha') ? BLUE : BODY);
    drawCapsule(ctx, cx + 12 * s, top + 78 * s, cx + 14 * s, top + 114 * s, 13 * s, !isBack && has('quad', 'leg', 'full', 'paha') ? BLUE : isBack && has('hamstring', 'leg', 'full', 'paha') ? BLUE : BODY);
    drawCapsule(ctx, cx - 14 * s, top + 114 * s, cx - 14 * s, top + 140 * s, 9.5 * s, has('calv', 'calf', 'betis') ? BLUE : BODY);
    drawCapsule(ctx, cx + 14 * s, top + 114 * s, cx + 14 * s, top + 140 * s, 9.5 * s, has('calv', 'calf', 'betis') ? BLUE : BODY);

    if (!isBack) {
      if (has('shoulder', 'delt', 'full', 'bahu')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(cx - 21 * s, top + 31 * s, 7.5 * s, 0, Math.PI * 2);
        ctx.arc(cx + 21 * s, top + 31 * s, 7.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      if (has('chest', 'pec', 'full', 'dada')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 18 * s, top + 30 * s, 16.5 * s, 14 * s, 4 * s);
        ctx.roundRect(cx + 1.5 * s, top + 30 * s, 16.5 * s, 14 * s, 4 * s);
        ctx.fill();
      }
      if (has('abs', 'core', 'oblique', 'full', 'perut')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 11 * s, top + 47 * s, 22 * s, 26 * s, 5 * s);
        ctx.fill();
      }
    } else {
      if (has('back', 'lat', 'trap', 'posture', 'delt', 'full', 'punggung')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 18 * s, top + 30 * s, 36 * s, 30 * s, 6 * s);
        ctx.fill();
      }
      if (has('glute', 'leg', 'full', 'bokong')) {
        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.roundRect(cx - 18 * s, top + 67 * s, 36 * s, 16 * s, 6 * s);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#475569';
    ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, height - 10);
  };

  drawFigure(width * 0.3, false, lang === 'id' ? 'DEPAN' : 'FRONT');
  drawFigure(width * 0.7, true, lang === 'id' ? 'BELAKANG' : 'BACK');
}
