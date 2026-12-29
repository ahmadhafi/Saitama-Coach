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
import { addDaysISO } from '../../domain/schedule';
import type { BodyMeasurementEntry, DailyWellnessLog, MealLogEntry } from '../../domain/types';
import { getLang } from '../../i18n/translations';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';

interface VolumetricTag {
  labelId: string;
  labelEn: string;
  grams: number;
  macroId: string;
  macroEn: string;
  tone: 'lime' | 'cyan' | 'amber';
  xPct: number;
  yPct: number;
}

interface ScanMealTemplate {
  id: string;
  nameId: string;
  nameEn: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  confidencePct: number;
  tags: VolumetricTag[];
}

const SCAN_TEMPLATES: ScanMealTemplate[] = [
  {
    id: 'power_bowl',
    nameId: 'Power Bowl Dada Ayam, Quinoa & Alpukat',
    nameEn: 'Grilled Chicken, Quinoa & Avocado Bowl',
    kcal: 482,
    proteinG: 42,
    carbsG: 48,
    fatG: 14,
    confidencePct: 96,
    tags: [
      { labelId: 'Dada Ayam', labelEn: 'Chicken Breast', grams: 120, macroId: '33g protein', macroEn: '33g protein', tone: 'lime', xPct: 16, yPct: 18 },
      { labelId: 'Quinoa / Nasi', labelEn: 'Quinoa', grams: 85, macroId: '18g karbo', macroEn: '18g carbs', tone: 'cyan', xPct: 58, yPct: 30 },
      { labelId: 'Alpukat Segar', labelEn: 'Avocado', grams: 70, macroId: '11g lemak', macroEn: '11g fat', tone: 'amber', xPct: 8, yPct: 52 },
    ],
  },
  {
    id: 'nasi_ayam_tempe',
    nameId: 'Nasi Merah, Ayam Bakar & Tempe',
    nameEn: 'Brown Rice, Grilled Chicken & Tempeh',
    kcal: 540,
    proteinG: 46,
    carbsG: 56,
    fatG: 13,
    confidencePct: 94,
    tags: [
      { labelId: 'Ayam Bakar', labelEn: 'Grilled Chicken', grams: 135, macroId: '36g protein', macroEn: '36g protein', tone: 'lime', xPct: 8, yPct: 18 },
      { labelId: 'Nasi Merah', labelEn: 'Brown Rice', grams: 150, macroId: '42g karbo', macroEn: '42g carbs', tone: 'cyan', xPct: 52, yPct: 28 },
      { labelId: 'Tempe Panggang', labelEn: 'Grilled Tempeh', grams: 75, macroId: '10g protein', macroEn: '10g protein', tone: 'amber', xPct: 8, yPct: 52 },
    ],
  },
  {
    id: 'telur_oat_pisang',
    nameId: 'Oatmeal, 3 Telur Rebus & Pisang',
    nameEn: 'Oats, 3 Boiled Eggs & Banana',
    kcal: 465,
    proteinG: 26,
    carbsG: 58,
    fatG: 14,
    confidencePct: 95,
    tags: [
      { labelId: '3 Telur Rebus', labelEn: '3 Boiled Eggs', grams: 150, macroId: '18g protein', macroEn: '18g protein', tone: 'lime', xPct: 8, yPct: 18 },
      { labelId: 'Oatmeal', labelEn: 'Rolled Oats', grams: 60, macroId: '38g karbo', macroEn: '38g carbs', tone: 'cyan', xPct: 52, yPct: 28 },
      { labelId: 'Pisang', labelEn: 'Banana', grams: 95, macroId: '20g karbo', macroEn: '20g carbs', tone: 'amber', xPct: 8, yPct: 52 },
    ],
  },
  {
    id: 'ikan_kembung_sayur',
    nameId: 'Ikan Kembung Bakar, Nasi & Tumis Bayam',
    nameEn: 'Grilled Mackerel, Rice & Spinach',
    kcal: 510,
    proteinG: 38,
    carbsG: 52,
    fatG: 16,
    confidencePct: 93,
    tags: [
      { labelId: 'Ikan Kembung', labelEn: 'Mackerel', grams: 140, macroId: '32g protein', macroEn: '32g protein', tone: 'lime', xPct: 8, yPct: 18 },
      { labelId: 'Nasi Putih', labelEn: 'Steamed Rice', grams: 150, macroId: '44g karbo', macroEn: '44g carbs', tone: 'cyan', xPct: 52, yPct: 28 },
      { labelId: 'Omega-3 & Sayur', labelEn: 'Omega-3 & Greens', grams: 90, macroId: '14g lemak', macroEn: '14g fat', tone: 'amber', xPct: 8, yPct: 52 },
    ],
  },
  {
    id: 'gado_gado_telur',
    nameId: 'Gado-Gado Sayur, Tahu, Tempe & Telur',
    nameEn: 'Gado-Gado Salad, Tofu, Tempeh & Egg',
    kcal: 430,
    proteinG: 24,
    carbsG: 36,
    fatG: 21,
    confidencePct: 92,
    tags: [
      { labelId: 'Telur & Tahu', labelEn: 'Egg & Tofu', grams: 130, macroId: '17g protein', macroEn: '17g protein', tone: 'lime', xPct: 8, yPct: 18 },
      { labelId: 'Sayur Rebus', labelEn: 'Steamed Greens', grams: 160, macroId: '22g karbo', macroEn: '22g carbs', tone: 'cyan', xPct: 52, yPct: 28 },
      { labelId: 'Bumbu Kacang', labelEn: 'Peanut Sauce', grams: 50, macroId: '16g lemak', macroEn: '16g fat', tone: 'amber', xPct: 8, yPct: 52 },
    ],
  },
];

function buildMultiMacroDonutSvg(
  kcal: number,
  targetKcal: number,
  protG: number,
  carbG: number,
  fatG: number,
  isId: boolean,
): string {
  const r = 46;
  const circ = 2 * Math.PI * r;
  const protKcal = protG * 4;
  const carbKcal = carbG * 4;
  const fatKcal = fatG * 9;
  const macroSum = Math.max(1, protKcal + carbKcal + fatKcal);
  const fillRatio = Math.min(1, kcal / Math.max(1, targetKcal));
  const totalFillLen = circ * fillRatio;

  const pLen = totalFillLen * (protKcal / macroSum);
  const cLen = totalFillLen * (carbKcal / macroSum);
  const fLen = Math.max(0, totalFillLen - pLen - cLen);

  const pOffset = 0;
  const cOffset = -pLen;
  const fOffset = -(pLen + cLen);

  return `
    <div class="fm-donut-wrap">
      <svg viewBox="0 0 120 120" class="fm-donut-svg" aria-label="${kcal} / ${targetKcal} kkal">
        <defs>
          <filter id="fm-glow-donut" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <circle cx="60" cy="60" r="${r}" class="fm-donut-track" />
        ${
          kcal > 0
            ? `
          <circle cx="60" cy="60" r="${r}" class="fm-donut-seg" stroke="#a3e635"
            stroke-dasharray="${pLen.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${pOffset.toFixed(1)}" filter="url(#fm-glow-donut)" />
          <circle cx="60" cy="60" r="${r}" class="fm-donut-seg" stroke="#22d3ee"
            stroke-dasharray="${cLen.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${cOffset.toFixed(1)}" />
          <circle cx="60" cy="60" r="${r}" class="fm-donut-seg" stroke="#f59e0b"
            stroke-dasharray="${fLen.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${fOffset.toFixed(1)}" />
        `
            : ''
        }
      </svg>
      <div class="fm-donut-center">
        <div class="fm-donut-val tabular">${kcal.toLocaleString()}</div>
        <div class="fm-donut-sub tabular">/ ${targetKcal.toLocaleString()} ${isId ? 'kkal' : 'kcal'}</div>
      </div>
    </div>
  `;
}

function buildWeeklyCalorieTrendSvg(
  wellnessLogs: Record<string, DailyWellnessLog>,
  todayISO: string,
  targetKcal: number,
  isId: boolean,
): string {
  const days = Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysISO(todayISO, i - 6);
    const log = wellnessLogs[iso] ?? null;
    const sum = summarizeDailyIntake(log);
    const d = new Date(`${iso}T12:00:00`);
    const idDays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const lbl = isId ? idDays[d.getDay()]! : enDays[d.getDay()]!;
    return { iso, lbl, kcal: sum.kcal, isToday: iso === todayISO };
  });

  const maxVal = Math.max(targetKcal * 1.1, ...days.map((d) => d.kcal), 500);
  const w = 340;
  const h = 132;
  const padT = 16;
  const padB = 22;
  const padX = 12;
  const plotH = h - padT - padB;
  const colW = (w - padX * 2) / 7;
  const barW = Math.min(26, colW * 0.56);
  const targetY = padT + plotH - (targetKcal / maxVal) * plotH;

  const bars = days
    .map((pt, idx) => {
      const x = padX + idx * colW + (colW - barW) / 2;
      const barH = Math.max(pt.kcal > 0 ? 6 : 3, (pt.kcal / maxVal) * plotH);
      const y = padT + plotH - barH;
      const fill = pt.isToday ? 'url(#fm-bar-lime)' : pt.kcal > 0 ? 'url(#fm-bar-cyan)' : 'rgba(148,163,184,0.16)';
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="6" fill="${fill}" />
          ${pt.kcal > 0 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" class="fm-chart-val">${pt.kcal}</text>` : ''}
          <text x="${(x + barW / 2).toFixed(1)}" y="${h - 5}" text-anchor="middle" class="fm-chart-lbl ${pt.isToday ? 'is-today' : ''}">${pt.lbl}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" class="fm-trend-svg" aria-label="${isId ? 'Tren Kalori 7 Hari' : '7-Day Calorie Trend'}">
      <defs>
        <linearGradient id="fm-bar-lime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a3e635" />
          <stop offset="100%" stop-color="#22c55e" />
        </linearGradient>
        <linearGradient id="fm-bar-cyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22d3ee" />
          <stop offset="100%" stop-color="#0284c7" />
        </linearGradient>
      </defs>
      <line x1="${padX}" y1="${targetY.toFixed(1)}" x2="${w - padX}" y2="${targetY.toFixed(1)}"
        stroke="rgba(163,230,53,0.38)" stroke-dasharray="4 4" stroke-width="1" />
      ${bars}
    </svg>
  `;
}

export function renderNutritionView(container: HTMLElement, ctx: AppContext): void {
  let activeMode: 'analytics' | 'scanner' = 'analytics';
  try {
    const savedTab = sessionStorage.getItem('saitama_nut_tab');
    if (savedTab === 'scanner') {
      activeMode = 'scanner';
      sessionStorage.removeItem('saitama_nut_tab');
    }
  } catch {
    // Ignore storage errors
  }

  let mealCat: 'all' | 'protein' | 'carb' | 'snack' | 'drink' = 'all';
  let showCustomMeal = false;
  let showMeasForm = false;

  // AI Food Scanner state
  let selectedTemplateIdx = 0;
  let scanningAnim = false;
  let scanStatusMsg = '';
  let uploadedPreviewUrl: string | null = null;
  let liveStream: MediaStream | null = null;
  let cameraActive = false;

  const stopScannerCamera = () => {
    if (liveStream) {
      for (const track of liveStream.getTracks()) {
        track.stop();
      }
      liveStream = null;
    }
    cameraActive = false;
  };

  // Ensure rear camera stops if user navigates away from #/nutrition
  const onHashCleanup = () => {
    if (!window.location.hash.startsWith('#/nutrition')) {
      stopScannerCamera();
      window.removeEventListener('hashchange', onHashCleanup);
    }
  };
  window.addEventListener('hashchange', onHashCleanup);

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

    const protPct = Math.min(100, Math.round((intake.proteinG / Math.max(1, targets.proteinG)) * 100));
    const carbPct = Math.min(100, Math.round((intake.carbsG / Math.max(1, targets.carbsG)) * 100));
    const fatPct = Math.min(100, Math.round((intake.fatG / Math.max(1, targets.fatG)) * 100));
    const waterPct = Math.min(100, Math.round((intake.waterMl / Math.max(1, targets.waterMl)) * 100));
    const kcalRemaining = Math.max(0, targets.calories - intake.kcal);

    const goalBadge =
      ctx.profile.nutritionGoal === 'cut'
        ? isId ? 'Defisit / Cutting' : 'Fat Loss / Cut'
        : ctx.profile.nutritionGoal === 'lean_bulk'
          ? isId ? 'Surplus / Lean Bulk' : 'Lean Bulk'
          : isId ? 'Jaga Berat / Recomp' : 'Maintain / Recomp';

    const topSwitcherHtml = `
      <div class="fm-mode-switch" role="tablist">
        <button id="nut-tab-analytics" class="fm-mode-btn ${activeMode === 'analytics' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${activeMode === 'analytics'}">
          ${icon('activity', 15)}
          <span>${isId ? 'Analitik Makro' : 'Macro Analytics'}</span>
        </button>
        <button id="nut-tab-scanner" class="fm-mode-btn ${activeMode === 'scanner' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${activeMode === 'scanner'}">
          ${icon('camera', 15)}
          <span>${isId ? 'AI Scan Makanan' : 'AI Food Scanner'}</span>
        </button>
      </div>
    `;

    // =========================================================================
    // SCREEN 3: AI FOOD & NUTRITION CAMERA SCANNER (AR Volumetric Reticle)
    // =========================================================================
    if (activeMode === 'scanner') {
      const tpl = SCAN_TEMPLATES[selectedTemplateIdx] ?? SCAN_TEMPLATES[0]!;
      const arTagsHtml = tpl.tags
        .map(
          (tag) => `
            <div class="fm-ar-tag is-${tag.tone}" style="left:${tag.xPct}%;top:${tag.yPct}%">
              <span class="fm-ar-dot"></span>
              <div class="fm-ar-tag-copy">
                <div class="fm-ar-tag-name">${escapeHtml(isId ? tag.labelId : tag.labelEn)} <span>${tag.grams}g</span></div>
                <div class="fm-ar-tag-macro">${escapeHtml(isId ? tag.macroId : tag.macroEn)}</div>
              </div>
            </div>
          `,
        )
        .join('');

      container.innerHTML = `
        <div class="stack">
          ${topSwitcherHtml}

          <div class="fm-glass-card fm-scanner-shell stack-sm">
            <div class="row-between">
              <div>
                <div class="kicker" style="margin:0">${isId ? 'AR Volumetrik Nutrisi' : 'AR 3D Volumetric Nutrition'}</div>
                <h1 style="margin:2px 0 0;font-size:20px">${isId ? 'AI Food Scanner' : 'AI Food Scanner'}</h1>
              </div>
              <div class="row" style="gap:6px">
                <button id="btn-toggle-live-foodcam" class="btn btn-sm btn-pill ${cameraActive ? 'btn-active' : ''}" type="button">
                  ${icon('camera', 13)} ${cameraActive ? (isId ? 'Stop Kamera' : 'Stop Cam') : (isId ? 'Kamera Live' : 'Live Cam')}
                </button>
                <label class="btn btn-sm btn-pill" style="cursor:pointer;margin:0">
                  ${isId ? 'Foto' : 'Photo'}
                  <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
                </label>
              </div>
            </div>

            <!-- AR Viewfinder Stage (Screen 3 + Board 2 Volumetric Boxes) -->
            <div class="fm-scanner-stage ${scanningAnim ? 'is-scanning' : ''}">
              <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${cameraActive ? '' : 'display:none'}"></video>
              <img id="food-scan-img" class="fm-scanner-media" src="${escapeHtml(uploadedPreviewUrl ?? './images/food-scanner-bowl.jpg')}" alt="${escapeHtml(isId ? tpl.nameId : tpl.nameEn)}" style="${cameraActive ? 'display:none' : ''}" />
              <div class="fm-scanner-vignette"></div>

              <!-- Glowing 4-Corner AR Reticle + Laser Scanline -->
              <div class="fm-ar-reticle" aria-hidden="true">
                <span class="fm-ret-c tl"></span>
                <span class="fm-ret-c tr"></span>
                <span class="fm-ret-c bl"></span>
                <span class="fm-ret-c br"></span>
                <div class="fm-ar-scanline"></div>
              </div>

              <!-- Floating Volumetric Macro Tags -->
              ${arTagsHtml}

              <!-- Top Confidence Pill -->
              <div class="fm-scanner-conf tabular">
                <span class="fm-live-dot"></span>
                ${isId ? `Terdeteksi ${tpl.confidencePct}%` : `Detected ${tpl.confidencePct}%`}
              </div>

              <!-- Bottom Shutter Bar inside Viewfinder -->
              <div class="fm-scanner-controls">
                <button id="btn-scan-analyze" class="fm-shutter-btn" type="button" aria-label="${isId ? 'Pindai Makanan' : 'Scan Meal'}">
                  <span class="fm-shutter-inner">${icon('sparkles', 20)}</span>
                </button>
              </div>
            </div>

            <!-- Detected Meal Title + Quick Preset Switcher -->
            <div class="row-between">
              <div>
                <div class="small muted">${isId ? 'Estimasi Menu Terdeteksi' : 'Detected Meal Breakdown'}</div>
                <div style="font-weight:800;font-size:15px">${escapeHtml(isId ? tpl.nameId : tpl.nameEn)}</div>
              </div>
              <span class="fm-chip-cyan tabular">${tpl.kcal} kkal</span>
            </div>

            <!-- 4-Card Macro Breakdown Grid (Exact Screen 3 Bottom Row) -->
            <div class="fm-macro-stat-grid">
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-lime"></span>
                <div class="fm-stat-num tabular">${tpl.kcal}</div>
                <div class="fm-stat-lbl">${isId ? 'Kalori' : 'Calories'}</div>
              </div>
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-emerald"></span>
                <div class="fm-stat-num tabular">${tpl.proteinG}g</div>
                <div class="fm-stat-lbl">Protein</div>
              </div>
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-cyan"></span>
                <div class="fm-stat-num tabular">${tpl.carbsG}g</div>
                <div class="fm-stat-lbl">${isId ? 'Karbo' : 'Carbs'}</div>
              </div>
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-amber"></span>
                <div class="fm-stat-num tabular">${tpl.fatG}g</div>
                <div class="fm-stat-lbl">${isId ? 'Lemak' : 'Fats'}</div>
              </div>
            </div>

            <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
              ${icon('check', 16)}
              <span>${isId ? 'Catat Makanan Ini ke Nutrisi Hari Ini' : "Log Scanned Meal to Today's Intake"}</span>
            </button>
            ${scanStatusMsg ? `<div class="small accent-text" style="text-align:center;font-weight:700">${escapeHtml(scanStatusMsg)}</div>` : ''}

            <!-- Preset Selector Strip for Accurate Indonesian Meal Matching -->
            <div class="stack-sm" style="margin-top:4px">
              <div class="small muted">${isId ? 'Cocokkan porsi / menu lokal:' : 'Match local meal profile:'}</div>
              <div class="hw2-pill-strip">
                ${SCAN_TEMPLATES.map(
                  (item, idx) => `
                    <button class="fm-pill-tab ${idx === selectedTemplateIdx ? 'is-active' : ''}" type="button" data-scan-tpl="${idx}">
                      ${escapeHtml(isId ? item.nameId.split(',')[0]! : item.nameEn.split(',')[0]!)}
                    </button>
                  `,
                ).join('')}
              </div>
            </div>
          </div>

          <div class="fm-glass-card row-between" style="padding:14px 16px">
            <div>
              <div class="small muted">${isId ? 'Total Hari Ini' : 'Today Logged'}</div>
              <div class="tabular" style="font-weight:800;font-size:16px">${intake.kcal} / ${targets.calories} kkal &bull; P ${intake.proteinG}g</div>
            </div>
            <button id="btn-jump-analytics" class="btn btn-sm btn-pill" type="button">${isId ? 'Lihat Analitik' : 'View Analytics'}</button>
          </div>
        </div>
      `;

      bindSwitcher();
      bindScannerEvents(wellness, tpl, isId);
      if (cameraActive && liveStream) {
        const video = container.querySelector<HTMLVideoElement>('#food-scan-video');
        if (video) {
          video.srcObject = liveStream;
          void video.play().catch(() => {});
        }
      }
      return;
    }

    // =========================================================================
    // SCREEN 4: MACRO & CALORIE ANALYTICS + HYDRATION + MEALS + FASTING + BODY
    // =========================================================================
    const filteredPresets = INDONESIAN_MEAL_PRESETS.filter(
      (p) => mealCat === 'all' || p.category === mealCat,
    );

    const painAreas = wellness.jointPainAreas ?? [];
    const jointSwapCards = painAreas
      .map((area) => {
        const info = JOINT_SAFE_SWAPS[area];
        return `
          <div class="panel-alt small" style="border-left:3px solid var(--amber)">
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
        ${topSwitcherHtml}

        <!-- 1. Screen 4: Multi-Color Daily Calorie Donut & Macro Progress -->
        <div class="fm-glass-card stack-sm" style="padding:18px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Analitik Makro • Mifflin-St Jeor' : 'Macro Analytics • Mifflin-St Jeor'}</div>
              <h1 style="margin:2px 0 0;font-size:21px">${isId ? 'Kalori & Makro' : 'Calories & Macros'}</h1>
            </div>
            <span class="fm-chip-cyan">${escapeHtml(goalBadge)}</span>
          </div>

          <div class="fm-macro-hero">
            ${buildMultiMacroDonutSvg(intake.kcal, targets.calories, intake.proteinG, intake.carbsG, intake.fatG, isId)}
            <div class="stack-sm" style="flex:1;min-width:160px">
              <div class="progress-item">
                <div class="row-between small">
                  <span class="fm-macro-lbl"><i class="fm-dot is-lime"></i>Protein</span>
                  <span class="tabular"><strong>${intake.proteinG}g</strong> / ${targets.proteinG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${protPct}%;background:linear-gradient(90deg,#84cc16,#22c55e)"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <span class="fm-macro-lbl"><i class="fm-dot is-cyan"></i>${isId ? 'Karbohidrat' : 'Carbs'}</span>
                  <span class="tabular"><strong>${intake.carbsG}g</strong> / ${targets.carbsG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${carbPct}%;background:linear-gradient(90deg,#06b6d4,#22d3ee)"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <span class="fm-macro-lbl"><i class="fm-dot is-amber"></i>${isId ? 'Lemak Sehat' : 'Healthy Fat'}</span>
                  <span class="tabular"><strong>${intake.fatG}g</strong> / ${targets.fatG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${fatPct}%;background:linear-gradient(90deg,#f59e0b,#fbbf24)"></div></div>
              </div>
              <div class="row-between small muted tabular">
                <span>BMR ${targets.bmr} &bull; TDEE ${targets.tdee}</span>
                <span>${isId ? 'Sisa' : 'Left'}: <strong>${kcalRemaining}</strong></span>
              </div>
            </div>
          </div>

          <button id="btn-open-scanner-cta" class="btn btn-sm" type="button" style="width:100%">
            ${icon('camera', 15)} <span>${isId ? 'Buka AI Food Scanner untuk Pindai Makanan' : 'Open AI Food Scanner to Scan a Meal'}</span>
          </button>
        </div>

        <!-- 2. Screen 4: 7-Day Calorie Trend Bar Chart -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Tren Mingguan' : 'Weekly Intake Trend'}</div>
              <h2 style="margin:2px 0 0">${isId ? 'Kalori 7 Hari Terakhir' : '7-Day Calorie Trend'}</h2>
            </div>
            <span class="small muted tabular">${isId ? 'Target' : 'Goal'} ${targets.calories}</span>
          </div>
          ${buildWeeklyCalorieTrendSvg(ctx.wellnessLogs, ctx.todayISO, targets.calories, isId)}
        </div>

        <!-- 3. Smart Hydration Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Hidrasi Pintar' : 'Smart Hydration'}</div>
              <h2 style="margin:2px 0 0" class="tabular">${intake.waterMl} / ${targets.waterMl} ml <span class="small muted">(${waterPct}%)</span></h2>
            </div>
            ${targets.workoutWaterBonusMl > 0 ? `<span class="fm-chip-cyan">+${targets.workoutWaterBonusMl}ml</span>` : `<span class="fm-qa-ico is-cyan" style="width:34px;height:34px">${icon('droplet', 17)}</span>`}
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${waterPct}%;background:linear-gradient(90deg,#06b6d4,#22d3ee)"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml</button>
            ${intake.waterMl >= 250 ? `<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>` : ''}
          </div>
        </div>

        <!-- 4. 1-Tap Indonesian Meal Quick-Log -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Catat Cepat (1 Ketukan)' : '1-Tap Meal Quick-Log'}</div>
              <h2 style="margin:2px 0 0">${isId ? 'Makanan Indonesia Harian' : 'Everyday Indonesian Foods'}</h2>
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
                  `<button class="fm-pill-tab ${mealCat === key ? 'is-active' : ''}" data-meal-cat="${key}">${lbl}</button>`,
              )
              .join('')}
          </div>

          <div class="meal-preset-grid">
            ${filteredPresets
              .map(
                (m) => `
                  <button class="meal-chip-btn" data-add-preset="${escapeHtml(m.id)}">
                    <div class="meal-chip-title">${escapeHtml(isId ? m.nameId : m.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${escapeHtml(m.portion)} &bull; ${m.kcal} kkal &bull; <strong>${m.proteinG}g P</strong></div>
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
                            <div class="muted tabular">${m.kcal} kkal &bull; P ${m.proteinG}g &bull; K ${m.carbsG}g &bull; L ${m.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${escapeHtml(m.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `,
                    )
                    .join('')}
                </div>`
              : `<p class="small muted" style="margin:0">${isId ? 'Belum ada makanan dicatat hari ini. Ketuk makanan di atas atau gunakan AI Food Scanner.' : 'No meals logged yet today. Tap any preset above or open AI Food Scanner.'}</p>`
          }
        </div>

        <!-- 5. Intermittent Fasting / Mode Puasa Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Puasa & Intermittent Fasting' : 'Fasting & IF 16:8'}</div>
              <h2 style="margin:2px 0 0">${escapeHtml(isId ? fasting.phaseId : fasting.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800;color:var(--cyan)">${fasting.elapsedHours}h / ${fasting.targetHours}h</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${fasting.pct}%;background:linear-gradient(90deg,#06b6d4,#84cc16)"></div></div>
          <p class="small muted" style="margin:0">${escapeHtml(isId ? fasting.tipId : fasting.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${wellness.fastingStartISO ? (isId ? 'Akhiri Puasa (Buka)' : 'End Fast') : (isId ? 'Mulai Timer Puasa' : 'Start Fast Timer')}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${isId ? 'Atur Mode Puasa' : 'Fasting Settings'}</button>
          </div>
        </div>

        <!-- 6. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Kesiapan Tubuh & Tidur' : 'Daily Readiness & Sleep'}</div>
              <h2 style="margin:2px 0 0">${readiness.score}/100 — ${escapeHtml(isId ? readiness.labelId : readiness.labelEn)}</h2>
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
              <label for="wl-sore">${isId ? 'Tingkat Pegal (1–5)' : 'Soreness (1–5)'}</label>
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
            <label>${isId ? 'Ketidaknyamanan sendi hari ini (saran gerakan aman):' : 'Joint discomfort today (safe exercise swaps):'}</label>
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
                    `<button type="button" class="fm-pill-tab ${painAreas.includes(key) ? 'is-active' : ''}" data-pain-chip="${key}">${lbl}</button>`,
                )
                .join('')}
            </div>
          </div>

          ${jointSwapCards}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${isId ? 'Simpan Check-in Kesiapan' : 'Save Readiness Check-in'}</button>
        </div>

        <!-- 7. Body Measurements & US Navy Body Fat % -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Komposisi Tubuh • Metode US Navy' : 'Body Composition • US Navy Method'}</div>
              <h2 style="margin:2px 0 0">${bfComputed ? `${bfComputed.bodyFatPct}% ${isId ? 'Lemak Tubuh' : 'Body Fat'}` : (isId ? 'Ukur Lingkar Tubuh' : 'Body Measurements')}</h2>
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
                    <div class="small muted">${isId ? 'Massa Otot' : 'Lean Mass'}</div>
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

    bindSwitcher();
    container.querySelector('#btn-open-scanner-cta')?.addEventListener('click', () => {
      activeMode = 'scanner';
      scanStatusMsg = '';
      paint();
    });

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

  const bindSwitcher = () => {
    container.querySelector('#nut-tab-analytics')?.addEventListener('click', () => {
      stopScannerCamera();
      activeMode = 'analytics';
      paint();
    });
    container.querySelector('#nut-tab-scanner')?.addEventListener('click', () => {
      activeMode = 'scanner';
      scanStatusMsg = '';
      paint();
    });
  };

  const bindScannerEvents = (
    wellness: DailyWellnessLog,
    tpl: ScanMealTemplate,
    isId: boolean,
  ) => {
    container.querySelector('#btn-jump-analytics')?.addEventListener('click', () => {
      stopScannerCamera();
      activeMode = 'analytics';
      paint();
    });

    container.querySelector('#btn-toggle-live-foodcam')?.addEventListener('click', async () => {
      if (cameraActive) {
        stopScannerCamera();
        paint();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        scanStatusMsg = isId
          ? 'Kamera live tidak tersedia — gunakan tombol Foto atau Pratinjau AR.'
          : 'Live camera unavailable — use Photo upload or AR preview.';
        paint();
        return;
      }
      try {
        liveStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        cameraActive = true;
        scanStatusMsg = isId ? 'Arahkan kotak AR ke piring lalu tekan tombol pindai.' : 'Align the AR reticle over your plate and tap Scan.';
        paint();
      } catch {
        scanStatusMsg = isId
          ? 'Izin kamera ditolak — pilih Foto atau gunakan Pratinjau AR.'
          : 'Camera permission denied — choose Photo or AR preview.';
        paint();
      }
    });

    container.querySelector<HTMLInputElement>('#input-food-photo')?.addEventListener('change', (ev) => {
      const file = (ev.currentTarget as HTMLInputElement).files?.[0];
      if (!file) return;
      stopScannerCamera();
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          uploadedPreviewUrl = reader.result;
          scanningAnim = true;
          scanStatusMsg = isId ? 'Menganalisis porsi & makronutrisi dari foto...' : 'Analyzing portions & macros from photo...';
          paint();
          window.setTimeout(() => {
            scanningAnim = false;
            scanStatusMsg = isId ? 'Analisa selesai! Sesuaikan profil menu jika perlu lalu simpan.' : 'Scan complete! Adjust meal profile if needed and log.';
            paint();
          }, 850);
        }
      };
      reader.readAsDataURL(file);
    });

    container.querySelector('#btn-scan-analyze')?.addEventListener('click', () => {
      scanningAnim = true;
      scanStatusMsg = isId ? 'Memindai komposisi volumetrik makanan...' : 'Scanning volumetric food composition...';
      paint();
      window.setTimeout(() => {
        scanningAnim = false;
        scanStatusMsg = isId
          ? `Teridentifikasi: ${tpl.nameId} (${tpl.kcal} kkal • ${tpl.proteinG}g protein)`
          : `Identified: ${tpl.nameEn} (${tpl.kcal} kcal • ${tpl.proteinG}g protein)`;
        paint();
      }, 750);
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-scan-tpl]')) {
      btn.addEventListener('click', () => {
        selectedTemplateIdx = Number(btn.dataset['scanTpl'] ?? 0);
        scanStatusMsg = '';
        paint();
      });
    }

    container.querySelector('#btn-log-scanned-meal')?.addEventListener('click', async () => {
      const entry: MealLogEntry = {
        id: `ml_scan_${Date.now()}`,
        name: isId ? tpl.nameId : tpl.nameEn,
        kcal: tpl.kcal,
        proteinG: tpl.proteinG,
        carbsG: tpl.carbsG,
        fatG: tpl.fatG,
        loggedAtISO: new Date().toISOString(),
      };
      wellness.meals.unshift(entry);
      scanStatusMsg = isId
        ? `Berhasil dicatat! +${tpl.kcal} kkal & +${tpl.proteinG}g protein masuk ke log hari ini.`
        : `Logged! +${tpl.kcal} kcal & +${tpl.proteinG}g protein added to today.`;
      await persistWellness(wellness);
    });
  };

  paint();
}
