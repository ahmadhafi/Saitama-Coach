import type { LiveChartPoint } from '../../services/wearable';

/**
 * Pure SVG line graph rendered strictly from real LiveWorkoutHeartRateStore chart points.
 * Returns an honest empty graph container when < 2 real measurements exist (NEVER draws fake curves).
 */
export function renderRealLiveHrGraphSvg(points: readonly LiveChartPoint[], isId: boolean): string {
  if (points.length < 2) {
    return `
      <div class="cd-empty-graph" role="img" aria-label="${isId ? 'Belum ada grafik detak jantung' : 'No heart rate graph yet'}">
        <span class="small muted">${isId ? 'Grafik muncul setelah minimal 2 pengukuran BPM asli diterima.' : 'Live graph appears after at least 2 real BPM readings arrive.'}</span>
      </div>
    `;
  }

  const w = 300;
  const h = 88;
  const padX = 8;
  const padY = 10;
  const bpms = points.map((p) => p.bpm);
  const minBpm = Math.max(35, Math.min(...bpms) - 8);
  const maxBpm = Math.min(220, Math.max(...bpms) + 8);
  const span = Math.max(12, maxBpm - minBpm);

  const coords = points.map((pt, idx) => {
    const x = padX + (idx / (points.length - 1)) * (w - padX * 2);
    const y = h - padY - ((pt.bpm - minBpm) / span) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lastPt = coords[coords.length - 1]!.split(',');
  return `
    <svg viewBox="0 0 ${w} ${h}" class="cd-live-graph-svg" role="img" aria-label="${isId ? 'Grafik garis detak jantung langsung' : 'Live heart rate line graph'}">
      <line x1="${padX}" y1="${padY}" x2="${w - padX}" y2="${padY}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 3" />
      <line x1="${padX}" y1="${h / 2}" x2="${w - padX}" y2="${h / 2}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 3" />
      <line x1="${padX}" y1="${h - padY}" x2="${w - padX}" y2="${h - padY}" stroke="currentColor" stroke-opacity="0.1" />
      <polyline fill="none" stroke="var(--accent, #22C55E)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${coords.join(' ')}" />
      <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="4" fill="var(--accent, #22C55E)" />
    </svg>
  `;
}

export function computeHeartRateZone(
  bpm: number | null,
  ageYears: number | undefined,
  isId: boolean
): { label: string; range: string } | null {
  if (bpm === null || !Number.isFinite(bpm) || bpm <= 0) return null;
  const age = ageYears && ageYears >= 15 && ageYears <= 85 ? ageYears : 28;
  const maxHr = 220 - age;
  const pct = Math.round((bpm / maxHr) * 100);
  if (pct < 50) return { label: isId ? 'Zona Pemulihan' : 'Recovery Zone', range: `< 50% (${pct}%)` };
  if (pct < 60) return { label: isId ? 'Zona 1 • Sangat Ringan' : 'Zone 1 • Very Light', range: `50–59% (${pct}%)` };
  if (pct < 70) return { label: isId ? 'Zona 2 • Bakar Lemak' : 'Zone 2 • Fat Burn', range: `60–69% (${pct}%)` };
  if (pct < 80) return { label: isId ? 'Zona 3 • Aerobik' : 'Zone 3 • Aerobic', range: `70–79% (${pct}%)` };
  if (pct < 90) return { label: isId ? 'Zona 4 • Ambang' : 'Zone 4 • Threshold', range: `80–89% (${pct}%)` };
  return { label: isId ? 'Zona 5 • Maksimal' : 'Zone 5 • Peak', range: `90–100% (${pct}%)` };
}

export function formatMeasurementAge(lastReceivedAtMs: number | null, nowMs: number, isId: boolean): string {
  if (lastReceivedAtMs === null) return '—';
  const sec = Math.max(0, Math.floor((nowMs - lastReceivedAtMs) / 1000));
  if (sec < 2) return isId ? 'Baru saja' : 'Just now';
  if (sec < 60) return isId ? `${sec} dtk lalu` : `${sec}s ago`;
  const min = Math.floor(sec / 60);
  return isId ? `${min} mnt lalu` : `${min}m ago`;
}
