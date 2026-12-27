import { generateIcsSchedule } from '../../domain/ics';
import { addDaysISO, getPrescribedDay, PROGRAM_START_ISO, PROGRAM_WEEKS } from '../../domain/schedule';
import type { AppContext } from '../context';

const NOGYM_WEEKLY_SPLIT: ReadonlyArray<{
  day: string;
  title: string;
  setup: string;
  focus: string;
  programId: string | null;
}> = [
  {
    day: 'Mon',
    title: 'Upper Push & Pull',
    setup: '2 Dumbbells (Floor)',
    focus: 'Floor Press, Single-Arm Row, OHP, Squeeze Press, Lateral Raise, Arms',
    programId: 'nogym_upper_max',
  },
  {
    day: 'Tue',
    title: 'Lower Power & Glutes',
    setup: '1 Heavy DB + Connector Barbell',
    focus: 'Heavy Goblet Squat, Connector-Barbell RDL, Reverse Lunge, Glute Bridge, Calves',
    programId: 'nogym_lower_max',
  },
  {
    day: 'Wed',
    title: 'Active Recovery / Easy Run',
    setup: 'Bodyweight / Walk or Run',
    focus: '20-30 min easy jog or brisk walk + hip & shoulder mobility',
    programId: null,
  },
  {
    day: 'Thu',
    title: 'Full Body Hypertrophy',
    setup: 'Connector Barbell + Bodyweight',
    focus: 'Front/Goblet Squat, Connector-Barbell Row, Tempo Push-up, Sit-up, Plank',
    programId: 'nogym_fullbody_max',
  },
  {
    day: 'Fri',
    title: 'Lean Conditioning & Core',
    setup: 'Light-Medium Dumbbells',
    focus: 'Fast Clean Squats, OHP, Strict Push-ups, Mountain Climbers, Dead Bug',
    programId: 'nogym_metabolic_max',
  },
  {
    day: 'Sat',
    title: 'Long Run / Outdoor Cardio',
    setup: 'No Equipment',
    focus: 'Build aerobic engine (3 km -> 10+ km) & log via Runs / GPX',
    programId: null,
  },
  {
    day: 'Sun',
    title: 'Full Rest & Report Review',
    setup: 'Recovery',
    focus: 'Sleep 7-8 hrs, check Together Dashboard, prepare next week weights',
    programId: null,
  },
];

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
      <!-- Dedicated No-Gym Adjustable Dumbbell Max-Results Blueprint -->
      <div class="hw-hero tone-cobalt">
        <img class="hw-card-bg" src="./images/challenge-dumbbell.jpg" alt="No-Gym Adjustable Dumbbell Plan" />
        <div class="hw-card-scrim"></div>
        <div class="hw-card-content">
          <div class="hw-hero-kicker">NO GYM MEMBERSHIP REQUIRED &nbsp;|&nbsp; 10-40 KG ADJUSTABLE SET</div>
          <div>
            <h1 style="margin:0;color:#fff">No-Gym Max Results Blueprint</h1>
            <p class="hw-card-sub">Built for training at home with only an adjustable spinlock dumbbell set (1.25 / 1.5 / 2.0 kg plates + foam barbell connector) and zero machines.</p>
          </div>
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">Weekly Split — Maximum Hypertrophy & Fat Loss</div>
            <h2 style="margin:0">4-Day Dumbbell + Connector Schedule</h2>
          </div>
        </div>
        <p class="small muted" style="margin:0">Every major muscle group is trained 2x per week using floor presses, unilateral leg work, and the foam barbell connector for heavy pulls & hinges. Tap any training day to start with AI Posture coaching.</p>
        <div class="stack-sm">
          ${NOGYM_WEEKLY_SPLIT.map(
            (item) => `
              <div class="panel-alt row-between" style="gap:10px">
                <div style="flex:1;min-width:180px">
                  <div class="small accent-text" style="font-weight:800">${item.day.toUpperCase()} &nbsp;&bull;&nbsp; ${item.setup}</div>
                  <div style="font-weight:700;font-size:14.5px;margin-top:2px">${item.title}</div>
                  <div class="small muted" style="margin-top:2px">${item.focus}</div>
                </div>
                ${
                  item.programId
                    ? `<button class="btn btn-primary btn-sm" data-open-nogym="${item.programId}">Start</button>`
                    : `<span class="small muted" style="font-weight:600">${item.day === 'Sun' ? 'Rest' : 'Cardio'}</span>`
                }
              </div>
            `,
          ).join('')}
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="kicker">Exact Plate-Loading Guide (1.25 kg / 1.50 kg / 2.0 kg Plates)</div>
        <h2 style="margin:0">How to Load Your Adjustable Set</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Exercise Tier</th>
                <th>Bar Setup</th>
                <th>Plates Per Side</th>
                <th>Total Load</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Isolation</strong><br/><span class="small muted">Lateral raise, curls</span></td>
                <td>2 Dumbbells</td>
                <td class="tabular">1x 1.25 kg or 1.5 kg</td>
                <td class="tabular"><strong>3.5 - 4.0 kg</strong> / hand</td>
              </tr>
              <tr>
                <td><strong>Upper Compound</strong><br/><span class="small muted">Floor press, OHP, rows</span></td>
                <td>2 Dumbbells</td>
                <td class="tabular">1x 2 kg + 1x 1.5 kg (+ 1.25 kg)</td>
                <td class="tabular"><strong>8.0 - 14.5 kg</strong> / hand</td>
              </tr>
              <tr>
                <td><strong>Unilateral Legs</strong><br/><span class="small muted">Reverse lunge, 1-arm row</span></td>
                <td>1 or 2 Dumbbells</td>
                <td class="tabular">2x 2 kg + 1x 1.5 kg</td>
                <td class="tabular"><strong>10.0 - 15.0 kg</strong> / hand</td>
              </tr>
              <tr>
                <td><strong>Heavy Goblet / Hinge</strong><br/><span class="small muted">Goblet squat, RDL, glute bridge</span></td>
                <td>1 Heavy DB or Foam Barbell Connector</td>
                <td class="tabular">Stack 2 kg + 1.5 kg + 1.25 kg</td>
                <td class="tabular"><strong>16.0 - 35.0 kg</strong> total</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="kicker">Science-Backed Home Growth Principles</div>
        <h2 style="margin:0">4 Rules to Match Gym Results at Home</h2>
        <ul class="clean-list">
          <li><strong>1. Double Progression:</strong> Keep the same plates until every set reaches the top rep (e.g. 4x12) with clean AI posture — then add just +1.25 kg or +1.5 kg per side.</li>
          <li><strong>2. 3-1-1 Slow Tempo:</strong> Once plates feel lighter, lower every rep for 3 full seconds and pause 1 second at the bottom. This doubles muscle tension with the exact same dumbbell set.</li>
          <li><strong>3. Unilateral & Connector Barbell Leverage:</strong> Single-leg lunges and single-arm rows double load per limb; screwing both handles into the padded connector tube unlocks heavy RDLs, rows, and hip thrusts.</li>
          <li><strong>4. Budget Nutrition & Deloads:</strong> Hit daily protein with affordable staples (eggs, tempeh, tofu, chicken, sardines/fish), rest 60-90s between compound sets, and take every 4th week as a -33% deload.</li>
        </ul>
      </div>

      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">2027 Macrocycle — Starts Mon 4 Jan 2027</div>
            <h2 style="margin:0">52-Week Saitama Plan & Calendar Export</h2>
          </div>
          <button id="btn-export-ics" class="btn btn-primary btn-sm">Export .ics</button>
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

  for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-open-nogym]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset['openNogym'];
      if (id) ctx.openProgram(id);
    });
  }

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
