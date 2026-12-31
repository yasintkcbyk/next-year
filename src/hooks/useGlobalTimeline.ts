import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { experienceConfig, resolveStartAtUtcMs } from '../config/experienceConfig';
import { ClockCalibrator, type ClockCalibrationState } from '../lib/clockSync';
import { computeTimelineSnapshot, type TimelineSnapshot } from '../lib/timeline';

export interface UseGlobalTimelineResult {
  startIso: string;
  startMs: number;
  isStartOverride: boolean;
  snapshot: TimelineSnapshot;
  calibration: ClockCalibrationState;
  getNowMs: () => number;
  getElapsedMs: () => number;
  recalibrate: () => Promise<void>;
}

/**
 * Provides a live, calibrated global timeline synchronized to the shared
 * UTC start timestamp (`START_AT_UTC`). All scenes derive their state from
 * the returned `snapshot` and high-precision `getElapsedMs()`.
 */
export function useGlobalTimeline(actualVideoDurationSec: number | null): UseGlobalTimelineResult {
  const startInfo = useMemo(() => resolveStartAtUtcMs(), []);
  const calibratorRef = useRef<ClockCalibrator | null>(null);
  const videoDurationRef = useRef<number | null>(actualVideoDurationSec);

  useEffect(() => {
    videoDurationRef.current = actualVideoDurationSec;
  }, [actualVideoDurationSec]);

  const [calibration, setCalibration] = useState<ClockCalibrationState>(() => {
    const nowEpoch = Date.now();
    return {
      calibrated: false,
      calibrating: true,
      offsetMs: 0,
      medianRttMs: 0,
      sampleCount: 0,
      passCount: 0,
      anchorPerfMs: performance.now(),
      anchorEpochMs: nowEpoch,
      source: 'device-clock',
      lastCalibratedAt: null,
      error: null,
      samples: [],
    };
  });

  const [snapshot, setSnapshot] = useState<TimelineSnapshot>(() =>
    computeTimelineSnapshot(Date.now() - startInfo.startMs, actualVideoDurationSec)
  );

  useEffect(() => {
    const calibrator = new ClockCalibrator({
      endpoint: experienceConfig.sync.endpoint,
      samples: experienceConfig.sync.samples,
      sampleDelayMs: experienceConfig.sync.sampleDelayMs,
      recalibrateIntervalMs: experienceConfig.sync.recalibrateIntervalMs,
      onUpdate: (nextState) => {
        setCalibration(nextState);
        const nowMs = calibrator.now();
        setSnapshot(computeTimelineSnapshot(nowMs - startInfo.startMs, videoDurationRef.current));
      },
    });

    calibratorRef.current = calibrator;
    calibrator.start();

    // Update UI state at ~10 Hz (while canvas/video animations read getElapsedMs() at 60 fps)
    const tickId = window.setInterval(() => {
      const nowMs = calibrator.now();
      setSnapshot(computeTimelineSnapshot(nowMs - startInfo.startMs, videoDurationRef.current));
    }, 100);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const nowMs = calibrator.now();
        setSnapshot(computeTimelineSnapshot(nowMs - startInfo.startMs, videoDurationRef.current));
        void calibrator.calibrate();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(tickId);
      document.removeEventListener('visibilitychange', handleVisibility);
      calibrator.dispose();
      calibratorRef.current = null;
    };
  }, [startInfo.startMs]);

  const getNowMs = useCallback(() => {
    return calibratorRef.current ? calibratorRef.current.now() : Date.now();
  }, []);

  const getElapsedMs = useCallback(() => {
    return getNowMs() - startInfo.startMs;
  }, [getNowMs, startInfo.startMs]);

  const recalibrate = useCallback(async () => {
    if (calibratorRef.current) {
      await calibratorRef.current.calibrate();
    }
  }, []);

  return {
    startIso: startInfo.iso,
    startMs: startInfo.startMs,
    isStartOverride: startInfo.isOverride,
    snapshot,
    calibration,
    getNowMs,
    getElapsedMs,
    recalibrate,
  };
}
