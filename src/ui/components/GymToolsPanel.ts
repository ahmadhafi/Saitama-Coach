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
import { icon } from '../utils/icons';

/**
 * Renders the 3D Muscle Activation & Fatigue Heatmap card (Board 2 Bottom-Center),
 * Personal Records (PR) & Est. 1RM Board, and Spinlock Dumbbell Plate Calculator.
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
      const loadPct = Math.max(8, 100 - m.recoveryPct);
      return `
        <div class="recovery-tile ${tone}">
          <div class="row-between">
            <span class="recovery-name">${escapeHtml(isId ? m.labelId : m.labelEn)}</span>
            <span class="tabular recovery-pct">${m.recoveryPct}%</span>
          </div>
          <div class="recovery-bar-track"><div class="recovery-bar-fill" style="width:${m.recoveryPct}%"></div></div>
          <div class="small muted tabular" style="font-size:10px;margin-top:3px">
            ${isId ? `Beban ${loadPct}%` : `Load ${loadPct}%`}
          </div>
        </div>
      `;
    })
    .join('');

  return `
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${isId ? 'Peta Aktivasi & Pemulihan Otot 3D' : '3D Muscle Activation & Fatigue Map'}</div>
          <h2 style="margin:2px 0 0">${readyCount}/12 ${isId ? 'Otot Pulih & Siap' : 'Muscles Fresh & Ready'}</h2>
        </div>
        <span class="fm-chip-cyan">48–72h</span>
      </div>

      <!-- Bespoke Nano Banana 3 Dual Front/Back 3D Anatomical Heatmap -->
      <div class="fm-anatomy-stage">
        <img
          src="./images/anatomy-3d-heatmap.jpg"
          alt="${isId ? 'Peta Anatomi Aktivasi Otot 3D' : '3D Anatomical Muscle Activation Heatmap'}"
          class="fm-anatomy-img"
          loading="lazy"
        />
        <div class="fm-anatomy-legend">
          <span>${isId ? 'Pulih' : 'Fresh'}</span>
          <div class="fm-thermal-bar"></div>
          <span>${isId ? 'Lelah' : 'Fatigue'}</span>
        </div>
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
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${isId ? 'Rekor Pribadi & Estimasi 1RM (Epley)' : 'Personal Records & Est. 1RM (Epley)'}</div>
          <h2 style="margin:2px 0 0">${isId ? 'Kekuatan Dumbbell' : 'Dumbbell Strength PRs'}</h2>
        </div>
        <span class="fm-chip-cyan">${icon('dumbbell', 12)} ${isId ? 'per DB' : 'per DB'}</span>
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
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${isId ? 'Alat Bantu Dumbbell Rumah' : 'Home Dumbbell Helper'}</div>
            <h2 style="margin:2px 0 0">${isId ? 'Kalkulator Piringan Spinlock' : 'Spinlock Plate Calculator'}</h2>
          </div>
          <span class="fm-chip-cyan tabular">${res.actualKg} kg / DB</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="calc-target-kg">${isId ? 'Target Berat (kg / dumbbell)' : 'Target per Dumbbell (kg)'}</label>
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
