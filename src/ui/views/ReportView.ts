import { generateSundayReport } from '../../domain/report';
import type { AppContext } from '../context';

export function renderReportView(container: HTMLElement, ctx: AppContext): void {
  const report = generateSundayReport({
    referenceDateISO: ctx.todayISO,
    profile: ctx.profile,
    dayLogs: ctx.dayLogs,
    runs: ctx.runs,
    weekStates: ctx.weekStates,
  });

  container.innerHTML = `
    <div class="stack">
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">Sunday Adherence Report</div>
            <h1>Week ${report.weekStartISO} to ${report.weekEndISO}</h1>
          </div>
          <div class="row">
            <button id="btn-share-report" class="btn btn-primary">Share Report</button>
            <button id="btn-copy-report" class="btn">Copy Text</button>
          </div>
        </div>
        <div class="grid-2">
          <div class="panel-alt">
            <div class="metric-label">Completed Sessions</div>
            <div class="metric-value tabular">${report.completedCount} / ${report.plannedTrainingDays}</div>
          </div>
          <div class="panel-alt">
            <div class="metric-label">Missed / Next Week</div>
            <div class="metric-value tabular">${report.missedCount} (${report.repeatedNextWeek ? 'Repeat Week' : 'Advance'})</div>
          </div>
        </div>
        <pre id="report-pre" class="pre-report">${report.text}</pre>
        <div id="report-status" class="small muted"></div>
      </div>
    </div>
  `;

  const statusEl = container.querySelector('#report-status');

  container.querySelector('#btn-copy-report')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(report.text);
      if (statusEl) statusEl.textContent = 'Report copied to clipboard.';
    } catch {
      if (statusEl) statusEl.textContent = 'Copy unavailable — select and copy text above manually.';
    }
  });

  container.querySelector('#btn-share-report')?.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Saitama Project Report (${report.weekStartISO})`,
          text: report.text,
        });
        if (statusEl) statusEl.textContent = 'Report shared.';
        return;
      } catch {
        // User canceled or Web Share unsupported in context
      }
    }
    try {
      await navigator.clipboard.writeText(report.text);
      if (statusEl) statusEl.textContent = 'Share sheet unavailable — copied report text to clipboard instead.';
    } catch {
      if (statusEl) statusEl.textContent = 'Select and copy the report text above to share.';
    }
  });
}
