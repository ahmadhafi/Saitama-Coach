import './ui/styles/tokens.css';
import './ui/styles/app.css';
import { VoiceCoach } from './audio/voiceCoach';
import {
  getPrescribedDay,
  getTodayLocalISO,
  reconcileWeeksAndMisses,
} from './domain/schedule';
import type {
  DayLog,
  RunLog,
  ThemePreference,
  UserProfile,
  WeightEntry,
  WorkoutHistoryEntry,
} from './domain/types';
import { getProgramById } from './domain/workouts';
import { CoachStore } from './storage/db';
import { SyncClient } from './storage/syncClient';
import type { AppContext, RouteId } from './ui/context';
import { DiscoverViewController } from './ui/views/DiscoverView';
import { renderHomeView } from './ui/views/HomeView';
import { renderInsightsView } from './ui/views/InsightsView';
import { renderPlanView } from './ui/views/PlanView';
import { PracticeViewController } from './ui/views/PracticeView';
import { ProgramDetailController } from './ui/views/ProgramDetailView';
import { renderRunsView } from './ui/views/RunsView';
import { SessionViewController } from './ui/views/SessionView';
import { renderSettingsView } from './ui/views/SettingsView';

// 4-tab Home Workout UI navigation: Training | Discover | Report | Settings
const NAV_ITEMS: ReadonlyArray<{ id: RouteId; label: string }> = [
  { id: 'today', label: 'Training' },
  { id: 'discover', label: 'Discover' },
  { id: 'report', label: 'Report' },
  { id: 'settings', label: 'Settings' },
];

function applyTheme(pref: ThemePreference): void {
  const root = document.documentElement;
  if (pref === 'system') {
    delete root.dataset['theme'];
  } else {
    root.dataset['theme'] = pref;
  }
  const isDark =
    pref === 'dark' ||
    (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = isDark ? '#0f1114' : '#f5f6f7';
}

function parseHash(): { route: RouteId; programId: string | null } {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] ?? '';
  if (raw.startsWith('program/')) {
    return { route: 'program', programId: raw.slice('program/'.length) };
  }
  switch (raw) {
    case 'discover':
    case 'session':
    case 'practice':
    case 'insights':
    case 'plan':
    case 'runs':
    case 'report':
    case 'settings':
      return { route: raw, programId: null };
    default:
      return { route: 'today', programId: null };
  }
}

async function bootstrap(): Promise<void> {
  const appEl = document.querySelector<HTMLElement>('#app');
  if (!appEl) return;

  const store = new CoachStore();
  await store.init();
  const syncClient = new SyncClient();
  const voiceCoach = new VoiceCoach();

  const syncStatus = await syncClient.checkHealth();
  if (syncStatus.available && syncStatus.signedIn) {
    await syncClient.pullAndMerge(store);
  }

  const practiceCtrl = new PracticeViewController();
  const sessionCtrl = new SessionViewController();
  const discoverCtrl = new DiscoverViewController();
  const programCtrl = new ProgramDetailController();

  let profile: UserProfile = await store.getProfile();
  let dayLogs: Record<string, DayLog> = await store.getAllDayLogs();
  let runs: RunLog[] = await store.getAllRuns();
  let weightLogs: WeightEntry[] = await store.getAllWeights();
  let workoutHistory: WorkoutHistoryEntry[] = await store.getAllHistory();
  let activeMinimumMode = false;

  const parsedInit = parseHash();
  let currentRoute: RouteId = parsedInit.route;
  let activeProgramId: string | null = parsedInit.programId;

  applyTheme(profile.theme);
  voiceCoach.setEnabled(profile.voiceEnabled);

  const todayISO = getTodayLocalISO();
  let reconciled = reconcileWeeksAndMisses(todayISO, dayLogs);

  const ctx: AppContext = {
    store,
    syncClient,
    voiceCoach,
    profile,
    todayISO,
    prescribedToday: getPrescribedDay(todayISO, profile, reconciled.weekStates),
    dayLogs,
    runs,
    weightLogs,
    workoutHistory,
    weekStates: reconciled.weekStates,
    activeMinimumMode,
    activeProgramId,
    navigate: (route: RouteId) => {
      if (window.location.hash !== `#/${route}`) {
        window.location.hash = `#/${route}`;
      } else {
        currentRoute = route;
        renderRoute();
      }
    },
    openProgram: (programId: string) => {
      activeProgramId = programId;
      ctx.activeProgramId = programId;
      programCtrl.resetForProgram();
      window.location.hash = `#/program/${programId}`;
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
      reconciled = reconcileWeeksAndMisses(todayISO, dayLogs);
      ctx.profile = profile;
      ctx.dayLogs = dayLogs;
      ctx.runs = runs;
      ctx.weightLogs = weightLogs;
      ctx.workoutHistory = workoutHistory;
      ctx.weekStates = reconciled.weekStates;
      ctx.prescribedToday = getPrescribedDay(todayISO, profile, reconciled.weekStates);
    },
    setActiveMinimumMode: (enabled: boolean) => {
      activeMinimumMode = enabled;
      ctx.activeMinimumMode = enabled;
    },
  };

  function buildNavButtons(active: RouteId): string {
    const activeTab =
      active === 'session' || active === 'program'
        ? 'today'
        : active === 'practice' || active === 'plan' || active === 'runs'
          ? 'discover'
          : active === 'insights'
            ? 'report'
            : active;
    return NAV_ITEMS.map(
      (item) =>
        `<button class="nav-btn" data-route="${item.id}" ${item.id === activeTab ? 'aria-current="page"' : ''}>${item.label}</button>`,
    ).join('');
  }

  appEl.innerHTML = `
    <div class="app-shell">
      <header class="top-bar">
        <div class="top-bar-inner">
          <div class="brand-block">
            <span class="brand-name">Saitama Coach</span>
            <span class="brand-sub">Home Workout & AI Form Coach</span>
          </div>
          <nav class="desktop-nav" aria-label="Primary navigation" id="desktop-nav"></nav>
          <button id="quick-theme-btn" class="btn btn-sm" aria-label="Toggle theme">Theme</button>
        </div>
      </header>
      <main id="main-outlet" class="main-content"></main>
      <nav class="bottom-nav bottom-nav-4" aria-label="Mobile navigation" id="bottom-nav"></nav>
    </div>
  `;

  const desktopNav = appEl.querySelector<HTMLElement>('#desktop-nav')!;
  const bottomNav = appEl.querySelector<HTMLElement>('#bottom-nav')!;
  const outlet = appEl.querySelector<HTMLElement>('#main-outlet')!;

  function bindNav(): void {
    for (const btn of appEl!.querySelectorAll<HTMLButtonElement>('[data-route]')) {
      btn.addEventListener('click', () => {
        const route = btn.dataset['route'] as RouteId | undefined;
        if (route) ctx.navigate(route);
      });
    }
  }

  function renderRoute(): void {
    practiceCtrl.dispose();
    sessionCtrl.dispose();
    discoverCtrl.dispose();
    programCtrl.dispose();

    desktopNav.innerHTML = buildNavButtons(currentRoute);
    bottomNav.innerHTML = buildNavButtons(currentRoute);
    bindNav();

    switch (currentRoute) {
      case 'program': {
        const prog = activeProgramId ? getProgramById(activeProgramId) : undefined;
        if (prog) programCtrl.render(outlet, prog, ctx);
        else renderHomeView(outlet, ctx);
        break;
      }
      case 'discover':
        discoverCtrl.render(outlet, ctx);
        break;
      case 'session':
        sessionCtrl.render(outlet, ctx);
        break;
      case 'practice':
        discoverCtrl.render(outlet, ctx, 'ai_coach');
        break;
      case 'plan':
        renderPlanView(outlet, ctx);
        break;
      case 'runs':
        renderRunsView(outlet, ctx);
        break;
      case 'insights':
      case 'report':
        renderInsightsView(outlet, ctx, 'dashboard');
        break;
      case 'settings':
        renderSettingsView(outlet, ctx, applyTheme);
        break;
      case 'today':
      default:
        renderHomeView(outlet, ctx);
        break;
    }
    window.scrollTo({ top: 0 });
  }

  appEl.querySelector('#quick-theme-btn')?.addEventListener('click', async () => {
    const currentlyDark =
      document.documentElement.dataset['theme'] === 'dark' ||
      (!document.documentElement.dataset['theme'] &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    const next: ThemePreference = currentlyDark ? 'light' : 'dark';
    const nextProfile = { ...ctx.profile, theme: next };
    await store.saveProfile(nextProfile);
    applyTheme(next);
    await ctx.refreshState(true);
    if (currentRoute === 'settings') renderSettingsView(outlet, ctx, applyTheme);
  });

  window.addEventListener('hashchange', () => {
    const p = parseHash();
    currentRoute = p.route;
    activeProgramId = p.programId;
    ctx.activeProgramId = p.programId;
    renderRoute();
  });

  renderRoute();

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
}

void bootstrap();
