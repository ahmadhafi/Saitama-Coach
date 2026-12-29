import {
  calculateSpinlockPlates,
  computeMuscleRecoveryMap,
  estimate1RM,
} from '../../domain/gymScience';
import { EXERCISE_CATALOG } from '../../domain/exercises';
import type { StrengthExerciseId } from '../../domain/types';
import { getLang } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';

/**
 * Renders the 48-72h Muscle Recovery Heatmap card + Spinlock Dumbbell Plate Calculator
 * + Personal Records (PR) & Estimated 1RM Board.
 */
export function renderRecoveryHeatmapHtml(ctx: AppContext): string {
  const isId = getLang() === 'id';
  const map = computeMuscleRecoveryMap(ctx.workoutHistory);
  const readyCount = map.filter((m) => m.status === 'fresh').length;

  const chips = map
    .map((m) => {
      const tone =
        m.status === 'fresh'
          ? 'is-fresh'
          : m.status === 'recovering'
            ? 'is-recovering'
            : 'is-fatigued';
      return `
        <div class="recovery-tile ${tone}">
          <div class="row-between">
            <span class="recovery-name">${escapeHtml(isId ? m.labelId : m.labelEn)}</span>
            <span class="tabular recovery-pct">${m.recoveryPct}%</span>
          </div>
          <div class="recovery-bar-track"><div class="recovery-bar-fill" style="width:${m.recoveryPct}%"></div></div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">${isId ? 'Pemulihan Otot 48–72 Jam' : '48–72h Muscle Recovery Map'}</div>
          <h2 style="margin:0">${readyCount}/12 ${isId ? 'Otot Siap Latihan' : 'Muscles Fresh'}</h2>
        </div>
        <span class="small muted">${isId ? 'Hijau = Pulih • Merah = Istirahat' : 'Green = Fresh • Red = Rest'}</span>
      </div>
      <div class="recovery-grid">${chips}</div>
    </div>
  `;
}

export function renderPrAnd1RmHtml(ctx: AppContext): string {
  const isId = getLang() === 'id';
  const ids: StrengthExerciseId[] = [
    'goblet_squat',
    'floor_press',
    'one_arm_row',
    'rdl',
    'reverse_lunge',
    'overhead_press',
    'glute_bridge',
  ];

  const rows = ids
    .map((id) => {
      const kg = ctx.profile.workingWeightsKg[id] ?? 0;
      const e1rm = estimate1RM(kg, 10);
      return `
        <tr>
          <td>${escapeHtml(EXERCISE_CATALOG[id].name)}</td>
          <td class="tabular nowrap"><strong>${kg} kg</strong></td>
          <td class="tabular nowrap accent-text"><strong>${e1rm} kg</strong></td>
        </tr>
      `;
    })
    .join('');

  return `
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">${isId ? 'Rekor Pribadi & Estimasi 1RM (Epley)' : 'Personal Records & Est. 1RM (Epley)'}</div>
          <h2 style="margin:0">${isId ? 'Kekuatan Dumbbell' : 'Dumbbell Strength PRs'}</h2>
        </div>
        <span class="small muted">${isId ? 'per dumbbell' : 'per dumbbell'}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${isId ? 'Gerakan' : 'Exercise'}</th>
              <th>${isId ? 'Beban Kerja' : 'Working'}</th>
              <th>Est. 1RM</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;
}

export function mountSpinlockCalculator(host: HTMLElement, defaultKg = 10): void {
  let targetKg = defaultKg;
  let barKg = 2.0;

  const paint = () => {
    const isId = getLang() === 'id';
    const res = calculateSpinlockPlates(targetKg, barKg);
    const platesVisual =
      res.platesPerSideKg.length > 0
        ? res.platesPerSideKg
            .map((p) => `<span class="plate-pill tabular">${p} kg</span>`)
            .join('')
        : `<span class="small muted">${isId ? 'Batang kosong saja' : 'Empty bar only'}</span>`;

    host.innerHTML = `
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${isId ? 'Alat Bantu Dumbbell Rumah' : 'Home Dumbbell Helper'}</div>
            <h2 style="margin:0">${isId ? 'Kalkulator Piringan Spinlock' : 'Spinlock Plate Calculator'}</h2>
          </div>
          <span class="pro-badge-soft tabular">${res.actualKg} kg / DB</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="calc-target-kg">${isId ? 'Target Berat (kg per dumbbell)' : 'Target per Dumbbell (kg)'}</label>
            <input id="calc-target-kg" class="input tabular" type="number" step="0.5" min="2" max="50" value="${targetKg}" />
          </div>
          <div class="field">
            <label for="calc-bar-kg">${isId ? 'Berat Stik + Pengunci (kg)' : 'Bar + Collars (kg)'}</label>
            <select id="calc-bar-kg" class="select">
              <option value="1.5" ${barKg === 1.5 ? 'selected' : ''}>1.5 kg</option>
              <option value="2" ${barKg === 2 ? 'selected' : ''}>2.0 kg (${isId ? 'Standar' : 'Standard'})</option>
              <option value="2.5" ${barKg === 2.5 ? 'selected' : ''}>2.5 kg</option>
            </select>
          </div>
        </div>

        <div class="panel-alt stack-sm">
          <div class="small muted">${isId ? 'Pasang di MASING-MASING sisi (kiri & kanan):' : 'Load on EACH side (left & right):'}</div>
          <div class="row" style="flex-wrap:wrap;gap:6px">${platesVisual}</div>
          ${res.diffKg > 0.05 ? `<div class="small muted">${isId ? `Terdekat: ${res.actualKg} kg (selisih ${res.diffKg} kg)` : `Closest match: ${res.actualKg} kg (diff ${res.diffKg} kg)`}</div>` : ''}
        </div>
      </div>
    `;

    host.querySelector<HTMLInputElement>('#calc-target-kg')?.addEventListener('change', (e) => {
      targetKg = Math.max(2, Math.min(50, Number((e.currentTarget as HTMLInputElement).value || 10)));
      paint();
    });
    host.querySelector<HTMLSelectElement>('#calc-bar-kg')?.addEventListener('change', (e) => {
      barKg = Number((e.currentTarget as HTMLSelectElement).value || 2);
      paint();
    });
  };

  paint();
}
