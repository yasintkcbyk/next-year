export interface ClockSample {
  offsetMs: number;
  rttMs: number;
  serverDateMs: number;
  clientMidMs: number;
}

export interface ClockCalibrationState {
  /** Whether at least one same-origin HTTP Date header sample succeeded. */
  calibrated: boolean;
  /** True while a calibration batch is actively sampling. */
  calibrating: boolean;
  /** Estimated (serverEpochMs - clientEpochMs) median offset in milliseconds. */
  offsetMs: number;
  /** Median round-trip latency of accepted samples in milliseconds. */
  medianRttMs: number;
  /** Number of accepted samples in the latest calibration pass. */
  sampleCount: number;
  /** Total calibration passes completed. */
  passCount: number;
  /** Timestamp (performance.now()) when the monotonic anchor was set. */
  anchorPerfMs: number;
  /** Estimated calibrated UTC epoch ms at anchorPerfMs. */
  anchorEpochMs: number;
  /** Source description for transparency diagnostics. */
  source: 'http-date' | 'device-clock';
  /** ISO timestamp of last completed calibration. */
  lastCalibratedAt: string | null;
  /** Last error message if calibration fell back to the local clock. */
  error: string | null;
  /** Individual samples from the latest calibration run. */
  samples: ClockSample[];
}

export interface ClockCalibratorOptions {
  endpoint: string;
  samples: number;
  sampleDelayMs: number;
  recalibrateIntervalMs: number;
  onUpdate?: (state: ClockCalibrationState) => void;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Lightweight same-origin HTTP Date header clock calibrator.
 *
 * 1. Sends multiple HEAD (fallback GET) requests with `cache: 'no-store'` and a unique
 *    cache-busting query parameter to read the server's HTTP `Date` header.
 * 2. Compensates for network latency (RTT / 2) and standard 1-second HTTP Date truncation
 *    (+500ms expected sub-second midpoint across spaced samples).
 * 3. Rejects extreme RTT outliers and selects the median clock offset.
 * 4. Locks onto `performance.now()` after calibration so local clock jumps or UI jank
 *    cannot distort elapsed timeline calculations.
 * 5. Periodically recalibrates in the background without jarring scene resets.
 */
export class ClockCalibrator {
  private readonly options: ClockCalibratorOptions;
  private state: ClockCalibrationState;
  private timerId: number | null = null;
  private inflight = false;
  private disposed = false;

  constructor(options: ClockCalibratorOptions) {
    this.options = options;
    const nowEpoch = Date.now();
    const nowPerf = performance.now();
    this.state = {
      calibrated: false,
      calibrating: false,
      offsetMs: 0,
      medianRttMs: 0,
      sampleCount: 0,
      passCount: 0,
      anchorPerfMs: nowPerf,
      anchorEpochMs: nowEpoch,
      source: 'device-clock',
      lastCalibratedAt: null,
      error: null,
      samples: [],
    };
  }

  public getState(): ClockCalibrationState {
    return this.state;
  }

  /** Returns the current calibrated UTC epoch time in milliseconds via monotonic anchor. */
  public now(): number {
    const perfDelta = performance.now() - this.state.anchorPerfMs;
    return this.state.anchorEpochMs + perfDelta;
  }

  /** Starts initial calibration and schedules periodic background recalibration. */
  public start(): void {
    void this.calibrate();
    if (this.options.recalibrateIntervalMs > 0) {
      this.timerId = window.setInterval(() => {
        if (!this.disposed) {
          void this.calibrate();
        }
      }, this.options.recalibrateIntervalMs);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public async calibrate(): Promise<ClockCalibrationState> {
    if (this.inflight || this.disposed) return this.state;
    this.inflight = true;

    this.state = { ...this.state, calibrating: true, error: null };
    this.emit();

    const collected: ClockSample[] = [];
    let lastError: string | null = null;

    for (let i = 0; i < this.options.samples; i++) {
      if (this.disposed) break;
      try {
        const sample = await this.takeSample(i);
        if (sample) collected.push(sample);
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'Date header request failed';
      }

      if (i < this.options.samples - 1 && !this.disposed) {
        await sleep(this.options.sampleDelayMs);
      }
    }

    if (this.disposed) {
      this.inflight = false;
      return this.state;
    }

    if (collected.length > 0) {
      // Filter out RTT outliers (> 2.5x median RTT) when we have enough samples.
      const allRtts = collected.map((s) => s.rttMs);
      const rawMedianRtt = median(allRtts);
      const maxAllowedRtt = Math.max(rawMedianRtt * 2.5, 450);
      const filtered = collected.length >= 3
        ? collected.filter((s) => s.rttMs <= maxAllowedRtt)
        : collected;
      const accepted = filtered.length > 0 ? filtered : collected;

      const offsetMs = Math.round(median(accepted.map((s) => s.offsetMs)));
      const medianRttMs = Math.round(median(accepted.map((s) => s.rttMs)) * 10) / 10;

      // Anchor monotonic clock against current Date.now() + median offset
      // (avoiding sudden backward jump if difference is very small after initial pass).
      const perfNow = performance.now();
      const targetEpochMs = Date.now() + offsetMs;
      const currentMonotonicMs = this.now();
      const deltaFromCurrent = targetEpochMs - currentMonotonicMs;

      const anchorEpochMs =
        this.state.calibrated && Math.abs(deltaFromCurrent) < 250
          ? currentMonotonicMs + deltaFromCurrent * 0.5
          : targetEpochMs;

      this.state = {
        calibrated: true,
        calibrating: false,
        offsetMs,
        medianRttMs,
        sampleCount: accepted.length,
        passCount: this.state.passCount + 1,
        anchorPerfMs: perfNow,
        anchorEpochMs,
        source: 'http-date',
        lastCalibratedAt: new Date(anchorEpochMs).toISOString(),
        error: null,
        samples: accepted,
      };
    } else {
      const perfNow = performance.now();
      this.state = {
        ...this.state,
        calibrating: false,
        source: this.state.calibrated ? this.state.source : 'device-clock',
        error: lastError ?? 'No HTTP Date header available',
      };
      if (!this.state.calibrated) {
        this.state.anchorPerfMs = perfNow;
        this.state.anchorEpochMs = Date.now();
      }
    }

    this.inflight = false;
    this.emit();
    return this.state;
  }

  private async takeSample(index: number): Promise<ClockSample | null> {
    const sep = this.options.endpoint.includes('?') ? '&' : '?';
    const url = `${this.options.endpoint}${sep}_clock=${Date.now()}-${index}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;

    const attempt = async (method: 'HEAD' | 'GET'): Promise<Response> =>
      fetch(url, {
        method,
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      });

    const t0Perf = performance.now();
    const t0Epoch = Date.now();
    let res: Response;
    try {
      res = await attempt('HEAD');
      if (!res.headers.get('Date')) {
        res = await attempt('GET');
      }
    } catch {
      res = await attempt('GET');
    }
    const t1Perf = performance.now();
    const t1Epoch = Date.now();

    const dateHeader = res.headers.get('Date');
    if (!dateHeader) return null;

    const serverDateFloorMs = Date.parse(dateHeader);
    if (!Number.isFinite(serverDateFloorMs)) return null;

    const rttMs = Math.max(0, t1Perf - t0Perf);
    const clientMidMs = (t0Epoch + t1Epoch) / 2;

    // HTTP Date headers have 1-second resolution (truncated down to whole seconds).
    // Adding +500ms centers the expected quantization error around 0ms across spaced samples.
    const estimatedServerAtMidMs = serverDateFloorMs + 500 + rttMs / 2;
    const offsetMs = estimatedServerAtMidMs - clientMidMs;

    return {
      offsetMs,
      rttMs,
      serverDateMs: serverDateFloorMs,
      clientMidMs,
    };
  }

  private emit(): void {
    this.options.onUpdate?.(this.state);
  }
}
