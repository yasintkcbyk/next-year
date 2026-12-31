import { experienceConfig, type SceneId } from '../config/experienceConfig';

export interface TimelineSnapshot {
  /** Global calibrated elapsed time in milliseconds relative to START_AT_UTC. */
  elapsedMs: number;
  /** Global calibrated elapsed time in seconds relative to START_AT_UTC. */
  elapsedSec: number;
  /** Active predetermined scene. */
  scene: SceneId;
  /** Seconds elapsed inside the active scene (0 for prestart). */
  sceneElapsedSec: number;
  /** Duration of the active scene in seconds (Infinity for finale). */
  sceneDurationSec: number;
  /** Normalized progress [0, 1] inside the active scene. */
  sceneProgress: number;
  /** Absolute global boundaries in seconds from START_AT_UTC. */
  boundaries: {
    fireworksStart: number;
    eggStart: number;
    memoriesStart: number;
    videoStart: number;
    finaleStart: number;
  };
  /** True when elapsed time is before START_AT_UTC. */
  isPrestart: boolean;
  /** True when the 15s egg window has ended or is in its final auto-break moment. */
  eggShouldAutoBreak: boolean;
  /** Number of seconds left in the egg scene. */
  eggRemainingSec: number;
  /** True during the closing wave of the 180s memory phase so untouched cards auto-reveal. */
  memoriesAutoRevealActive: boolean;
  /** Normalized auto-reveal wave progress [0, 1] across remaining cards. */
  memoriesAutoRevealProgress: number;
  /** Number of seconds remaining in the memory phase. */
  memoriesRemainingSec: number;
  /** Expected playback timestamp inside the personal video (clamped to [0, videoDurationSec]). */
  expectedVideoTimeSec: number;
  /** Effective video duration used to determine the finale transition. */
  videoDurationSec: number;
  /** Inside the finale, whether the letter stage should already be unlocked/visible automatically. */
  finaleLetterStage: boolean;
  /** Seconds elapsed inside the finale scene. */
  finaleElapsedSec: number;
}

export function computeTimelineSnapshot(
  elapsedMs: number,
  actualVideoDurationSec: number | null
): TimelineSnapshot {
  const { durations, memoryAutoRevealLeadSec } = experienceConfig;

  const videoDurationSec =
    actualVideoDurationSec && Number.isFinite(actualVideoDurationSec) && actualVideoDurationSec > 1
      ? actualVideoDurationSec
      : durations.videoFallbackSec;

  const fireworksStart = 0;
  const eggStart = durations.fireworksSec; // 30s
  const memoriesStart = eggStart + durations.eggSec; // 45s
  const videoStart = memoriesStart + durations.memoriesSec; // 225s
  const finaleStart = videoStart + videoDurationSec;

  const elapsedSec = elapsedMs / 1000;

  let scene: SceneId;
  let sceneElapsedSec = 0;
  let sceneDurationSec = durations.fireworksSec;

  if (elapsedSec < fireworksStart) {
    scene = 'prestart';
    sceneElapsedSec = 0;
    sceneDurationSec = Math.max(0.001, Math.abs(elapsedSec));
  } else if (elapsedSec < eggStart) {
    scene = 'fireworks';
    sceneElapsedSec = elapsedSec - fireworksStart;
    sceneDurationSec = durations.fireworksSec;
  } else if (elapsedSec < memoriesStart) {
    scene = 'egg';
    sceneElapsedSec = elapsedSec - eggStart;
    sceneDurationSec = durations.eggSec;
  } else if (elapsedSec < videoStart) {
    scene = 'memories';
    sceneElapsedSec = elapsedSec - memoriesStart;
    sceneDurationSec = durations.memoriesSec;
  } else if (elapsedSec < finaleStart) {
    scene = 'video';
    sceneElapsedSec = elapsedSec - videoStart;
    sceneDurationSec = videoDurationSec;
  } else {
    scene = 'finale';
    sceneElapsedSec = elapsedSec - finaleStart;
    sceneDurationSec = Number.POSITIVE_INFINITY;
  }

  const sceneProgress =
    scene === 'prestart'
      ? 0
      : Number.isFinite(sceneDurationSec) && sceneDurationSec > 0
      ? Math.min(1, Math.max(0, sceneElapsedSec / sceneDurationSec))
      : 1;

  const eggRemainingSec = Math.max(0, memoriesStart - elapsedSec);
  const eggShouldAutoBreak = elapsedSec >= memoriesStart - 1.15;

  const memoriesRemainingSec = Math.max(0, videoStart - elapsedSec);
  const autoRevealStartSec = videoStart - memoryAutoRevealLeadSec;
  const memoriesAutoRevealActive = elapsedSec >= autoRevealStartSec;
  const memoriesAutoRevealProgress =
    elapsedSec >= videoStart
      ? 1
      : elapsedSec < autoRevealStartSec
      ? 0
      : Math.min(1, (elapsedSec - autoRevealStartSec) / Math.max(0.1, memoryAutoRevealLeadSec));

  const expectedVideoTimeSec = Math.min(
    videoDurationSec,
    Math.max(0, elapsedSec - videoStart)
  );

  const finaleElapsedSec = Math.max(0, elapsedSec - finaleStart);
  const finaleLetterStage = finaleElapsedSec >= durations.characterIntroSec;

  return {
    elapsedMs,
    elapsedSec,
    scene,
    sceneElapsedSec,
    sceneDurationSec,
    sceneProgress,
    boundaries: {
      fireworksStart,
      eggStart,
      memoriesStart,
      videoStart,
      finaleStart,
    },
    isPrestart: elapsedSec < 0,
    eggShouldAutoBreak,
    eggRemainingSec,
    memoriesAutoRevealActive,
    memoriesAutoRevealProgress,
    memoriesRemainingSec,
    expectedVideoTimeSec,
    videoDurationSec,
    finaleLetterStage,
    finaleElapsedSec,
  };
}

export function formatDurationCompact(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCountdownParts(msRemaining: number): {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
} {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
  };
}
