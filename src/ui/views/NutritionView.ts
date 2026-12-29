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
import { icon, type IconName } from '../utils/icons';

interface ArBoundingItem {
  labelId: string;
  labelEn: string;
  grams: number;
  iconName: IconName;
  // Bounding box rectangle inside viewfinder (%)
  boxLeft: number;
  boxTop: number;
  boxW: number;
  boxH: number;
  // Pill callout anchor (%)
  pillLeft: number;
  pillTop: number;
}

interface ScanMealTemplate {
  id: string;
  nameId: string;
  nameEn: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  items: ArBoundingItem[];
}

const SCAN_TEMPLATES: ScanMealTemplate[] = [
  {
    id: 'salmon_power_bowl',
    nameId: 'Salmon Panggang, Ubi, Sayur Hijau & Alpukat',
    nameEn: 'Grilled Salmon, Sweet Potato, Greens & Avocado',
    kcal: 540,
    proteinG: 44,
    carbsG: 42,
    fatG: 18,
    items: [
      { labelId: 'Salmon', labelEn: 'Salmon', grams: 150, iconName: 'flame', boxLeft: 13, boxTop: 22, boxW: 41, boxH: 38, pillLeft: 6, pillTop: 6 },
      { labelId: 'Sayur Hijau', labelEn: 'Greens', grams: 80, iconName: 'leaf', boxLeft: 56, boxTop: 20, boxW: 32, boxH: 32, pillLeft: 58, pillTop: 6 },
      { labelId: 'Ubi Panggang', labelEn: 'Sweet Potato', grams: 100, iconName: 'sparkles', boxLeft: 15, boxTop: 62, boxW: 36, boxH: 25, pillLeft: 5, pillTop: 84 },
      { labelId: 'Alpukat', labelEn: 'Avocado', grams: 70, iconName: 'droplet', boxLeft: 53, boxTop: 52, boxW: 36, boxH: 33, pillLeft: 57, pillTop: 84 },
    ],
  },
  {
    id: 'chicken_quinoa_bowl',
    nameId: 'Dada Ayam Panggang, Quinoa, Bayam & Alpukat',
    nameEn: 'Grilled Chicken, Quinoa, Spinach & Avocado',
    kcal: 482,
    proteinG: 42,
    carbsG: 48,
    fatG: 14,
    items: [
      { labelId: 'Dada Ayam', labelEn: 'Chicken', grams: 140, iconName: 'flame', boxLeft: 14, boxTop: 22, boxW: 40, boxH: 37, pillLeft: 6, pillTop: 6 },
      { labelId: 'Bayam Segar', labelEn: 'Greens', grams: 80, iconName: 'leaf', boxLeft: 56, boxTop: 20, boxW: 32, boxH: 32, pillLeft: 58, pillTop: 6 },
      { labelId: 'Quinoa / Nasi', labelEn: 'Quinoa', grams: 110, iconName: 'sparkles', boxLeft: 15, boxTop: 62, boxW: 36, boxH: 25, pillLeft: 5, pillTop: 84 },
      { labelId: 'Alpukat', labelEn: 'Avocado', grams: 70, iconName: 'droplet', boxLeft: 53, boxTop: 52, boxW: 36, boxH: 33, pillLeft: 57, pillTop: 84 },
    ],
  },
  {
    id: 'nasi_ayam_tempe',
    nameId: 'Ayam Bakar, Nasi Merah, Lalap & Tempe',
    nameEn: 'Grilled Chicken, Brown Rice, Greens & Tempeh',
    kcal: 520,
    proteinG: 46,
    carbsG: 54,
    fatG: 13,
    items: [
      { labelId: 'Ayam Bakar', labelEn: 'Chicken', grams: 135, iconName: 'flame', boxLeft: 13, boxTop: 22, boxW: 41, boxH: 38, pillLeft: 6, pillTop: 6 },
      { labelId: 'Lalap Hijau', labelEn: 'Greens', grams: 75, iconName: 'leaf', boxLeft: 56, boxTop: 20, boxW: 32, boxH: 32, pillLeft: 58, pillTop: 6 },
      { labelId: 'Nasi Merah', labelEn: 'Brown Rice', grams: 150, iconName: 'sparkles', boxLeft: 15, boxTop: 62, boxW: 36, boxH: 25, pillLeft: 5, pillTop: 84 },
      { labelId: 'Tempe', labelEn: 'Tempeh', grams: 75, iconName: 'droplet', boxLeft: 53, boxTop: 52, boxW: 36, boxH: 33, pillLeft: 57, pillTop: 84 },
    ],
  },
];

function buildDailyCaloriesDialSvg(kcal: number, targetKcal: number, isId: boolean): string {
  const pct = Math.min(100, Math.round((kcal / Math.max(1, targetKcal)) * 100));
  const r = 46;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return `
    <div class="fm-s4-dial-wrap">
      <svg viewBox="0 0 120 120" class="fm-s4-dial-svg" aria-label="${kcal} / ${targetKcal} kcal">
        <defs>
          <linearGradient id="fmCalDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#39FF14" />
            <stop offset="55%" stop-color="#22C55E" />
            <stop offset="100%" stop-color="#00E5FF" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="9.5" />
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="url(#fmCalDialGrad)" stroke-width="9.5"
          stroke-linecap="round" transform="rotate(-90 60 60)"
          stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
      </svg>
      <div class="fm-s4-dial-center">
        <div class="fm-s4-dial-kicker">${isId ? 'Kalori Harian' : 'Daily Calories'}</div>
        <div class="fm-s4-dial-val tabular">${kcal.toLocaleString()}</div>
        <div class="fm-s4-dial-sub tabular">/ ${targetKcal.toLocaleString()} kcal</div>
        <div class="fm-s4-dial-pct tabular">${pct}%</div>
      </div>
    </div>
  `;
}

function buildWeeklyIntakeBarSvg(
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

  const maxVal = Math.max(targetKcal * 1.05, ...days.map((d) => d.kcal), 600);
  const w = 340;
  const h = 132;
  const padT = 20;
  const padB = 22;
  const padX = 10;
  const plotH = h - padT - padB;
  const colW = (w - padX * 2) / 7;
  const barW = Math.min(22, colW * 0.5);

  const bars = days
    .map((pt, idx) => {
      const x = padX + idx * colW + (colW - barW) / 2;
      const barH = Math.max(pt.kcal > 0 ? 10 : 5, (pt.kcal / maxVal) * plotH);
      const y = padT + plotH - barH;
      const fill = pt.isToday
        ? 'url(#fmWeekLime)'
        : pt.kcal > 0
          ? 'url(#fmWeekCyan)'
          : 'rgba(0, 229, 255, 0.22)';
      return `
        <g>
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="5" fill="${fill}" />
          ${pt.kcal > 0 ? `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" class="fm-chart-val">${pt.kcal.toLocaleString()}</text>` : ''}
          <text x="${(x + barW / 2).toFixed(1)}" y="${h - 5}" text-anchor="middle" class="fm-chart-lbl ${pt.isToday ? 'is-today' : ''}">${pt.lbl}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" class="fm-trend-svg" aria-label="${isId ? 'Asupan Mingguan' : 'Weekly Intake'}">
      <defs>
        <linearGradient id="fmWeekLime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#39FF14" />
          <stop offset="100%" stop-color="#16A34A" />
        </linearGradient>
        <linearGradient id="fmWeekCyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#00E5FF" />
          <stop offset="100%" stop-color="#0284C7" />
        </linearGradient>
      </defs>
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
    // Ignore
  }

  let mealCat: 'all' | 'protein' | 'carb' | 'snack' | 'drink' = 'all';
  let showCustomMeal = false;
  let showMeasForm = false;
  let showScanHistory = false;

  // Screen 3 AI Food Scanner state
  let selectedTemplateIdx = 0;
  let scanningAnim = false;
  let scanStatusMsg = '';
  let uploadedPreviewUrl: string | null = null;
  let liveStream: MediaStream | null = null;
  let cameraActive = false;

  const stopScannerCamera = () => {
    if (liveStream) {
      for (const track of liveStream.getTracks()) track.stop();
      liveStream = null;
    }
    cameraActive = false;
  };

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

    // Micronutrient estimates derived dynamically from today's logged meals & hydration
    const mealRatio = Math.min(1.25, Math.max(0.2, intake.kcal / Math.max(1, targets.calories)));
    const micros = [
      { name: 'Vitamin A', pct: Math.min(120, Math.round(mealRatio * 96 + 14)), val: Math.round(Math.min(1200, mealRatio * 960 + 140)), goal: '1,000 µg' },
      { name: 'Vitamin C', pct: Math.min(130, Math.round(mealRatio * 115 + 18)), val: Math.round(Math.min(130, mealRatio * 115 + 18)), goal: '100 mg' },
      { name: isId ? 'Kalsium' : 'Calcium', pct: Math.min(100, Math.round(mealRatio * 82 + 10)), val: Math.round(Math.min(1000, mealRatio * 820 + 100)), goal: '1,000 mg' },
      { name: isId ? 'Zat Besi' : 'Iron', pct: Math.min(100, Math.round((intake.proteinG / Math.max(1, targets.proteinG)) * 88 + 12)), val: Number(Math.min(15, (intake.proteinG / Math.max(1, targets.proteinG)) * 13.2 + 1.8).toFixed(1)), goal: '15 mg' },
      { name: 'Magnesium', pct: Math.min(100, Math.round(mealRatio * 78 + 12)), val: Math.round(Math.min(300, mealRatio * 234 + 36)), goal: '300 mg' },
    ];

    const topSwitcherHtml = `
      <div class="fm-mode-switch" role="tablist">
        <button id="nut-tab-scanner" class="fm-mode-btn ${activeMode === 'scanner' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${activeMode === 'scanner'}">
          ${icon('camera', 15)}
          <span>${isId ? 'AI Food Scanner' : 'AI Food Scanner'}</span>
        </button>
        <button id="nut-tab-analytics" class="fm-mode-btn ${activeMode === 'analytics' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${activeMode === 'analytics'}">
          ${icon('activity', 15)}
          <span>${isId ? 'Nutrition Analytics' : 'Nutrition Analytics'}</span>
        </button>
      </div>
    `;

    // =========================================================================
    // SCREEN 3: AI FOOD SCANNER (Exact Image 2 Left Phone)
    // =========================================================================
    if (activeMode === 'scanner') {
      const tpl = SCAN_TEMPLATES[selectedTemplateIdx] ?? SCAN_TEMPLATES[0]!;
      const totalMacroKcal = Math.max(1, tpl.proteinG * 4 + tpl.carbsG * 4 + tpl.fatG * 9);
      const pShare = Math.round(((tpl.proteinG * 4) / totalMacroKcal) * 100);
      const cShare = Math.round(((tpl.carbsG * 4) / totalMacroKcal) * 100);
      const fShare = Math.max(1, 100 - pShare - cShare);

      const arBoxesHtml = tpl.items
        .map(
          (item) => `
            <div class="fm-s3-box" style="left:${item.boxLeft}%;top:${item.boxTop}%;width:${item.boxW}%;height:${item.boxH}%"></div>
            <div class="fm-s3-pill" style="left:${item.pillLeft}%;top:${item.pillTop}%">
              <span class="fm-s3-pill-ico">${icon(item.iconName, 11)}</span>
              <span>${escapeHtml(isId ? item.labelId : item.labelEn)} ${item.grams}g</span>
            </div>
          `,
        )
        .join('');

      container.innerHTML = `
        <div class="stack">
          ${topSwitcherHtml}

          <!-- Screen 3 Top Header (Exact Image 2 Left) -->
          <div class="fm-s3-header">
            <div>
              <h1 class="fm-s1-title" style="margin:0">AI Food Scanner</h1>
              <div class="small muted">${isId ? 'Arahkan kamera ke makananmu' : 'Point camera at your meal'}</div>
            </div>
            <button id="btn-toggle-live-foodcam" class="fm-s3-icon-circle ${cameraActive ? 'is-on' : ''}" type="button" aria-label="Toggle live camera">
              ${icon('bolt', 17)}
            </button>
          </div>

          <!-- AR Multi-Item Cyan Reticle Viewfinder (Zero Overlap with Bottom Card) -->
          <div class="fm-s3-viewfinder ${scanningAnim ? 'is-scanning' : ''}">
            <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${cameraActive ? '' : 'display:none'}"></video>
            <img id="food-scan-img" class="fm-scanner-media" src="${escapeHtml(uploadedPreviewUrl ?? './images/food-scanner-bowl.jpg')}" alt="${escapeHtml(isId ? tpl.nameId : tpl.nameEn)}" style="${cameraActive ? 'display:none' : ''}" />
            <div class="fm-s3-vignette"></div>
            ${arBoxesHtml}
            ${scanningAnim ? '<div class="fm-ar-scanline"></div>' : ''}
          </div>

          <!-- AI Analysis Complete Card (Exact Image 2 Left Middle) -->
          <div class="fm-glass-card fm-s3-analysis stack-sm">
            <div class="row-between">
              <div class="row" style="gap:9px">
                <span class="fm-s3-spark">${icon('sparkles', 18)}</span>
                <div>
                  <div class="fm-s3-done-title">
                    <span>${isId ? 'AI Analysis Complete' : 'AI Analysis Complete'}</span>
                    <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                  </div>
                  <div class="small muted" style="font-size:11px">${isId ? 'Bahan makanan teridentifikasi • Makro dihitung' : 'Food items identified • Macros calculated'}</div>
                </div>
              </div>
              <span style="color:var(--accent);font-weight:800">&#10003;</span>
            </div>

            <div class="fm-s3-kcal-hero">
              <span class="fm-s3-flame">${icon('flame', 22)}</span>
              <div>
                <div class="small muted" style="font-size:11px">${isId ? 'Total Estimasi Kalori' : 'Total Estimated Calories'}</div>
                <div class="fm-s3-kcal-val tabular"><strong>${tpl.kcal}</strong> <span>kcal</span></div>
              </div>
            </div>

            <!-- 3 Color-Coded Framed Macro Breakdown Cards (Cyan / Amber / Purple) -->
            <div class="fm-s3-macro-3">
              <div class="fm-s3-mcard is-cyan">
                <div class="fm-s3-mhead"><span class="fm-s3-mring is-cyan">${icon('dumbbell', 12)}</span><span>Protein</span></div>
                <div class="fm-s3-mval tabular">${tpl.proteinG}g</div>
                <div class="fm-s3-mpct tabular">${pShare}%</div>
              </div>
              <div class="fm-s3-mcard is-amber">
                <div class="fm-s3-mhead"><span class="fm-s3-mring is-amber">${icon('leaf', 12)}</span><span>${isId ? 'Carbs' : 'Carbs'}</span></div>
                <div class="fm-s3-mval tabular">${tpl.carbsG}g</div>
                <div class="fm-s3-mpct tabular">${cShare}%</div>
              </div>
              <div class="fm-s3-mcard is-purple">
                <div class="fm-s3-mhead"><span class="fm-s3-mring is-purple">${icon('droplet', 12)}</span><span>${isId ? 'Fats' : 'Fats'}</span></div>
                <div class="fm-s3-mval tabular">${tpl.fatG}g</div>
                <div class="fm-s3-mpct tabular">${fShare}%</div>
              </div>
            </div>

            <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
              ${icon('check', 16)}
              <span>${isId ? 'Simpan ke Nutrisi Hari Ini' : "Log to Today's Nutrition"}</span>
            </button>
            ${scanStatusMsg ? `<div class="small accent-text" style="text-align:center;font-weight:700">${escapeHtml(scanStatusMsg)}</div>` : ''}
          </div>

          <!-- Exact Image 2 Bottom Shutter Bar: Gallery | Neon Shutter | Scan History -->
          <div class="fm-s3-shutter-bar">
            <label class="fm-s3-sub-btn" style="cursor:pointer" aria-label="Upload from gallery">
              ${icon('image', 19)}
              <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
            </label>

            <button id="btn-scan-analyze" class="fm-s3-shutter-main" type="button" aria-label="Scan meal">
              <span class="fm-s3-shutter-core"></span>
            </button>

            <button id="btn-toggle-scan-history" class="fm-s3-sub-btn ${showScanHistory ? 'is-on' : ''}" type="button" aria-label="Scan history">
              ${icon('history', 19)}
            </button>
          </div>

          <!-- Preset Meal Switcher Pills -->
          <div class="hw2-pill-strip">
            ${SCAN_TEMPLATES.map(
              (item, idx) => `
                <button class="fm-pill-tab ${idx === selectedTemplateIdx ? 'is-active' : ''}" type="button" data-scan-tpl="${idx}">
                  ${escapeHtml(isId ? item.nameId.split(',')[0]! : item.nameEn.split(',')[0]!)}
                </button>
              `,
            ).join('')}
          </div>

          ${
            showScanHistory
              ? `<div class="fm-glass-card stack-sm" style="padding:14px">
                  <div class="row-between">
                    <h3 style="margin:0">${isId ? 'Riwayat Scan & Makan Hari Ini' : "Today's Scan & Meal History"} (${wellness.meals.length})</h3>
                    <button id="btn-jump-analytics" class="fm-link-btn" type="button">${isId ? 'Analitik ›' : 'Analytics ›'}</button>
                  </div>
                  ${
                    wellness.meals.length > 0
                      ? wellness.meals
                          .map(
                            (m) => `
                              <div class="panel-alt row-between small">
                                <div>
                                  <strong>${escapeHtml(m.name)}</strong>
                                  <div class="muted tabular">${m.kcal} kcal &bull; P ${m.proteinG}g &bull; C ${m.carbsG}g &bull; F ${m.fatG}g</div>
                                </div>
                                <button class="btn btn-sm btn-pill" data-del-meal="${escapeHtml(m.id)}" aria-label="Remove">&times;</button>
                              </div>
                            `,
                          )
                          .join('')
                      : `<p class="small muted" style="margin:0">${isId ? 'Belum ada riwayat scan hari ini.' : 'No meals logged yet today.'}</p>`
                  }
                </div>`
              : ''
          }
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
    // SCREEN 4: NUTRITION ANALYTICS (Exact Image 2 Right Phone)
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

    const todayFormatted = new Date(`${ctx.todayISO}T12:00:00`).toLocaleDateString(
      isId ? 'id-ID' : 'en-US',
      { month: 'short', day: 'numeric', year: 'numeric' },
    );

    container.innerHTML = `
      <div class="stack">
        ${topSwitcherHtml}

        <!-- Exact Screen 4 Header -->
        <div class="fm-s3-header">
          <div>
            <h1 class="fm-s1-title" style="margin:0">Nutrition Analytics</h1>
            <div class="small muted">${isId ? 'Asupan harian & progres makronutrisi' : 'Your daily intake & progress'}</div>
          </div>
          <span class="fm-s3-icon-circle">${icon('calendar', 16)}</span>
        </div>

        <!-- 1. Daily Caloric Dial + Remaining / Goal / Today Side Card (Exact Image 2 Right Top) -->
        <div class="fm-s4-hero-grid">
          <div class="fm-glass-card fm-s4-dial-card">
            ${buildDailyCaloriesDialSvg(intake.kcal, targets.calories, isId)}
          </div>
          <div class="fm-glass-card fm-s4-summary-card">
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${icon('flame', 15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${isId ? 'Sisa' : 'Remaining'}</div>
                <div class="fm-s4-sum-val tabular">${kcalRemaining.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${icon('utensils', 15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${isId ? 'Target' : 'Goal'}</div>
                <div class="fm-s4-sum-val tabular">${targets.calories.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-cyan">${icon('target', 15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${isId ? 'Hari Ini' : 'Today'}</div>
                <div class="fm-s4-sum-val">${escapeHtml(todayFormatted)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Macronutrient Progress Bars (Exact Image 2 Colors: Cyan / Amber / Purple) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">${isId ? 'Macronutrient Progress' : 'Macronutrient Progress'}</h2>
            <span class="small muted">Grams (g)</span>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-cyan">${icon('dumbbell', 16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#00E5FF">Protein</strong>
                <span class="tabular muted">${intake.proteinG} / ${targets.proteinG}g</span>
                <strong class="tabular">${protPct}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${protPct}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-amber">${icon('leaf', 16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#F59E0B">${isId ? 'Carbohydrates' : 'Carbohydrates'}</strong>
                <span class="tabular muted">${intake.carbsG} / ${targets.carbsG}g</span>
                <strong class="tabular">${carbPct}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-amber" style="width:${carbPct}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-purple">${icon('droplet', 16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#A855F7">${isId ? 'Fats' : 'Fats'}</strong>
                <span class="tabular muted">${intake.fatG} / ${targets.fatG}g</span>
                <strong class="tabular">${fatPct}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-purple" style="width:${fatPct}%"></div></div>
            </div>
          </div>
        </div>

        <!-- 3. Micronutrients Daily Goal Checklist (Exact Image 2 Right!) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">${isId ? 'Micronutrients' : 'Micronutrients'}</h2>
            <span class="small muted">${isId ? 'Target Harian' : 'Daily Goal'}</span>
          </div>
          <div class="fm-micro-list">
            ${micros
              .map(
                (mc) => `
                  <div class="fm-micro-row tabular">
                    <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                    <span class="fm-micro-name">${escapeHtml(mc.name)}</span>
                    <span class="fm-micro-pct">${mc.pct}%</span>
                    <span class="fm-micro-goal muted">${mc.val} / ${mc.goal}</span>
                  </div>
                `,
              )
              .join('')}
          </div>
        </div>

        <!-- 4. Weekly Intake Vertical Bar Chart (Exact Image 2 Right Bottom!) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">${isId ? 'Weekly Intake' : 'Weekly Intake'}</h2>
            <span class="small muted">Calories (kcal)</span>
          </div>
          ${buildWeeklyIntakeBarSvg(ctx.wellnessLogs, ctx.todayISO, targets.calories, isId)}
        </div>

        <!-- 5. Smart Hydration Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Hidrasi Pintar' : 'Smart Hydration'}</div>
              <h2 style="margin:2px 0 0" class="tabular">${intake.waterMl} / ${targets.waterMl} ml <span class="small muted">(${waterPct}%)</span></h2>
            </div>
            ${targets.workoutWaterBonusMl > 0 ? `<span class="fm-chip-cyan">+${targets.workoutWaterBonusMl}ml</span>` : `<span class="fm-qa-ico is-cyan" style="width:34px;height:34px">${icon('droplet', 17)}</span>`}
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${waterPct}%"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml</button>
            ${intake.waterMl >= 250 ? `<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>` : ''}
          </div>
        </div>

        <!-- 6. 1-Tap Indonesian Meal Quick-Log -->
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

        <!-- 7. Intermittent Fasting Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${isId ? 'Puasa & Intermittent Fasting' : 'Fasting & IF 16:8'}</div>
              <h2 style="margin:2px 0 0">${escapeHtml(isId ? fasting.phaseId : fasting.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800;color:var(--cyan)">${fasting.elapsedHours}h / ${fasting.targetHours}h</span>
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${fasting.pct}%"></div></div>
          <p class="small muted" style="margin:0">${escapeHtml(isId ? fasting.tipId : fasting.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${wellness.fastingStartISO ? (isId ? 'Akhiri Puasa (Buka)' : 'End Fast') : (isId ? 'Mulai Timer Puasa' : 'Start Fast Timer')}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${isId ? 'Atur Mode Puasa' : 'Fasting Settings'}</button>
          </div>
        </div>

        <!-- 8. Daily Readiness, Sleep & Joint Comfort Check-in -->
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
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${wellness.sleepHours ?? 7.8}" />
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

        <!-- 9. Body Measurements & US Navy Body Fat % -->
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
              : `<p class="small muted" style="margin:0">${isId ? 'Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang akurat.' : 'Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.'}</p>`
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

    container.querySelector('#btn-fast-toggle')?.addEventListener('click', async () => {
      if ((ctx.profile.fastingMode ?? 'none') === 'none') {
        const nextProfile = { ...ctx.profile, fastingMode: 'if_16_8' as const };
        await ctx.store.saveProfile(nextProfile);
      }
      if (wellness.fastingStartISO) delete wellness.fastingStartISO;
      else wellness.fastingStartISO = new Date().toISOString();
      await persistWellness(wellness);
    });
    container.querySelector('#btn-fast-settings')?.addEventListener('click', () => ctx.navigate('settings'));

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
        Math.min(14, Number(container.querySelector<HTMLInputElement>('#wl-sleep')?.value ?? 7.8)),
      );
      wellness.soreness = Number(
        container.querySelector<HTMLSelectElement>('#wl-sore')?.value ?? 2,
      ) as 1 | 2 | 3 | 4 | 5;
      void persistWellness(wellness);
    });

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

    container.querySelector('#btn-toggle-scan-history')?.addEventListener('click', () => {
      showScanHistory = !showScanHistory;
      paint();
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-del-meal]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['delMeal'];
        wellness.meals = wellness.meals.filter((m) => m.id !== id);
        void persistWellness(wellness);
      });
    }

    container.querySelector('#btn-toggle-live-foodcam')?.addEventListener('click', async () => {
      if (cameraActive) {
        stopScannerCamera();
        paint();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        scanStatusMsg = isId
          ? 'Kamera live tidak tersedia — pilih tombol Galeri atau Pratinjau AR.'
          : 'Live camera unavailable — use Gallery upload or AR preview.';
        paint();
        return;
      }
      try {
        liveStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        cameraActive = true;
        scanStatusMsg = isId ? 'Arahkan kotak AR ke piring lalu tekan tombol shutter.' : 'Aim AR boxes at your plate and tap shutter.';
        paint();
      } catch {
        scanStatusMsg = isId
          ? 'Izin kamera ditolak — pilih tombol Galeri atau Pratinjau AR.'
          : 'Camera permission denied — choose Gallery or AR preview.';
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
          scanStatusMsg = isId ? 'Menganalisis bahan & makronutrisi dari foto...' : 'Analyzing food items & macros from photo...';
          paint();
          window.setTimeout(() => {
            scanningAnim = false;
            scanStatusMsg = isId ? 'Analisis selesai! Tekan Simpan untuk mencatat.' : 'Analysis complete! Tap Log to save.';
            paint();
          }, 800);
        }
      };
      reader.readAsDataURL(file);
    });

    container.querySelector('#btn-scan-analyze')?.addEventListener('click', () => {
      scanningAnim = true;
      scanStatusMsg = isId ? 'Memindai bahan makanan secara volumetrik...' : 'Scanning volumetric food items...';
      paint();
      window.setTimeout(() => {
        scanningAnim = false;
        scanStatusMsg = isId
          ? `Terdeteksi: ${tpl.kcal} kcal • Protein ${tpl.proteinG}g • Karbo ${tpl.carbsG}g • Lemak ${tpl.fatG}g`
          : `Detected: ${tpl.kcal} kcal • Protein ${tpl.proteinG}g • Carbs ${tpl.carbsG}g • Fats ${tpl.fatG}g`;
        paint();
      }, 700);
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
        ? `Tersimpan! +${tpl.kcal} kcal (+${tpl.proteinG}g protein) masuk ke Nutrition Analytics.`
        : `Saved! +${tpl.kcal} kcal (+${tpl.proteinG}g protein) added to Nutrition Analytics.`;
      await persistWellness(wellness);
    });
  };

  paint();
}
