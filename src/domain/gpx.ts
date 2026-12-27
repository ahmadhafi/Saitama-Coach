import type { GpxSplit } from './types';

export interface ParsedGpxSummary {
  distanceKm: number;
  durationSec: number;
  paceSecPerKm: number;
  elevationGainM: number;
  pointCount: number;
  startTimeISO: string | null;
  dateISO: string | null;
  splits: GpxSplit[];
}

interface TrackPoint {
  lat: number;
  lon: number;
  ele: number | null;
  timeMs: number | null;
}

const EARTH_RADIUS_M = 6_371_000;

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_M * c;
}

function extractAttr(tag: string, name: string): number | null {
  const re = new RegExp(`${name}\\s*=\\s*["']([^"']+)["']`, 'i');
  const m = tag.match(re);
  if (!m?.[1]) return null;
  const num = Number(m[1]);
  return Number.isFinite(num) ? num : null;
}

function extractInnerTag(body: string, tagName: string): string | null {
  const re = new RegExp(`<${tagName}[^>]*>([^<]+)<\\/${tagName}>`, 'i');
  const m = body.match(re);
  return m?.[1]?.trim() ?? null;
}

/**
 * Pure TypeScript GPX parser supporting <trkpt> and <rtept> tags without requiring DOMParser,
 * so unit tests run identically in Node and in browsers.
 */
export function parseGpx(xmlText: string): ParsedGpxSummary {
  const points: TrackPoint[] = [];
  const blockRe = /<(trkpt|rtept)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRe.exec(xmlText)) !== null) {
    const attrs = match[2] ?? '';
    const body = match[3] ?? '';
    const lat = extractAttr(attrs, 'lat');
    const lon = extractAttr(attrs, 'lon');
    if (lat === null || lon === null) continue;

    const eleStr = extractInnerTag(body, 'ele');
    const ele = eleStr !== null && Number.isFinite(Number(eleStr)) ? Number(eleStr) : null;
    const timeStr = extractInnerTag(body, 'time');
    const timeMs = timeStr !== null ? Date.parse(timeStr) : NaN;

    points.push({
      lat,
      lon,
      ele,
      timeMs: Number.isFinite(timeMs) ? timeMs : null,
    });
  }

  if (points.length < 2) {
    throw new Error('GPX file contains fewer than 2 valid track points.');
  }

  let totalMeters = 0;
  let elevationGainM = 0;
  let lastValidEle: number | null = points[0]?.ele ?? null;
  let totalTimeSec = 0;
  const splits: GpxSplit[] = [];
  let nextKmMeters = 1000;
  let kmStartMeters = 0;
  let kmStartSec = 0;

  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const stepM = haversineMeters(prev.lat, prev.lon, curr.lat, curr.lon);
    // Filter obvious GPS glitch jumps (> 500 m in single sample when dt < 5s)
    const dtSec =
      prev.timeMs !== null && curr.timeMs !== null
        ? Math.max(0, (curr.timeMs - prev.timeMs) / 1000)
        : 0;
    if (dtSec > 0 && stepM / dtSec > 15) continue;

    totalMeters += stepM;
    totalTimeSec += dtSec;

    if (curr.ele !== null) {
      if (lastValidEle !== null) {
        const diff = curr.ele - lastValidEle;
        // 1.5 m deadband filters barometric/GPS altitude noise
        if (diff >= 1.5) {
          elevationGainM += diff;
          lastValidEle = curr.ele;
        } else if (diff <= -1.5) {
          lastValidEle = curr.ele;
        }
      } else {
        lastValidEle = curr.ele;
      }
    }

    if (totalMeters >= nextKmMeters) {
      const segDur = totalTimeSec - kmStartSec;
      splits.push({
        km: Math.round(nextKmMeters / 1000),
        durationSec: Math.round(segDur),
        paceSecPerKm: segDur > 0 ? Math.round(segDur) : 0,
      });
      kmStartMeters = totalMeters;
      kmStartSec = totalTimeSec;
      nextKmMeters += 1000;
    }
  }

  // Fallback elapsed duration if timestamps are missing on individual steps
  const firstTimed = points.find((p) => p.timeMs !== null)?.timeMs ?? null;
  const lastTimed = [...points].reverse().find((p) => p.timeMs !== null)?.timeMs ?? null;
  if (totalTimeSec <= 0 && firstTimed !== null && lastTimed !== null && lastTimed > firstTimed) {
    totalTimeSec = (lastTimed - firstTimed) / 1000;
  }

  const remainingM = totalMeters - kmStartMeters;
  if (remainingM >= 150 && totalTimeSec > kmStartSec) {
    const segDur = totalTimeSec - kmStartSec;
    splits.push({
      km: Number((totalMeters / 1000).toFixed(2)),
      durationSec: Math.round(segDur),
      paceSecPerKm: Math.round(segDur / (remainingM / 1000)),
    });
  }

  const distanceKm = Math.round((totalMeters / 1000) * 100) / 100;
  const durationSec = Math.round(totalTimeSec);
  const paceSecPerKm =
    distanceKm > 0 && durationSec > 0 ? Math.round(durationSec / distanceKm) : 0;
  const startTimeISO = firstTimed !== null ? new Date(firstTimed).toISOString() : null;
  const dateISO = startTimeISO ? startTimeISO.slice(0, 10) : null;

  return {
    distanceKm,
    durationSec,
    paceSecPerKm,
    elevationGainM: Math.round(elevationGainM),
    pointCount: points.length,
    startTimeISO,
    dateISO,
    splits,
  };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatPace(secPerKm: number): string {
  if (!Number.isFinite(secPerKm) || secPerKm <= 0) return '--:--';
  const mins = Math.floor(secPerKm / 60);
  const secs = Math.round(secPerKm % 60);
  if (secs === 60) return `${mins + 1}:00/km`;
  return `${mins}:${String(secs).padStart(2, '0')}/km`;
}
