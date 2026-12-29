import { paintCartoonThumbnails, renderExerciseThumbHtml } from '../../cv/exercises/movementVisuals';
import { resolveCameraExerciseId } from '../../cv/exercises/universal';
import { buildStructuredProgramSteps } from '../../domain/programStructure';
import type { CustomProgramData } from '../../domain/types';
import {
  WORKOUT_PROGRAMS,
  type BodyFocusArea,
  type WorkoutStep,
} from '../../domain/workouts';
import { getLang, t, tFocus, translateFocusArea } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';

const BUILDER_FOCUS_AREAS: ReadonlyArray<BodyFocusArea> = [
  'Aerobic',
  'Full Body',
  'Abs',
  'Arm',
  'Forearm',
  'Chest',
  'Leg',
  'Glutes',
  'Back',
  'Shoulder',
  'Fat Burn',
  'Mobility',
];

function collectUniqueLibrary(): Array<WorkoutStep & { equip: string }> {
  const seen = new Set<string>();
  const out: Array<WorkoutStep & { equip: string }> = [];
  for (const prog of WORKOUT_PROGRAMS) {
    for (const step of prog.exercises) {
      const key = step.name.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push({
          ...step,
          instructions: [...step.instructions],
          focusAreas: [...step.focusAreas],
          equip: prog.equipment,
        });
      }
    }
  }
  return out;
}

export function renderCustomBuilderView(
  container: HTMLElement,
  ctx: AppContext,
  editId?: string | null,
): void {
  const existing = editId
    ? ctx.profile.customPrograms?.find((c) => c.id === editId) ?? null
    : null;
  const library = collectUniqueLibrary();

  let title = existing?.title ?? '';
  let category: 'Build Muscle' | 'Lose Weight' | 'Full Body' = existing?.category ?? 'Build Muscle';
  let bodyFocus: BodyFocusArea = (existing?.bodyFocus as BodyFocusArea) ?? 'Full Body';
  let equipment: 'Dumbbells (<=20 kg)' | 'No Equipment' | 'Mixed' =
    existing?.equipment ?? 'Dumbbells (<=20 kg)';
  let level: 1 | 2 | 3 = existing?.level ?? 2;
  let restTimerSec = existing?.restTimerSec ?? 20;
  let selected: CustomProgramData['exercises'] = existing
    ? existing.exercises.map((e) => ({
        ...e,
        instructions: [...e.instructions],
        focusAreas: [...e.focusAreas],
      }))
    : [];
  let libSearch = '';
  let libFilter = 'All';
  let errorMsg = '';

  const autoGenerate = () => {
    const matching = WORKOUT_PROGRAMS.find(
      (p) => !p.isChallenge && p.bodyFocus === bodyFocus && p.level === level,
    ) ??
      WORKOUT_PROGRAMS.find((p) => !p.isChallenge && p.bodyFocus === bodyFocus) ??
      WORKOUT_PROGRAMS[0]!;
    const structured = buildStructuredProgramSteps(matching);
    const filtered =
      equipment === 'No Equipment'
        ? structured.filter((s) => !s.name.toLowerCase().includes('dumbbell') && !s.name.toLowerCase().includes('barbell'))
        : structured;
    selected = (filtered.length >= 8 ? filtered : structured).slice(0, 14).map((s) => ({
      ...s,
      instructions: [...s.instructions],
      focusAreas: [...s.focusAreas],
    }));
    if (!title.trim()) {
      title =
        getLang() === 'id'
          ? `Program ${tFocus(bodyFocus)} (${equipment === 'No Equipment' ? 'Tanpa Alat' : 'Dumbbell'})`
          : `My ${bodyFocus} Plan`;
    }
    errorMsg = '';
    paint();
  };

  const getFilteredLib = () => {
    const q = libSearch.trim().toLowerCase();
    return library
      .filter((item) => {
        if (equipment === 'No Equipment' && /dumbbell|barbell|plate/i.test(item.name)) return false;
        if (libFilter !== 'All') {
          const focusStr = item.focusAreas.join(' ').toLowerCase();
          if (!focusStr.includes(libFilter.toLowerCase()) && !item.name.toLowerCase().includes(libFilter.toLowerCase())) {
            return false;
          }
        }
        if (q) {
          return (
            item.name.toLowerCase().includes(q) ||
            item.focusAreas.some((f) => f.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .slice(0, 32);
  };

  const renderLibraryList = () => {
    const lang = getLang();
    const filteredLib = getFilteredLib();
    const host = container.querySelector<HTMLElement>('#cb-lib-list');
    if (!host) return;

    host.innerHTML =
      filteredLib.length > 0
        ? filteredLib
            .map((item, idx) => {
              const camId = resolveCameraExerciseId(item);
              const already = selected.some((s) => s.name.toLowerCase() === item.name.toLowerCase());
              return `
                <div class="hw-ex-row">
                  ${renderExerciseThumbHtml(item.name, camId)}
                  <div class="hw-ex-main" style="cursor:default">
                    <span class="hw-ex-name">${escapeHtml(item.name)}</span>
                    <span class="hw-ex-sub">${escapeHtml(item.focusAreas.map((f) => translateFocusArea(f)).join(' • '))}</span>
                  </div>
                  <button class="btn btn-sm btn-pill ${already ? '' : 'btn-primary'}" data-lib-add="${idx}">
                    ${already ? (lang === 'id' ? '+ Lagi' : '+ Again') : (lang === 'id' ? '+ Tambah' : '+ Add')}
                  </button>
                </div>
              `;
            })
            .join('')
        : `<p class="small muted">${t('no_matches')}</p>`;

    for (const btn of host.querySelectorAll<HTMLButtonElement>('[data-lib-add]')) {
      btn.addEventListener('click', () => {
        const picked = filteredLib[Number(btn.dataset['libAdd'])];
        if (!picked) return;
        selected.push({
          id: `${picked.id}_${Date.now()}_${selected.length}`,
          name: picked.name,
          mode: picked.mode,
          targetValue: picked.targetValue,
          focusAreas: [...picked.focusAreas],
          instructions: [...picked.instructions],
          kcalEstimate: picked.kcalEstimate,
          ...(picked.cameraId ? { cameraId: picked.cameraId } : {}),
          ...(picked.sets ? { sets: picked.sets } : {}),
        });
        errorMsg = '';
        paint();
      });
    }
  };

  const paint = () => {
    const lang = getLang();
    const canSave = selected.length >= 3;

    const selectedHtml =
      selected.length === 0
        ? `<p class="small muted">${t('builder_empty')}</p>`
        : selected
            .map((ex, i) => {
              const camId = resolveCameraExerciseId(ex);
              const valLabel =
                ex.mode === 'time' ? `${ex.targetValue}s` : `x${ex.targetValue}`;
              return `
                <div class="hw-ex-row">
                  <div class="hw-ex-drag">
                    <button class="hw-ex-move-btn" data-mv-up="${i}" ${i === 0 ? 'disabled' : ''}>&#9650;</button>
                    <button class="hw-ex-move-btn" data-mv-dn="${i}" ${i === selected.length - 1 ? 'disabled' : ''}>&#9660;</button>
                  </div>
                  ${renderExerciseThumbHtml(ex.name, camId)}
                  <div class="hw-ex-main" style="cursor:default">
                    <span class="hw-ex-name">${escapeHtml(ex.name)}</span>
                    <div class="hw-stepper">
                      <button class="hw-step-btn" data-b-minus="${i}">&minus;</button>
                      <span class="hw-step-val tabular">${valLabel}</span>
                      <button class="hw-step-btn" data-b-plus="${i}">+</button>
                    </div>
                  </div>
                  <button class="hw-ex-replace" data-b-rem="${i}" title="${lang === 'id' ? 'Hapus' : 'Remove'}">&times;</button>
                </div>
              `;
            })
            .join('');

    container.innerHTML = `
      <div class="stack" style="padding-bottom:28px">
        <div class="panel stack-sm">
          <div class="row-between">
            <h1 style="margin:0">${t('builder_title')}</h1>
            <button id="btn-builder-back" class="btn btn-sm btn-pill">&larr; ${lang === 'id' ? 'Kembali' : 'Back'}</button>
          </div>

          <div class="field">
            <label for="cb-title">${t('builder_name')}</label>
            <input id="cb-title" class="input" type="text" maxlength="48" placeholder="${escapeHtml(t('builder_name_ph'))}" value="${escapeHtml(title)}" />
          </div>

          <div class="builder-grid">
            <div class="field">
              <label for="cb-focus">${t('focus_area')}</label>
              <select id="cb-focus" class="input">
                ${BUILDER_FOCUS_AREAS.map(
                  (f) => `<option value="${f}" ${f === bodyFocus ? 'selected' : ''}>${tFocus(f)}</option>`,
                ).join('')}
              </select>
            </div>
            <div class="field">
              <label for="cb-goal">${t('builder_goal')}</label>
              <select id="cb-goal" class="input">
                <option value="Build Muscle" ${category === 'Build Muscle' ? 'selected' : ''}>${lang === 'id' ? 'Bangun Otot' : 'Build Muscle'}</option>
                <option value="Lose Weight" ${category === 'Lose Weight' ? 'selected' : ''}>${lang === 'id' ? 'Bakar Lemak / Lean' : 'Lose Weight / Lean'}</option>
                <option value="Full Body" ${category === 'Full Body' ? 'selected' : ''}>${lang === 'id' ? 'Kebugaran Total' : 'Full Body Fitness'}</option>
              </select>
            </div>
            <div class="field">
              <label for="cb-equip">${t('builder_equip')}</label>
              <select id="cb-equip" class="input">
                <option value="Dumbbells (<=20 kg)" ${equipment === 'Dumbbells (<=20 kg)' ? 'selected' : ''}>${lang === 'id' ? 'Hanya Dumbbell (<=20 kg)' : 'Dumbbells Only (<=20 kg)'}</option>
                <option value="Mixed" ${equipment === 'Mixed' ? 'selected' : ''}>${lang === 'id' ? 'Dumbbell + Berat Badan' : 'Dumbbells + Bodyweight'}</option>
                <option value="No Equipment" ${equipment === 'No Equipment' ? 'selected' : ''}>${lang === 'id' ? 'Tanpa Alat (Bodyweight)' : 'No Equipment (Bodyweight)'}</option>
              </select>
            </div>
            <div class="field">
              <label for="cb-rest">${t('rest_timer')}</label>
              <select id="cb-rest" class="input">
                ${[10, 15, 20, 30, 45, 60]
                  .map((s) => `<option value="${s}" ${s === restTimerSec ? 'selected' : ''}>${s} ${lang === 'id' ? 'detik' : 'secs'}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="row">
            <button id="btn-cb-auto" class="btn btn-sm btn-pill btn-primary">${t('builder_auto_btn')}</button>
            ${existing ? `<button id="btn-cb-delete" class="btn btn-sm btn-pill">${lang === 'id' ? 'Hapus Program' : 'Delete Plan'}</button>` : ''}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${t('builder_selected')} (${selected.length})</h2>
            <span class="small muted">${lang === 'id' ? 'Semua gerakan aktif AI Kamera' : 'All moves AI Camera enabled'}</span>
          </div>
          <div class="hw-ex-list">${selectedHtml}</div>
          ${errorMsg ? `<div class="panel-fault small">${escapeHtml(errorMsg)}</div>` : ''}
          <button id="btn-cb-save" class="hw-pill-cta" ${canSave ? '' : 'disabled style="opacity:0.5;cursor:not-allowed"'}>
            ${canSave ? t('builder_save') : `${lang === 'id' ? 'Pilih min. 3 gerakan' : 'Pick at least 3 moves'} (${selected.length}/3)`}
          </button>
        </div>

        <div class="panel stack-sm">
          <h2 style="margin:0">${t('builder_library')}</h2>
          <input id="cb-lib-search" class="input" type="search" placeholder="${lang === 'id' ? 'Cari gerakan (squat, curl, row, plank...)' : 'Search exercise (squat, curl, row, plank...)'}" value="${escapeHtml(libSearch)}" />
          <div class="scroll-strip">
            ${['All', 'Aerobic', 'Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Forearms', 'Abs', 'Quads', 'Glutes', 'Cardio']
              .map(
                (tag) =>
                  `<button class="pill-tab ${libFilter === tag ? 'is-active' : ''}" data-lib-tag="${tag}">${tag === 'All' ? (lang === 'id' ? 'Semua' : 'All') : translateFocusArea(tag)}</button>`,
              )
              .join('')}
          </div>
          <div id="cb-lib-list" class="hw-ex-list"></div>
        </div>
      </div>
    `;
    paintCartoonThumbnails(container);
    renderLibraryList();

    container.querySelector('#btn-builder-back')?.addEventListener('click', () => ctx.navigate('today'));
    container.querySelector<HTMLInputElement>('#cb-title')?.addEventListener('input', (e) => {
      title = (e.currentTarget as HTMLInputElement).value;
    });
    container.querySelector<HTMLSelectElement>('#cb-focus')?.addEventListener('change', (e) => {
      bodyFocus = (e.currentTarget as HTMLSelectElement).value as BodyFocusArea;
    });
    container.querySelector<HTMLSelectElement>('#cb-goal')?.addEventListener('change', (e) => {
      category = (e.currentTarget as HTMLSelectElement).value as 'Build Muscle' | 'Lose Weight' | 'Full Body';
    });
    container.querySelector<HTMLSelectElement>('#cb-equip')?.addEventListener('change', (e) => {
      equipment = (e.currentTarget as HTMLSelectElement).value as 'Dumbbells (<=20 kg)' | 'No Equipment' | 'Mixed';
      renderLibraryList();
    });
    container.querySelector<HTMLSelectElement>('#cb-rest')?.addEventListener('change', (e) => {
      restTimerSec = Number((e.currentTarget as HTMLSelectElement).value);
    });
    container.querySelector('#btn-cb-auto')?.addEventListener('click', autoGenerate);

    const libSearchInput = container.querySelector<HTMLInputElement>('#cb-lib-search');
    libSearchInput?.addEventListener('input', () => {
      libSearch = libSearchInput.value;
      renderLibraryList();
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-lib-tag]')) {
      btn.addEventListener('click', () => {
        libFilter = btn.dataset['libTag'] ?? 'All';
        for (const b of container.querySelectorAll<HTMLButtonElement>('[data-lib-tag]')) {
          b.classList.toggle('is-active', (b.dataset['libTag'] ?? 'All') === libFilter);
        }
        renderLibraryList();
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-mv-up]')) {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset['mvUp']);
        if (i <= 0) return;
        const tmp = selected[i - 1]!;
        selected[i - 1] = selected[i]!;
        selected[i] = tmp;
        paint();
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-mv-dn]')) {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset['mvDn']);
        if (i >= selected.length - 1) return;
        const tmp = selected[i + 1]!;
        selected[i + 1] = selected[i]!;
        selected[i] = tmp;
        paint();
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-b-minus]')) {
      btn.addEventListener('click', () => {
        const ex = selected[Number(btn.dataset['bMinus'])];
        if (!ex) return;
        const step = ex.mode === 'time' ? 5 : 1;
        ex.targetValue = Math.max(ex.mode === 'time' ? 10 : 1, ex.targetValue - step);
        paint();
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-b-plus]')) {
      btn.addEventListener('click', () => {
        const ex = selected[Number(btn.dataset['bPlus'])];
        if (!ex) return;
        const step = ex.mode === 'time' ? 5 : 1;
        ex.targetValue = Math.min(ex.mode === 'time' ? 300 : 200, ex.targetValue + step);
        paint();
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-b-rem]')) {
      btn.addEventListener('click', () => {
        selected.splice(Number(btn.dataset['bRem']), 1);
        paint();
      });
    }

    container.querySelector('#btn-cb-delete')?.addEventListener('click', async () => {
      if (!existing) return;
      const nextProfile = structuredClone(ctx.profile);
      nextProfile.customPrograms = (nextProfile.customPrograms ?? []).filter(
        (c) => c.id !== existing.id,
      );
      await ctx.store.saveProfile(nextProfile);
      await ctx.refreshState(true);
      ctx.navigate('today');
    });

    container.querySelector('#btn-cb-save')?.addEventListener('click', async () => {
      if (selected.length < 3) {
        errorMsg = t('builder_empty');
        paint();
        return;
      }
      const cleanTitle =
        title.trim() ||
        (getLang() === 'id' ? `Latihan Kustom ${tFocus(bodyFocus)}` : `Custom ${bodyFocus} Plan`);
      const id = existing?.id ?? `custom_${Date.now()}`;
      const record: CustomProgramData = {
        id,
        title: cleanTitle,
        subtitle:
          getLang() === 'id'
            ? `${selected.length} gerakan kustom • ${equipment}`
            : `${selected.length} custom moves • ${equipment}`,
        category,
        bodyFocus,
        level,
        equipment,
        restTimerSec,
        exercises: selected,
        createdAtISO: existing?.createdAtISO ?? new Date().toISOString(),
        updatedAtISO: new Date().toISOString(),
      };
      const nextProfile = structuredClone(ctx.profile);
      const list = (nextProfile.customPrograms ?? []).filter((c) => c.id !== id);
      list.unshift(record);
      nextProfile.customPrograms = list;
      await ctx.store.saveProfile(nextProfile);
      await ctx.refreshState(true);
      ctx.openProgram(id);
    });
  };

  paint();
}
