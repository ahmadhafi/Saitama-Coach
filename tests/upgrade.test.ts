import { describe, expect, it } from 'vitest';
import { CAMERA_EXERCISE_ORDER } from '../src/cv/exercises';
import { getSpriteUrl } from '../src/cv/exercises/formDemoAnimator';
import {
  isSpriteVisual,
  resolveMovementVisualId,
} from '../src/cv/exercises/movementVisuals';
import { buildStructuredProgramSteps } from '../src/domain/programStructure';
import { customProgramToWorkoutProgram, WORKOUT_PROGRAMS } from '../src/domain/workouts';
import { setLang, t, translateBanner, translateVoiceCue } from '../src/i18n/translations';
import {
  renderMuscleAnatomySvg,
  resolveAffectedMuscles,
} from '../src/ui/components/MuscleAnatomySvg';

describe('3D Sprite Assets, Expanded Home Programs & Indonesian Coaching', () => {
  it('resolves a 3D sprite URL for every AI camera exercise family', () => {
    expect(CAMERA_EXERCISE_ORDER.length).toBe(14);
    for (const id of CAMERA_EXERCISE_ORDER) {
      expect(getSpriteUrl(id)).toContain(`sprites/${id}.jpg`);
    }
  });

  it('structures every built-in program to 12-30 exercises with Warm Up, Training, and Cool Down', () => {
    expect(WORKOUT_PROGRAMS.length).toBeGreaterThanOrEqual(35);
    for (const prog of WORKOUT_PROGRAMS) {
      const steps = buildStructuredProgramSteps(prog);
      expect(steps.length, `${prog.id} count`).toBeGreaterThanOrEqual(12);
      expect(steps.length, `${prog.id} max count`).toBeLessThanOrEqual(30);
      expect(steps.some((s) => s.section === 'Warm Up')).toBe(true);
      expect(steps.some((s) => s.section === 'Training')).toBe(true);
      expect(steps.some((s) => s.section === 'Cool Down')).toBe(true);
    }
  });

  it('preserves user custom workout exercises without unwanted extra padding', () => {
    const custom = customProgramToWorkoutProgram({
      id: 'custom_test_1',
      title: 'Dumbbell Pagi Hafi',
      subtitle: 'Custom',
      category: 'Build Muscle',
      bodyFocus: 'Chest',
      level: 2,
      equipment: 'Dumbbells (<=20 kg)',
      restTimerSec: 25,
      createdAtISO: '2026-12-28T00:00:00Z',
      exercises: [
        {
          id: 'e1',
          name: 'Dumbbell Floor Press',
          mode: 'reps',
          targetValue: 12,
          focusAreas: ['Chest'],
          instructions: ['Press clean.'],
          kcalEstimate: 30,
          cameraId: 'floor_press',
        },
        {
          id: 'e2',
          name: 'Single-Arm Dumbbell Row',
          mode: 'reps',
          targetValue: 12,
          focusAreas: ['Back'],
          instructions: ['Row clean.'],
          kcalEstimate: 30,
          cameraId: 'row',
        },
        {
          id: 'e3',
          name: 'Alternate Hammer Curl',
          mode: 'reps',
          targetValue: 14,
          focusAreas: ['Biceps'],
          instructions: ['Curl clean.'],
          kcalEstimate: 24,
          cameraId: 'curl',
        },
      ],
    });
    const steps = buildStructuredProgramSteps(custom);
    expect(steps.length).toBe(3);
    expect(custom.defaultRestSec).toBe(25);
  });

  it('translates UI labels, HUD banners, and AI Voice cues cleanly between Indonesian and English', () => {
    setLang('id');
    expect(t('nav_training')).toBe('Latihan');
    expect(translateBanner('NOT COUNTED — SIT LOWER')).toContain('TIDAK DIHITUNG');
    expect(translateVoiceCue('Not counted. Keep your heels flat on the floor.')).toContain('tumit');
    expect(translateVoiceCue('Ready. Begin squats.')).toBe('Siap. Mulai squat.');

    setLang('en');
    expect(t('nav_training')).toBe('Training');
    expect(translateVoiceCue('Ready. Begin squats.')).toBe('Ready. Begin squats.');
    setLang('id');
  });

  it('maps ALL exercises (including all 12 Wave 1 specialized movements & Aerobic moves) to exact Nano Banana 3 sprites', () => {
    expect(resolveMovementVisualId('Push-Up Hold', 'core_hold')).toBe('plank_hold');
    expect(resolveMovementVisualId('Cobra Stretch', 'core_hold')).toBe('cobra_stretch');
    expect(resolveMovementVisualId("Child's Pose", 'core_hold')).toBe('child_pose');
    expect(resolveMovementVisualId('Side-Lying Floor Stretch Left', 'core_hold')).toBe('side_lying_stretch');
    expect(resolveMovementVisualId('Side Plank Left', 'core_hold')).toBe('side_plank');
    expect(resolveMovementVisualId('Superman Back Extension', 'core_hold')).toBe('superman');
    expect(resolveMovementVisualId('Standing Quad Stretch Left', 'reverse_lunge')).toBe('quad_stretch');
    expect(resolveMovementVisualId('Seated Hamstring Stretch', 'core_hold')).toBe('hamstring_stretch');
    expect(resolveMovementVisualId('Seated Palms-Up Wrist Curl', 'curl')).toBe('wrist_curl');
    expect(resolveMovementVisualId('Chair Triceps Dips', 'tricep_ext')).toBe('chair_dip');
    expect(resolveMovementVisualId('Standing Dumbbell Calf Raise', 'leg_raise')).toBe('calf_raise');
    expect(resolveMovementVisualId('90-Degree Wall Sit', 'core_hold')).toBe('wall_sit');
    expect(resolveMovementVisualId('Bicycle Crunches', 'situp')).toBe('bicycle_crunch');
    expect(resolveMovementVisualId('Chest Opener Stretch', 'lateral_raise')).toBe('chest_stretch');
    expect(resolveMovementVisualId('Bulgarian Split Squat Left', 'reverse_lunge')).toBe('bulgarian_split');
    expect(resolveMovementVisualId('Glute Bridge', 'core_hold')).toBe('glute_bridge');
    expect(resolveMovementVisualId('Mountain Climber', 'core_hold')).toBe('mountain_climber');
    expect(resolveMovementVisualId('Jumping Jacks', 'squat')).toBe('jumping_jacks');
    expect(resolveMovementVisualId('High Knees Aerobic Run', 'leg_raise')).toBe('high_knees');
    expect(resolveMovementVisualId('Lateral Skater Hops', 'reverse_lunge')).toBe('skater_hop');
    expect(resolveMovementVisualId('Fast Butt Kicks', 'leg_raise')).toBe('butt_kicks');
    expect(resolveMovementVisualId('Full Aerobic Burpee', 'squat')).toBe('burpee');
    expect(resolveMovementVisualId('Seated Russian Twist', 'situp')).toBe('russian_twist');

    // Every single exercise across all built-in programs maps to a real photorealistic sprite
    for (const prog of WORKOUT_PROGRAMS) {
      for (const step of buildStructuredProgramSteps(prog)) {
        const visId = resolveMovementVisualId(step.name, step.cameraId);
        expect(isSpriteVisual(visId), `${prog.id}:${step.name} -> ${visId}`).toBe(true);
      }
    }
  });

  it('includes the Aerobic challenge and 3 Home Aerobic levels with realistic cover & accurate muscles', () => {
    const aerobicProgs = WORKOUT_PROGRAMS.filter((p) => p.bodyFocus === 'Aerobic');
    expect(aerobicProgs.length).toBeGreaterThanOrEqual(4);
    expect(aerobicProgs.some((p) => p.isChallenge)).toBe(true);
    for (const ap of aerobicProgs) {
      expect(ap.image).toMatch(/aerobic/);
      expect(buildStructuredProgramSteps(ap).length).toBeGreaterThanOrEqual(12);
    }

    const skater = resolveAffectedMuscles('Lateral Skater Hops', ['Aerobic', 'Glutes']);
    expect(skater.primary).toContain('glutes');
    const buttKicks = resolveAffectedMuscles('Fast Butt Kicks', ['Aerobic', 'Hamstrings']);
    expect(buttKicks.primary).toContain('hamstrings');
    const burpee = resolveAffectedMuscles('Full Aerobic Burpee', ['Aerobic']);
    expect(burpee.primary).toContain('quads');
    expect(burpee.primary).toContain('chest');
  });

  it('gives every Body Focus card a unique representative cover photo (Forearm != Chest, Beginner != Inter != Adv)', () => {
    const bodyFocusCards = WORKOUT_PROGRAMS.filter((p) => !p.isChallenge);
    const seen = new Set<string>();
    for (const card of bodyFocusCards) {
      expect(seen.has(card.image), `Duplicate cover image ${card.image} on ${card.id}`).toBe(false);
      seen.add(card.image);
    }
    const forearmImgs = new Set(bodyFocusCards.filter((p) => p.bodyFocus === 'Forearm').map((p) => p.image));
    const chestImgs = new Set(bodyFocusCards.filter((p) => p.bodyFocus === 'Chest').map((p) => p.image));
    for (const img of forearmImgs) {
      expect(chestImgs.has(img)).toBe(false);
    }

    // Guardrail: never allow movements that still lack their own dedicated Nano Banana 3 sprite
    const forbiddenUntilSpriteReady = ['dead bug', 'biceps wall stretch', 'finger rolls', 'plate pinch'];
    for (const prog of WORKOUT_PROGRAMS) {
      for (const step of buildStructuredProgramSteps(prog)) {
        const lower = step.name.toLowerCase();
        for (const bad of forbiddenUntilSpriteReady) {
          expect(lower.includes(bad), `Mismatched exercise "${step.name}" found in ${prog.id}`).toBe(false);
        }
      }
    }
  });

  it('accurately resolves primary & secondary affected muscles and renders dark-orange anatomy SVG', () => {
    const cobra = resolveAffectedMuscles('Cobra Stretch', ['Abs']);
    expect(cobra.primary).toContain('abs');
    expect(cobra.secondary).toContain('lower_back');

    const curl = resolveAffectedMuscles('Dumbbell Bicep Curl', ['Biceps']);
    expect(curl.primary).toContain('biceps');
    expect(curl.secondary).toContain('forearms');

    const pushup = resolveAffectedMuscles('Push-Up', ['Chest', 'Triceps']);
    expect(pushup.primary).toContain('chest');
    expect(pushup.secondary).toContain('triceps');

    const rdl = resolveAffectedMuscles('Dumbbell Romanian Deadlift', ['Hamstrings', 'Glutes']);
    expect(rdl.primary).toContain('hamstrings');
    expect(rdl.primary).toContain('glutes');

    const calf = resolveAffectedMuscles('Standing Calf Raise', ['Calves']);
    expect(calf.primary).toContain('calves');

    setLang('id');
    const svgId = renderMuscleAnatomySvg('Dumbbell Bicep Curl', ['Biceps']);
    expect(svgId).toContain('<svg');
    expect(svgId).toContain('#ff6d1f');
    expect(svgId).toContain('DEPAN');
    expect(svgId).toContain('BELAKANG');
    expect(svgId).toContain('Otot Utama');

    setLang('en');
    const svgEn = renderMuscleAnatomySvg('Dumbbell Bicep Curl', ['Biceps']);
    expect(svgEn).toContain('FRONT');
    expect(svgEn).toContain('BACK');
    expect(svgEn).toContain('Primary');
    setLang('id');
  });

  it('escapes HTML safely, routes APK voice via SaitamaAndroid TTS bridge, and merges offline/online profiles safely', async () => {
    const { escapeHtml } = await import('../src/ui/utils/html');
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
    );

    const { VoiceCoach } = await import('../src/audio/voiceCoach');
    const spoken: Array<{ text: string; lang: string; rate: number; interrupt: boolean }> = [];
    const prevWindow = (globalThis as unknown as { window?: unknown }).window;
    (globalThis as unknown as { window: unknown }).window = {
      SaitamaAndroid: {
        speak: (text: string, lang: string, rate: number, interrupt: boolean) => {
          spoken.push({ text, lang, rate, interrupt });
        },
        stopSpeech: () => {},
      },
    };
    try {
      setLang('id');
      const vc = new VoiceCoach();
      vc.speakImmediate('Voice guide on.');
      expect(spoken.length).toBe(1);
      expect(spoken[0]?.lang).toBe('id');
      expect(spoken[0]?.text).toBe('Panduan suara aktif.');
    } finally {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }

    const { mergeClientState } = await import('../src/storage/syncClient');
    const { CoachStore } = await import('../src/storage/db');
    const baseProf = await new CoachStore().getProfile();
    const localProf = {
      ...baseProf,
      heightCm: 174,
      challengeProgress: { aerobic_28: 6 },
      updatedAtISO: '2026-12-29T10:00:00.000Z',
    };
    const remoteProf = {
      ...baseProf,
      heightCm: 165,
      challengeProgress: { aerobic_28: 3, fullbody_28: 9 },
      updatedAtISO: '2026-12-29T08:00:00.000Z',
    };
    const merged = mergeClientState(
      { profile: localProf, dayLogs: {}, runs: [], weightLogs: [], workoutHistory: [] },
      { profile: remoteProf, dayLogs: {}, runs: [], weightLogs: [], workoutHistory: [] },
    );
    expect(merged.profile?.heightCm).toBe(174);
    expect(merged.profile?.challengeProgress?.['aerobic_28']).toBe(6);
    expect(merged.profile?.challengeProgress?.['fullbody_28']).toBe(9);
  });
});


