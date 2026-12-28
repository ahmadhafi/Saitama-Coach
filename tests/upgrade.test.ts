import { describe, expect, it } from 'vitest';
import { CAMERA_EXERCISE_ORDER } from '../src/cv/exercises';
import { getSpriteUrl } from '../src/cv/exercises/formDemoAnimator';
import { buildStructuredProgramSteps } from '../src/domain/programStructure';
import { customProgramToWorkoutProgram, WORKOUT_PROGRAMS } from '../src/domain/workouts';
import { setLang, t, translateBanner, translateVoiceCue } from '../src/i18n/translations';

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
});
