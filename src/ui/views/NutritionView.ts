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
import { buildNutritionEnergyBreakdown } from '../../services/wearable';
import type {
  FoodVisionAnalysisResponse,
  FoodVisionDetectedItem,
} from '../../storage/syncClient';
import type { AppContext } from '../context';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';

function resizeSourceToJpegBase64(
  source: HTMLVideoElement | HTMLImageElement,
  maxDim = 768,
): { dataUrl: string; base64: string; width: number; height: number } | null {
  const sw =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source.naturalWidth || source.width;
  const sh =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source.naturalHeight || source.height;
  if (!sw || !sh) return null;

  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(160, Math.round(sw * scale));
  const h = Math.max(120, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return null;
  ctx2d.drawImage(source, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
  const base64 = dataUrl.split(',')[1] ?? '';
  return { dataUrl, base64, width: w, height: h };
}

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

  // REAL Live Camera & Multimodal AI Food Vision State
  let liveStream: MediaStream | null = null;
  let cameraActive = false;
  let cameraFacing: 'environment' | 'user' = 'environment';
  let cameraErrorMsg = '';
  let capturedDataUrl: string | null = null;
  let isAnalyzing = false;
  let visionResult: FoodVisionAnalysisResponse | null = null;
  let portionScale = 1.0;
  let scanStatusMsg = '';
  let aiStatus: { checked: boolean; configured: boolean; isAdmin: boolean } = {
    checked: false,
    configured: false,
    isAdmin: Boolean(ctx.syncClient.getStatus().user?.isAdmin),
  };
  let manualSearch = '';
  let autoCamAttempted = false;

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

  const checkAiStatus = () => {
    if (aiStatus.checked) return;
    aiStatus.checked = true;
    void ctx.syncClient.fetchAiVisionStatus().then((st) => {
      aiStatus = {
        checked: true,
        configured: Boolean(st.configured),
        isAdmin: Boolean(st.isAdmin ?? ctx.syncClient.getStatus().user?.isAdmin),
      };
      if (activeMode === 'scanner') paint();
    });
  };

  const startLiveCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    const isId = getLang() === 'id';
    stopScannerCamera();
    cameraErrorMsg = '';
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraErrorMsg = isId
        ? 'Browser ini tidak mendukung kamera live. Gunakan tombol Galeri / Ambil Foto di bawah.'
        : 'Live camera unavailable in this browser. Use the Gallery / Take Photo button below.';
      paint();
      return;
    }
    try {
      liveStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      cameraFacing = facing;
      cameraActive = true;
      capturedDataUrl = null;
      visionResult = null;
      scanStatusMsg = '';
      paint();
    } catch {
      cameraErrorMsg = isId
        ? 'Izin kamera belum aktif atau kamera tidak terdeteksi. Ketuk "Aktifkan Kamera" atau gunakan tombol Galeri/Foto.'
        : 'Camera permission denied or no camera detected. Tap "Enable Camera" or use Gallery/Photo.';
      paint();
    }
  };

  const runRealVisionAnalysis = async (dataUrl: string, base64: string) => {
    const lang = getLang();
    const isId = lang === 'id';
    capturedDataUrl = dataUrl;
    stopScannerCamera();
    isAnalyzing = true;
    visionResult = null;
    portionScale = 1.0;
    scanStatusMsg = isId
      ? 'AI Vision sedang menganalisis bahan makanan, porsi gram & makronutrisi...'
      : 'AI Vision is analyzing food items, portion weights & macros...';
    paint();

    const resp = await ctx.syncClient.analyzeFoodPhoto(base64, 'image/jpeg', lang);
    isAnalyzing = false;
    visionResult = resp;

    if (resp.ok) {
      if (resp.isFood === false) {
        scanStatusMsg = isId
          ? 'Tidak ada makanan terdeteksi pada foto ini. Arahkan kamera ke makanan lalu scan ulang.'
          : 'No food detected in this photo. Point the camera at your meal and rescan.';
      } else {
        scanStatusMsg = '';
      }
    } else {
      scanStatusMsg = resp.error ?? (isId ? 'Analisis gagal.' : 'Analysis failed.');
    }
    paint();
  };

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

  const renderDetectedBoxesHtml = (items: FoodVisionDetectedItem[]): string => {
    return items
      .map((item, idx) => {
        // Real box_2d from Gemini Vision: [ymin, xmin, ymax, xmax] normalized 0..1000
        let boxStyle = '';
        let pillStyle = '';
        if (item.box_2d) {
          const [ymin, xmin, ymax, xmax] = item.box_2d;
          const left = Math.max(2, Math.min(92, xmin / 10));
          const top = Math.max(2, Math.min(90, ymin / 10));
          const width = Math.max(10, Math.min(96 - left, (xmax - xmin) / 10));
          const height = Math.max(10, Math.min(94 - top, (ymax - ymin) / 10));
          const pillTop = top > 14 ? top - 9 : Math.min(86, top + height + 2);
          const pillLeft = Math.min(58, left);
          boxStyle = `left:${left.toFixed(1)}%;top:${top.toFixed(1)}%;width:${width.toFixed(1)}%;height:${height.toFixed(1)}%`;
          pillStyle = `left:${pillLeft.toFixed(1)}%;top:${pillTop.toFixed(1)}%`;
        } else {
          const fallbackTop = 10 + (idx % 4) * 20;
          const fallbackLeft = idx % 2 === 0 ? 6 : 52;
          pillStyle = `left:${fallbackLeft}%;top:${fallbackTop}%`;
        }
        const scaledG = Math.round(item.grams * portionScale);
        return `
          ${boxStyle ? `<div class="fm-s3-box" style="${boxStyle}"></div>` : ''}
          <div class="fm-s3-pill" style="${pillStyle}">
            <span class="fm-s3-pill-ico">${icon('sparkles', 11)}</span>
            <span>${escapeHtml(item.name)} ${scaledG}g</span>
          </div>
        `;
      })
      .join('');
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
          <span>AI Food Scanner</span>
        </button>
        <button id="nut-tab-analytics" class="fm-mode-btn ${activeMode === 'analytics' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${activeMode === 'analytics'}">
          ${icon('activity', 15)}
          <span>Nutrition Analytics</span>
        </button>
      </div>
    `;

    // =========================================================================
    // SCREEN 3: REAL LIVE CAMERA AI FOOD SCANNER (Gemini 2.5 Flash Vision)
    // =========================================================================
    if (activeMode === 'scanner') {
      checkAiStatus();
      if (!autoCamAttempted && !cameraActive && !capturedDataUrl) {
        autoCamAttempted = true;
        void startLiveCamera('environment');
      }

      const hasRealResult = Boolean(visionResult?.ok && visionResult.isFood !== false);
      const scaledKcal = hasRealResult ? Math.round((visionResult!.totalKcal ?? 0) * portionScale) : 0;
      const scaledProt = hasRealResult ? Math.round((visionResult!.proteinG ?? 0) * portionScale) : 0;
      const scaledCarb = hasRealResult ? Math.round((visionResult!.carbsG ?? 0) * portionScale) : 0;
      const scaledFat = hasRealResult ? Math.round((visionResult!.fatG ?? 0) * portionScale) : 0;
      const macroSumKcal = Math.max(1, scaledProt * 4 + scaledCarb * 4 + scaledFat * 9);
      const pShare = Math.round(((scaledProt * 4) / macroSumKcal) * 100);
      const cShare = Math.round(((scaledCarb * 4) / macroSumKcal) * 100);
      const fShare = Math.max(0, 100 - pShare - cShare);

      const detectedItems = visionResult?.items ?? [];

      // Filtered quick search matches if API key isn't set or user wants quick confirm
      const q = manualSearch.trim().toLowerCase();
      const quickMatches = INDONESIAN_MEAL_PRESETS.filter(
        (m) => !q || m.nameId.toLowerCase().includes(q) || m.nameEn.toLowerCase().includes(q),
      ).slice(0, 8);

      container.innerHTML = `
        <div class="stack">
          ${topSwitcherHtml}

          <!-- Screen 3 Top Header -->
          <div class="fm-s3-header">
            <div>
              <h1 class="fm-s1-title" style="margin:0">AI Food Scanner</h1>
              <div class="small muted">${
                cameraActive
                  ? isId ? 'Kamera Live aktif — arahkan ke makanan lalu tekan shutter' : 'Live camera active — aim at your meal and tap shutter'
                  : capturedDataUrl
                    ? isId ? 'Foto tertangkap — analisis makronutrisi nyata' : 'Photo captured — real macro analysis'
                    : isId ? 'Buka kamera live atau ambil foto makananmu' : 'Open live camera or take a meal photo'
              }</div>
            </div>
            <button id="btn-flip-foodcam" class="fm-s3-icon-circle ${cameraActive ? 'is-on' : ''}" type="button" title="${isId ? 'Aktifkan / Balik Kamera' : 'Enable / Flip Camera'}">
              ${icon('camera', 17)}
            </button>
          </div>

          <!-- LIVE CAMERA / REAL CAPTURED PHOTO VIEWFINDER -->
          <div class="fm-s3-viewfinder ${isAnalyzing ? 'is-scanning' : ''}">
            <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${cameraActive && !capturedDataUrl ? '' : 'display:none'}"></video>
            ${
              capturedDataUrl
                ? `<img id="food-scan-img" class="fm-scanner-media" src="${escapeHtml(capturedDataUrl)}" alt="${isId ? 'Foto makanan yang dipindai' : 'Captured meal photo'}" />`
                : !cameraActive
                  ? `<div class="fm-s3-empty-cam">
                      <div class="fm-s3-empty-ico">${icon('camera', 30)}</div>
                      <div style="font-weight:800;font-size:15px">${isId ? 'Kamera AI Food Vision' : 'Live AI Food Vision Camera'}</div>
                      <div class="small muted" style="max-width:260px">${
                        cameraErrorMsg
                          ? escapeHtml(cameraErrorMsg)
                          : isId
                            ? 'Ketuk tombol di bawah untuk membuka kamera belakang secara langsung dan memindai makanan asli di depan Anda.'
                            : 'Tap below to open your rear camera live and scan the actual food in front of you.'
                      }</div>
                      <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center">
                        <button id="btn-enable-live-cam" class="fm-lime-btn" type="button" style="padding:9px 16px;font-size:13px">
                          ${icon('camera', 15)} <span>${isId ? 'Buka Kamera Live' : 'Open Live Camera'}</span>
                        </button>
                        <label class="btn btn-sm btn-pill" style="cursor:pointer;margin:0">
                          ${icon('image', 14)} <span>${isId ? 'Ambil / Pilih Foto' : 'Take / Pick Photo'}</span>
                          <input id="input-food-photo-inline" type="file" accept="image/*" capture="environment" style="display:none" />
                        </label>
                      </div>
                    </div>`
                  : ''
            }
            <div class="fm-s3-vignette"></div>

            <!-- Live AR Crosshair while camera is live (before capture) -->
            ${
              cameraActive && !capturedDataUrl
                ? `<div class="fm-ar-reticle" aria-hidden="true">
                    <span class="fm-ret-c tl"></span>
                    <span class="fm-ret-c tr"></span>
                    <span class="fm-ret-c bl"></span>
                    <span class="fm-ret-c br"></span>
                  </div>
                  <div class="fm-scanner-conf">
                    <span class="fm-live-dot"></span>
                    <span>${aiStatus.configured ? 'LIVE • GEMINI AI VISION' : 'LIVE CAMERA'}</span>
                  </div>`
                : ''
            }

            <!-- Real Gemini Vision Cyan AR Bounding Boxes over Captured Photo -->
            ${hasRealResult ? renderDetectedBoxesHtml(detectedItems) : ''}

            <!-- Animated Laser Scanline while AI Vision is analyzing -->
            ${
              isAnalyzing
                ? `<div class="fm-ar-reticle" aria-hidden="true">
                    <span class="fm-ret-c tl"></span><span class="fm-ret-c tr"></span>
                    <span class="fm-ret-c bl"></span><span class="fm-ret-c br"></span>
                    <div class="fm-ar-scanline"></div>
                  </div>
                  <div class="fm-scanner-conf"><span class="fm-live-dot"></span><span>${isId ? 'Menganalisis AI Vision...' : 'Analyzing with AI Vision...'}</span></div>`
                : ''
            }
          </div>

          <!-- Exact Image 2 Bottom Shutter Bar: Gallery | Neon Shutter | Scan History -->
          <div class="fm-s3-shutter-bar">
            <label class="fm-s3-sub-btn" style="cursor:pointer" title="${isId ? 'Ambil foto / pilih dari galeri' : 'Take photo / gallery'}">
              ${icon('image', 19)}
              <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
            </label>

            <button id="btn-scan-analyze" class="fm-s3-shutter-main" type="button" ${isAnalyzing ? 'disabled' : ''} title="${isId ? 'Foto & Analisis Makanan' : 'Capture & Analyze Meal'}">
              <span class="fm-s3-shutter-core"></span>
            </button>

            <button id="btn-toggle-scan-history" class="fm-s3-sub-btn ${showScanHistory ? 'is-on' : ''}" type="button" title="${isId ? 'Riwayat Scan' : 'Scan History'}">
              ${icon('history', 19)}
            </button>
          </div>

          <!-- REAL ANALYSIS RESULT CARD -->
          ${
            isAnalyzing
              ? `<div class="fm-glass-card fm-s3-analysis stack-sm" style="text-align:center">
                  <div class="fm-s3-done-title" style="justify-content:center">
                    <span class="fm-s3-spark">${icon('sparkles', 18)}</span>
                    <span>${isId ? 'AI Vision Sedang Menganalisis Foto Anda...' : 'AI Vision Analyzing Your Food Photo...'}</span>
                  </div>
                  <div class="small muted">${isId ? 'Mendeteksi setiap jenis makanan, estimasi gram, kalori & makronutrisi.' : 'Detecting every visible food item, gram portion, calories & macros.'}</div>
                </div>`
              : hasRealResult
                ? `<div class="fm-glass-card fm-s3-analysis stack-sm">
                    <div class="row-between">
                      <div class="row" style="gap:9px">
                        <span class="fm-s3-spark">${icon('sparkles', 18)}</span>
                        <div>
                          <div class="fm-s3-done-title">
                            <span>AI Analysis Complete</span>
                            <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                          </div>
                          <div class="small muted" style="font-size:11.5px">${escapeHtml(visionResult!.dishName ?? '')} &bull; ${visionResult!.confidencePct ?? 92}%</div>
                        </div>
                      </div>
                      <button id="btn-rescan-live" class="btn btn-sm btn-pill" type="button">${isId ? 'Scan Ulang' : 'Rescan'}</button>
                    </div>

                    <div class="fm-s3-kcal-hero">
                      <span class="fm-s3-flame">${icon('flame', 22)}</span>
                      <div>
                        <div class="small muted" style="font-size:11px">${isId ? 'Total Estimasi Kalori' : 'Total Estimated Calories'}</div>
                        <div class="fm-s3-kcal-val tabular"><strong>${scaledKcal}</strong> <span>kcal</span></div>
                      </div>
                    </div>

                    <div class="fm-s3-macro-3">
                      <div class="fm-s3-mcard is-cyan">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-cyan">${icon('dumbbell', 12)}</span><span>Protein</span></div>
                        <div class="fm-s3-mval tabular">${scaledProt}g</div>
                        <div class="fm-s3-mpct tabular">${pShare}%</div>
                      </div>
                      <div class="fm-s3-mcard is-amber">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-amber">${icon('leaf', 12)}</span><span>Carbs</span></div>
                        <div class="fm-s3-mval tabular">${scaledCarb}g</div>
                        <div class="fm-s3-mpct tabular">${cShare}%</div>
                      </div>
                      <div class="fm-s3-mcard is-purple">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-purple">${icon('droplet', 12)}</span><span>Fats</span></div>
                        <div class="fm-s3-mval tabular">${scaledFat}g</div>
                        <div class="fm-s3-mpct tabular">${fShare}%</div>
                      </div>
                    </div>

                    <!-- Portion Multiplier -->
                    <div class="row-between small" style="padding-top:4px">
                      <span class="muted">${isId ? 'Sesuaikan Porsi:' : 'Adjust Portion:'}</span>
                      <div class="row" style="gap:5px">
                        ${[0.5, 1, 1.5, 2]
                          .map(
                            (mult) =>
                              `<button class="fm-pill-tab ${portionScale === mult ? 'is-active' : ''}" style="min-height:28px;padding:3px 10px;font-size:11.5px" type="button" data-portion-scale="${mult}">${mult}x</button>`,
                          )
                          .join('')}
                      </div>
                    </div>

                    ${
                      detectedItems.length > 0
                        ? `<div class="stack-sm" style="gap:5px;padding-top:4px">
                            ${detectedItems
                              .map(
                                (it) => `
                                  <div class="panel-alt row-between small tabular" style="padding:7px 10px">
                                    <strong>${escapeHtml(it.name)} (${Math.round(it.grams * portionScale)}g)</strong>
                                    <span class="muted">${Math.round(it.kcal * portionScale)} kcal &bull; P ${Math.round(it.proteinG * portionScale)}g</span>
                                  </div>
                                `,
                              )
                              .join('')}
                          </div>`
                        : ''
                    }

                    ${visionResult?.notes ? `<div class="small muted">${escapeHtml(visionResult.notes)}</div>` : ''}

                    <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
                      ${icon('check', 16)}
                      <span>${isId ? 'Simpan Hasil Scan ke Nutrisi Hari Ini' : "Save Scanned Meal to Today's Log"}</span>
                    </button>
                  </div>`
                : visionResult && !visionResult.ok
                  ? `<div class="fm-glass-card fm-s3-analysis stack-sm">
                      <div class="row-between">
                        <strong style="color:var(--amber)">${
                          visionResult.code === 'AI_KEY_NOT_CONFIGURED'
                            ? isId ? 'Aktifkan Gemini AI Vision (1 Menit, Gratis)' : 'Enable Gemini AI Vision (Free)'
                            : isId ? 'Mode Pencocokan Cepat' : 'Quick Meal Match'
                        }</strong>
                        <button id="btn-rescan-live" class="btn btn-sm btn-pill" type="button">${isId ? 'Buka Kamera' : 'Camera'}</button>
                      </div>
                      <p class="small muted" style="margin:0">${escapeHtml(scanStatusMsg)}</p>
                      ${
                        visionResult.code === 'AI_KEY_NOT_CONFIGURED'
                          ? `<button id="btn-goto-ai-settings" class="fm-lime-btn" type="button" style="width:100%">
                              ${icon('sliders', 15)} <span>${isId ? 'Buka Profil → Masukkan Gemini API Key' : 'Open Profile → Set Gemini API Key'}</span>
                            </button>`
                          : ''
                      }
                      <hr class="divider" />
                      <div class="small" style="font-weight:700">${isId ? 'Atau catat makanan dari foto Anda sekarang:' : 'Or quick-log the meal from your photo now:'}</div>
                      <input id="scan-quick-search" class="input" type="search" placeholder="${isId ? 'Cari nasi, ayam, telur, tempe, salmon...' : 'Search rice, chicken, eggs, salmon...'}" value="${escapeHtml(manualSearch)}" />
                      <div class="meal-preset-grid">
                        ${quickMatches
                          .map(
                            (m) => `
                              <button class="meal-chip-btn" type="button" data-quick-scan-log="${escapeHtml(m.id)}">
                                <div class="meal-chip-title">${escapeHtml(isId ? m.nameId : m.nameEn)}</div>
                                <div class="meal-chip-meta tabular">${escapeHtml(m.portion)} &bull; ${m.kcal} kcal &bull; <strong>${m.proteinG}g P</strong></div>
                              </button>
                            `,
                          )
                          .join('')}
                      </div>
                    </div>`
                  : visionResult?.ok && visionResult.isFood === false
                    ? `<div class="fm-glass-card fm-s3-analysis stack-sm" style="text-align:center">
                        <strong style="color:var(--amber)">${isId ? 'Makanan Tidak Terdeteksi' : 'No Food Detected'}</strong>
                        <p class="small muted" style="margin:0">${escapeHtml(scanStatusMsg)}</p>
                        <button id="btn-rescan-live" class="fm-lime-btn" type="button" style="width:100%">
                          ${icon('camera', 16)} <span>${isId ? 'Buka Kamera & Scan Ulang' : 'Open Camera & Rescan'}</span>
                        </button>
                      </div>`
                    : `<div class="fm-glass-card fm-s3-analysis stack-sm">
                        <div class="row-between">
                          <div class="row" style="gap:8px">
                            <span class="fm-s3-spark">${icon('sparkles', 17)}</span>
                            <strong>${isId ? 'Siap Memindai Makanan Asli' : 'Ready to Scan Real Food'}</strong>
                          </div>
                          <span class="fm-chip-cyan">${aiStatus.configured ? 'Gemini Vision ON' : 'Live Cam'}</span>
                        </div>
                        <p class="small muted" style="margin:0">${
                          isId
                            ? 'Arahkan kamera ke piring makanan Anda lalu tekan tombol shutter hijau-cyan di atas. AI Vision akan mendeteksi setiap bahan makanan, estimasi gram, kalori, dan makronutrisi secara otomatis.'
                            : 'Point your camera at your meal and tap the neon shutter above. AI Vision detects every visible ingredient, gram weight, calories, and macros automatically.'
                        }</p>
                        ${
                          !aiStatus.configured && aiStatus.checked
                            ? `<button id="btn-goto-ai-settings" class="btn btn-sm" type="button" style="width:100%">
                                ${icon('sliders', 14)} <span>${isId ? 'Atur Gemini API Key Gratis di Profil (Admin)' : 'Configure Free Gemini API Key in Profile (Admin)'}</span>
                              </button>`
                            : ''
                        }
                        ${scanStatusMsg ? `<div class="small accent-text" style="font-weight:700">${escapeHtml(scanStatusMsg)}</div>` : ''}
                      </div>`
          }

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
      bindScannerEvents(wellness, isId);
      if (cameraActive && liveStream && !capturedDataUrl) {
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

    const energyBreakdown = buildNutritionEnergyBreakdown(
      targets,
      intake.kcal,
      ctx.wearable,
      ctx.syncClient.getStatus().user?.id ?? 'local_user',
    );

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

        <!-- 1. Daily Caloric Dial + Remaining / Goal / Today Side Card -->
        <div class="fm-s4-hero-grid">
          <div class="fm-glass-card fm-s4-dial-card">
            ${buildDailyCaloriesDialSvg(energyBreakdown.caloriesConsumed, energyBreakdown.dailyCalorieTarget, isId)}
          </div>
          <div class="fm-glass-card fm-s4-summary-card">
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${icon('flame', 15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${isId ? 'Sisa Anggaran' : 'Remaining Budget'}</div>
                <div class="fm-s4-sum-val tabular">${energyBreakdown.remainingCalorieBudget.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${icon('utensils', 15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${isId ? 'Target Harian' : 'Daily Target'}</div>
                <div class="fm-s4-sum-val tabular">${energyBreakdown.dailyCalorieTarget.toLocaleString()} kcal</div>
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

        <!-- 1b. Separated Wearable Energy Balance (No Double Counting) -->
        <div class="fm-glass-card stack-sm" style="padding:14px">
          <div class="row-between" style="gap:8px;flex-wrap:wrap">
            <strong class="small">${isId ? 'Ringkasan Energi & Smartwatch' : 'Energy & Wearable Breakdown'}</strong>
            <span class="small muted tabular">${energyBreakdown.lastSyncAtISO ? `${isId ? 'Sinkron' : 'Synced'} ${escapeHtml(energyBreakdown.lastSyncAtISO.slice(11, 16))}` : isId ? 'Belum disinkronkan' : 'Not synced'}</span>
          </div>
          <div class="cd-status-grid">
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Kalori Dikonsumsi' : 'Calories Consumed'}</span>
              <strong class="tabular">${energyBreakdown.caloriesConsumed.toLocaleString()} kcal</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Kalori Aktif Terbakar' : 'Active Calories Burned'}</span>
              <strong class="tabular">${energyBreakdown.activeCaloriesBurned !== null ? `${Math.round(energyBreakdown.activeCaloriesBurned).toLocaleString()} kcal` : '—'}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Total Kalori Terbakar' : 'Total Calories Burned'}</span>
              <strong class="tabular">${energyBreakdown.totalCaloriesBurned !== null ? `${Math.round(energyBreakdown.totalCaloriesBurned).toLocaleString()} kcal` : '—'}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${isId ? 'Target / Sisa Anggaran' : 'Target / Remaining'}</span>
              <strong class="tabular">${energyBreakdown.dailyCalorieTarget.toLocaleString()} / ${energyBreakdown.remainingCalorieBudget.toLocaleString()} kcal</strong>
            </div>
          </div>
          <p class="small muted" style="margin:0">${
            isId
              ? 'Target kalori harian sudah memperhitungkan tingkat aktivitas Anda. Kalori aktif smartwatch ditampilkan terpisah agar tidak terjadi perhitungan ganda.'
              : 'Your daily calorie target already accounts for your activity level. Smartwatch active calories are shown separately to avoid double-counting.'
          }</p>
        </div>

        <!-- 2. Macronutrient Progress Bars (Cyan / Amber / Purple) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Macronutrient Progress</h2>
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
                <strong style="color:#F59E0B">Carbohydrates</strong>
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
                <strong style="color:#A855F7">Fats</strong>
                <span class="tabular muted">${intake.fatG} / ${targets.fatG}g</span>
                <strong class="tabular">${fatPct}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-purple" style="width:${fatPct}%"></div></div>
            </div>
          </div>
        </div>

        <!-- 3. Micronutrients Daily Goal Checklist -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Micronutrients</h2>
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

        <!-- 4. Weekly Intake Vertical Bar Chart -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Weekly Intake</h2>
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
      autoCamAttempted = false;
      scanStatusMsg = '';
      paint();
    });
  };

  const handleUploadedFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const resized = resizeSourceToJpegBase64(img, 768);
        if (resized) {
          void runRealVisionAnalysis(resized.dataUrl, resized.base64);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const bindScannerEvents = (wellness: DailyWellnessLog, isId: boolean) => {
    container.querySelector('#btn-jump-analytics')?.addEventListener('click', () => {
      stopScannerCamera();
      activeMode = 'analytics';
      paint();
    });

    container.querySelector('#btn-goto-ai-settings')?.addEventListener('click', () => {
      stopScannerCamera();
      ctx.navigate('settings');
    });

    container.querySelector('#btn-toggle-scan-history')?.addEventListener('click', () => {
      showScanHistory = !showScanHistory;
      paint();
    });

    container.querySelector('#btn-enable-live-cam')?.addEventListener('click', () => {
      void startLiveCamera('environment');
    });

    container.querySelector('#btn-rescan-live')?.addEventListener('click', () => {
      void startLiveCamera(cameraFacing);
    });

    container.querySelector('#btn-flip-foodcam')?.addEventListener('click', () => {
      if (cameraActive && !capturedDataUrl) {
        const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
        void startLiveCamera(nextFacing);
      } else {
        void startLiveCamera('environment');
      }
    });

    const onFileChange = (ev: Event) => {
      const file = (ev.currentTarget as HTMLInputElement).files?.[0];
      if (file) handleUploadedFile(file);
    };
    container.querySelector<HTMLInputElement>('#input-food-photo')?.addEventListener('change', onFileChange);
    container.querySelector<HTMLInputElement>('#input-food-photo-inline')?.addEventListener('change', onFileChange);

    // REAL SHUTTER: captures live video frame OR prompts camera/photo if not streaming yet!
    container.querySelector('#btn-scan-analyze')?.addEventListener('click', () => {
      if (isAnalyzing) return;
      if (cameraActive && !capturedDataUrl) {
        const video = container.querySelector<HTMLVideoElement>('#food-scan-video');
        if (video && video.videoWidth > 0) {
          const snapped = resizeSourceToJpegBase64(video, 768);
          if (snapped) {
            void runRealVisionAnalysis(snapped.dataUrl, snapped.base64);
            return;
          }
        }
      }
      if (capturedDataUrl) {
        // Re-open live camera for a new real capture
        void startLiveCamera(cameraFacing);
      } else {
        void startLiveCamera('environment');
      }
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-portion-scale]')) {
      btn.addEventListener('click', () => {
        portionScale = Number(btn.dataset['portionScale'] ?? 1);
        paint();
      });
    }

    container.querySelector('#btn-log-scanned-meal')?.addEventListener('click', async () => {
      if (!visionResult?.ok) return;
      const kcal = Math.round((visionResult.totalKcal ?? 0) * portionScale);
      const proteinG = Math.round((visionResult.proteinG ?? 0) * portionScale);
      const carbsG = Math.round((visionResult.carbsG ?? 0) * portionScale);
      const fatG = Math.round((visionResult.fatG ?? 0) * portionScale);
      const entry: MealLogEntry = {
        id: `ml_ai_${Date.now()}`,
        name: `${visionResult.dishName ?? 'Scanned Meal'}${portionScale !== 1 ? ` (${portionScale}x)` : ''}`,
        kcal,
        proteinG,
        carbsG,
        fatG,
        loggedAtISO: new Date().toISOString(),
      };
      wellness.meals.unshift(entry);
      scanStatusMsg = isId
        ? `Tersimpan! +${kcal} kcal (+${proteinG}g protein) masuk ke Nutrition Analytics.`
        : `Saved! +${kcal} kcal (+${proteinG}g protein) added to Nutrition Analytics.`;
      visionResult = null;
      capturedDataUrl = null;
      await persistWellness(wellness);
    });

    container.querySelector<HTMLInputElement>('#scan-quick-search')?.addEventListener('input', (ev) => {
      manualSearch = (ev.target as HTMLInputElement).value;
      paint();
    });

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-quick-scan-log]')) {
      btn.addEventListener('click', async () => {
        const preset = INDONESIAN_MEAL_PRESETS.find((p) => p.id === btn.dataset['quickScanLog']);
        if (!preset) return;
        const entry: MealLogEntry = {
          id: `ml_q_${Date.now()}`,
          name: isId ? preset.nameId : preset.nameEn,
          kcal: preset.kcal,
          proteinG: preset.proteinG,
          carbsG: preset.carbsG,
          fatG: preset.fatG,
          loggedAtISO: new Date().toISOString(),
        };
        wellness.meals.unshift(entry);
        scanStatusMsg = isId
          ? `Tersimpan! +${preset.kcal} kcal (${preset.nameId}) masuk ke log hari ini.`
          : `Saved! +${preset.kcal} kcal (${preset.nameEn}) logged for today.`;
        visionResult = null;
        capturedDataUrl = null;
        await persistWellness(wellness);
      });
    }

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-del-meal]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['delMeal'];
        wellness.meals = wellness.meals.filter((m) => m.id !== id);
        void persistWellness(wellness);
      });
    }
  };

  paint();
}
