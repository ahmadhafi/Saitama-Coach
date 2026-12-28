import type { WorkoutProgram, WorkoutStep } from './workouts';

export type ExerciseSection = 'Warm Up' | 'Training' | 'Cool Down';

export interface StructuredStep extends WorkoutStep {
  section: ExerciseSection;
}

const WARM_UP_POOL: ReadonlyArray<WorkoutStep> = [
  {
    id: 'wu_arm_circles',
    name: 'Arm Circles',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Shoulders', 'Warm-up'],
    instructions: [
      'Stand tall with arms extended straight out to your sides.',
      'Make smooth forward circles for 15 seconds, then reverse for 15 seconds.',
    ],
    kcalEstimate: 12,
  },
  {
    id: 'wu_dynamic_chest',
    name: 'Dynamic Chest Opener',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Chest', 'Shoulders', 'Warm-up'],
    instructions: [
      'Swing both arms wide out to the sides to open your chest.',
      'Bring them across your torso rhythmically with tall posture.',
    ],
    kcalEstimate: 12,
  },
  {
    id: 'wu_jumping_jacks',
    name: 'Jumping Jacks',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Full Body', 'Cardio'],
    instructions: [
      'Jump feet wide while sweeping arms overhead.',
      'Land softly on the balls of your feet and keep breathing steadily.',
    ],
    kcalEstimate: 22,
  },
  {
    id: 'wu_side_hops',
    name: 'Side Hops',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Legs', 'Calves', 'Warm-up'],
    instructions: [
      'Keep knees soft and hop lightly from side to side.',
      'Great for warming ankles, knees, and hips before squats or lunges.',
    ],
    kcalEstimate: 20,
  },
  {
    id: 'wu_wrist_circles',
    name: 'Wrist Mobility Circles',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Forearms', 'Wrists', 'Warm-up'],
    instructions: [
      'Clasp hands loosely and rotate wrists slowly in both directions.',
      'Open and close fingers firmly to wake up grip muscles.',
    ],
    kcalEstimate: 8,
  },
];

const COOL_DOWN_POOL: Record<string, ReadonlyArray<WorkoutStep>> = {
  upper: [
    {
      id: 'cd_child_pose',
      name: "Child's Pose",
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Back Stretch', 'Shoulders'],
      instructions: [
        'Kneel with hips seated back toward your heels.',
        'Reach both arms far forward along the mat and breathe deeply.',
      ],
      kcalEstimate: 6,
    },
    {
      id: 'cd_chest_stretch',
      name: 'Side-Lying Floor Stretch Left',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Chest', 'Spine Mobility'],
      instructions: [
        'Lie on your left side and slowly open your top arm backward.',
        'Relax shoulders into the mat and breathe evenly.',
      ],
      kcalEstimate: 6,
    },
    {
      id: 'cd_chest_stretch_r',
      name: 'Side-Lying Floor Stretch Right',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Chest', 'Spine Mobility'],
      instructions: [
        'Switch to your right side and open the opposite arm gently.',
        'Hold calmly without forcing the range.',
      ],
      kcalEstimate: 6,
    },
  ],
  lower: [
    {
      id: 'cd_quad_l',
      name: 'Standing Quad Stretch Left',
      mode: 'time',
      targetValue: 25,
      focusAreas: ['Quads', 'Cooldown'],
      instructions: ['Pull left heel gently toward your glute while keeping knees together.'],
      kcalEstimate: 5,
    },
    {
      id: 'cd_quad_r',
      name: 'Standing Quad Stretch Right',
      mode: 'time',
      targetValue: 25,
      focusAreas: ['Quads', 'Cooldown'],
      instructions: ['Hold right ankle gently with hips tucked forward and chest tall.'],
      kcalEstimate: 5,
    },
    {
      id: 'cd_ham_stretch',
      name: 'Seated Hamstring Stretch',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Hamstrings', 'Lower Back'],
      instructions: ['Sit tall with legs extended and hinge gently forward toward your toes.'],
      kcalEstimate: 6,
    },
  ],
  abs: [
    {
      id: 'cd_cobra',
      name: 'Cobra Stretch',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Abs Stretch', 'Spine'],
      instructions: ['Press chest softly upward while hips rest flat on the mat.'],
      kcalEstimate: 6,
    },
    {
      id: 'cd_lumbar_l',
      name: 'Spine Lumbar Twist Left',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Lower Back', 'Obliques'],
      instructions: ['Drop both knees smoothly to the right while looking softly left.'],
      kcalEstimate: 6,
    },
    {
      id: 'cd_lumbar_r',
      name: 'Spine Lumbar Twist Right',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Lower Back', 'Obliques'],
      instructions: ['Drop both knees smoothly to the left while looking softly right.'],
      kcalEstimate: 6,
    },
  ],
};

const COMPLEMENTARY_POOL: Record<string, ReadonlyArray<WorkoutStep>> = {
  Chest: [
    { id: 'cx_wide_push', name: 'Wide Arm Push-Ups', mode: 'reps', targetValue: 14, focusAreas: ['Outer Chest', 'Shoulders'], instructions: ['Place hands wider than shoulders, keep body rigid, lower chest low.'], kcalEstimate: 28, cameraId: 'pushup' },
    { id: 'cx_diamond_push', name: 'Diamond Push-Ups', mode: 'reps', targetValue: 12, focusAreas: ['Inner Chest', 'Triceps'], instructions: ['Form a diamond under your sternum and press cleanly to lockout.'], kcalEstimate: 28, cameraId: 'pushup' },
    { id: 'cx_push_hold', name: 'Push-Up Hold', mode: 'time', targetValue: 30, focusAreas: ['Chest', 'Core'], instructions: ['Hover chest just above the mat with elbows tucked at 45 degrees.'], kcalEstimate: 20, cameraId: 'core_hold' },
    { id: 'cx_chest_pulse', name: 'Dumbbell Squeeze Press', mode: 'reps', targetValue: 14, focusAreas: ['Inner Chest', 'Triceps'], instructions: ['Crush both dumbbells inward throughout every rep.'], kcalEstimate: 26, cameraId: 'floor_press' },
    { id: 'cx_incline_push', name: 'Decline Push-Ups', mode: 'reps', targetValue: 12, focusAreas: ['Upper Chest', 'Shoulders'], instructions: ['Elevate feet on a sturdy chair and lower with strict control.'], kcalEstimate: 28, cameraId: 'pushup' },
    { id: 'cx_swimmer', name: 'Swimmer and Superman', mode: 'time', targetValue: 35, focusAreas: ['Upper Back', 'Posture'], instructions: ['Alternate lifting opposite arm and leg off the mat smoothly.'], kcalEstimate: 22, cameraId: 'core_hold' },
    { id: 'cx_floor_fly', name: 'Dumbbell Floor Fly', mode: 'reps', targetValue: 14, focusAreas: ['Outer Chest'], instructions: ['Open wide with soft elbows until upper arms lightly tap floor.'], kcalEstimate: 26, cameraId: 'floor_press' },
  ],
  Arm: [
    { id: 'ax_hammer_alt', name: 'Alternate Hammer Curl', mode: 'reps', targetValue: 16, focusAreas: ['Biceps', 'Forearms'], instructions: ['Palms face each other; alternate curling cleanly with elbows pinned.'], kcalEstimate: 24, cameraId: 'curl' },
    { id: 'ax_rev_curl', name: 'Reverse Dumbbell Curl', mode: 'reps', targetValue: 14, focusAreas: ['Forearms', 'Biceps'], instructions: ['Hold dumbbells palms-down and curl strictly without swinging.'], kcalEstimate: 22, cameraId: 'curl' },
    { id: 'ax_chair_dip', name: 'Chair Triceps Dips', mode: 'reps', targetValue: 14, focusAreas: ['Triceps'], instructions: ['Lower elbows straight back to 90 degrees and drive to lockout.'], kcalEstimate: 24, cameraId: 'tricep_ext' },
    { id: 'ax_oh_ext', name: 'Overhead Tricep Extension', mode: 'reps', targetValue: 14, focusAreas: ['Triceps'], instructions: ['Keep elbows close to your ears through the entire extension.'], kcalEstimate: 24, cameraId: 'tricep_ext' },
    { id: 'ax_cross_ham', name: 'Cross-Body Hammer Curl', mode: 'reps', targetValue: 16, focusAreas: ['Biceps', 'Forearms'], instructions: ['Curl diagonally across chest toward opposite shoulder.'], kcalEstimate: 24, cameraId: 'curl' },
    { id: 'ax_kickback', name: 'Triceps Kickback', mode: 'reps', targetValue: 14, focusAreas: ['Triceps'], instructions: ['Hinge forward, pin upper arm flat, extend arm fully behind you.'], kcalEstimate: 22, cameraId: 'tricep_ext' },
  ],
  Forearm: [
    { id: 'fx_wrist_curl', name: 'Palms-Up Wrist Curl', mode: 'reps', targetValue: 18, focusAreas: ['Forearm Flexors'], instructions: ['Rest forearms on thighs and curl wrists smoothly upward.'], kcalEstimate: 18, cameraId: 'curl' },
    { id: 'fx_rev_wrist', name: 'Reverse Wrist Curl', mode: 'reps', targetValue: 18, focusAreas: ['Forearm Extensors'], instructions: ['Palms face down; raise knuckles smoothly with light plates.'], kcalEstimate: 16, cameraId: 'curl' },
    { id: 'fx_farmer', name: 'Dumbbell Farmer Hold', mode: 'time', targetValue: 40, focusAreas: ['Grip', 'Forearms', 'Traps'], instructions: ['Stand tall holding heavy dumbbells firmly at your sides.'], kcalEstimate: 26, cameraId: 'core_hold' },
    { id: 'fx_pinch', name: 'Plate Pinch Hold', mode: 'time', targetValue: 35, focusAreas: ['Pinch Grip', 'Forearms'], instructions: ['Pinch two smooth plates tightly together per hand.'], kcalEstimate: 22, cameraId: 'core_hold' },
    { id: 'fx_zottman', name: 'Zottman Curl', mode: 'reps', targetValue: 12, focusAreas: ['Forearms', 'Biceps'], instructions: ['Curl palms-up, rotate palms-down at top, lower slowly 3s.'], kcalEstimate: 26, cameraId: 'curl' },
  ],
  Abs: [
    { id: 'bx_crunch', name: 'Abdominal Crunches', mode: 'reps', targetValue: 20, focusAreas: ['Upper Abs'], instructions: ['Curl shoulders off floor, pause 1s, lower under control.'], kcalEstimate: 20, cameraId: 'situp' },
    { id: 'bx_russian', name: 'Russian Twist', mode: 'reps', targetValue: 24, focusAreas: ['Obliques'], instructions: ['Rotate ribcage cleanly side to side while bracing core.'], kcalEstimate: 22, cameraId: 'situp' },
    { id: 'bx_bicycle', name: 'Bicycle Crunches', mode: 'reps', targetValue: 24, focusAreas: ['Obliques', 'Lower Abs'], instructions: ['Extend opposite leg fully while bringing elbow to knee.'], kcalEstimate: 24, cameraId: 'situp' },
    { id: 'bx_leg_raise', name: 'Leg Raises', mode: 'reps', targetValue: 15, focusAreas: ['Lower Abs'], instructions: ['Keep lower back pressed gently into mat through the full lower.'], kcalEstimate: 22, cameraId: 'leg_raise' },
    { id: 'bx_mt_climber', name: 'Mountain Climber', mode: 'reps', targetValue: 24, focusAreas: ['Lower Abs', 'Cardio'], instructions: ['Drive knees briskly toward chest without lifting hips.'], kcalEstimate: 28, cameraId: 'leg_raise' },
    { id: 'bx_heel_touch', name: 'Heel Touch', mode: 'reps', targetValue: 24, focusAreas: ['Obliques'], instructions: ['Reach alternately side to side to tap each heel.'], kcalEstimate: 18, cameraId: 'situp' },
    { id: 'bx_plank', name: 'Forearm Plank', mode: 'time', targetValue: 40, focusAreas: ['Core'], instructions: ['Hold a straight rigid line from head to heels.'], kcalEstimate: 20, cameraId: 'core_hold' },
  ],
  Leg: [
    { id: 'lx_squat', name: 'Bodyweight Squat', mode: 'reps', targetValue: 18, focusAreas: ['Quads', 'Glutes'], instructions: ['Sit hips to knee height with heels flat and chest tall.'], kcalEstimate: 28, cameraId: 'squat' },
    { id: 'lx_goblet', name: 'Goblet Squat', mode: 'reps', targetValue: 14, focusAreas: ['Quads', 'Glutes', 'Core'], instructions: ['Hold dumbbell tight against chest; squat deep and upright.'], kcalEstimate: 34, cameraId: 'goblet_squat' },
    { id: 'lx_lunge', name: 'Reverse Lunge', mode: 'reps', targetValue: 14, focusAreas: ['Quads', 'Glutes'], instructions: ['Step back smoothly, lower back knee near floor, drive tall.'], kcalEstimate: 28, cameraId: 'reverse_lunge' },
    { id: 'lx_rdl', name: 'Dumbbell Romanian Deadlift', mode: 'reps', targetValue: 14, focusAreas: ['Hamstrings', 'Glutes'], instructions: ['Hinge hips backward with flat spine and soft knees.'], kcalEstimate: 32, cameraId: 'rdl' },
    { id: 'lx_glute_br', name: 'Glute Bridge', mode: 'reps', targetValue: 18, focusAreas: ['Glutes', 'Hamstrings'], instructions: ['Drive heels down and squeeze glutes hard for 1s at top.'], kcalEstimate: 22, cameraId: 'leg_raise' },
    { id: 'lx_wall_sit', name: 'Wall Sit', mode: 'time', targetValue: 40, focusAreas: ['Quads'], instructions: ['Slide back down wall until knees hit 90 degrees and hold.'], kcalEstimate: 22, cameraId: 'core_hold' },
    { id: 'lx_calf', name: 'Standing Calf Raise', mode: 'reps', targetValue: 22, focusAreas: ['Calves'], instructions: ['Pause 1s at the top squeeze before lowering slowly.'], kcalEstimate: 16, cameraId: 'leg_raise' },
  ],
  'Shoulder & Back': [
    { id: 'sx_ohp', name: 'Overhead Press', mode: 'reps', targetValue: 12, focusAreas: ['Shoulders', 'Triceps'], instructions: ['Press strictly overhead to full lockout with braced core.'], kcalEstimate: 28, cameraId: 'overhead_press' },
    { id: 'sx_row', name: 'Single-Arm Dumbbell Row', mode: 'reps', targetValue: 14, focusAreas: ['Lats', 'Mid-Back'], instructions: ['Pull elbow toward hip pocket with a flat hinged spine.'], kcalEstimate: 30, cameraId: 'row' },
    { id: 'sx_lat_raise', name: 'Strict Lateral Raise', mode: 'reps', targetValue: 15, focusAreas: ['Side Delts'], instructions: ['Lift smoothly to shoulder height with light plates and no swing.'], kcalEstimate: 22, cameraId: 'lateral_raise' },
    { id: 'sx_rear_fly', name: 'Bent-Over Reverse Fly', mode: 'reps', targetValue: 15, focusAreas: ['Rear Delts', 'Upper Back'], instructions: ['Squeeze shoulder blades together at the top of each rep.'], kcalEstimate: 22, cameraId: 'row' },
    { id: 'sx_shrug', name: 'Dumbbell Shrug', mode: 'reps', targetValue: 18, focusAreas: ['Upper Traps'], instructions: ['Lift shoulders straight up, pause 1s, lower under control.'], kcalEstimate: 20, cameraId: 'row' },
    { id: 'sx_superman', name: 'Superman Hold', mode: 'time', targetValue: 30, focusAreas: ['Lower Back', 'Posture'], instructions: ['Lift chest and thighs gently off the mat and hold steadily.'], kcalEstimate: 18, cameraId: 'core_hold' },
  ],
  'Full Body': [
    { id: 'fb_goblet', name: 'Goblet Squat', mode: 'reps', targetValue: 15, focusAreas: ['Quads', 'Glutes', 'Core'], instructions: ['Hold dumbbell tight at chest; sit deep with flat heels.'], kcalEstimate: 34, cameraId: 'goblet_squat' },
    { id: 'fb_pushup', name: 'Standard Push-Ups', mode: 'reps', targetValue: 14, focusAreas: ['Chest', 'Triceps', 'Core'], instructions: ['Rigid plank line; lower until elbows hit 90 degrees.'], kcalEstimate: 28, cameraId: 'pushup' },
    { id: 'fb_row', name: 'Bent-Over Dumbbell Row', mode: 'reps', targetValue: 14, focusAreas: ['Lats', 'Back', 'Biceps'], instructions: ['Hinge torso flat and pull elbows back past ribs.'], kcalEstimate: 30, cameraId: 'row' },
    { id: 'fb_lunge', name: 'Reverse Lunge', mode: 'reps', targetValue: 14, focusAreas: ['Legs', 'Glutes'], instructions: ['Step back softly and drive vertically through front heel.'], kcalEstimate: 28, cameraId: 'reverse_lunge' },
    { id: 'fb_rdl', name: 'Dumbbell Romanian Deadlift', mode: 'reps', targetValue: 14, focusAreas: ['Hamstrings', 'Glutes'], instructions: ['Push hips back with flat spine and bells close to legs.'], kcalEstimate: 32, cameraId: 'rdl' },
    { id: 'fb_ohp', name: 'Standing Overhead Press', mode: 'reps', targetValue: 12, focusAreas: ['Shoulders', 'Triceps'], instructions: ['Press strictly overhead without arching lower back.'], kcalEstimate: 28, cameraId: 'overhead_press' },
    { id: 'fb_curl', name: 'Alternate Hammer Curl', mode: 'reps', targetValue: 16, focusAreas: ['Biceps', 'Forearms'], instructions: ['Keep elbows pinned and avoid torso momentum.'], kcalEstimate: 24, cameraId: 'curl' },
    { id: 'fb_lat', name: 'Lateral Raise', mode: 'reps', targetValue: 15, focusAreas: ['Side Delts'], instructions: ['Raise dumbbells to shoulder height under full control.'], kcalEstimate: 22, cameraId: 'lateral_raise' },
    { id: 'fb_situp', name: 'Full Sit-Up', mode: 'reps', targetValue: 16, focusAreas: ['Abs'], instructions: ['Feet planted flat; curl torso smoothly upright.'], kcalEstimate: 24, cameraId: 'situp' },
    { id: 'fb_climber', name: 'Mountain Climber', mode: 'reps', targetValue: 24, focusAreas: ['Core', 'Cardio'], instructions: ['Drive knees briskly toward chest in high plank.'], kcalEstimate: 28, cameraId: 'leg_raise' },
    { id: 'fb_glute', name: 'Glute Bridge', mode: 'reps', targetValue: 18, focusAreas: ['Glutes', 'Hamstrings'], instructions: ['Drive heels into floor and squeeze glutes 1s at top.'], kcalEstimate: 22, cameraId: 'leg_raise' },
    { id: 'fb_plank', name: 'Forearm Plank', mode: 'time', targetValue: 40, focusAreas: ['Core'], instructions: ['Hold a straight rigid plank line.'], kcalEstimate: 20, cameraId: 'core_hold' },
  ],
};

function isWarmupName(name: string): boolean {
  const n = name.toLowerCase();
  return n.includes('jumping jack') || n.includes('circle') || n.includes('warm') || n.includes('swing') || n.includes('side hop') || n.includes('high knee') || n.includes('clench') || n.includes('opener');
}

function isCooldownName(name: string): boolean {
  const n = name.toLowerCase();
  return n.includes('stretch') || n.includes('pose') || n.includes('cobra') || n.includes('cat-cow') || n.includes('twist left') || n.includes('twist right');
}

function minExerciseTargetFor(program: WorkoutProgram): number {
  if (program.bodyFocus === 'Full Body' || program.category === 'Full Body' || program.isChallenge) {
    return program.level === 3 ? 18 : program.level === 2 ? 16 : 14;
  }
  return program.level === 3 ? 16 : program.level === 2 ? 14 : 12;
}

/**
 * Structures EVERY program into Warm Up -> Training -> Cool Down
 * and guarantees a complete 12–18+ exercise session (never 5 exercises!).
 */
export function buildStructuredProgramSteps(program: WorkoutProgram): StructuredStep[] {
  if (program.isCustom) {
    return program.exercises.map((step) => ({
      ...step,
      instructions: [...step.instructions],
      focusAreas: [...step.focusAreas],
      section:
        (step as Partial<StructuredStep>).section ??
        (isWarmupName(step.name) ? 'Warm Up' : isCooldownName(step.name) ? 'Cool Down' : 'Training'),
    }));
  }

  const targetTotal = Math.min(30, Math.max(12, minExerciseTargetFor(program)));
  const warmUps: StructuredStep[] = [];
  const training: StructuredStep[] = [];
  const coolDowns: StructuredStep[] = [];
  const seen = new Set<string>();

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

  for (const step of program.exercises) {
    seen.add(norm(step.name));
    if (isWarmupName(step.name)) {
      warmUps.push({ ...step, instructions: [...step.instructions], focusAreas: [...step.focusAreas], section: 'Warm Up' });
    } else if (isCooldownName(step.name)) {
      coolDowns.push({ ...step, instructions: [...step.instructions], focusAreas: [...step.focusAreas], section: 'Cool Down' });
    } else {
      training.push({ ...step, instructions: [...step.instructions], focusAreas: [...step.focusAreas], section: 'Training' });
    }
  }

  const rawFocus = program.bodyFocus ?? 'Full Body';
  const focus =
    rawFocus === 'Glutes'
      ? 'Leg'
      : rawFocus === 'Back' || rawFocus === 'Shoulder'
        ? 'Shoulder & Back'
        : rawFocus === 'Fat Burn' || rawFocus === 'Mobility'
          ? 'Full Body'
          : rawFocus;

  const wuCandidates =
    focus === 'Forearm'
      ? [WARM_UP_POOL[4]!, WARM_UP_POOL[0]!, WARM_UP_POOL[2]!]
      : focus === 'Leg'
        ? [WARM_UP_POOL[3]!, WARM_UP_POOL[2]!, WARM_UP_POOL[0]!]
        : [WARM_UP_POOL[0]!, WARM_UP_POOL[1]!, WARM_UP_POOL[2]!];
  for (const wu of wuCandidates) {
    if (warmUps.length >= 2) break;
    if (!seen.has(norm(wu.name))) {
      seen.add(norm(wu.name));
      warmUps.push({ ...wu, instructions: [...wu.instructions], focusAreas: [...wu.focusAreas], section: 'Warm Up' });
    }
  }

  const cdPool =
    focus === 'Leg' ? COOL_DOWN_POOL.lower! : focus === 'Abs' ? COOL_DOWN_POOL.abs! : COOL_DOWN_POOL.upper!;
  for (const cd of cdPool) {
    if (coolDowns.length >= 3) break;
    if (!seen.has(norm(cd.name))) {
      seen.add(norm(cd.name));
      coolDowns.push({ ...cd, instructions: [...cd.instructions], focusAreas: [...cd.focusAreas], section: 'Cool Down' });
    }
  }

  const compPool = [
    ...(COMPLEMENTARY_POOL[focus] ?? []),
    ...(COMPLEMENTARY_POOL['Full Body'] ?? []),
  ];
  for (const cx of compPool) {
    if (warmUps.length + training.length + coolDowns.length >= targetTotal) break;
    if (!seen.has(norm(cx.name))) {
      seen.add(norm(cx.name));
      training.push({ ...cx, instructions: [...cx.instructions], focusAreas: [...cx.focusAreas], section: 'Training' });
    }
  }

  return [...warmUps, ...training, ...coolDowns];
}

export function estimateProgramMins(steps: ReadonlyArray<WorkoutStep>): number {
  const sec = steps.reduce((sum, s) => {
    const work = s.mode === 'time' ? s.targetValue : s.targetValue * 3 * (s.sets ?? 1);
    return sum + work + 20;
  }, 0);
  return Math.max(8, Math.round(sec / 60));
}
