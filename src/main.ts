import './ui/styles/tokens.css';
import './ui/styles/app.css';
import { VoiceCoach } from './audio/voiceCoach';
import {
  getPrescribedDay,
  getTodayLocalISO,
  reconcileWeeksAndMisses,
} from './domain/schedule';
import type {
  BodyMeasurementEntry,
  DailyWellnessLog,
  DayLog,
  RunLog,
  ThemePreference,
  UserProfile,
  WeightEntry,
  WorkoutHistoryEntry,
} from './domain/types';
import { getProgramById } from './domain/workouts';
import { getLang, setLang, t, type AppLanguage } from './i18n/translations';
import { WearableManager } from './services/wearable';
import { CoachStore } from './storage/db';
import { SyncClient } from './storage/syncClient';
import type { AppContext, RouteId } from './ui/context';
import { escapeHtml, installGlobalBackBridge } from './ui/utils/html';
import { renderAuthView } from './ui/views/AuthView';
import { renderHomeView } from './ui/views/HomeView';

type DiscoverCtrl = import('./ui/views/DiscoverView').DiscoverViewController;
type ProgramCtrl = import('./ui/views/ProgramDetailView').ProgramDetailController;
type SessionCtrl = import('./ui/views/SessionView').SessionViewController;
type DevicesCtrl = import('./ui/views/ConnectedDevicesView').ConnectedDevicesController;

// 5-tab Pro Navigation matching reference board: Home | Workouts | Nutrition | Progress | Profile
const NAV_ITEMS: ReadonlyArray<{ id: RouteId; labelKey: string; icon: string }> = [
  {
    id: 'today',
    labelKey: 'nav_training',
    icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  },
  {
    id: 'discover',
    labelKey: 'nav_discover',
    icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>',
  },
  {
    id: 'nutrition',
    labelKey: 'nav_nutrition',
    icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20c4.5 0 8-3.6 8-8 0-3.2-1.8-6.4-8-9-6.2 2.6-8 5.8-8 9 0 4.4 3.5 8 8 8z"/><path d="M12 20v-8"/></svg>',
  },
  {
    id: 'report',
    labelKey: 'nav_report',
    icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>',
  },
  {
    id: 'settings',
    labelKey: 'nav_settings',
    icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  },
];

function applyTheme(pref: ThemePreference): void {
  const root = document.documentElement;
  const isLight = pref === 'light';
  root.dataset['theme'] = isLight ? 'light' : 'dark';
  const isDark = !isLight;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = isDark ? '#080C12' : '#F4F7FB';
  const bridge = (
    window as unknown as { SaitamaAndroid?: { setStatusBarTheme?: (dark: boolean) => void } }
  ).SaitamaAndroid;
  try {
    bridge?.setStatusBarTheme?.(isDark);
  } catch {
    // Ignore
  }
}

function parseHash(): { route: RouteId; programId: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] ?? '';
  if (raw.startsWith('program/')) {
    return { route: 'program', programId: raw.slice('program/'.length) };
  }
  if (raw.startsWith('builder/')) {
    return { route: 'builder', programId: raw.slice('builder/'.length) };
  }
  if (raw === 'builder') {
    return { route: 'builder', programId: null };
  }
  switch (raw) {
    case 'discover':
    case 'nutrition':
    case 'session':
    case 'practice':
    case 'insights':
    case 'plan':
    case 'runs':
    case 'report':
    case 'settings':
    case 'devices':
      return { route: raw, programId: null };
    default:
      return { route: 'today', programId: null };
  }
}

function installGlobalErrorBoundary(outlet: HTMLElement): void {
  const showErrorFallback = (detail: string) => {
    const isId = getLang() === 'id';
    outlet.innerHTML = `
      <div class="panel stack-sm" style="margin-top:16px">
        <div class="kicker">${isId ? 'Pemulihan Aplikasi' : 'App Recovery'}</div>
        <h2 style="margin:0">${isId ? 'Terjadi kendala tak terduga' : 'Something went wrong'}</h2>
        <p class="small muted">${escapeHtml(detail)}</p>
        <div class="row">
          <button id="btn-err-home" class="btn btn-primary btn-sm">${isId ? 'Kembali ke Beranda' : 'Back to Home'}</button>
          <button id="btn-err-reload" class="btn btn-sm">${isId ? 'Muat Ulang' : 'Reload'}</button>
        </div>
      </div>
    `;
    outlet.querySelector('#btn-err-home')?.addEventListener('click', () => {
      window.location.hash = '#/today';
    });
    outlet.querySelector('#btn-err-reload')?.addEventListener('click', () => {
      window.location.reload();
    });
  };

  window.addEventListener('error', (event) => {
    if (event.message && !event.message.includes('ResizeObserver')) {
      showErrorFallback(event.message);
    }
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason instanceof Error ? event.reason.message : String(event.reason ?? '');
    if (reason && !reason.toLowerCase().includes('abort') && !reason.toLowerCase().includes('network')) {
      showErrorFallback(reason);
    }
  });
}

async function bootstrap(): Promise<void> {
  const appEl = document.querySelector<HTMLElement>('#app');
  if (!appEl) return;

  installGlobalBackBridge();

  const store = new CoachStore();
  await store.init();
  const syncClient = new SyncClient();
  const voiceCoach = new VoiceCoach();
  const wearable = new WearableManager({
    healthSyncOptions: {
      requireExplicitAccountLinkForAutoSync: true,
    },
  });
  const unlockAudioOnce = () => {
    voiceCoach.unlock();
    window.removeEventListener('pointerdown', unlockAudioOnce);
  };
  window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });

  const syncStatus = await syncClient.checkHealth();
  if (syncStatus.available && syncStatus.signedIn) {
    await syncClient.pullAndMerge(store);
  }

  // Lazy-loaded heavy controllers (keeps initial mobile bundle small and fast)
  let sessionCtrl: SessionCtrl | null = null;
  let discoverCtrl: DiscoverCtrl | null = null;
  let programCtrl: ProgramCtrl | null = null;
  let devicesCtrl: DevicesCtrl | null = null;

  let profile: UserProfile = await store.getProfile();
  let dayLogs: Record<string, DayLog> = await store.getAllDayLogs();
  let runs: RunLog[] = await store.getAllRuns();
  let weightLogs: WeightEntry[] = await store.getAllWeights();
  let workoutHistory: WorkoutHistoryEntry[] = await store.getAllHistory();
  let wellnessLogs: Record<string, DailyWellnessLog> = await store.getAllWellness();
  let measurements: BodyMeasurementEntry[] = await store.getAllMeasurements();
  let activeMinimumMode = false;

  const parsedInit = parseHash();
  let currentRoute: RouteId = parsedInit.route;
  let activeProgramId: string | null = parsedInit.programId;

  applyTheme(profile.theme);
  const initLang: AppLanguage = profile.language ?? getLang();
  setLang(initLang);
  document.documentElement.lang = initLang;
  voiceCoach.setLanguage(initLang);
  voiceCoach.setEnabled(profile.voiceEnabled);

  const todayISO = getTodayLocalISO();
  let reconciled = reconcileWeeksAndMisses(todayISO, dayLogs);

  const ctx: AppContext = {
    store,
    syncClient,
    voiceCoach,
    wearable,
    profile,
    todayISO,
    prescribedToday: getPrescribedDay(todayISO, profile, reconciled.weekStates),
    dayLogs,
    runs,
    weightLogs,
    workoutHistory,
    wellnessLogs,
    measurements,
    weekStates: reconciled.weekStates,
    activeMinimumMode,
    activeProgramId,
    navigate: (route: RouteId) => {
      if (window.location.hash !== `#/${route}`) {
        window.location.hash = `#/${route}`;
      } else {
        currentRoute = route;
        void renderRoute();
      }
    },
    openProgram: (programId: string) => {
      activeProgramId = programId;
      ctx.activeProgramId = programId;
      programCtrl?.resetForProgram();
      window.location.hash = `#/program/${programId}`;
    },
    openBuilder: (editId?: string) => {
      activeProgramId = editId ?? null;
      ctx.activeProgramId = activeProgramId;
      window.location.hash = editId ? `#/builder/${editId}` : '#/builder';
    },
    refreshState: async (pushToServer = false) => {
      if (pushToServer && syncClient.getStatus().signedIn) {
        await syncClient.pushNow(store);
      }
      profile = await store.getProfile();
      dayLogs = await store.getAllDayLogs();
      runs = await store.getAllRuns();
      weightLogs = await store.getAllWeights();
      workoutHistory = await store.getAllHistory();
      wellnessLogs = await store.getAllWellness();
      measurements = await store.getAllMeasurements();
      reconciled = reconcileWeeksAndMisses(todayISO, dayLogs);
      ctx.profile = profile;
      ctx.dayLogs = dayLogs;
      ctx.runs = runs;
      ctx.weightLogs = weightLogs;
      ctx.workoutHistory = workoutHistory;
      ctx.wellnessLogs = wellnessLogs;
      ctx.measurements = measurements;
      ctx.weekStates = reconciled.weekStates;
      ctx.prescribedToday = getPrescribedDay(todayISO, profile, reconciled.weekStates);
      updateHeaderBadge();
    },
    setActiveMinimumMode: (enabled: boolean) => {
      activeMinimumMode = enabled;
      ctx.activeMinimumMode = enabled;
    },
  };

  function buildNavButtons(active: RouteId): string {
    const activeTab =
      active === 'session' || active === 'program' || active === 'builder'
        ? 'today'
        : active === 'practice' || active === 'plan' || active === 'runs'
          ? 'discover'
          : active === 'insights'
            ? 'report'
            : active === 'devices'
              ? 'settings'
              : active;
    return NAV_ITEMS.map(
      (item) =>
        `<button class="nav-btn" data-route="${item.id}" ${item.id === activeTab ? 'aria-current="page"' : ''}>
          <span class="nav-icon">${item.icon}</span>
          <span class="nav-label">${t(item.labelKey)}</span>
        </button>`,
    ).join('');
  }

  const moonSvg = `<svg class="sc-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  const sunSvg = `<svg class="sc-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
  const boltMarkSvg = `<svg class="sc-ico" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" stroke="none"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`;
  const flameSvg = `<svg class="sc-ico" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`;
  const camSvg = `<svg class="sc-ico" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`;

  appEl.innerHTML = `
    <div class="app-shell">
      <header class="top-bar">
        <div class="top-bar-inner">
          <button id="brand-home-btn" class="brand-lockup" type="button" aria-label="Saitama Coach Home">
            <span class="brand-spark" aria-hidden="true">${boltMarkSvg}</span>
            <span class="brand-name">SAITAMA COACH</span>
          </button>
          <div class="top-bar-actions">
            <button id="header-done-pill" class="header-flame-pill tabular" type="button" aria-label="Workout streak & count">
              ${flameSvg}
              <span id="header-done-num">0</span>
            </button>
            <button id="header-ai-btn" class="header-gold-pill" type="button" aria-label="AI Posture Coach">
              ${camSvg}<span>AI</span>
            </button>
            <button id="quick-theme-btn" class="header-icon-btn" type="button" aria-label="Toggle theme">${moonSvg}</button>
          </div>
        </div>
      </header>
      <main id="main-outlet" class="main-content"></main>
      <nav class="bottom-nav bottom-nav-5" aria-label="Primary navigation" id="bottom-nav"></nav>
    </div>
  `;

  const bottomNav = appEl.querySelector<HTMLElement>('#bottom-nav')!;
  const outlet = appEl.querySelector<HTMLElement>('#main-outlet')!;
  const headerDoneNum = appEl.querySelector<HTMLElement>('#header-done-num');
  const headerDonePill = appEl.querySelector<HTMLButtonElement>('#header-done-pill');
  const headerAiBtn = appEl.querySelector<HTMLButtonElement>('#header-ai-btn');
  const brandHomeBtn = appEl.querySelector<HTMLButtonElement>('#brand-home-btn');
  const themeBtn = appEl.querySelector<HTMLButtonElement>('#quick-theme-btn');
  let allowOfflineGuest = false;
  let renderSeq = 0;

  brandHomeBtn?.addEventListener('click', () => ctx.navigate('today'));
  headerDonePill?.addEventListener('click', () => ctx.navigate('report'));
  headerAiBtn?.addEventListener('click', () => ctx.navigate('practice'));

  installGlobalErrorBoundary(outlet);

  function updateHeaderBadge(): void {
    const isDarkNow =
      document.documentElement.dataset['theme'] === 'dark' ||
      (!document.documentElement.dataset['theme'] &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (themeBtn) {
      themeBtn.innerHTML = isDarkNow ? sunSvg : moonSvg;
    }
    const totalDone =
      Object.values(ctx.dayLogs).filter(
        (l) => l.status === 'completed' || l.status === 'completed_minimum',
      ).length + ctx.workoutHistory.length;
    if (headerDoneNum) {
      headerDoneNum.textContent = String(totalDone);
    }
  }
  updateHeaderBadge();

  function bindNav(): void {
    for (const btn of bottomNav.querySelectorAll<HTMLButtonElement>('[data-route]')) {
      btn.addEventListener('click', () => {
        const route = btn.dataset['route'] as RouteId | undefined;
        if (route) ctx.navigate(route);
      });
    }
  }

  function showLoadingPlaceholder(): void {
    outlet.innerHTML = `<div class="panel small muted" style="text-align:center;padding:28px">${getLang() === 'id' ? 'Memuat...' : 'Loading...'}</div>`;
  }

  async function renderRoute(): Promise<void> {
    const mySeq = ++renderSeq;
    sessionCtrl?.dispose();
    discoverCtrl?.dispose();
    programCtrl?.dispose();
    devicesCtrl?.dispose();

    const st = syncClient.getStatus();
    if (!st.signedIn && !allowOfflineGuest) {
      bottomNav.style.display = 'none';
      updateHeaderBadge();
      renderAuthView(outlet, ctx, {
        onAuthenticated: async () => {
          allowOfflineGuest = false;
          await ctx.refreshState(false);
          applyTheme(ctx.profile.theme);
          voiceCoach.setEnabled(ctx.profile.voiceEnabled);
          await renderRoute();
        },
        onContinueOffline: () => {
          allowOfflineGuest = true;
          void renderRoute();
        },
      });
      return;
    }

    bottomNav.style.display = '';
    bottomNav.innerHTML = buildNavButtons(currentRoute);
    bindNav();
    updateHeaderBadge();

    switch (currentRoute) {
      case 'program': {
        const prog = activeProgramId ? getProgramById(activeProgramId, ctx.profile) : undefined;
        if (!prog) {
          renderHomeView(outlet, ctx);
          break;
        }
        if (!programCtrl) {
          showLoadingPlaceholder();
          const { ProgramDetailController } = await import('./ui/views/ProgramDetailView');
          if (mySeq !== renderSeq) return;
          programCtrl = new ProgramDetailController();
        }
        programCtrl.render(outlet, prog, ctx);
        break;
      }
      case 'builder': {
        showLoadingPlaceholder();
        const { renderCustomBuilderView } = await import('./ui/views/CustomBuilderView');
        if (mySeq !== renderSeq) return;
        renderCustomBuilderView(outlet, ctx, activeProgramId);
        break;
      }
      case 'nutrition': {
        showLoadingPlaceholder();
        const { renderNutritionView } = await import('./ui/views/NutritionView');
        if (mySeq !== renderSeq) return;
        renderNutritionView(outlet, ctx);
        break;
      }
      case 'discover':
      case 'practice': {
        if (!discoverCtrl) {
          showLoadingPlaceholder();
          const { DiscoverViewController } = await import('./ui/views/DiscoverView');
          if (mySeq !== renderSeq) return;
          discoverCtrl = new DiscoverViewController();
        }
        discoverCtrl.render(outlet, ctx, currentRoute === 'practice' ? 'ai_coach' : undefined);
        break;
      }
      case 'session': {
        if (!sessionCtrl) {
          showLoadingPlaceholder();
          const { SessionViewController } = await import('./ui/views/SessionView');
          if (mySeq !== renderSeq) return;
          sessionCtrl = new SessionViewController();
        }
        sessionCtrl.render(outlet, ctx);
        break;
      }
      case 'plan': {
        showLoadingPlaceholder();
        const { renderPlanView } = await import('./ui/views/PlanView');
        if (mySeq !== renderSeq) return;
        renderPlanView(outlet, ctx);
        break;
      }
      case 'runs': {
        showLoadingPlaceholder();
        const { renderRunsView } = await import('./ui/views/RunsView');
        if (mySeq !== renderSeq) return;
        renderRunsView(outlet, ctx);
        break;
      }
      case 'insights':
      case 'report': {
        showLoadingPlaceholder();
        const { renderInsightsView } = await import('./ui/views/InsightsView');
        if (mySeq !== renderSeq) return;
        renderInsightsView(outlet, ctx, 'dashboard');
        break;
      }
      case 'settings': {
        showLoadingPlaceholder();
        const { renderSettingsView } = await import('./ui/views/SettingsView');
        if (mySeq !== renderSeq) return;
        renderSettingsView(outlet, ctx, applyTheme, () => {
          allowOfflineGuest = false;
          void renderRoute();
        });
        break;
      }
      case 'devices': {
        if (!wearable.isFeatureEnabled()) {
          showLoadingPlaceholder();
          const { renderSettingsView } = await import('./ui/views/SettingsView');
          if (mySeq !== renderSeq) return;
          renderSettingsView(outlet, ctx, applyTheme, () => {
            allowOfflineGuest = false;
            void renderRoute();
          });
          break;
        }
        const queryStr = window.location.hash.split('?')[1] ?? '';
        const screenParam = new URLSearchParams(queryStr).get('screen');
        const initialScreen =
          screenParam === 'wizard' || screenParam === 'live_hr' || screenParam === 'permissions'
            ? screenParam
            : 'home';
        if (!devicesCtrl) {
          showLoadingPlaceholder();
          const { ConnectedDevicesController } = await import('./ui/views/ConnectedDevicesView');
          if (mySeq !== renderSeq) return;
          devicesCtrl = new ConnectedDevicesController();
        }
        devicesCtrl.render(outlet, ctx, initialScreen);
        break;
      }
      case 'today':
      default:
        renderHomeView(outlet, ctx);
        break;
    }
    window.scrollTo({ top: 0 });
  }

  themeBtn?.addEventListener('click', async () => {
    const currentlyDark =
      document.documentElement.dataset['theme'] === 'dark' ||
      (!document.documentElement.dataset['theme'] &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    const next: ThemePreference = currentlyDark ? 'light' : 'dark';
    const nextProfile = { ...ctx.profile, theme: next };
    await store.saveProfile(nextProfile);
    applyTheme(next);
    updateHeaderBadge();
    await ctx.refreshState(true);
    if (currentRoute === 'settings') {
      const { renderSettingsView } = await import('./ui/views/SettingsView');
      renderSettingsView(outlet, ctx, applyTheme, () => {
        allowOfflineGuest = false;
        void renderRoute();
      });
    }
  });

  window.addEventListener('hashchange', () => {
    const p = parseHash();
    currentRoute = p.route;
    activeProgramId = p.programId;
    ctx.activeProgramId = p.programId;
    void renderRoute();
  });

  // Polite Health Connect sync on app launch & resume ONLY when feature enabled,
  // permissions granted, auto-sync enabled, AND active account explicitly confirmed link
  const triggerLifecycleHealthSync = (mode: 'open' | 'resume') => {
    if (!wearable.isFeatureEnabled()) return;
    const avail = wearable.healthConnect.checkAvailability();
    if (avail.authorizationState !== 'authorized' && avail.authorizationState !== 'partial') return;
    const uid = syncClient.getStatus().user?.id ?? 'local_user';
    if (mode === 'open') {
      void wearable.healthSync.onAppOpen(uid);
    } else {
      void wearable.healthSync.onAppResume(uid);
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    triggerLifecycleHealthSync('resume');
  });

  await renderRoute();
  triggerLifecycleHealthSync('open');

  // Controlled Service Worker update: NEVER force-reload mid-workout!
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    let refreshing = false;
    const isBusyInWorkout = () =>
      Boolean(programCtrl?.isWorkoutActive()) || currentRoute === 'session';

    const showUpdateToast = (waitingWorker: ServiceWorker) => {
      if (document.querySelector('#sw-update-toast')) return;
      const isId = getLang() === 'id';
      const toast = document.createElement('div');
      toast.id = 'sw-update-toast';
      toast.className = 'sw-update-toast';
      toast.innerHTML = `
        <span>${isId ? 'Versi baru Saitama Coach siap dipakai' : 'New version of Saitama Coach ready'}</span>
        <button id="btn-sw-apply" class="btn btn-primary btn-sm btn-pill">${isId ? 'Muat Ulang' : 'Reload'}</button>
      `;
      document.body.appendChild(toast);
      toast.querySelector('#btn-sw-apply')?.addEventListener('click', () => {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      });
    };

    const handleWaiting = (waiting: ServiceWorker | null) => {
      if (!waiting) return;
      if (!isBusyInWorkout() && currentRoute === 'today') {
        showUpdateToast(waiting);
      } else {
        showUpdateToast(waiting);
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing || isBusyInWorkout()) return;
      refreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        if (reg.waiting) handleWaiting(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              handleWaiting(reg.waiting || installing);
            }
          });
        });
        void reg.update();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && !isBusyInWorkout()) {
            void reg.update();
          }
        });
      })
      .catch(() => {});
  }
}

void bootstrap();
