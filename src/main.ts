import './ui/styles/tokens.css';
import './ui/styles/app.css';
import { VoiceCoach } from './audio/voiceCoach';
import {
  getPrescribedDay,
  getTodayLocalISO,
  reconcileWeeksAndMisses,
} from './domain/schedule';
import type { DayLog, RunLog, ThemePreference, UserProfile } from './domain/types';
import { CoachStore } from './storage/db';
import { SyncClient } from './storage/syncClient';
import type { AppContext, RouteId } from './ui/context';
import { renderHomeView } from './ui/views/HomeView';
import { renderInsightsView } from './ui/views/InsightsView';
import { renderPlanView } from './ui/views/PlanView';
import { PracticeViewController } from './ui/views/PracticeView';
import { renderRunsView } from './ui/views/RunsView';
import { SessionViewController } from './ui/views/SessionView';
import { renderSettingsView } from './ui/views/SettingsView';

const NAV_ITEMS: ReadonlyArray<{ id: RouteId; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'practice', label: 'Coach' },
  { id: 'insights', label: 'Insights' },
  { id: 'plan', label: 'Plan' },
  { id: 'runs', label: 'Runs' },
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

function parseRouteFromHash(): RouteId {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  switch (raw) {
    case 'session':
    case 'practice':
    case 'insights':
    case 'plan':
    case 'runs':
    case 'report':
    case 'settings':
      return raw;
    default:
      return 'today';
  }
}

async function bootstrap(): Promise<void> {
  const appEl = document.querySelector<HTMLElement>('#app');
  if (!appEl) return;

  const store = new CoachStore();
  await store.init();
  const syncClient = new SyncClient();
  const voiceCoach = new VoiceCoach();

  // Check if cPanel Node.js sync server is active and pull latest state if signed in
  const syncStatus = await syncClient.checkHealth();
  if (syncStatus.available && syncStatus.signedIn) {
    await syncClient.pullAndMerge(store);
  }

  const practiceCtrl = new PracticeViewController();
  const sessionCtrl = new SessionViewController();

  let profile: UserProfile = await store.getProfile();
  let dayLogs: Record<string, DayLog> = await store.getAllDayLogs();
  let runs: RunLog[] = await store.getAllRuns();
  let activeMinimumMode = false;
  let currentRoute: RouteId = parseRouteFromHash();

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
    weekStates: reconciled.weekStates,
    activeMinimumMode,
    navigate: (route: RouteId) => {
      if (window.location.hash !== `#/${route}`) {
        window.location.hash = `#/${route}`;
      } else {
        currentRoute = route;
        renderRoute();
      }
    },
    refreshState: async (pushToServer = false) => {
      if (pushToServer && syncClient.getStatus().signedIn) {
        await syncClient.pushNow(store);
      }
      profile = await store.getProfile();
      dayLogs = await store.getAllDayLogs();
      runs = await store.getAllRuns();
      reconciled = reconcileWeeksAndMisses(todayISO, dayLogs);
      ctx.profile = profile;
      ctx.dayLogs = dayLogs;
      ctx.runs = runs;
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
      active === 'session' ? 'today' : active === 'report' ? 'insights' : active;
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
            <span class="brand-name">Saitama Project</span>
            <span class="brand-sub">Home Strength, Run & Form Coach</span>
          </div>
          <nav class="desktop-nav" aria-label="Primary navigation" id="desktop-nav"></nav>
          <button id="quick-theme-btn" class="btn btn-sm" aria-label="Toggle theme">Theme</button>
        </div>
      </header>
      <main id="main-outlet" class="main-content"></main>
      <nav class="bottom-nav" aria-label="Mobile navigation" id="bottom-nav"></nav>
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

    desktopNav.innerHTML = buildNavButtons(currentRoute);
    bottomNav.innerHTML = buildNavButtons(currentRoute);
    bindNav();

    switch (currentRoute) {
      case 'session':
        sessionCtrl.render(outlet, ctx);
        break;
      case 'practice':
        practiceCtrl.render(outlet, ctx);
        break;
      case 'insights':
        renderInsightsView(outlet, ctx, 'dashboard');
        break;
      case 'report':
        renderInsightsView(outlet, ctx, 'report');
        break;
      case 'plan':
        renderPlanView(outlet, ctx);
        break;
      case 'runs':
        renderRunsView(outlet, ctx);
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
    currentRoute = parseRouteFromHash();
    renderRoute();
  });

  renderRoute();

  // Register portable relative-scope Service Worker in production
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Non-fatal on restricted origins
    });
  }
}

void bootstrap();
