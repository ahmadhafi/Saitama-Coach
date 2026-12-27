import { generateIcsSchedule } from '../../domain/ics';
import { addDaysISO, getPrescribedDay, PROGRAM_START_ISO, PROGRAM_WEEKS } from '../../domain/schedule';
import type { AppContext } from '../context';

export function renderPlanView(container: HTMLElement, ctx: AppContext): void {
  const rows: string[] = [];
  const emptyStates = new Map();

  for (let w = 0; w < PROGRAM_WEEKS; w += 1) {
    const monISO = addDaysISO(PROGRAM_START_ISO, w * 7);
    const thuISO = addDaysISO(monISO, 3);
    const satISO = addDaysISO(monISO, 5);
    const mon = getPrescribedDay(monISO, ctx.profile, emptyStates);
    const thu = getPrescribedDay(thuISO, ctx.profile, emptyStates);
    const sat = getPrescribedDay(satISO, ctx.profile, emptyStates);
    const pushTarget = mon.finishers[0]?.totalTargetReps ?? 0;
    const squatTarget = mon.finishers[1]?.totalTargetReps ?? 0;
    const situpTarget = mon.finishers[2]?.totalTargetReps ?? 0;

    rows.push(`
      <tr>
        <td class="tabular"><strong>W${mon.planWeek}</strong><br/><span class="small muted">${monISO.slice(5)}</span></td>
        <td>${mon.isDeload ? '<strong>Deload (-33%)</strong>' : mon.planWeek === 52 ? '<strong>Goal Test</strong>' : 'Build'}</td>
        <td class="tabular">${pushTarget} / ${squatTarget} / ${situpTarget}</td>
        <td>${thu.run?.title ?? '-'} (${thu.run?.distanceKm.toFixed(1) ?? '-'} km)</td>
        <td class="tabular">${sat.run?.distanceKm.toFixed(1) ?? '-'} km</td>
      </tr>
    `);
  }

  container.innerHTML = `
    <div class="stack">
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">2027 Macrocycle — Starts Mon 4 Jan 2027</div>
            <h1>52-Week Training Plan & Calendar Export</h1>
          </div>
          <button id="btn-export-ics" class="btn btn-primary">Export .ics Calendar</button>
        </div>
        <p class="small muted">Mon Strength A, Tue Easy Run, Wed Strength B, Thu Quality Run (Strides -> Intervals -> Tempo), Sat Long Run, Fri & Sun Rest. Every 4th week cuts volume by one third. Two misses in a week repeats that week automatically.</p>
        <div class="grid-2">
          <div class="field">
            <label for="ics-time">Reminder time (local floating time)</label>
            <input id="ics-time" class="input tabular" type="time" value="${ctx.profile.reminderTimeHHMM}" />
          </div>
          <div class="field">
            <label for="ics-lead">Alarm lead time (minutes before)</label>
            <input id="ics-lead" class="input tabular" type="number" min="5" max="180" step="5" value="${ctx.profile.reminderMinutesBefore}" />
          </div>
        </div>
        <div id="ics-status" class="small muted"></div>
      </div>

      <div class="panel stack-sm">
        <h2>Weekly Progression Schedule (Push-up / Squat / Sit-up Totals)</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Type</th>
                <th>Finisher (PU/SQ/SU)</th>
                <th>Thursday Quality</th>
                <th>Saturday Long</th>
              </tr>
            </thead>
            <tbody>${rows.join('')}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  container.querySelector('#btn-export-ics')?.addEventListener('click', async () => {
    const timeVal =
      container.querySelector<HTMLInputElement>('#ics-time')?.value ?? ctx.profile.reminderTimeHHMM;
    const leadVal = Math.max(
      5,
      Math.min(180, Number(container.querySelector<HTMLInputElement>('#ics-lead')?.value ?? 30)),
    );
    const nextProfile = {
      ...ctx.profile,
      reminderTimeHHMM: timeVal,
      reminderMinutesBefore: leadVal,
    };
    await ctx.store.saveProfile(nextProfile);
    await ctx.refreshState();

    const ics = generateIcsSchedule(nextProfile, PROGRAM_WEEKS);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'saitama-project-2027.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    const statusEl = container.querySelector('#ics-status');
    if (statusEl) {
      statusEl.textContent = `Exported saitama-project-2027.ics (${timeVal}, ${leadVal} min reminder).`;
    }
  });
}
