import { getLang } from '../../i18n/translations';

export type MuscleGroupId =
  | 'traps'
  | 'front_delts'
  | 'rear_delts'
  | 'chest'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'lats'
  | 'mid_back'
  | 'lower_back'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

export interface AffectedMuscles {
  primary: MuscleGroupId[];
  secondary: MuscleGroupId[];
}

const MUSCLE_LABELS: Record<MuscleGroupId, { id: string; en: string }> = {
  traps: { id: 'Trapezius', en: 'Traps' },
  front_delts: { id: 'Bahu Depan & Samping', en: 'Front & Side Delts' },
  rear_delts: { id: 'Bahu Belakang', en: 'Rear Delts' },
  chest: { id: 'Dada (Pectorals)', en: 'Chest (Pecs)' },
  biceps: { id: 'Bisep', en: 'Biceps' },
  triceps: { id: 'Trisep', en: 'Triceps' },
  forearms: { id: 'Lengan Bawah', en: 'Forearms' },
  abs: { id: 'Otot Perut (Abs)', en: 'Abs' },
  obliques: { id: 'Perut Samping (Obliques)', en: 'Obliques' },
  lats: { id: 'Sayap Punggung (Lats)', en: 'Lats' },
  mid_back: { id: 'Punggung Tengah', en: 'Mid-Back' },
  lower_back: { id: 'Punggung Bawah', en: 'Lower Back' },
  glutes: { id: 'Bokong (Glutes)', en: 'Glutes' },
  quads: { id: 'Paha Depan (Quads)', en: 'Quads' },
  hamstrings: { id: 'Paha Belakang', en: 'Hamstrings' },
  calves: { id: 'Betis (Calves)', en: 'Calves' },
};

/**
 * Accurately resolves PRIMARY and SECONDARY affected muscles for every single exercise
 * based on exercise biomechanics + focus area metadata.
 */
export function resolveAffectedMuscles(
  exerciseName: string,
  focusAreas: ReadonlyArray<string>,
): AffectedMuscles {
  const n = exerciseName.toLowerCase();

  // Stretches & Mobility
  if (n.includes('cobra')) return { primary: ['abs'], secondary: ['lower_back', 'chest'] };
  if (n.includes('child')) return { primary: ['lats', 'lower_back'], secondary: ['rear_delts', 'glutes'] };
  if (n.includes('cat-cow')) return { primary: ['lower_back', 'mid_back'], secondary: ['abs'] };
  if (n.includes('lumbar') || n.includes('spine')) return { primary: ['lower_back', 'obliques'], secondary: ['glutes'] };
  if (n.includes('quad stretch')) return { primary: ['quads'], secondary: ['glutes'] };
  if (n.includes('hamstring stretch')) return { primary: ['hamstrings'], secondary: ['lower_back', 'calves'] };
  if (n.includes('chest stretch') || n.includes('chest opener') || n.includes('doorway') || n.includes('side-lying')) {
    return { primary: ['chest', 'front_delts'], secondary: ['biceps', 'mid_back'] };
  }
  if (n.includes('tricep') && n.includes('stretch')) return { primary: ['triceps'], secondary: ['lats'] };
  if (n.includes('bicep') && n.includes('stretch')) return { primary: ['biceps'], secondary: ['chest', 'forearms'] };
  if (n.includes('forearm') && n.includes('stretch')) return { primary: ['forearms'], secondary: ['biceps'] };

  // Chest & Pressing
  if (n.includes('diamond') || n.includes('close-grip') || n.includes('squeeze press')) {
    return { primary: ['chest', 'triceps'], secondary: ['front_delts', 'abs'] };
  }
  if (n.includes('pike push')) return { primary: ['front_delts', 'triceps'], secondary: ['chest', 'traps'] };
  if (n.includes('push-up') || n.includes('pushup') || n.includes('push up')) {
    return { primary: ['chest'], secondary: ['triceps', 'front_delts', 'abs'] };
  }
  if (n.includes('floor press') || n.includes('floor fly')) {
    return { primary: ['chest'], secondary: ['triceps', 'front_delts'] };
  }
  if (n.includes('pullover')) return { primary: ['lats', 'chest'], secondary: ['triceps', 'abs'] };

  // Shoulders
  if (n.includes('overhead press') || n.includes('arnold')) {
    return { primary: ['front_delts', 'triceps'], secondary: ['traps', 'abs'] };
  }
  if (n.includes('lateral raise') || n.includes('upright row')) {
    return { primary: ['front_delts'], secondary: ['traps', 'forearms'] };
  }
  if (n.includes('front raise')) return { primary: ['front_delts'], secondary: ['chest', 'traps'] };
  if (n.includes('reverse fly') || n.includes('rear delt')) {
    return { primary: ['rear_delts', 'mid_back'], secondary: ['traps', 'lats'] };
  }
  if (n.includes('shrug')) return { primary: ['traps'], secondary: ['forearms', 'mid_back'] };

  // Back
  if (n.includes('renegade')) return { primary: ['lats', 'abs', 'obliques'], secondary: ['mid_back', 'biceps', 'triceps'] };
  if (n.includes('row')) return { primary: ['lats', 'mid_back'], secondary: ['rear_delts', 'biceps', 'forearms'] };
  if (n.includes('superman') || n.includes('swimmer')) {
    return { primary: ['lower_back', 'glutes'], secondary: ['mid_back', 'hamstrings', 'rear_delts'] };
  }

  // Arms & Forearms
  if (n.includes('wrist') || n.includes('finger') || n.includes('pronation') || n.includes('pinch') || n.includes('fist')) {
    return { primary: ['forearms'], secondary: ['biceps'] };
  }
  if (n.includes('farmer')) return { primary: ['forearms', 'traps'], secondary: ['abs', 'obliques', 'calves'] };
  if (n.includes('zottman') || n.includes('reverse dumbbell curl') || n.includes('hammer')) {
    return { primary: ['biceps', 'forearms'], secondary: ['front_delts'] };
  }
  if (n.includes('curl to press')) return { primary: ['biceps', 'front_delts'], secondary: ['triceps', 'forearms'] };
  if (n.includes('curl')) return { primary: ['biceps'], secondary: ['forearms'] };
  if (n.includes('kickback') || n.includes('tricep') || n.includes('dip') || n.includes('skullcrusher')) {
    return { primary: ['triceps'], secondary: ['front_delts', 'chest'] };
  }

  // Legs & Glutes
  if (n.includes('bulgarian') || n.includes('split squat') || n.includes('lunge')) {
    return { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'abs'] };
  }
  if (n.includes('clean & press') || n.includes('squat & overhead')) {
    return { primary: ['quads', 'glutes', 'front_delts'], secondary: ['hamstrings', 'triceps', 'abs', 'traps'] };
  }
  if (n.includes('goblet') || n.includes('sumo') || n.includes('squat') || n.includes('wall sit')) {
    return { primary: ['quads', 'glutes'], secondary: ['hamstrings', 'abs', 'lower_back'] };
  }
  if (n.includes('rdl') || n.includes('deadlift')) {
    return { primary: ['hamstrings', 'glutes'], secondary: ['lower_back', 'forearms', 'mid_back'] };
  }
  if (n.includes('glute bridge') || n.includes('hip thrust')) {
    return { primary: ['glutes'], secondary: ['hamstrings', 'lower_back', 'abs'] };
  }
  if (n.includes('calf')) return { primary: ['calves'], secondary: ['quads'] };

  // Core / Abs / Cardio
  if (n.includes('side plank') || n.includes('side bridge') || n.includes('russian twist') || n.includes('heel touch') || n.includes('bicycle') || n.includes('crossover') || n.includes('knee to elbow')) {
    return { primary: ['obliques', 'abs'], secondary: ['lower_back', 'quads'] };
  }
  if (n.includes('leg raise') || n.includes('flutter') || n.includes('v-up') || n.includes('dead bug')) {
    return { primary: ['abs'], secondary: ['obliques', 'quads'] };
  }
  if (n.includes('mountain climber')) return { primary: ['abs', 'quads'], secondary: ['front_delts', 'obliques', 'calves'] };
  if (n.includes('plank')) return { primary: ['abs', 'obliques'], secondary: ['front_delts', 'lower_back', 'glutes'] };
  if (n.includes('sit-up') || n.includes('situp') || n.includes('crunch')) {
    return { primary: ['abs'], secondary: ['obliques'] };
  }
  if (n.includes('burpee')) {
    return { primary: ['quads', 'chest', 'abs'], secondary: ['glutes', 'front_delts', 'triceps', 'calves'] };
  }
  if (n.includes('skater') || n.includes('step-touch') || n.includes('step touch') || n.includes('side hop')) {
    return { primary: ['glutes', 'quads'], secondary: ['calves', 'hamstrings', 'obliques'] };
  }
  if (n.includes('butt kick') || n.includes('heel kick')) {
    return { primary: ['hamstrings', 'calves'], secondary: ['quads', 'glutes'] };
  }
  if (n.includes('jumping jack') || n.includes('step jack') || n.includes('star') || n.includes('high knee') || n.includes('march')) {
    return { primary: ['quads', 'calves'], secondary: ['front_delts', 'abs', 'glutes'] };
  }
  if (n.includes('arm circle') || n.includes('swing') || n.includes('punch')) {
    return { primary: ['front_delts', 'rear_delts'], secondary: ['chest', 'obliques', 'mid_back'] };
  }

  // Fallback from focusAreas tags
  const f = focusAreas.join(' ').toLowerCase();
  const primary: MuscleGroupId[] = [];
  if (f.includes('chest')) primary.push('chest');
  if (f.includes('back') || f.includes('lat')) primary.push('lats', 'mid_back');
  if (f.includes('shoulder') || f.includes('delt')) primary.push('front_delts');
  if (f.includes('bicep')) primary.push('biceps');
  if (f.includes('tricep')) primary.push('triceps');
  if (f.includes('forearm') || f.includes('grip')) primary.push('forearms');
  if (f.includes('abs') || f.includes('core')) primary.push('abs');
  if (f.includes('oblique')) primary.push('obliques');
  if (f.includes('quad') || f.includes('leg')) primary.push('quads');
  if (f.includes('hamstring')) primary.push('hamstrings');
  if (f.includes('glute')) primary.push('glutes');
  if (f.includes('calv') || f.includes('calf')) primary.push('calves');
  if (primary.length === 0) primary.push('abs', 'quads', 'chest');
  return { primary, secondary: [] };
}

let svgInstanceCounter = 0;

/**
 * Renders the exact dark anatomical front + back affected-muscle SVG diagram
 * matching the user's reference (charcoal silhouette, thin crisp outline,
 * glowing orange-amber primary muscles, softer amber secondary muscles).
 */
export function renderMuscleAnatomySvg(
  exerciseName: string,
  focusAreas: ReadonlyArray<string>,
): string {
  const { primary, secondary } = resolveAffectedMuscles(exerciseName, focusAreas);
  const lang = getLang();
  svgInstanceCounter += 1;
  const uid = `m_${svgInstanceCounter}_${Math.abs(exerciseName.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7))}`;

  const fillFor = (id: MuscleGroupId): string => {
    if (primary.includes(id)) return `url(#${uid}_pri)`;
    if (secondary.includes(id)) return `url(#${uid}_sec)`;
    return '#343a44';
  };
  const strokeFor = (id: MuscleGroupId): string => {
    if (primary.includes(id)) return '#ffb74d';
    if (secondary.includes(id)) return '#c27830';
    return '#4b5360';
  };
  const filterFor = (id: MuscleGroupId): string =>
    primary.includes(id) ? `filter="url(#${uid}_glow)"` : '';

  const m = (id: MuscleGroupId) =>
    `fill="${fillFor(id)}" stroke="${strokeFor(id)}" stroke-width="0.9" ${filterFor(id)}`;

  const primaryPills = primary
    .map((id) => `<span class="hw-muscle-chip is-primary"><span class="hw-m-dot-pri"></span>${MUSCLE_LABELS[id][lang]}</span>`)
    .join('');
  const secondaryPills = secondary
    .map((id) => `<span class="hw-muscle-chip is-secondary"><span class="hw-m-dot-sec"></span>${MUSCLE_LABELS[id][lang]}</span>`)
    .join('');

  return `
    <div class="hw-anatomy-card">
      <svg viewBox="0 0 460 280" class="hw-anatomy-svg" role="img" aria-label="${lang === 'id' ? 'Otot yang dilatih' : 'Affected muscles'}">
        <defs>
          <radialGradient id="${uid}_bg" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stop-color="#252930" />
            <stop offset="100%" stop-color="#111317" />
          </radialGradient>
          <linearGradient id="${uid}_pri" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffb347" />
            <stop offset="50%" stop-color="#ff6d1f" />
            <stop offset="100%" stop-color="#c93c00" />
          </linearGradient>
          <linearGradient id="${uid}_sec" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.72" />
            <stop offset="100%" stop-color="#b45309" stop-opacity="0.62" />
          </linearGradient>
          <filter id="${uid}_glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="460" height="280" rx="14" fill="url(#${uid}_bg)" />

        <!-- ================= FRONT FIGURE (cx = 135) ================= -->
        <g transform="translate(135, 10)">
          <!-- Crisp anatomical body outline -->
          <path d="M 0,4 C 11,4 16,13 15,24 C 14,32 10,36 8,38 L 9,44 L 26,48 C 36,50 42,57 44,69 L 49,104 L 56,134 C 58,140 57,147 52,150 C 49,147 48,141 48,136 L 40,105 L 34,74 L 30,78 L 28,118 L 32,140 L 29,192 L 24,234 L 28,246 C 28,251 20,253 15,249 L 13,234 L 10,192 L 4,142 L 0,136 L -4,142 L -10,192 L -13,234 L -15,249 C -20,253 -28,251 -28,246 L -24,234 L -29,192 L -32,140 L -28,118 L -30,78 L -34,74 L -40,105 L -48,136 C -48,141 -49,147 -52,150 C -57,147 -58,140 -56,134 L -49,104 L -44,69 C -42,57 -36,50 -26,48 L -9,44 L -8,38 C -10,36 -14,32 -15,24 C -16,13 -11,4 0,4 Z"
                fill="#171a20" stroke="#7d8694" stroke-width="1.25" stroke-linejoin="round" />

          <!-- Traps (front neck/collar) -->
          <path d="M -23,49 L -9,44 L -2,49 L -18,54 Z" ${m('traps')} />
          <path d="M 23,49 L 9,44 L 2,49 L 18,54 Z" ${m('traps')} />

          <!-- Front & Side Delts -->
          <path d="M -25,50 C -36,52 -41,60 -40,70 C -34,71 -28,67 -25,58 Z" ${m('front_delts')} />
          <path d="M 25,50 C 36,52 41,60 40,70 C 34,71 28,67 25,58 Z" ${m('front_delts')} />

          <!-- Chest (Pectoralis Major) -->
          <path d="M -2,52 L -22,54 C -25,62 -24,74 -15,77 C -8,79 -3,76 -2,72 Z" ${m('chest')} />
          <path d="M 2,52 L 22,54 C 25,62 24,74 15,77 C 8,79 3,76 2,72 Z" ${m('chest')} />

          <!-- Biceps -->
          <path d="M -39,71 C -43,80 -44,92 -42,100 C -37,100 -34,92 -34,75 Z" ${m('biceps')} />
          <path d="M 39,71 C 43,80 44,92 42,100 C 37,100 34,92 34,75 Z" ${m('biceps')} />

          <!-- Forearms (Front) -->
          <path d="M -42,103 C -47,114 -51,126 -52,135 C -47,136 -43,125 -39,105 Z" ${m('forearms')} />
          <path d="M 42,103 C 47,114 51,126 52,135 C 47,136 43,125 39,105 Z" ${m('forearms')} />

          <!-- 6-Pack Abs -->
          <rect x="-12" y="80" width="10.5" height="11" rx="3.5" ${m('abs')} />
          <rect x="1.5" y="80" width="10.5" height="11" rx="3.5" ${m('abs')} />
          <rect x="-11.5" y="93" width="10" height="11" rx="3.5" ${m('abs')} />
          <rect x="1.5" y="93" width="10" height="11" rx="3.5" ${m('abs')} />
          <path d="M -10.5,106 L -1.5,106 L -1.5,127 L -8.5,120 Z" ${m('abs')} />
          <path d="M 10.5,106 L 1.5,106 L 1.5,127 L 8.5,120 Z" ${m('abs')} />

          <!-- Obliques -->
          <path d="M -23,78 C -25,92 -24,108 -18,120 L -13,115 C -15,104 -15,90 -14,79 Z" ${m('obliques')} />
          <path d="M 23,78 C 25,92 24,108 18,120 L 13,115 C 15,104 15,90 14,79 Z" ${m('obliques')} />

          <!-- Quads -->
          <path d="M -25,134 C -28,154 -27,174 -22,188 L -11,188 C -8,172 -8,154 -11,137 Z" ${m('quads')} />
          <path d="M 25,134 C 28,154 27,174 22,188 L 11,188 C 8,172 8,154 11,137 Z" ${m('quads')} />

          <!-- Calves (front lower leg) -->
          <path d="M -23,196 C -25,210 -23,222 -19,232 L -14,232 C -12,220 -11,208 -13,196 Z" ${m('calves')} />
          <path d="M 23,196 C 25,210 23,222 19,232 L 14,232 C 12,220 11,208 13,196 Z" ${m('calves')} />

          <text x="0" y="264" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700" letter-spacing="1.2">${lang === 'id' ? 'DEPAN' : 'FRONT'}</text>
        </g>

        <!-- ================= BACK FIGURE (cx = 325) ================= -->
        <g transform="translate(325, 10)">
          <path d="M 0,4 C 11,4 16,13 15,24 C 14,32 10,36 8,38 L 9,44 L 26,48 C 36,50 42,57 44,69 L 49,104 L 56,134 C 58,140 57,147 52,150 C 49,147 48,141 48,136 L 40,105 L 34,74 L 30,78 L 28,118 L 32,140 L 29,192 L 24,234 L 28,246 C 28,251 20,253 15,249 L 13,234 L 10,192 L 4,142 L 0,136 L -4,142 L -10,192 L -13,234 L -15,249 C -20,253 -28,251 -28,246 L -24,234 L -29,192 L -32,140 L -28,118 L -30,78 L -34,74 L -40,105 L -48,136 C -48,141 -49,147 -52,150 C -57,147 -58,140 -56,134 L -49,104 L -44,69 C -42,57 -36,50 -26,48 L -9,44 L -8,38 C -10,36 -14,32 -15,24 C -16,13 -11,4 0,4 Z"
                fill="#171a20" stroke="#7d8694" stroke-width="1.25" stroke-linejoin="round" />

          <!-- Upper Traps (diamond upper back) -->
          <path d="M 0,44 L 19,50 L 9,74 L 0,80 L -9,74 L -19,50 Z" ${m('traps')} />

          <!-- Rear Delts -->
          <path d="M -22,50 C -34,52 -41,60 -40,70 C -33,71 -26,66 -22,58 Z" ${m('rear_delts')} />
          <path d="M 22,50 C 34,52 41,60 40,70 C 33,71 26,66 22,58 Z" ${m('rear_delts')} />

          <!-- Lats (V-taper wings) -->
          <path d="M -26,68 C -29,84 -25,102 -17,114 L -10,105 L -11,76 Z" ${m('lats')} />
          <path d="M 26,68 C 29,84 25,102 17,114 L 10,105 L 11,76 Z" ${m('lats')} />

          <!-- Mid-Back / Rhomboids & Erectors -->
          <path d="M -9,77 L -2,82 L -2,108 L -9,104 Z" ${m('mid_back')} />
          <path d="M 9,77 L 2,82 L 2,108 L 9,104 Z" ${m('mid_back')} />

          <!-- Lower Back -->
          <path d="M -11,108 L 11,108 L 9,124 L -9,124 Z" ${m('lower_back')} />

          <!-- Triceps -->
          <path d="M -39,71 C -44,81 -44,93 -42,101 C -37,101 -34,91 -34,75 Z" ${m('triceps')} />
          <path d="M 39,71 C 44,81 44,93 42,101 C 37,101 34,91 34,75 Z" ${m('triceps')} />

          <!-- Forearms (Back) -->
          <path d="M -42,103 C -47,114 -51,126 -52,135 C -47,136 -43,125 -39,105 Z" ${m('forearms')} />
          <path d="M 42,103 C 47,114 51,126 52,135 C 47,136 43,125 39,105 Z" ${m('forearms')} />

          <!-- Glutes -->
          <path d="M -2,126 L -22,126 C -29,134 -28,150 -16,154 C -7,156 -2,150 -2,144 Z" ${m('glutes')} />
          <path d="M 2,126 L 22,126 C 29,134 28,150 16,154 C 7,156 2,150 2,144 Z" ${m('glutes')} />

          <!-- Hamstrings -->
          <path d="M -26,155 C -27,168 -25,180 -21,191 L -10,191 C -8,178 -8,166 -11,156 Z" ${m('hamstrings')} />
          <path d="M 26,155 C 27,168 25,180 21,191 L 10,191 C 8,178 8,166 11,156 Z" ${m('hamstrings')} />

          <!-- Calves (Gastrocnemius) -->
          <path d="M -23,196 C -26,208 -24,220 -19,232 L -14,232 C -10,220 -10,208 -13,196 Z" ${m('calves')} />
          <path d="M 23,196 C 26,208 24,220 19,232 L 14,232 C 10,220 10,208 13,196 Z" ${m('calves')} />

          <text x="0" y="264" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700" letter-spacing="1.2">${lang === 'id' ? 'BELAKANG' : 'BACK'}</text>
        </g>
      </svg>

      <div class="hw-muscle-legend">
        <div class="hw-muscle-legend-row">
          <span class="hw-m-key"><span class="hw-m-dot-pri"></span>${lang === 'id' ? 'Otot Utama' : 'Primary'}</span>
          ${secondary.length > 0 ? `<span class="hw-m-key"><span class="hw-m-dot-sec"></span>${lang === 'id' ? 'Otot Pendukung' : 'Secondary'}</span>` : ''}
        </div>
        <div class="hw-muscle-chips">${primaryPills}${secondaryPills}</div>
      </div>
    </div>
  `;
}
