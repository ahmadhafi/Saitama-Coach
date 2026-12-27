import { formatDuration, formatPace, parseGpx, type ParsedGpxSummary } from '../../domain/gpx';
import type { DayLog, PrescribedRun, RunLog } from '../../domain/types';
import type { AppContext } from '../context';

export function renderRunsView(container: HTMLElement, ctx: AppContext): void {
  const prescribedRun = ctx.prescribedToday.run;
  let lastParsedGpx: ParsedGpxSummary | null = null;

  const historyRows = ctx.runs
    .map(
      (r) => `
        <tr>
          <td class="tabular">${r.dateISO}</td>
          <td>${r.runType.replace('_', ' ')}</td>
          <td class="tabular">${r.actualKm.toFixed(2)} km</td>
          <td class="tabular">${formatDuration(r.durationSec)}</td>
          <td class="tabular">${formatPace(r.paceSecPerKm)}</td>
          <td class="muted">${r.source.toUpperCase()}</td>
          <td><button class="btn btn-sm" data-del-run="${r.id}">Delete</button></td>
        </tr>
      `,
    )
    .join('');

  container.innerHTML = `
    <div class="stack">
      <div class="panel stack-sm">
        <div class="kicker">Running Log — Manual or GPX Import</div>
        <h1>${prescribedRun ? `Today: ${prescribedRun.title} (${prescribedRun.distanceKm.toFixed(1)} km)` : 'Log or Import a Run'}</h1>
        <p class="small muted">${prescribedRun ? prescribedRun.effortNotes : 'Log any easy, strides, interval, tempo, or long run manually or upload a .gpx file exported from your watch/phone app.'}</p>

        <div class="panel-alt stack-sm">
          <h3>Import GPX File</h3>
          <input id="gpx-file-input" type="file" accept=".gpx,application/gpx+xml,text/xml" class="input" />
          <div id="gpx-preview" class="small muted">No GPX file selected yet. Distance, pace, elevation gain, and 1 km splits are computed locally.</div>
          <div id="gpx-actions" style="display:none" class="row">
            <button id="btn-save-gpx" class="btn btn-primary btn-sm">Save Imported Run</button>
          </div>
        </div>

        <hr class="divider" />

        <h3>Manual Run Entry</h3>
        <div class="grid-2">
          <div class="field">
            <label for="run-date">Date</label>
            <input id="run-date" class="input tabular" type="date" value="${ctx.todayISO}" />
          </div>
          <div class="field">
            <label for="run-type">Session Type</label>
            <select id="run-type" class="select">
              <option value="easy" ${prescribedRun?.runType === 'easy' ? 'selected' : ''}>Easy Run</option>
              <option value="easy_strides" ${prescribedRun?.runType === 'easy_strides' ? 'selected' : ''}>Easy + Strides</option>
              <option value="intervals" ${prescribedRun?.runType === 'intervals' ? 'selected' : ''}>Intervals</option>
              <option value="tempo" ${prescribedRun?.runType === 'tempo' ? 'selected' : ''}>Tempo Run</option>
              <option value="long" ${prescribedRun?.runType === 'long' ? 'selected' : ''}>Long Run</option>
              <option value="goal_test" ${prescribedRun?.runType === 'goal_test' ? 'selected' : ''}>10 km Goal Test</option>
            </select>
          </div>
          <div class="field">
            <label for="run-km">Distance (km)</label>
            <input id="run-km" class="input tabular" type="number" step="0.1" min="0.1" max="100" value="${prescribedRun ? prescribedRun.distanceKm.toFixed(1) : '3.0'}" />
          </div>
          <div class="field">
            <label for="run-min">Duration (minutes)</label>
            <input id="run-min" class="input tabular" type="number" step="0.5" min="1" max="600" value="${prescribedRun ? Math.round(prescribedRun.distanceKm * 7) : 22}" />
          </div>
        </div>
        <div class="field">
          <label for="run-notes">Notes (optional)</label>
          <input id="run-notes" class="input" type="text" placeholder="Effort, weather, legs feeling" />
        </div>
        <div class="row">
          <button id="btn-save-run" class="btn btn-primary">Save Manual Run</button>
          <span id="run-save-msg" class="small muted"></span>
        </div>
      </div>

      <div class="panel stack-sm">
        <h2>Run History</h2>
        ${
          historyRows
            ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Type</th><th>Distance</th><th>Time</th><th>Pace</th><th>Source</th><th></th></tr></thead><tbody>${historyRows}</tbody></table></div>`
            : `<p class="small muted">No runs logged yet.</p>`
        }
      </div>
    </div>
  `;

  async function persistRun(run: RunLog): Promise<void> {
    await ctx.store.saveRun(run);
    // Mark the corresponding training day completed (or completed_minimum if activeMinimumMode)
    const isToday = run.dateISO === ctx.todayISO;
    const isMin = isToday && ctx.activeMinimumMode;
    const dayLog: DayLog = {
      dateISO: run.dateISO,
      planWeek: ctx.prescribedToday.planWeek,
      dayType: isToday ? ctx.prescribedToday.dayType : 'easy_run',
      status: isMin ? 'completed_minimum' : 'completed',
      reducedModeUsed: ctx.profile.reducedMode.active,
      ...(ctx.profile.reducedMode.active ? { reducedReason: ctx.profile.reducedMode.reason } : {}),
      minimumModeUsed: isMin,
      setLogs: ctx.dayLogs[run.dateISO]?.setLogs ?? [],
      runId: run.id,
      progressionMessages: [],
      notes: run.notes,
      updatedAtISO: new Date().toISOString(),
    };
    await ctx.store.saveDayLog(dayLog);
    await ctx.refreshState(true);
    renderRunsView(container, ctx);
  }

  container.querySelector<HTMLInputElement>('#gpx-file-input')?.addEventListener('change', async (e) => {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    const preview = container.querySelector<HTMLElement>('#gpx-preview');
    const actions = container.querySelector<HTMLElement>('#gpx-actions');
    if (!file || !preview || !actions) return;

    try {
      const xml = await file.text();
      const parsed = parseGpx(xml);
      lastParsedGpx = parsed;
      const splitsText = parsed.splits
        .map((s) => `km ${s.km}: ${formatPace(s.paceSecPerKm)}`)
        .join(' | ');
      preview.innerHTML = `<strong>${file.name}</strong> — ${parsed.distanceKm.toFixed(2)} km | ${formatDuration(parsed.durationSec)} | ${formatPace(parsed.paceSecPerKm)} | +${parsed.elevationGainM} m (${parsed.pointCount} pts)${splitsText ? `<br/><span class="tabular">${splitsText}</span>` : ''}`;
      actions.style.display = 'flex';
    } catch (err) {
      lastParsedGpx = null;
      preview.textContent = err instanceof Error ? err.message : 'Failed to parse GPX file.';
      actions.style.display = 'none';
    }
  });

  container.querySelector('#btn-save-gpx')?.addEventListener('click', async () => {
    if (!lastParsedGpx) return;
    const typeVal = (container.querySelector<HTMLSelectElement>('#run-type')?.value ??
      'easy') as PrescribedRun['runType'];
    await persistRun({
      id: `run_${Date.now()}`,
      dateISO: lastParsedGpx.dateISO ?? ctx.todayISO,
      runType: typeVal,
      prescribedKm: prescribedRun?.distanceKm ?? lastParsedGpx.distanceKm,
      actualKm: lastParsedGpx.distanceKm,
      durationSec: lastParsedGpx.durationSec,
      paceSecPerKm: lastParsedGpx.paceSecPerKm,
      elevationGainM: lastParsedGpx.elevationGainM,
      source: 'gpx',
      splits: lastParsedGpx.splits,
      notes: container.querySelector<HTMLInputElement>('#run-notes')?.value ?? '',
      createdAtISO: new Date().toISOString(),
    });
  });

  container.querySelector('#btn-save-run')?.addEventListener('click', async () => {
    const dateISO = container.querySelector<HTMLInputElement>('#run-date')?.value || ctx.todayISO;
    const runType = (container.querySelector<HTMLSelectElement>('#run-type')?.value ??
      'easy') as PrescribedRun['runType'];
    const actualKm = Math.max(0.1, Number(container.querySelector<HTMLInputElement>('#run-km')?.value ?? 0));
    const mins = Math.max(1, Number(container.querySelector<HTMLInputElement>('#run-min')?.value ?? 0));
    const durationSec = Math.round(mins * 60);
    const notes = container.querySelector<HTMLInputElement>('#run-notes')?.value ?? '';
    await persistRun({
      id: `run_${Date.now()}`,
      dateISO,
      runType,
      prescribedKm: prescribedRun?.distanceKm ?? actualKm,
      actualKm,
      durationSec,
      paceSecPerKm: Math.round(durationSec / actualKm),
      elevationGainM: 0,
      source: 'manual',
      splits: [],
      notes,
      createdAtISO: new Date().toISOString(),
    });
  });

  for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-del-run]')) {
    btn.addEventListener('click', async () => {
      const id = btn.dataset['delRun'];
      if (!id) return;
      await ctx.store.deleteRun(id);
      ctx.syncClient.markRunDeleted(id);
      await ctx.refreshState(true);
      renderRunsView(container, ctx);
    });
  }
}
