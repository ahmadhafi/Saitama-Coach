import type { CameraExerciseId } from '../cv/types';
import type { CustomProgramData, UserProfile } from './types';
import { BODY_FOCUS_PROGRAMS } from './bodyFocusPrograms';
import { EXTRA_HOME_PROGRAMS } from './extraHomePrograms';

export type ChallengeCategory = 'All' | 'Build Muscle' | 'Lose Weight' | 'Full Body';
export type BodyFocusArea =
  | 'Aerobic'
  | 'Abs'
  | 'Arm'
  | 'Forearm'
  | 'Chest'
  | 'Leg'
  | 'Glutes'
  | 'Back'
  | 'Shoulder'
  | 'Shoulder & Back'
  | 'Full Body'
  | 'Fat Burn'
  | 'Mobility';

export interface WorkoutStep {
  id: string;
  name: string;
  mode: 'reps' | 'time';
  targetValue: number; // reps or seconds
  sets?: number;
  cameraId?: CameraExerciseId;
  focusAreas: string[];
  instructions: string[];
  kcalEstimate: number;
}

export interface WorkoutProgram {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  daysTotal: number;
  durationMins: number;
  category: Exclude<ChallengeCategory, 'All'>;
  bodyFocus?: BodyFocusArea;
  level: 1 | 2 | 3; // 1=Beginner, 2=Intermediate, 3=Advanced
  equipment: 'Dumbbells (<=20 kg)' | 'No Equipment' | 'Mixed';
  isChallenge: boolean;
  isCustom?: boolean;
  defaultRestSec?: number;
  cardTone: 'cobalt' | 'slate' | 'teal' | 'charcoal';
  exercises: WorkoutStep[];
}

export const WORKOUT_PROGRAMS: ReadonlyArray<WorkoutProgram> = [
  {
    id: 'nogym_upper_max',
    title: 'No-Gym Day 1: Upper Push & Pull',
    subtitle: 'Full chest, back, shoulders & arms using only your adjustable dumbbells (no bench needed).',
    image: './images/challenge-dumbbell.jpg',
    daysTotal: 28,
    durationMins: 32,
    category: 'Build Muscle',
    bodyFocus: 'Chest',
    level: 2,
    equipment: 'Dumbbells (<=20 kg)',
    isChallenge: true,
    cardTone: 'cobalt',
    exercises: [
      {
        id: 'floor_press',
        name: 'Dumbbell Floor Press (3-1-1 Tempo)',
        mode: 'reps',
        targetValue: 10,
        sets: 4,
        focusAreas: ['Chest', 'Triceps', 'Front Delts'],
        instructions: [
          'Lie flat on the floor with knees bent and elbows at 45 degrees from your torso.',
          'Lower slowly for 3 seconds until triceps lightly touch the floor, pause 1 second, then press to lockout.',
          'Start with 1.5 kg or 2 kg plates per side; increase by 1.25 kg once all 4 sets reach 12 clean reps.',
        ],
        kcalEstimate: 42,
      },
      {
        id: 'one_arm_row',
        name: 'Single-Arm Dumbbell Row',
        mode: 'reps',
        targetValue: 12,
        sets: 4,
        focusAreas: ['Lats', 'Mid-Back', 'Biceps'],
        instructions: [
          'Hinge forward with one hand braced on a sturdy chair or your front thigh and spine flat.',
          'Pull the dumbbell back toward your hip pocket, squeeze your back for 1 second, then lower slowly.',
          'Perform 12 reps on each arm (load heavier plates on one handle if needed).',
        ],
        kcalEstimate: 44,
      },
      {
        id: 'overhead_press',
        name: 'Standing Dumbbell Overhead Press',
        mode: 'reps',
        targetValue: 10,
        sets: 3,
        cameraId: 'overhead_press',
        focusAreas: ['Shoulders', 'Triceps', 'Core'],
        instructions: [
          'Brace glutes and abs tight with knees straight; rack dumbbells at shoulder height.',
          'Press strictly overhead to full elbow lockout without leaning back.',
          'AI Camera checks lockout and prevents lumbar arch or knee dip.',
        ],
        kcalEstimate: 38,
      },
      {
        id: 'squeeze_press',
        name: 'Floor Dumbbell Squeeze Press',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        focusAreas: ['Inner Chest', 'Triceps'],
        instructions: [
          'Press both dumbbells firmly together over your chest throughout the entire movement.',
          'Lower slowly to your sternum and drive back up while squeezing inward for maximum chest tension without a bench.',
        ],
        kcalEstimate: 30,
      },
      {
        id: 'lateral_raise',
        name: 'Strict Dumbbell Lateral Raise',
        mode: 'reps',
        targetValue: 15,
        sets: 3,
        focusAreas: ['Side Delts', 'Shoulders'],
        instructions: [
          'Use light plates (1.25 kg per side) so you never swing your torso.',
          'Raise arms out to shoulder height with a slight elbow bend, pause 1 second, lower for 3 seconds.',
        ],
        kcalEstimate: 24,
      },
      {
        id: 'curl_tricep_superset',
        name: 'Hammer Curl + Overhead Tricep Ext',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        focusAreas: ['Biceps', 'Triceps', 'Forearms'],
        instructions: [
          'Perform 12 strict hammer curls with elbows pinned to your ribs.',
          'Immediately hold one dumbbell overhead with both hands and perform 12 tricep extensions.',
        ],
        kcalEstimate: 28,
      },
    ],
  },
  {
    id: 'nogym_lower_max',
    title: 'No-Gym Day 2: Lower Power & Glutes',
    subtitle: 'Heavy legs & posterior chain using adjustable dumbbells + the padded barbell connector.',
    image: './images/challenge-lowerbody.jpg',
    daysTotal: 28,
    durationMins: 34,
    category: 'Build Muscle',
    bodyFocus: 'Leg',
    level: 2,
    equipment: 'Dumbbells (<=20 kg)',
    isChallenge: true,
    cardTone: 'teal',
    exercises: [
      {
        id: 'goblet_squat',
        name: 'Heavy Goblet Squat (3s Down)',
        mode: 'reps',
        targetValue: 12,
        sets: 4,
        cameraId: 'goblet_squat',
        focusAreas: ['Quadriceps', 'Glutes', 'Core'],
        instructions: [
          'Stack your heaviest plates onto one dumbbell handle and hold it vertically tight against your upper chest.',
          'Lower for 3 seconds until hips reach knee level, pause 1 second, then drive up through flat heels.',
        ],
        kcalEstimate: 50,
      },
      {
        id: 'rdl',
        name: 'Connector-Barbell / DB Romanian Deadlift',
        mode: 'reps',
        targetValue: 12,
        sets: 4,
        cameraId: 'rdl',
        focusAreas: ['Hamstrings', 'Glutes', 'Lower Back'],
        instructions: [
          'Connect both handles with your foam barbell tube (or hold both dumbbells) to load 15-35 kg safely.',
          'Keep knees softly bent and push hips straight back until the bar passes below your knees with a flat back.',
          'Squeeze glutes to stand tall without leaning backward.',
        ],
        kcalEstimate: 48,
      },
      {
        id: 'reverse_lunge',
        name: 'Dumbbell Reverse Lunge (Unilateral)',
        mode: 'reps',
        targetValue: 16,
        sets: 3,
        cameraId: 'reverse_lunge',
        focusAreas: ['Quadriceps', 'Glutes', 'Balance'],
        instructions: [
          'Hold a dumbbell in each hand; step one foot back and lower until both knees form 90 degrees.',
          'Single-leg loading doubles intensity so 8-12 kg per hand builds real leg strength (8 reps/leg).',
        ],
        kcalEstimate: 46,
      },
      {
        id: 'glute_bridge',
        name: 'Connector-Barbell Weighted Glute Bridge',
        mode: 'reps',
        targetValue: 15,
        sets: 3,
        focusAreas: ['Glutes', 'Hamstrings', 'Core'],
        instructions: [
          'Place the foam-padded connector barbell (or a heavy dumbbell) securely across your hip crease.',
          'Drive heels into the floor, lift hips until torso and thighs align, pause 2 seconds at top.',
        ],
        kcalEstimate: 34,
      },
      {
        id: 'sumo_goblet',
        name: 'Sumo Dumbbell Goblet Squat',
        mode: 'reps',
        targetValue: 15,
        sets: 3,
        cameraId: 'goblet_squat',
        focusAreas: ['Inner Thighs', 'Glutes', 'Quads'],
        instructions: [
          'Take a wide stance with toes angled out 30 degrees and hold one heavy dumbbell vertically.',
          'Sit deep keeping chest upright, pause 1 second at the bottom, and drive through heels.',
        ],
        kcalEstimate: 34,
      },
    ],
  },
  {
    id: 'nogym_fullbody_max',
    title: 'No-Gym Day 3: Full Body Hypertrophy',
    subtitle: 'Connector-barbell compounds, core strength & AI posture checks for balanced growth.',
    image: './images/challenge-fullbody.jpg',
    daysTotal: 28,
    durationMins: 30,
    category: 'Full Body',
    bodyFocus: 'Full Body',
    level: 2,
    equipment: 'Dumbbells (<=20 kg)',
    isChallenge: true,
    cardTone: 'slate',
    exercises: [
      {
        id: 'goblet_squat',
        name: 'Connector-Barbell / Goblet Front Squat',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'goblet_squat',
        focusAreas: ['Quadriceps', 'Glutes', 'Upper Back'],
        instructions: [
          'Hold dumbbells at shoulder rack or goblet position and squat to full depth with upright chest.',
          'Control the descent for 3 seconds and explode up cleanly.',
        ],
        kcalEstimate: 44,
      },
      {
        id: 'barbell_row',
        name: 'Connector-Barbell Bent-Over Row',
        mode: 'reps',
        targetValue: 12,
        sets: 4,
        focusAreas: ['Back', 'Rear Delts', 'Biceps'],
        instructions: [
          'Attach both handles with the foam connector tube and hinge forward 45 degrees with flat back.',
          'Row the bar to your lower ribs, squeeze shoulder blades for 1 second, lower under control.',
        ],
        kcalEstimate: 42,
      },
      {
        id: 'pushup',
        name: 'Strict Tempo Push-up',
        mode: 'reps',
        targetValue: 15,
        sets: 3,
        cameraId: 'pushup',
        focusAreas: ['Chest', 'Triceps', 'Core'],
        instructions: [
          'Keep a rigid plank line from head to heels and lower chest near the floor under AI camera.',
          'Press to full elbow lockout without letting hips sag.',
        ],
        kcalEstimate: 36,
      },
      {
        id: 'situp',
        name: 'Full Sit-up (AI Form)',
        mode: 'reps',
        targetValue: 18,
        sets: 3,
        cameraId: 'situp',
        focusAreas: ['Abs', 'Core'],
        instructions: [
          'Feet planted flat, curl smoothly all the way upright and control the descent back to the mat.',
        ],
        kcalEstimate: 30,
      },
      {
        id: 'plank',
        name: 'Weighted / Strict Forearm Plank',
        mode: 'time',
        targetValue: 45,
        sets: 2,
        focusAreas: ['Deep Core', 'Abs', 'Shoulders'],
        instructions: [
          'Squeeze glutes, brace abs hard, and keep a straight head-to-heel line for 45 seconds.',
        ],
        kcalEstimate: 22,
      },
    ],
  },
  {
    id: 'nogym_metabolic_max',
    title: 'No-Gym Day 4: Lean Conditioning & Core',
    subtitle: 'High-output dumbbell + bodyweight circuit to burn fat and build athletic stamina.',
    image: './images/challenge-abs.jpg',
    daysTotal: 28,
    durationMins: 22,
    category: 'Lose Weight',
    bodyFocus: 'Abs',
    level: 2,
    equipment: 'Dumbbells (<=20 kg)',
    isChallenge: false,
    cardTone: 'charcoal',
    exercises: [
      {
        id: 'squat',
        name: 'Bodyweight Squat (Fast Clean Reps)',
        mode: 'reps',
        targetValue: 20,
        sets: 3,
        cameraId: 'squat',
        focusAreas: ['Legs', 'Cardio', 'Glutes'],
        instructions: [
          'Hit full depth on every rep under AI camera with brisk, controlled tempo.',
        ],
        kcalEstimate: 40,
      },
      {
        id: 'overhead_press',
        name: 'Dumbbell Push-to-Press / Overhead Press',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'overhead_press',
        focusAreas: ['Shoulders', 'Triceps', 'Conditioning'],
        instructions: [
          'Use moderate plates (5-8 kg per hand) and press cleanly to full overhead lockout.',
        ],
        kcalEstimate: 38,
      },
      {
        id: 'pushup',
        name: 'Strict Push-up',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'pushup',
        focusAreas: ['Chest', 'Arms', 'Core'],
        instructions: [
          'Maintain straight body line and full chest depth on every rep.',
        ],
        kcalEstimate: 34,
      },
      {
        id: 'mountain_climber',
        name: 'Mountain Climber Sprint',
        mode: 'time',
        targetValue: 35,
        sets: 3,
        focusAreas: ['Abs', 'Cardio'],
        instructions: [
          'Drive knees briskly toward chest from a rigid high plank without bouncing hips.',
        ],
        kcalEstimate: 36,
      },
      {
        id: 'leg_raise_finisher',
        name: 'Lying Leg Raises Finisher',
        mode: 'reps',
        targetValue: 16,
        sets: 2,
        cameraId: 'leg_raise',
        focusAreas: ['Lower Abs', 'Deep Core'],
        instructions: [
          'Keep lower back glued flat to the mat while raising straight legs to 90 degrees and lowering slowly.',
        ],
        kcalEstimate: 24,
      },
    ],
  },
  {
    id: 'dumbbell_ripped_30',
    title: 'Get Ripped With Dumbbell',
    subtitle: '30-day strength & lean muscle plan using your 20 kg adjustable dumbbells.',
    image: './images/challenge-dumbbell.jpg',
    daysTotal: 30,
    durationMins: 26,
    category: 'Build Muscle',
    level: 2,
    equipment: 'Dumbbells (<=20 kg)',
    isChallenge: true,
    cardTone: 'teal',
    exercises: [
      {
        id: 'goblet_squat',
        name: 'Goblet Squat',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'goblet_squat',
        focusAreas: ['Quadriceps', 'Glutes', 'Core'],
        instructions: [
          'Hold one dumbbell vertically tight against your upper chest with elbows tucked down.',
          'Sit hips back and down until hip crease reaches knee height while keeping chest upright.',
          'Drive smoothly back to full standing lockout with heels flat.',
        ],
        kcalEstimate: 42,
      },
      {
        id: 'one_arm_row',
        name: 'Bent Over Dumbbell Row',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        focusAreas: ['Back', 'Shoulders', 'Traps'],
        instructions: [
          'Stand with feet shoulder-width apart, hinge forward at the hips with a flat back.',
          'Hold dumbbells at arm length, pull elbows back toward your hip pockets.',
          'Squeeze shoulder blades for 1 second, then lower under control.',
        ],
        kcalEstimate: 36,
      },
      {
        id: 'overhead_press',
        name: 'Arnold / Overhead Dumbbell Press',
        mode: 'reps',
        targetValue: 10,
        sets: 3,
        cameraId: 'overhead_press',
        focusAreas: ['Shoulders', 'Triceps', 'Upper Chest'],
        instructions: [
          'Rack dumbbells at shoulder height with knees locked straight and core braced.',
          'Press strictly overhead to full elbow lockout without leaning backward or dipping knees.',
          'Lower with control back to shoulder rack.',
        ],
        kcalEstimate: 35,
      },
      {
        id: 'rdl',
        name: 'Romanian Deadlift',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'rdl',
        focusAreas: ['Hamstrings', 'Glutes', 'Lower Back'],
        instructions: [
          'Maintain a slight soft knee bend and slide dumbbells closely down your thighs and shins.',
          'Push hips straight backward until you feel a full hamstring stretch below knee height.',
          'Drive hips forward to stand tall without arching backward.',
        ],
        kcalEstimate: 40,
      },
      {
        id: 'reverse_lunge',
        name: 'Dumbbell Reverse Lunge',
        mode: 'reps',
        targetValue: 16,
        sets: 3,
        cameraId: 'reverse_lunge',
        focusAreas: ['Quadriceps', 'Glutes', 'Hamstrings'],
        instructions: [
          'Step one foot backward and lower straight down until both knees reach ~90 degrees.',
          'Keep torso tall and front heel glued to the floor (8 reps per leg).',
          'Drive through your front heel back to standing.',
        ],
        kcalEstimate: 44,
      },
      {
        id: 'floor_press',
        name: 'Dumbbell Floor Press',
        mode: 'reps',
        targetValue: 10,
        sets: 3,
        focusAreas: ['Chest', 'Triceps', 'Front Delts'],
        instructions: [
          'Lie flat on your back with knees bent and feet planted.',
          'Lower elbows at 45 degrees from your ribs until triceps lightly touch the floor.',
          'Pause 1 second on the floor, then press smoothly to lockout.',
        ],
        kcalEstimate: 34,
      },
      {
        id: 'plank',
        name: 'Forearm Plank Hold',
        mode: 'time',
        targetValue: 45,
        sets: 2,
        focusAreas: ['Abs', 'Core', 'Shoulders'],
        instructions: [
          'Stack elbows directly under shoulders and squeeze glutes and quads.',
          'Keep a straight head-to-heel line without letting hips sag.',
        ],
        kcalEstimate: 22,
      },
    ],
  },
  {
    id: 'belly_fat_14',
    title: 'Intense Belly Fat Burn',
    subtitle: '14-day high-output core & metabolic circuit with AI posture checks.',
    image: './images/challenge-abs.jpg',
    daysTotal: 14,
    durationMins: 16,
    category: 'Lose Weight',
    level: 2,
    equipment: 'No Equipment',
    isChallenge: true,
    cardTone: 'charcoal',
    exercises: [
      {
        id: 'squat',
        name: 'Bodyweight Squat',
        mode: 'reps',
        targetValue: 20,
        sets: 2,
        cameraId: 'squat',
        focusAreas: ['Quadriceps', 'Glutes', 'Cardio'],
        instructions: [
          'Stand tall with feet shoulder-width apart and heels flat.',
          'Drop hips to knee height with chest upright, then stand to full lockout.',
        ],
        kcalEstimate: 35,
      },
      {
        id: 'situp',
        name: 'Full Sit-up',
        mode: 'reps',
        targetValue: 16,
        sets: 2,
        cameraId: 'situp',
        focusAreas: ['Abs', 'Hip Flexors'],
        instructions: [
          'Lie flat with knees bent 90 degrees and feet grounded.',
          'Curl smoothly all the way upright without lifting feet, then return shoulders to floor.',
        ],
        kcalEstimate: 30,
      },
      {
        id: 'mountain_climber',
        name: 'Mountain Climber',
        mode: 'time',
        targetValue: 30,
        sets: 2,
        focusAreas: ['Abs', 'Cardio', 'Shoulders'],
        instructions: [
          'Hold a rigid high plank with wrists under shoulders.',
          'Drive alternating knees briskly toward your chest while keeping hips level.',
        ],
        kcalEstimate: 32,
      },
      {
        id: 'leg_raises',
        name: 'Lying Leg Raises',
        mode: 'reps',
        targetValue: 16,
        sets: 2,
        cameraId: 'leg_raise',
        focusAreas: ['Lower Abs', 'Abs'],
        instructions: [
          'Press lower back flat into the mat and raise straight legs smoothly to 90 degrees.',
          'Lower slowly under control without letting feet slam onto the floor.',
        ],
        kcalEstimate: 24,
      },
      {
        id: 'side_plank_l',
        name: 'Side Plank Left',
        mode: 'time',
        targetValue: 30,
        focusAreas: ['Obliques', 'Core'],
        instructions: ['Stack left forearm under shoulder and lift hips into a crisp straight diagonal line.'],
        kcalEstimate: 18,
      },
      {
        id: 'side_plank_r',
        name: 'Side Plank Right',
        mode: 'time',
        targetValue: 30,
        focusAreas: ['Obliques', 'Core'],
        instructions: ['Stack right forearm under shoulder and keep hips elevated with tight obliques.'],
        kcalEstimate: 18,
      },
    ],
  },
  {
    id: 'full_body_shred_28',
    title: 'Full Body Shred',
    subtitle: '28-day Saitama-aligned full body bodyweight conditioning.',
    image: './images/challenge-fullbody.jpg',
    daysTotal: 28,
    durationMins: 20,
    category: 'Full Body',
    level: 2,
    equipment: 'No Equipment',
    isChallenge: true,
    cardTone: 'cobalt',
    exercises: [
      {
        id: 'pushup',
        name: 'Strict Push-up',
        mode: 'reps',
        targetValue: 15,
        sets: 3,
        cameraId: 'pushup',
        focusAreas: ['Chest', 'Triceps', 'Core'],
        instructions: [
          'Hold a rigid plank line and lower chest until elbows reach 90 degrees.',
          'Press smoothly to full lockout without hip sag.',
        ],
        kcalEstimate: 38,
      },
      {
        id: 'squat',
        name: 'Strict Bodyweight Squat',
        mode: 'reps',
        targetValue: 20,
        sets: 3,
        cameraId: 'squat',
        focusAreas: ['Quadriceps', 'Glutes'],
        instructions: ['Reach hip crease to knee level with flat heels and tall chest.'],
        kcalEstimate: 42,
      },
      {
        id: 'situp',
        name: 'Strict Sit-up',
        mode: 'reps',
        targetValue: 20,
        sets: 3,
        cameraId: 'situp',
        focusAreas: ['Abs', 'Core'],
        instructions: ['Keep feet planted, rise all the way up, and touch shoulders back down.'],
        kcalEstimate: 34,
      },
      {
        id: 'reverse_lunge',
        name: 'Bodyweight Reverse Lunge',
        mode: 'reps',
        targetValue: 16,
        sets: 2,
        cameraId: 'reverse_lunge',
        focusAreas: ['Quadriceps', 'Glutes'],
        instructions: ['Step back smoothly, drop rear knee near floor, keep torso tall.'],
        kcalEstimate: 36,
      },
      {
        id: 'plank',
        name: 'Forearm Plank',
        mode: 'time',
        targetValue: 45,
        sets: 2,
        focusAreas: ['Abs', 'Core'],
        instructions: ['Maintain rigid posture from shoulders to heels.'],
        kcalEstimate: 22,
      },
    ],
  },
  {
    id: 'lower_body_28',
    title: 'Lower Body Challenge',
    subtitle: '28-day leg strength & running durability builder.',
    image: './images/challenge-lowerbody.jpg',
    daysTotal: 28,
    durationMins: 22,
    category: 'Build Muscle',
    level: 2,
    equipment: 'Mixed',
    isChallenge: true,
    cardTone: 'slate',
    exercises: [
      {
        id: 'squat',
        name: 'Bodyweight Squat Warm-Up',
        mode: 'reps',
        targetValue: 15,
        sets: 2,
        cameraId: 'squat',
        focusAreas: ['Quadriceps', 'Glutes'],
        instructions: ['Full depth warm-up squats with controlled 2-second lowering.'],
        kcalEstimate: 28,
      },
      {
        id: 'goblet_squat',
        name: 'Goblet Squat',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'goblet_squat',
        focusAreas: ['Quadriceps', 'Glutes', 'Core'],
        instructions: ['Keep dumbbell locked at sternum and hit full depth every rep.'],
        kcalEstimate: 44,
      },
      {
        id: 'rdl',
        name: 'Romanian Deadlift',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        cameraId: 'rdl',
        focusAreas: ['Hamstrings', 'Glutes'],
        instructions: ['Hinge at hips with soft knees and dumbbells grazing shins.'],
        kcalEstimate: 40,
      },
      {
        id: 'reverse_lunge',
        name: 'Reverse Lunge',
        mode: 'reps',
        targetValue: 16,
        sets: 3,
        cameraId: 'reverse_lunge',
        focusAreas: ['Quadriceps', 'Glutes'],
        instructions: ['8 clean reps per leg with upright posture and flat front heel.'],
        kcalEstimate: 44,
      },
      {
        id: 'glute_bridge',
        name: 'Weighted Glute Bridge',
        mode: 'reps',
        targetValue: 12,
        sets: 3,
        focusAreas: ['Glutes', 'Hamstrings'],
        instructions: ['Drive through heels to a straight hip line and squeeze 1 second at top.'],
        kcalEstimate: 30,
      },
    ],
  },
  ...BODY_FOCUS_PROGRAMS,
  ...EXTRA_HOME_PROGRAMS,
];

export function customProgramToWorkoutProgram(cp: CustomProgramData): WorkoutProgram {
  const coverMap: Record<string, string> = {
    Aerobic: './images/aerobic-cardio.jpg',
    Abs: './images/cards/abs_beg.jpg',
    Arm: './images/cards/arm_beg.jpg',
    Forearm: './images/cards/forearm_beg.jpg',
    Chest: './images/cards/chest_beg.jpg',
    Leg: './images/cards/leg_beg.jpg',
    Glutes: './images/cards/glutes_beg.jpg',
    Back: './images/cards/back_beg.jpg',
    Shoulder: './images/cards/shoulder_beg.jpg',
    'Shoulder & Back': './images/cards/shback_beg.jpg',
    'Full Body': './images/cards/fullbody_beg.jpg',
    'Fat Burn': './images/cards/fatburn_beg.jpg',
    Mobility: './images/cards/mobility_daily.jpg',
  };
  const image = coverMap[cp.bodyFocus] ?? './images/cards/fullbody_int.jpg';
  const estMins = Math.max(
    6,
    Math.round(
      cp.exercises.reduce(
        (sum, ex) => sum + (ex.mode === 'time' ? ex.targetValue : ex.targetValue * 3 * (ex.sets ?? 1)) + cp.restTimerSec,
        0,
      ) / 60,
    ),
  );
  return {
    id: cp.id,
    title: cp.title,
    subtitle: cp.subtitle,
    image,
    daysTotal: 1,
    durationMins: estMins,
    category: cp.category,
    bodyFocus: cp.bodyFocus as BodyFocusArea,
    level: cp.level,
    equipment: cp.equipment,
    isChallenge: false,
    isCustom: true,
    defaultRestSec: cp.restTimerSec,
    cardTone: 'cobalt',
    exercises: cp.exercises,
  };
}

export function getProgramById(id: string, profile?: UserProfile | null): WorkoutProgram | undefined {
  const custom = profile?.customPrograms?.find((c) => c.id === id);
  if (custom) return customProgramToWorkoutProgram(custom);
  return WORKOUT_PROGRAMS.find((p) => p.id === id);
}

export function calculateBmi(weightKg: number, heightCm: number): {
  bmi: number;
  label: string;
} {
  const hM = Math.max(0.5, heightCm / 100);
  const bmi = Math.round((weightKg / (hM * hM)) * 10) / 10;
  let label = 'Healthy weight';
  if (bmi < 18.5) label = 'Underweight';
  else if (bmi >= 25 && bmi < 30) label = 'Overweight';
  else if (bmi >= 30) label = 'Obese';
  return { bmi, label };
}
