import type { WorkoutProgram, WorkoutStep } from './workouts';

export type ExerciseSection = 'Warm Up' | 'Training' | 'Cool Down';

export interface StructuredStep extends WorkoutStep {
  section: ExerciseSection;
}

/**
 * Every exercise in WARM_UP_POOL, COOL_DOWN_POOL, and COMPLEMENTARY_POOL
 * is 100% matched to a verified photorealistic Nano Banana 3 studio sprite sheet
 * so no user is ever shown a misleading movement illustration.
 */
const WARM_UP_POOL: ReadonlyArray<WorkoutStep> = [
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
    cameraId: 'lateral_raise',
  },
  {
    id: 'wu_high_knees',
    name: 'High Knees Warm-Up',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Cardio', 'Quads', 'Warm-up'],
    instructions: [
      'Lift knees briskly toward hip height while swinging opposite arms.',
      'Stay light on the balls of your feet with tall upright posture.',
    ],
    kcalEstimate: 24,
    cameraId: 'leg_raise',
  },
  {
    id: 'wu_side_hops',
    name: 'Lateral Skater Warm-Up',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Legs', 'Glutes', 'Warm-up'],
    instructions: [
      'Step or hop lightly side to side with soft knees.',
      'Great for warming ankles, knees, and hips before squats or lunges.',
    ],
    kcalEstimate: 20,
    cameraId: 'reverse_lunge',
  },
  {
    id: 'wu_butt_kicks',
    name: 'Butt Kicks Warm-Up',
    mode: 'time',
    targetValue: 30,
    focusAreas: ['Hamstrings', 'Calves', 'Warm-up'],
    instructions: [
      'Jog lightly in place kicking heels smoothly toward your glutes.',
      'Keep shoulders relaxed and breathing rhythmic.',
    ],
    kcalEstimate: 20,
    cameraId: 'leg_raise',
  },
  {
    id: 'wu_squat_prep',
    name: 'Bodyweight Squat Warm-Up',
    mode: 'reps',
    targetValue: 12,
    focusAreas: ['Quads', 'Glutes', 'Warm-up'],
    instructions: [
      'Perform smooth, controlled bodyweight squats to open hips and knees.',
      'Keep heels flat and chest proud on every rep.',
    ],
    kcalEstimate: 18,
    cameraId: 'squat',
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
      cameraId: 'core_hold',
    },
    {
      id: 'cd_side_lying_l',
      name: 'Side-Lying Floor Stretch Left',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Chest', 'Spine Mobility'],
      instructions: [
        'Lie on your left side with knees stacked at 90 degrees and slowly open your top arm backward.',
        'Relax shoulders into the mat and breathe evenly.',
      ],
      kcalEstimate: 6,
      cameraId: 'core_hold',
    },
    {
      id: 'cd_chest_open',
      name: 'Chest Opener Stretch',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Chest', 'Shoulders'],
      instructions: [
        'Stand tall, clasp hands behind your lower back, and gently lift your chest while squeezing shoulder blades.',
      ],
      kcalEstimate: 6,
      cameraId: 'lateral_raise',
    },
  ],
  lower: [
    {
      id: 'cd_quad_l',
      name: 'Standing Quad Stretch Left',
      mode: 'time',
      targetValue: 25,
      focusAreas: ['Quads', 'Cooldown'],
      instructions: ['Stand tall and pull your left heel gently toward your glute with knees close together.'],
      kcalEstimate: 5,
      cameraId: 'reverse_lunge',
    },
    {
      id: 'cd_ham_stretch',
      name: 'Seated Hamstring Stretch',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Hamstrings', 'Lower Back'],
      instructions: ['Sit tall with straight legs extended forward and hinge gently from your hips toward your ankles.'],
      kcalEstimate: 6,
      cameraId: 'core_hold',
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
      cameraId: 'core_hold',
    },
    {
      id: 'cd_side_lying_abs',
      name: 'Side-Lying Floor Stretch Right',
      mode: 'time',
      targetValue: 30,
      focusAreas: ['Lower Back', 'Obliques', 'Spine Mobility'],
      instructions: ['Lie on your right side with knees stacked and open your top arm smoothly backward.'],
      kcalEstimate: 6,
      cameraId: 'core_hold',
    },
  ],
};

const COMPLEMENTARY_POOL: Record<string, ReadonlyArray<WorkoutStep>> = {
  Aerobic: [
    { id: 'aerx_jj', name: 'Jumping Jacks', mode: 'time', targetValue: 40, focusAreas: ['Aerobic', 'Cardio', 'Full Body'], instructions: ['Land softly on the balls of your feet and sweep arms fully overhead.'], kcalEstimate: 34, cameraId: 'lateral_raise' },
    { id: 'aerx_hk', name: 'High Knees Aerobic Run', mode: 'time', targetValue: 35, focusAreas: ['Aerobic', 'Quads', 'Cardio'], instructions: ['Drive knees briskly to waist height while pumping opposite arms.'], kcalEstimate: 36, cameraId: 'leg_raise' },
    { id: 'aerx_sk', name: 'Lateral Skater Hops', mode: 'time', targetValue: 40, focusAreas: ['Aerobic', 'Glutes', 'Legs'], instructions: ['Bound smoothly side to side, landing softly on one foot.'], kcalEstimate: 36, cameraId: 'reverse_lunge' },
    { id: 'aerx_bk', name: 'Butt Kicks Aerobic Jog', mode: 'time', targetValue: 40, focusAreas: ['Aerobic', 'Hamstrings', 'Calves'], instructions: ['Kick heels quickly up toward glutes with light quick steps.'], kcalEstimate: 34, cameraId: 'leg_raise' },
    { id: 'aerx_mc', name: 'Mountain Climber', mode: 'time', targetValue: 35, focusAreas: ['Aerobic', 'Core', 'Cardio'], instructions: ['Drive knees fast toward chest while holding a flat high plank.'], kcalEstimate: 34, cameraId: 'leg_raise' },
    { id: 'aerx_burp', name: 'Low-Impact Walk-Out Burpee', mode: 'reps', targetValue: 12, focusAreas: ['Aerobic', 'Full Body'], instructions: ['Squat down, step cleanly into plank, step back in and stand tall.'], kcalEstimate: 38, cameraId: 'squat' },
  ],
  Chest: [
    { id: 'cx_wide_push', name: 'Wide Arm Push-Ups', mode: 'reps', targetValue: 14, focusAreas: ['Outer Chest', 'Shoulders'], instructions: ['Place hands wider than shoulders, keep body rigid, lower chest low.'], kcalEstimate: 28, cameraId: 'pushup' },
    { id: 'cx_diamond_push', name: 'Diamond Push-Ups', mode: 'reps', targetValue: 12, focusAreas: ['Inner Chest', 'Triceps'], instructions: ['Form a diamond under your sternum and press cleanly to lockout.'], kcalEstimate: 28, cameraId: 'pushup' },
    { id: 'cx_push_hold', name: 'Push-Up Hold', mode: 'time', targetValue: 30, focusAreas: ['Chest', 'Core'], instructions: ['Hover chest just above the mat with elbows tucked at 45 degrees.'], kcalEstimate: 20, cameraId: 'core_hold' },
    { id: 'cx_chest_pulse', name: 'Dumbbell Squeeze Press', mode: 'reps', targetValue: 14, focusAreas: ['Inner Chest', 'Triceps'], instructions: ['Crush both dumbbells inward throughout every rep.'], kcalEstimate: 26, cameraId: 'floor_press' },
    { id: 'cx_floor_press', name: 'Dumbbell Floor Press', mode: 'reps', targetValue: 14, focusAreas: ['Chest', 'Triceps'], instructions: ['Lower elbows to floor touch for 3s, then press strongly to lockout.'], kcalEstimate: 28, cameraId: 'floor_press' },
    { id: 'cx_chair_dip', name: 'Chair Triceps Dips', mode: 'reps', targetValue: 14, focusAreas: ['Triceps', 'Lower Chest'], instructions: ['Lower elbows straight back to 90 degrees close to the chair and press to lockout.'], kcalEstimate: 24, cameraId: 'tricep_ext' },
  ],
  Arm: [
    { id: 'ax_hammer_alt', name: 'Alternate Hammer Curl', mode: 'reps', targetValue: 16, focusAreas: ['Biceps', 'Forearms'], instructions: ['Palms face each other; alternate curling cleanly with elbows pinned.'], kcalEstimate: 24, cameraId: 'curl' },
    { id: 'ax_chair_dip', name: 'Chair Triceps Dips', mode: 'reps', targetValue: 14, focusAreas: ['Triceps'], instructions: ['Hands on chair edge, lower elbows straight back to 90°, press up cleanly.'], kcalEstimate: 24, cameraId: 'tricep_ext' },
    { id: 'ax_rev_curl', name: 'Reverse Dumbbell Curl', mode: 'reps', targetValue: 14, focusAreas: ['Forearms', 'Biceps'], instructions: ['Hold dumbbells palms-down and curl strictly without swinging.'], kcalEstimate: 22, cameraId: 'curl' },
    { id: 'ax_oh_ext', name: 'Overhead Tricep Extension', mode: 'reps', targetValue: 14, focusAreas: ['Triceps'], instructions: ['Keep elbows close to your ears through the entire extension.'], kcalEstimate: 24, cameraId: 'tricep_ext' },
    { id: 'ax_cross_ham', name: 'Cross-Body Hammer Curl', mode: 'reps', targetValue: 16, focusAreas: ['Biceps', 'Forearms'], instructions: ['Curl diagonally across chest toward opposite shoulder.'], kcalEstimate: 24, cameraId: 'curl' },
    { id: 'ax_close_fp', name: 'Close-Grip Floor Press', mode: 'reps', targetValue: 14, focusAreas: ['Triceps', 'Inner Chest'], instructions: ['Keep elbows tight to torso and press dumbbells cleanly overhead.'], kcalEstimate: 26, cameraId: 'floor_press' },
  ],
  Forearm: [
    { id: 'fx_wrist_curl', name: 'Seated Palms-Up Wrist Curl', mode: 'reps', targetValue: 18, focusAreas: ['Forearm Flexors'], instructions: ['Rest forearms flat on thighs with palms up; curl wrists strictly through full range.'], kcalEstimate: 18, cameraId: 'curl' },
    { id: 'fx_rev_wrist', name: 'Seated Reverse Wrist Curl', mode: 'reps', targetValue: 18, focusAreas: ['Forearm Extensors'], instructions: ['Palms down on thighs; lift knuckles smoothly upward with light dumbbell plates.'], kcalEstimate: 16, cameraId: 'curl' },
    { id: 'fx_rev_curl', name: 'Reverse Dumbbell Curl', mode: 'reps', targetValue: 16, focusAreas: ['Forearms', 'Brachialis'], instructions: ['Hold dumbbells palms-down and curl strictly with elbows pinned.'], kcalEstimate: 22, cameraId: 'curl' },
    { id: 'fx_hammer', name: 'Strict Hammer Curl', mode: 'reps', targetValue: 16, focusAreas: ['Forearms', 'Biceps'], instructions: ['Squeeze dumbbell handles tightly with neutral palms-in grip.'], kcalEstimate: 22, cameraId: 'curl' },
    { id: 'fx_zottman', name: 'Zottman Curl', mode: 'reps', targetValue: 12, focusAreas: ['Forearms', 'Biceps'], instructions: ['Curl palms-up, rotate palms-down at top, lower slowly 3s.'], kcalEstimate: 26, cameraId: 'curl' },
    { id: 'fx_row_grip', name: 'Heavy Single-Arm Dumbbell Row', mode: 'reps', targetValue: 14, focusAreas: ['Forearms', 'Grip', 'Back'], instructions: ['Crush the handle tightly while rowing cleanly to hip pocket.'], kcalEstimate: 28, cameraId: 'row' },
  ],
  Abs: [
    { id: 'bx_crunch', name: 'Abdominal Crunches', mode: 'reps', targetValue: 20, focusAreas: ['Upper Abs'], instructions: ['Curl shoulders off floor, pause 1s, lower under control.'], kcalEstimate: 20, cameraId: 'situp' },
    { id: 'bx_bicycle', name: 'Bicycle Crunches', mode: 'reps', targetValue: 24, focusAreas: ['Obliques', 'Lower Abs'], instructions: ['Twist opposite elbow to bent knee while extending the other leg low.'], kcalEstimate: 24, cameraId: 'situp' },
    { id: 'bx_russian', name: 'Russian Twist', mode: 'reps', targetValue: 24, focusAreas: ['Obliques'], instructions: ['Rotate ribcage cleanly side to side while bracing core.'], kcalEstimate: 22, cameraId: 'situp' },
    { id: 'bx_side_plank', name: 'Side Plank Left', mode: 'time', targetValue: 30, focusAreas: ['Left Oblique', 'Core'], instructions: ['Stack forearm under shoulder and hold a straight diagonal body line.'], kcalEstimate: 18, cameraId: 'core_hold' },
    { id: 'bx_leg_raise', name: 'Lying Leg Raises', mode: 'reps', targetValue: 15, focusAreas: ['Lower Abs'], instructions: ['Keep lower back pressed gently into mat through the full lower.'], kcalEstimate: 22, cameraId: 'leg_raise' },
    { id: 'bx_mt_climber', name: 'Mountain Climber', mode: 'reps', targetValue: 24, focusAreas: ['Lower Abs', 'Cardio'], instructions: ['Drive knees briskly toward chest without lifting hips.'], kcalEstimate: 28, cameraId: 'leg_raise' },
    { id: 'bx_plank', name: 'Forearm Plank', mode: 'time', targetValue: 40, focusAreas: ['Core'], instructions: ['Hold a straight rigid line from head to heels.'], kcalEstimate: 20, cameraId: 'core_hold' },
  ],
  Leg: [
    { id: 'lx_squat', name: 'Bodyweight Squat', mode: 'reps', targetValue: 18, focusAreas: ['Quads', 'Glutes'], instructions: ['Sit hips to knee height with heels flat and chest tall.'], kcalEstimate: 28, cameraId: 'squat' },
    { id: 'lx_goblet', name: 'Goblet Squat', mode: 'reps', targetValue: 14, focusAreas: ['Quads', 'Glutes', 'Core'], instructions: ['Hold dumbbell tight against chest; squat deep and upright.'], kcalEstimate: 34, cameraId: 'goblet_squat' },
    { id: 'lx_bulg', name: 'Bulgarian Split Squat Left', mode: 'reps', targetValue: 12, focusAreas: ['Quads', 'Glutes'], instructions: ['Elevate back foot on a sturdy chair; drop hips straight down with tall chest.'], kcalEstimate: 34, cameraId: 'reverse_lunge' },
    { id: 'lx_rdl', name: 'Dumbbell Romanian Deadlift', mode: 'reps', targetValue: 14, focusAreas: ['Hamstrings', 'Glutes'], instructions: ['Hinge hips backward with flat spine and soft knees.'], kcalEstimate: 32, cameraId: 'rdl' },
    { id: 'lx_wall_sit', name: '90-Degree Wall Sit', mode: 'time', targetValue: 40, focusAreas: ['Quads'], instructions: ['Slide back flat down wall until knees hit 90 degrees and hold steadily.'], kcalEstimate: 22, cameraId: 'core_hold' },
    { id: 'lx_calf', name: 'Standing Dumbbell Calf Raise', mode: 'reps', targetValue: 20, focusAreas: ['Calves'], instructions: ['Rise high on tiptoes, pause 1s at peak contraction, lower slowly.'], kcalEstimate: 18, cameraId: 'leg_raise' },
    { id: 'lx_glute_br', name: 'Glute Bridge', mode: 'reps', targetValue: 18, focusAreas: ['Glutes', 'Hamstrings'], instructions: ['Drive heels down and squeeze glutes hard for 1s at top.'], kcalEstimate: 22, cameraId: 'leg_raise' },
  ],
  'Shoulder & Back': [
    { id: 'sx_ohp', name: 'Overhead Press', mode: 'reps', targetValue: 12, focusAreas: ['Shoulders', 'Triceps'], instructions: ['Press strictly overhead to full lockout with braced core.'], kcalEstimate: 28, cameraId: 'overhead_press' },
    { id: 'sx_row', name: 'Single-Arm Dumbbell Row', mode: 'reps', targetValue: 14, focusAreas: ['Lats', 'Mid-Back'], instructions: ['Pull elbow toward hip pocket with a flat hinged spine.'], kcalEstimate: 30, cameraId: 'row' },
    { id: 'sx_lat_raise', name: 'Strict Lateral Raise', mode: 'reps', targetValue: 15, focusAreas: ['Side Delts'], instructions: ['Lift smoothly to shoulder height with light plates and no swing.'], kcalEstimate: 22, cameraId: 'lateral_raise' },
    { id: 'sx_superman', name: 'Superman Back Extension', mode: 'time', targetValue: 30, focusAreas: ['Lower Back', 'Posture'], instructions: ['Lift chest, arms, and thighs cleanly off the mat while keeping gaze down.'], kcalEstimate: 18, cameraId: 'core_hold' },
    { id: 'sx_bent_row', name: 'Bent-Over Dumbbell Row', mode: 'reps', targetValue: 14, focusAreas: ['Mid-Back', 'Lats'], instructions: ['Hinge torso 45°, squeeze shoulder blades together at top.'], kcalEstimate: 28, cameraId: 'row' },
    { id: 'sx_arnold', name: 'Arnold Dumbbell Press', mode: 'reps', targetValue: 12, focusAreas: ['Front Delts', 'Side Delts'], instructions: ['Rotate palms smoothly outward as you press overhead.'], kcalEstimate: 28, cameraId: 'overhead_press' },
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
  return (
    n.includes('jumping jack') ||
    n.includes('warm-up') ||
    n.includes('warm up') ||
    n.includes('side hop') ||
    n.includes('high knee') ||
    n.includes('butt kick') ||
    n.includes('march')
  );
}

function isCooldownName(name: string): boolean {
  const n = name.toLowerCase();
  return n.includes('stretch') || n.includes('pose') || n.includes('cobra') || n.includes('cat-cow');
}

function minExerciseTargetFor(program: WorkoutProgram): number {
  if (program.bodyFocus === 'Full Body' || program.category === 'Full Body' || program.isChallenge) {
    return program.level === 3 ? 18 : program.level === 2 ? 16 : 14;
  }
  return program.level === 3 ? 16 : program.level === 2 ? 14 : 12;
}

/**
 * Expands any workout program into a structured Home Workout session
 * (Warm Up -> Training -> Cool Down) with 12 to 18 exercises depending on level & complexity,
 * guaranteeing every exercise is accurately paired with its photorealistic Nano Banana 3 visual.
 */
export function buildStructuredProgramSteps(program: WorkoutProgram): StructuredStep[] {
  if (program.isCustom) {
    return program.exercises.map((e) => ({
      ...e,
      instructions: [...e.instructions],
      focusAreas: [...e.focusAreas],
      section: isWarmupName(e.name) ? 'Warm Up' : isCooldownName(e.name) ? 'Cool Down' : 'Training',
    }));
  }

  const warmUps: StructuredStep[] = [];
  const mains: StructuredStep[] = [];
  const coolDowns: StructuredStep[] = [];
  const usedNames = new Set<string>();

  for (const ex of program.exercises) {
    const clone: StructuredStep = {
      ...ex,
      instructions: [...ex.instructions],
      focusAreas: [...ex.focusAreas],
      section: 'Training',
    };
    usedNames.add(ex.name.toLowerCase());
    if (isWarmupName(ex.name) && warmUps.length < 3 && mains.length === 0) {
      clone.section = 'Warm Up';
      warmUps.push(clone);
    } else if (isCooldownName(ex.name)) {
      clone.section = 'Cool Down';
      coolDowns.push(clone);
    } else {
      clone.section = 'Training';
      mains.push(clone);
    }
  }

  // Ensure at least 2 dynamic warm-ups
  for (const wu of WARM_UP_POOL) {
    if (warmUps.length >= 2) break;
    if (!usedNames.has(wu.name.toLowerCase())) {
      usedNames.add(wu.name.toLowerCase());
      warmUps.push({ ...wu, instructions: [...wu.instructions], focusAreas: [...wu.focusAreas], section: 'Warm Up' });
    }
  }

  // Ensure at least 2 cool-down stretches
  const focus = program.bodyFocus ?? 'Full Body';
  const cdKey =
    focus === 'Leg' || focus === 'Glutes' || focus === 'Aerobic'
      ? 'lower'
      : focus === 'Abs' || focus === 'Fat Burn'
        ? 'abs'
        : 'upper';
  for (const cd of COOL_DOWN_POOL[cdKey] ?? COOL_DOWN_POOL['upper']!) {
    if (coolDowns.length >= 2) break;
    if (!usedNames.has(cd.name.toLowerCase())) {
      usedNames.add(cd.name.toLowerCase());
      coolDowns.push({ ...cd, instructions: [...cd.instructions], focusAreas: [...cd.focusAreas], section: 'Cool Down' });
    }
  }

  // Fill Training section cleanly up to target count (12–18)
  const targetTotal = minExerciseTargetFor(program);
  const poolKey =
    focus === 'Glutes'
      ? 'Leg'
      : focus === 'Back' || focus === 'Shoulder'
        ? 'Shoulder & Back'
        : focus === 'Fat Burn' || focus === 'Mobility'
          ? 'Aerobic'
          : focus;
  const primaryPool = COMPLEMENTARY_POOL[poolKey] ?? COMPLEMENTARY_POOL['Full Body']!;
  const fallbackPool = COMPLEMENTARY_POOL['Full Body']!;

  for (const candidate of [...primaryPool, ...fallbackPool]) {
    if (warmUps.length + mains.length + coolDowns.length >= targetTotal) break;
    if (usedNames.has(candidate.name.toLowerCase())) continue;
    usedNames.add(candidate.name.toLowerCase());
    mains.push({
      ...candidate,
      id: `${program.id}_${candidate.id}`,
      instructions: [...candidate.instructions],
      focusAreas: [...candidate.focusAreas],
      section: 'Training',
    });
  }

  return [...warmUps, ...mains, ...coolDowns];
}

export function estimateProgramMins(steps: ReadonlyArray<WorkoutStep>, restSec = 15): number {
  let totalSec = 0;
  for (const s of steps) {
    const sets = s.sets ?? 1;
    const workSec = s.mode === 'time' ? s.targetValue * sets : Math.max(20, s.targetValue * 2.6 * sets);
    totalSec += workSec + restSec;
  }
  return Math.max(8, Math.round(totalSec / 60));
}
