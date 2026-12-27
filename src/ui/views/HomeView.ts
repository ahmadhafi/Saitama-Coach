import type { AppContext } from '../context';
import { addDaysISO, getDayTypeForWeekday, getMondayOfWeekISO, isTrainingDayType, parseISODate, PROGRAM_START_ISO } from '../../domain/schedule';

export function renderHomeView(container: HTMLElement, ctx: AppContext): void {
  const { prescribedToday: d, dayLogs, profile, todayISO, weekStates } = ctx;
  const todayLog = dayLogs[todayISO];
  const mondayISO = getMondayOfWeekISO(todayISO);
  const weekState = weekStates.get(mondayISO);

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const statusCells = weekDays.map((label, i) => {
    const iso = addDaysISO(mondayISO, i);
    const wd = parseISODate(iso).getUTCDay();
    const dt = getDayTypeForWeekday(wd);
    const log = dayLogs[iso];
    let text = 'Pending';
    if (!isTrainingDayType(dt)) text = 'Rest';
    else if (log?.status === 'completed') text = 'Done';
    else if (log?.status === 'completed_minimum') text = 'Min Done';
    else if (log?.status === 'missed' || (iso < todayISO && iso >= PROGRAM_START_ISO)) text = 'Missed';
    else if (iso === todayISO) text = 'Today';
    return { label, dateShort: iso.slice(5), text, isToday: iso === todayISO };
  });

  const startLabel =
    todayLog?.status === 'completed' || todayLog?.status === 'completed_minimum'
      ? 'Review / Re-run Session'
      : d.dayType === 'rest'
        ? 'Open Weekly Report'
        : d.run
          ? 'Start'
          : 'Start';

  const statusText =
    todayLog?.status === 'completed'
      ? 'Completed'
      : todayLog?.status === 'completed_minimum'
        ? 'Completed (10-min minimum)'
        : d.dayType === 'rest'
          ? 'Rest Day'
          : 'Scheduled';

  const summaryRows: string[] = [];
  if (d.strength.length > 0) {
    for (const ex of d.strength) {
      const reps = ex.minReps === ex.maxReps ? `${ex.maxReps}` : `${ex.minReps}-${ex.maxReps}`;
      const wt = ex.targetWeightKg !== null && ex.targetWeightKg > 0 ? ` @ ${ex.targetWeightKg} kg` : '';
      const mode = ex.cameraSupported ? 'Camera' : 'Manual';
      summaryRows.push(
        `<tr><td>${ex.name}</td><td class="tabular">${ex.sets} x ${reps} ${ex.unit}${wt}</td><td class="muted">${mode}</td></tr>`,
      );
    }
    for (const f of d.finishers) {
      summaryRows.push(
        `<tr><td>${f.name} (Finisher)</td><td class="tabular">${f.totalTargetReps} total (${f.suggestedSets.join('+')})</td><td class="muted">Camera</td></tr>`,
      );
    }
  } else if (d.run) {
    summaryRows.push(
      `<tr><td>${d.run.title}</td><td class="tabular">${d.run.distanceKm.toFixed(1)} km</td><td class="muted">Manual / GPX</td></tr>`,
    );
  }

  container.innerHTML = `
    <div class="stack">
      <div class="panel home-primary-card">
        <div class="kicker">${todayISO} &nbsp;|&nbsp; ${d.phaseName}${d.planWeek > 0 ? ` &nbsp;|&nbsp; Week ${d.planWeek} of 52` : ''}</div>
        <h1>${d.title}</h1>
        <p class="muted" style="margin-bottom:0">${d.summary}</p>

        <div class="home-metrics">
          <div class="metric-item">
            <span class="metric-label">Status</span>
            <span class="metric-value">${statusText}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">Missed This Week</span>
            <span class="metric-value tabular">${weekState?.missedTrainingDays ?? 0} / 2</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">Mode</span>
            <span class="metric-value">${profile.reducedMode.active ? `Reduced (${profile.reducedMode.reason})` : d.isDeload ? 'Deload -33%' : ctx.activeMinimumMode ? '10-Min Min' : 'Standard'}</span>
          </div>
        </div>

        <button id="home-start-btn" class="btn btn-primary btn-full">${startLabel}</button>

        ${d.dayType !== 'rest' ? `
        <div class="row-between" style="margin-top:12px">
          <label class="small" style="display:flex;align-items:center;gap:6px;cursor:pointer">
            <input id="home-min-toggle" type="checkbox" ${ctx.activeMinimumMode ? 'checked' : ''} />
            10-minute minimum session (prevents miss)
          </label>
          <button id="home-practice-btn" class="btn btn-sm">Open Form Coach</button>
        </div>` : ''}
      </div>

      ${d.isPreStart && !profile.baseline ? `
      <div class="notice-bar row-between">
        <span><strong>Before 4 Jan 2027:</strong> Enter your baseline max push-ups, squats, and sit-ups so finisher sets start at exactly half.</span>
        <button id="home-baseline-btn" class="btn btn-sm">Set Baseline</button>
      </div>` : ''}

      ${d.isRepeatedWeek ? `
      <div class="notice-bar">
        <strong>Week Repeated:</strong> Two or more sessions were missed last week. Missed workouts were kept marked missed (never stacked), and this week repeats Plan Week ${d.planWeek}.
      </div>` : ''}

      ${summaryRows.length > 0 ? `
      <div class="panel stack-sm">
        <div class="row-between">
          <h2>Today's Prescription</h2>
          <span class="small muted">${d.isPreStart ? 'Practice preview before 4 Jan 2027' : 'Strict form required to count'}</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Exercise</th><th>Target</th><th>Tracking</th></tr></thead>
            <tbody>${summaryRows.join('')}</tbody>
          </table>
        </div>
        <p class="small muted" style="margin:0">${d.minimumSessionNote}</p>
      </div>` : ''}

      <div class="panel stack-sm">
        <div class="row-between">
          <h2>This Week Adherence</h2>
          <span class="small muted">2 misses repeats the week</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>${statusCells.map((c) => `<th>${c.label}<br/><span class="tabular" style="font-weight:400">${c.dateShort}</span></th>`).join('')}</tr>
            </thead>
            <tbody>
              <tr>${statusCells.map((c) => `<td class="${c.text === 'Missed' ? 'fault-text' : c.text === 'Done' || c.text === 'Min Done' ? 'ok-text' : c.isToday ? 'accent-text' : 'muted'}" style="font-weight:600">${c.text}</td>`).join('')}</tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#home-start-btn')?.addEventListener('click', () => {
    if (d.dayType === 'rest') ctx.navigate('report');
    else if (d.run) ctx.navigate('runs');
    else ctx.navigate('session');
  });

  container.querySelector('#home-min-toggle')?.addEventListener('change', (e) => {
    const checked = (e.currentTarget as HTMLInputElement).checked;
    ctx.setActiveMinimumMode(checked);
    renderHomeView(container, ctx);
  });

  container.querySelector('#home-practice-btn')?.addEventListener('click', () => {
    ctx.navigate('practice');
  });

  container.querySelector('#home-baseline-btn')?.addEventListener('click', () => {
    ctx.navigate('settings');
  });
}
