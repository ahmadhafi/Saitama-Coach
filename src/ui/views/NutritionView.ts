import {
  computeDailyReadiness,
  JOINT_SAFE_SWAPS,
} from '../../domain/gymScience';
import {
  computeNutritionTargets,
  computeUsNavyBodyFat,
  getFastingStatus,
  getLatestMeasurement,
  INDONESIAN_MEAL_PRESETS,
  summarizeDailyIntake,
} from '../../domain/nutrition';
import type { BodyMeasurementEntry, DailyWellnessLog, MealLogEntry } from '../../domain/types';
import { getLang } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';

function buildRingSvg(pct: number, label: string, sub: string, color: string): string {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return `
    <div class="pro-ring-wrap">
      <svg viewBox="0 0 100 100" class="pro-ring-svg" aria-label="${escapeHtml(label)} ${clamped}%">
        <circle cx="50" cy="50" r="${r}" class="pro-ring-track" />
        <circle cx="50" cy="50" r="${r}" class="pro-ring-fill" style="stroke:${color};stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${offset.toFixed(1)}" />
      </svg>
      <div class="pro-ring-center">
        <div class="pro-ring-val tabular">${escapeHtml(label)}</div>
        <div class="pro-ring-sub">${escapeHtml(sub)}</div>
      </div>
    </div>
  `;
}

export function renderNutritionView(container: HTMLElement, ctx: AppContext): void {
  let mealCat: 'all' | 'protein' | 'carb' | 'snack' | 'drink' = 'all';
  let showCustomMeal = false;
  let showMeasForm = false;

  const getOrCreateTodayWellness = (): DailyWellnessLog => {
    const existing = ctx.wellnessLogs[ctx.todayISO];
    if (existing) {
      return {
        ...existing,
        meals: [...(existing.meals ?? [])],
        jointPainAreas: [...(existing.jointPainAreas ?? [])],
      };
    }
    return {
      dateISO: ctx.todayISO,
      waterMl: 0,
      meals: [],
      jointPainAreas: [],
      updatedAtISO: new Date().toISOString(),
    };
  };

  const persistWellness = async (next: DailyWellnessLog) => {
    await ctx.store.saveWellness(next);
    await ctx.refreshState(true);
    paint();
  };

  const paint = () => {
    const isId = getLang() === 'id';
    const wellness = getOrCreateTodayWellness();
    const latestWeight =
      ctx.weightLogs.length > 0
        ? ctx.weightLogs[ctx.weightLogs.length - 1]!.weightKg
        : ctx.profile.weightKg ?? 65;
    const workedOutToday =
      ctx.dayLogs[ctx.todayISO]?.status === 'completed' ||
      ctx.dayLogs[ctx.todayISO]?.status === 'completed_minimum' ||
      ctx.workoutHistory.some((h) => h.dateISO === ctx.todayISO);

    const targets = computeNutritionTargets(ctx.profile, latestWeight, workedOutToday);
    const intake = summarizeDailyIntake(wellness);
    const readiness = computeDailyReadiness(wellness, ctx.profile);
    const fasting = getFastingStatus(ctx.profile.fastingMode ?? 'none', wellness.fastingStartISO);
    const latestMeas = getLatestMeasurement(ctx.measurements);

    const calPct = Math.round((intake.kcal / Math.max(1, targets.calories)) * 100);
    const protPct = Math.min(100, Math.round((intake.proteinG / Math.max(1, targets.proteinG)) * 100));
    const carbPct = Math.min(100, Math.round((intake.carbsG / Math.max(1, targets.carbsG)) * 100));
    const fatPct = Math.min(100, Math.round((intake.fatG / Math.max(1, targets.fatG)) * 100));
    const waterPct = Math.min(100, Math.round((intake.waterMl / Math.max(1, targets.waterMl)) * 100));

    const goalBadge =
      ctx.profile.nutritionGoal === 'cut'
        ? isId ? 'Defisit / Cutting' : 'Fat Loss / Cut'
        : ctx.profile.nutritionGoal === 'lean_bulk'
          ? isId ? 'Surplus / Lean Bulk' : 'Lean Bulk'
          : isId ? 'Jaga Berat / Recomp' : 'Maintain / Recomp';

    const filteredPresets = INDONESIAN_MEAL_PRESETS.filter(
      (p) => mealCat === 'all' || p.category === mealCat,
    );

    const painAreas = wellness.jointPainAreas ?? [];
    const jointSwapCards = painAreas
      .map((area) => {
        const info = JOINT_SAFE_SWAPS[area];
        return `
          <div class="panel-alt small" style="border-left:3px solid #f59e0b">
            <strong>${isId ? info.labelId : info.labelEn}</strong>
            <div class="muted">${isId ? info.avoidId : info.avoidEn}</div>
            <div style="margin-top:3px;font-weight:600">${isId ? info.swapId : info.swapEn}</div>
          </div>
        `;
      })
      .join('');

    const bfComputed = latestMeas
      ? computeUsNavyBodyFat({
          sex: ctx.profile.sex ?? 'male',
          heightCm: ctx.profile.heightCm,
          weightKg: latestWeight,
          waistCm: latestMeas.waistCm,
          neckCm: latestMeas.neckCm,
          ...(latestMeas.hipCm ? { hipCm: latestMeas.hipCm } : {}),
        })
      : null;

    container.innerHTML = `
      <div class="stack">
        <!-- 1. Daily Macro & TDEE Ring Card -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Nutrisi Harian • Mifflin-St Jeor' : 'Daily Nutrition • Mifflin-St Jeor'}</div>
              <h1 style="margin:0">${isId ? 'Kalori & Makro' : 'Calories & Macros'}</h1>
            </div>
            <span class="pro-badge-soft">${escapeHtml(goalBadge)}</span>
          </div>

          <div class="pro-macro-hero">
            ${buildRingSvg(calPct, `${intake.kcal}`, `/ ${targets.calories} kkal`, 'var(--accent)')}
            <div class="stack-sm" style="flex:1;min-width:160px">
              <div class="progress-item">
                <div class="row-between small">
                  <strong>Protein</strong>
                  <span class="tabular"><strong>${intake.proteinG}g</strong> / ${targets.proteinG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${protPct}%;background:#10b981"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <strong>${isId ? 'Karbohidrat' : 'Carbs'}</strong>
                  <span class="tabular"><strong>${intake.carbsG}g</strong> / ${targets.carbsG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${carbPct}%;background:#3b82f6"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <strong>${isId ? 'Lemak Sehat' : 'Healthy Fat'}</strong>
                  <span class="tabular"><strong>${intake.fatG}g</strong> / ${targets.fatG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${fatPct}%;background:#f59e0b"></div></div>
              </div>
              <div class="small muted tabular">BMR ${targets.bmr} • TDEE ${targets.tdee} kkal</div>
            </div>
          </div>
        </div>

        <!-- 2. Smart Hydration Card -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Hidrasi Pintar' : 'Smart Hydration'}</div>
              <h2 style="margin:0">${intake.waterMl} / ${targets.waterMl} ml <span class="small muted">(${waterPct}%)</span></h2>
            </div>
            ${targets.workoutWaterBonusMl > 0 ? `<span class="pro-badge-soft">+${targets.workoutWaterBonusMl}ml ${isId ? 'bonus latihan' : 'workout bonus'}</span>` : ''}
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${waterPct}%;background:linear-gradient(90deg,#0ea5e9,#38bdf8)"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml (${isId ? '1 Gelas' : '1 Glass'})</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml (${isId ? 'Botol' : 'Bottle'})</button>
            ${intake.waterMl >= 250 ? `<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>` : ''}
          </div>
        </div>

        <!-- 3. 1-Tap Indonesian Meal Quick-Log -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Catat Cepat (1 Ketukan)' : '1-Tap Meal Quick-Log'}</div>
              <h2 style="margin:0">${isId ? 'Makanan Indonesia Harian' : 'Everyday Indonesian Foods'}</h2>
            </div>
            <button id="btn-toggle-custom-meal" class="btn btn-sm btn-pill">${showCustomMeal ? (isId ? 'Tutup' : 'Close') : (isId ? '+ Manual' : '+ Custom')}</button>
          </div>

          ${
            showCustomMeal
              ? `<div class="panel-alt stack-sm">
                  <div class="field">
                    <label for="cm-name">${isId ? 'Nama Makanan' : 'Food Name'}</label>
                    <input id="cm-name" class="input" type="text" maxlength="40" placeholder="${isId ? 'contoh: Soto Ayam / Gado-gado' : 'e.g. Grilled Salmon Bowl'}" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label for="cm-kcal">Kalori (kkal)</label><input id="cm-kcal" class="input tabular" type="number" min="0" max="2500" value="350" /></div>
                    <div class="field"><label for="cm-prot">Protein (g)</label><input id="cm-prot" class="input tabular" type="number" min="0" max="150" value="25" /></div>
                    <div class="field"><label for="cm-carb">${isId ? 'Karbo (g)' : 'Carbs (g)'}</label><input id="cm-carb" class="input tabular" type="number" min="0" max="300" value="35" /></div>
                    <div class="field"><label for="cm-fat">${isId ? 'Lemak (g)' : 'Fat (g)'}</label><input id="cm-fat" class="input tabular" type="number" min="0" max="120" value="10" /></div>
                  </div>
                  <button id="btn-save-custom-meal" class="btn btn-primary btn-sm">${isId ? 'Tambahkan ke Catatan Hari Ini' : 'Add to Today'}</button>
                </div>`
              : ''
          }

          <div class="scroll-strip">
            ${(
              [
                ['all', isId ? 'Semua' : 'All'],
                ['protein', 'Protein'],
                ['carb', isId ? 'Karbo' : 'Carbs'],
                ['snack', isId ? 'Camilan/Buah' : 'Snacks'],
                ['drink', isId ? 'Minuman' : 'Drinks'],
              ] as const
            )
              .map(
                ([key, lbl]) =>
                  `<button class="pill-tab ${mealCat === key ? 'is-active' : ''}" data-meal-cat="${key}">${lbl}</button>`,
              )
              .join('')}
          </div>

          <div class="meal-preset-grid">
            ${filteredPresets
              .map(
                (m) => `
                  <button class="meal-chip-btn" data-add-preset="${escapeHtml(m.id)}">
                    <div class="meal-chip-title">${escapeHtml(isId ? m.nameId : m.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${escapeHtml(m.portion)} • ${m.kcal} kkal • <strong>${m.proteinG}g P</strong></div>
                  </button>
                `,
              )
              .join('')}
          </div>

          <hr class="divider" />
          <h3 style="margin:0">${isId ? 'Catatan Makan Hari Ini' : "Today's Logged Meals"} (${wellness.meals.length})</h3>
          ${
            wellness.meals.length > 0
              ? `<div class="stack-sm">
                  ${wellness.meals
                    .map(
                      (m) => `
                        <div class="panel-alt row-between small">
                          <div>
                            <strong>${escapeHtml(m.name)}</strong>
                            <div class="muted tabular">${m.kcal} kkal • P ${m.proteinG}g • K ${m.carbsG}g • L ${m.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${escapeHtml(m.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `,
                    )
                    .join('')}
                </div>`
              : `<p class="small muted" style="margin:0">${isId ? 'Belum ada makanan dicatat hari ini. Ketuk makanan di atas untuk langsung mencatat.' : 'No meals logged yet today. Tap any preset above to quick-log.'}</p>`
          }
        </div>

        <!-- 4. Intermittent Fasting / Mode Puasa Card -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Puasa & Intermittent Fasting' : 'Fasting & IF 16:8'}</div>
              <h2 style="margin:0">${escapeHtml(isId ? fasting.phaseId : fasting.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800">${fasting.elapsedHours}h / ${fasting.targetHours}h</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${fasting.pct}%;background:linear-gradient(90deg,#8b5cf6,#6366f1)"></div></div>
          <p class="small muted" style="margin:0">${escapeHtml(isId ? fasting.tipId : fasting.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${wellness.fastingStartISO ? (isId ? 'Akhiri Puasa (Buka)' : 'End Fast') : (isId ? 'Mulai Timer Puasa' : 'Start Fast Timer')}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${isId ? 'Atur Mode Puasa' : 'Fasting Settings'}</button>
          </div>
        </div>

        <!-- 5. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Kesiapan Tubuh & Tidur' : 'Daily Readiness & Sleep'}</div>
              <h2 style="margin:0">${readiness.score}/100 — ${escapeHtml(isId ? readiness.labelId : readiness.labelEn)}</h2>
            </div>
            <span class="readiness-dot is-${readiness.level}"></span>
          </div>
          <p class="small muted" style="margin:0">${escapeHtml(isId ? readiness.adviceId : readiness.adviceEn)}</p>

          <div class="grid-2">
            <div class="field">
              <label for="wl-sleep">${isId ? 'Durasi Tidur (jam)' : 'Sleep Hours'}</label>
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${wellness.sleepHours ?? 7.5}" />
            </div>
            <div class="field">
              <label for="wl-sore">${isId ? 'Tingkat Pegal (1 segar – 5 berat)' : 'Soreness (1 fresh – 5 sore)'}</label>
              <select id="wl-sore" class="select">
                ${[1, 2, 3, 4, 5]
                  .map(
                    (n) =>
                      `<option value="${n}" ${(wellness.soreness ?? 2) === n ? 'selected' : ''}>${n} — ${
                        n === 1 ? (isId ? 'Sangat Segar' : 'Very Fresh') :
                        n === 2 ? (isId ? 'Ringan' : 'Mild') :
                        n === 3 ? (isId ? 'Sedang' : 'Moderate') :
                        n === 4 ? (isId ? 'Cukup Pegal' : 'Sore') :
                        (isId ? 'Sangat Lelah' : 'Very Sore')
                      }</option>`,
                  )
                  .join('')}
              </select>
            </div>
          </div>

          <div class="field">
            <label>${isId ? 'Ada ketidaknyamanan sendi hari ini? (Opsional — saran gerakan aman)' : 'Any joint discomfort today? (Optional — safe swaps)'}</label>
            <div class="row">
              ${(
                [
                  ['knee', isId ? 'Lutut' : 'Knee'],
                  ['shoulder', isId ? 'Bahu' : 'Shoulder'],
                  ['lower_back', isId ? 'Pinggang' : 'Lower Back'],
                  ['wrist', isId ? 'Pergelangan' : 'Wrist'],
                ] as const
              )
                .map(
                  ([key, lbl]) =>
                    `<button type="button" class="pill-tab ${painAreas.includes(key) ? 'is-active' : ''}" data-pain-chip="${key}">${lbl}</button>`,
                )
                .join('')}
            </div>
          </div>

          ${jointSwapCards}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${isId ? 'Simpan Check-in Kesiapan' : 'Save Readiness Check-in'}</button>
        </div>

        <!-- 6. Body Measurements & US Navy Body Fat % -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${isId ? 'Komposisi Tubuh • Metode US Navy' : 'Body Composition • US Navy Method'}</div>
              <h2 style="margin:0">${bfComputed ? `${bfComputed.bodyFatPct}% ${isId ? 'Lemak Tubuh' : 'Body Fat'}` : (isId ? 'Ukur Lingkar Tubuh' : 'Body Measurements')}</h2>
            </div>
            <button id="btn-toggle-meas" class="btn btn-sm btn-pill">${showMeasForm ? (isId ? 'Tutup' : 'Close') : (isId ? 'Catat Ukuran' : 'Log Tape')}</button>
          </div>

          ${
            bfComputed && latestMeas
              ? `<div class="report-top-3 panel-alt" style="padding:10px 8px">
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${bfComputed.bodyFatPct}%</div>
                    <div class="small muted">${escapeHtml(isId ? bfComputed.categoryId : bfComputed.categoryEn)}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${bfComputed.leanMassKg} kg</div>
                    <div class="small muted">${isId ? 'Massa Otot/Lean' : 'Lean Mass'}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${latestMeas.waistCm} cm</div>
                    <div class="small muted">${isId ? 'Pinggang' : 'Waist'}</div>
                  </div>
                </div>`
              : `<p class="small muted" style="margin:0">${isId ? 'Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang jauh lebih akurat daripada timbangan saja.' : 'Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.'}</p>`
          }

          ${
            showMeasForm
              ? `<div class="panel-alt stack-sm">
                  <div class="grid-2">
                    <div class="field"><label for="ms-waist">${isId ? 'Lingkar Pinggang (cm)' : 'Waist (cm)'}</label><input id="ms-waist" class="input tabular" type="number" step="0.5" min="45" max="160" value="${latestMeas?.waistCm ?? 78}" /></div>
                    <div class="field"><label for="ms-neck">${isId ? 'Lingkar Leher (cm)' : 'Neck (cm)'}</label><input id="ms-neck" class="input tabular" type="number" step="0.5" min="24" max="60" value="${latestMeas?.neckCm ?? 36}" /></div>
                    ${
                      ctx.profile.sex === 'female'
                        ? `<div class="field"><label for="ms-hip">${isId ? 'Lingkar Pinggul (cm)' : 'Hip (cm)'}</label><input id="ms-hip" class="input tabular" type="number" step="0.5" min="60" max="160" value="${latestMeas?.hipCm ?? 95}" /></div>`
                        : ''
                    }
                    <div class="field"><label for="ms-arm">${isId ? 'Lingkar Lengan (cm, opsional)' : 'Arm (cm, opt)'}</label><input id="ms-arm" class="input tabular" type="number" step="0.5" min="18" max="65" value="${latestMeas?.armCm ?? ''}" /></div>
                  </div>
                  <button id="btn-save-meas" class="btn btn-primary btn-sm">${isId ? 'Hitung & Simpan' : 'Calculate & Save'}</button>
                </div>`
              : ''
          }
        </div>
      </div>
    `;

    // Water buttons
    container.querySelector('#btn-water-250')?.addEventListener('click', () => {
      wellness.waterMl = Math.min(8000, (wellness.waterMl ?? 0) + 250);
      void persistWellness(wellness);
    });
    container.querySelector('#btn-water-500')?.addEventListener('click', () => {
      wellness.waterMl = Math.min(8000, (wellness.waterMl ?? 0) + 500);
      void persistWellness(wellness);
    });
    container.querySelector('#btn-water-minus')?.addEventListener('click', () => {
      wellness.waterMl = Math.max(0, (wellness.waterMl ?? 0) - 250);
      void persistWellness(wellness);
    });

    // Meal category & presets
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-meal-cat]')) {
      btn.addEventListener('click', () => {
        mealCat = btn.dataset['mealCat'] as typeof mealCat;
        paint();
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-add-preset]')) {
      btn.addEventListener('click', () => {
        const preset = INDONESIAN_MEAL_PRESETS.find((p) => p.id === btn.dataset['addPreset']);
        if (!preset) return;
        const entry: MealLogEntry = {
          id: `ml_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: isId ? preset.nameId : preset.nameEn,
          kcal: preset.kcal,
          proteinG: preset.proteinG,
          carbsG: preset.carbsG,
          fatG: preset.fatG,
          loggedAtISO: new Date().toISOString(),
        };
        wellness.meals.unshift(entry);
        void persistWellness(wellness);
      });
    }
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-del-meal]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['delMeal'];
        wellness.meals = wellness.meals.filter((m) => m.id !== id);
        void persistWellness(wellness);
      });
    }

    container.querySelector('#btn-toggle-custom-meal')?.addEventListener('click', () => {
      showCustomMeal = !showCustomMeal;
      paint();
    });
    container.querySelector('#btn-save-custom-meal')?.addEventListener('click', () => {
      const name = container.querySelector<HTMLInputElement>('#cm-name')?.value.trim();
      if (!name) return;
      const entry: MealLogEntry = {
        id: `ml_${Date.now()}`,
        name,
        kcal: Math.max(0, Number(container.querySelector<HTMLInputElement>('#cm-kcal')?.value ?? 0)),
        proteinG: Math.max(0, Number(container.querySelector<HTMLInputElement>('#cm-prot')?.value ?? 0)),
        carbsG: Math.max(0, Number(container.querySelector<HTMLInputElement>('#cm-carb')?.value ?? 0)),
        fatG: Math.max(0, Number(container.querySelector<HTMLInputElement>('#cm-fat')?.value ?? 0)),
        loggedAtISO: new Date().toISOString(),
      };
      wellness.meals.unshift(entry);
      showCustomMeal = false;
      void persistWellness(wellness);
    });

    // Fasting timer
    container.querySelector('#btn-fast-toggle')?.addEventListener('click', async () => {
      if ((ctx.profile.fastingMode ?? 'none') === 'none') {
        const nextProfile = { ...ctx.profile, fastingMode: 'if_16_8' as const };
        await ctx.store.saveProfile(nextProfile);
      }
      if (wellness.fastingStartISO) {
        delete wellness.fastingStartISO;
      } else {
        wellness.fastingStartISO = new Date().toISOString();
      }
      await persistWellness(wellness);
    });
    container.querySelector('#btn-fast-settings')?.addEventListener('click', () => {
      ctx.navigate('settings');
    });

    // Pain chips & readiness save
    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-pain-chip]')) {
      btn.addEventListener('click', () => {
        const area = btn.dataset['painChip'] as 'knee' | 'shoulder' | 'lower_back' | 'wrist';
        const cur = new Set(wellness.jointPainAreas ?? []);
        if (cur.has(area)) cur.delete(area);
        else cur.add(area);
        wellness.jointPainAreas = Array.from(cur);
        void persistWellness(wellness);
      });
    }
    container.querySelector('#btn-save-readiness')?.addEventListener('click', () => {
      wellness.sleepHours = Math.max(
        2,
        Math.min(14, Number(container.querySelector<HTMLInputElement>('#wl-sleep')?.value ?? 7.5)),
      );
      wellness.soreness = Number(
        container.querySelector<HTMLSelectElement>('#wl-sore')?.value ?? 2,
      ) as 1 | 2 | 3 | 4 | 5;
      void persistWellness(wellness);
    });

    // Body Measurements
    container.querySelector('#btn-toggle-meas')?.addEventListener('click', () => {
      showMeasForm = !showMeasForm;
      paint();
    });
    container.querySelector('#btn-save-meas')?.addEventListener('click', async () => {
      const waistCm = Number(container.querySelector<HTMLInputElement>('#ms-waist')?.value ?? 0);
      const neckCm = Number(container.querySelector<HTMLInputElement>('#ms-neck')?.value ?? 0);
      const hipVal = container.querySelector<HTMLInputElement>('#ms-hip')?.value;
      const armVal = container.querySelector<HTMLInputElement>('#ms-arm')?.value;
      if (waistCm < 45 || neckCm < 24) return;
      const hipCm = hipVal ? Number(hipVal) : undefined;
      const armCm = armVal ? Number(armVal) : undefined;
      const bf = computeUsNavyBodyFat({
        sex: ctx.profile.sex ?? 'male',
        heightCm: ctx.profile.heightCm,
        weightKg: latestWeight,
        waistCm,
        neckCm,
        ...(hipCm ? { hipCm } : {}),
      });
      const entry: BodyMeasurementEntry = {
        dateISO: ctx.todayISO,
        waistCm,
        neckCm,
        ...(hipCm ? { hipCm } : {}),
        ...(armCm ? { armCm } : {}),
        ...(bf ? { bodyFatPct: bf.bodyFatPct, leanMassKg: bf.leanMassKg } : {}),
        updatedAtISO: new Date().toISOString(),
      };
      await ctx.store.saveMeasurement(entry);
      showMeasForm = false;
      await ctx.refreshState(true);
      paint();
    });
  };

  paint();
}
