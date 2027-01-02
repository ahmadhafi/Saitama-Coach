import type { BodySensorLocationLabel } from './HeartRateParser';
import type { ConnectionStatus, LiveHeartRateSample } from './WearableTypes';

export type SignalFreshness = 'live' | 'waiting_for_data' | 'signal_lost' | 'disconnected';

export interface LiveChartPoint {
  tMs: number;
  bpm: number;
}

export interface LiveWorkoutHeartRateSnapshot {
  /** Strictly `null` when waiting for data, disconnected, or stale (>10s). Never retains stale BPM. */
  currentBpm: number | null;
  averageBpm: number | null;
  maxBpm: number | null;
  minBpm: number | null;
  measurementTimestamp: string | null;
  lastReceivedAtMs: number | null;
  deviceId: string | null;
  deviceName: string | null;
  batteryPercent: number | null;
  bodySensorLocation: BodySensorLocationLabel | null;
  connectionStatus: ConnectionStatus;
  signalFreshness: SignalFreshness;
  /** Strictly `true` ONLY when a real measurement has arrived and is still fresh. */
  isLiveIndicatorVisible: boolean;
  /** True ONLY when valid RR intervals (>= 2) were actually received from the sensor. */
  hrvAvailable: boolean;
  sampleCount: number;
  sessionHistory: readonly LiveHeartRateSample[];
  chartData: readonly LiveChartPoint[];
}

export interface LiveHeartRateStoreOptions {
  maxHistorySize?: number;
  maxChartPoints?: number;
  staleThresholdMs?: number;
  batchFlushSize?: number;
  onBatchFlush?: (batch: LiveHeartRateSample[]) => void | Promise<void>;
}

/**
 * Bounded Ring-Buffer Live Workout Heart Rate Store (Phase 05 Step 6).
 *
 * - Uses fixed-capacity ring buffers for sessionHistory and chartData (prevents memory leaks).
 * - Batches persistence callbacks rather than writing to DB/server on every 1 Hz notification.
 * - Shows LIVE indicator ONLY after a real measurement arrives and while still fresh (<10s).
 * - On stale/signal loss, clears `currentBpm` to `null` and removes LIVE indicator.
 */
export class LiveWorkoutHeartRateStore {
  private readonly maxHistorySize: number;
  private readonly maxChartPoints: number;
  private readonly staleThresholdMs: number;
  private readonly batchFlushSize: number;
  private onBatchFlush?: (batch: LiveHeartRateSample[]) => void | Promise<void>;

  private historyRing: LiveHeartRateSample[] = [];
  private chartRing: LiveChartPoint[] = [];
  private pendingBatch: LiveHeartRateSample[] = [];

  private totalSampleCount = 0;
  private bpmSum = 0;
  private minBpm: number | null = null;
  private maxBpm: number | null = null;
  private currentBpm: number | null = null;
  private measurementTimestamp: string | null = null;
  private lastReceivedAtMs: number | null = null;
  private deviceId: string | null = null;
  private deviceName: string | null = null;
  private batteryPercent: number | null = null;
  private bodySensorLocation: BodySensorLocationLabel | null = null;
  private connectionStatus: ConnectionStatus = 'disconnected';
  private signalFreshness: SignalFreshness = 'disconnected';
  private hrvAvailable = false;

  private staleTimer: ReturnType<typeof setInterval> | null = null;
  private readonly listeners = new Set<(snap: LiveWorkoutHeartRateSnapshot) => void>();

  constructor(options: LiveHeartRateStoreOptions = {}) {
    this.maxHistorySize = Math.max(10, options.maxHistorySize ?? 360);
    this.maxChartPoints = Math.max(10, options.maxChartPoints ?? 120);
    this.staleThresholdMs = Math.max(1000, options.staleThresholdMs ?? 10_000);
    this.batchFlushSize = Math.max(5, options.batchFlushSize ?? 20);
    this.onBatchFlush = options.onBatchFlush;
  }

  setBatchFlushHandler(
    handler: ((batch: LiveHeartRateSample[]) => void | Promise<void>) | undefined
  ): void {
    this.onBatchFlush = handler;
  }

  setConnectionState(
    status: ConnectionStatus,
    device?: { id?: string; name?: string } | null
  ): void {
    this.connectionStatus = status;
    if (device?.id) this.deviceId = device.id;
    if (device?.name) this.deviceName = device.name;

    if (status === 'waiting_for_data') {
      this.currentBpm = null;
      this.signalFreshness = 'waiting_for_data';
      this.ensureStaleTimer();
    } else if (status === 'disconnected' || status === 'unsupported' || status === 'unavailable' || status === 'permission_denied') {
      this.stopStaleTimer();
      this.currentBpm = null;
      this.signalFreshness = 'disconnected';
    } else if (status === 'connection_lost' || status === 'reconnecting' || status === 'error') {
      this.stopStaleTimer();
      this.currentBpm = null;
      this.signalFreshness = 'signal_lost';
    }

    this.notify();
  }

  setAuxiliaryMetadata(meta: {
    batteryPercent?: number | null;
    bodySensorLocation?: BodySensorLocationLabel | null;
  }): void {
    if (meta.batteryPercent !== undefined) {
      this.batteryPercent = meta.batteryPercent;
    }
    if (meta.bodySensorLocation !== undefined) {
      this.bodySensorLocation = meta.bodySensorLocation;
    }
    this.notify();
  }

  recordMeasurement(sample: LiveHeartRateSample, receivedAtMs: number = Date.now()): void {
    this.currentBpm = sample.bpm;
    this.measurementTimestamp = sample.timestampISO;
    this.lastReceivedAtMs = receivedAtMs;
    this.deviceId = sample.deviceId;
    this.deviceName = sample.deviceName;
    this.connectionStatus = 'live';
    this.signalFreshness = 'live';

    if (sample.rrIntervalsMs && sample.rrIntervalsMs.length >= 2) {
      this.hrvAvailable = true;
    }

    this.totalSampleCount += 1;
    this.bpmSum += sample.bpm;
    this.minBpm = this.minBpm === null ? sample.bpm : Math.min(this.minBpm, sample.bpm);
    this.maxBpm = this.maxBpm === null ? sample.bpm : Math.max(this.maxBpm, sample.bpm);

    // Bounded ring buffer for session history (prevents unbounded memory growth)
    this.historyRing.push(sample);
    if (this.historyRing.length > this.maxHistorySize) {
      this.historyRing.shift();
    }

    // Bounded ring buffer for live chart points
    this.chartRing.push({ tMs: receivedAtMs, bpm: sample.bpm });
    if (this.chartRing.length > this.maxChartPoints) {
      this.chartRing.shift();
    }

    // Batched persistence queue (never writes to DB/server on every single callback)
    this.pendingBatch.push(sample);
    if (this.pendingBatch.length >= this.batchFlushSize) {
      void this.flushBatch();
    }

    this.ensureStaleTimer();
    this.notify();
  }

  /**
   * Evaluates whether the latest measurement has become stale (> staleThresholdMs).
   * If stale, immediately removes LIVE indicator, transitions to `signal_lost`,
   * and clears `currentBpm` to `null` (never keeps old BPM as current).
   */
  evaluateFreshness(nowMs: number = Date.now()): boolean {
    if (this.signalFreshness !== 'live' || this.lastReceivedAtMs === null) {
      return false;
    }
    if (nowMs - this.lastReceivedAtMs > this.staleThresholdMs) {
      this.currentBpm = null;
      this.signalFreshness = 'signal_lost';
      if (this.connectionStatus === 'live') {
        this.connectionStatus = 'waiting_for_data';
      }
      this.notify();
      return true;
    }
    return false;
  }

  async flushBatch(): Promise<LiveHeartRateSample[]> {
    if (this.pendingBatch.length === 0) return [];
    const batch = this.pendingBatch.splice(0, this.pendingBatch.length);
    if (this.onBatchFlush) {
      try {
        await this.onBatchFlush(batch);
      } catch {
        // Isolate persistence failures from real-time telemetry
      }
    }
    return batch;
  }

  getPendingBatchSize(): number {
    return this.pendingBatch.length;
  }

  getSnapshot(nowMs: number = Date.now()): LiveWorkoutHeartRateSnapshot {
    const isFresh =
      this.signalFreshness === 'live' &&
      this.lastReceivedAtMs !== null &&
      nowMs - this.lastReceivedAtMs <= this.staleThresholdMs &&
      this.currentBpm !== null;

    const effectiveFreshness: SignalFreshness =
      this.signalFreshness === 'live' && !isFresh ? 'signal_lost' : this.signalFreshness;

    return {
      currentBpm: isFresh ? this.currentBpm : null,
      averageBpm:
        this.totalSampleCount > 0 ? Math.round((this.bpmSum / this.totalSampleCount) * 10) / 10 : null,
      maxBpm: this.maxBpm,
      minBpm: this.minBpm,
      measurementTimestamp: this.measurementTimestamp,
      lastReceivedAtMs: this.lastReceivedAtMs,
      deviceId: this.deviceId,
      deviceName: this.deviceName,
      batteryPercent: this.batteryPercent,
      bodySensorLocation: this.bodySensorLocation,
      connectionStatus: this.connectionStatus,
      signalFreshness: effectiveFreshness,
      isLiveIndicatorVisible: isFresh,
      hrvAvailable: this.hrvAvailable,
      sampleCount: this.totalSampleCount,
      sessionHistory: [...this.historyRing],
      chartData: [...this.chartRing],
    };
  }

  resetSession(): void {
    this.stopStaleTimer();
    this.historyRing = [];
    this.chartRing = [];
    this.pendingBatch = [];
    this.totalSampleCount = 0;
    this.bpmSum = 0;
    this.minBpm = null;
    this.maxBpm = null;
    this.currentBpm = null;
    this.measurementTimestamp = null;
    this.lastReceivedAtMs = null;
    this.batteryPercent = null;
    this.bodySensorLocation = null;
    this.hrvAvailable = false;
    this.connectionStatus = 'disconnected';
    this.signalFreshness = 'disconnected';
    this.notify();
  }

  subscribe(listener: (snap: LiveWorkoutHeartRateSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dispose(): void {
    this.stopStaleTimer();
    this.listeners.clear();
  }

  private ensureStaleTimer(): void {
    if (this.staleTimer !== null) return;
    const intervalMs = Math.max(500, Math.min(2000, Math.floor(this.staleThresholdMs / 4)));
    this.staleTimer = setInterval(() => {
      this.evaluateFreshness(Date.now());
    }, intervalMs);
  }

  private stopStaleTimer(): void {
    if (this.staleTimer !== null) {
      clearInterval(this.staleTimer);
      this.staleTimer = null;
    }
  }

  private notify(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(snap);
      } catch {
        // Isolate subscriber exceptions
      }
    }
  }
}
