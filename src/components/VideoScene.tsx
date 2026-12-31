import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Play, RefreshCw, Sparkles } from 'lucide-react';
import { experienceConfig, type Locale } from '../config/experienceConfig';
import { formatDurationCompact } from '../lib/timeline';

interface VideoSceneProps {
  locale: Locale;
  expectedVideoTimeSec: number;
  videoDurationSec: number;
  audioUnlocked: boolean;
  muted: boolean;
  onUnlockAudio: () => Promise<void>;
  onVideoDurationDetected: (durationSec: number) => void;
  onForceFallbackComplete?: () => void;
  getElapsedMs: () => number;
  videoStartSec: number;
}

export function VideoScene({
  locale,
  expectedVideoTimeSec,
  videoDurationSec,
  audioUnlocked,
  muted,
  onUnlockAudio,
  onVideoDurationDetected,
  onForceFallbackComplete,
  getElapsedMs,
  videoStartSec,
}: VideoSceneProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'fallback'>('loading');
  const [needsGesture, setNeedsGesture] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [driftMs, setDriftMs] = useState(0);
  const lastSeekAtRef = useRef(0);

  const attemptPlayAndSync = useCallback(
    async (forceSeek = false) => {
      const video = videoRef.current;
      if (!video) return;

      const target = Math.max(0, Math.min(video.duration || videoDurationSec, getElapsedMs() / 1000 - videoStartSec));
      const diff = video.currentTime - target;
      setDriftMs(Math.round(diff * 1000));

      const now = performance.now();
      const shouldHardSeek =
        forceSeek ||
        (Math.abs(diff) > experienceConfig.sync.videoHardSeekThresholdSec &&
          now - lastSeekAtRef.current > 1800);

      if (shouldHardSeek && Number.isFinite(target)) {
        try {
          video.currentTime = target;
          lastSeekAtRef.current = now;
        } catch {
          // Video may not be seekable yet
        }
      }

      if (video.paused && target < (video.duration || videoDurationSec) - 0.25) {
        video.muted = muted;
        try {
          await video.play();
          setNeedsGesture(false);
        } catch {
          // Autoplay blocked on unmuted playback: retry muted or ask user gesture
          if (!muted) {
            try {
              video.muted = true;
              await video.play();
              setNeedsGesture(true);
            } catch {
              setNeedsGesture(true);
            }
          } else {
            setNeedsGesture(true);
          }
        }
      }
    },
    [getElapsedMs, videoStartSec, videoDurationSec, muted]
  );

  // Sync mute state cleanly
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!needsGesture) {
      video.muted = muted;
    }
  }, [muted, needsGesture]);

  // Continuous lightweight drift correction loop (rate nudges instead of jarring restarts)
  useEffect(() => {
    if (status !== 'ready') return;

    const timer = window.setInterval(() => {
      const video = videoRef.current;
      if (!video || video.readyState < 1) return;

      const dur = Number.isFinite(video.duration) && video.duration > 1 ? video.duration : videoDurationSec;
      const expected = Math.max(0, Math.min(dur, getElapsedMs() / 1000 - videoStartSec));
      const diff = video.currentTime - expected; // positive = video ahead, negative = video behind
      setDriftMs(Math.round(diff * 1000));

      const absDiff = Math.abs(diff);
      const { videoSoftDriftThresholdSec, videoHardSeekThresholdSec, videoMaxRateAdjustment } =
        experienceConfig.sync;

      if (absDiff > videoHardSeekThresholdSec) {
        const now = performance.now();
        if (now - lastSeekAtRef.current > 2000) {
          try {
            video.currentTime = expected;
            video.playbackRate = 1.0;
            lastSeekAtRef.current = now;
          } catch {
            // Ignore seek failure
          }
        }
      } else if (absDiff > videoSoftDriftThresholdSec) {
        // Gentle proportional rate nudge to converge smoothly without pausing or jumping
        const adjustment = Math.max(
          -videoMaxRateAdjustment,
          Math.min(videoMaxRateAdjustment, -diff * 0.08)
        );
        video.playbackRate = Math.max(0.95, Math.min(1.05, 1 + adjustment));
      } else {
        if (Math.abs(video.playbackRate - 1) > 0.001) {
          video.playbackRate = 1.0;
        }
      }

      if (video.paused && expected < dur - 0.3 && !needsGesture) {
        void attemptPlayAndSync(false);
      }
    }, 350);

    return () => window.clearInterval(timer);
  }, [status, videoDurationSec, getElapsedMs, videoStartSec, needsGesture, attemptPlayAndSync]);

  // If user unlocks audio while on this scene, immediately unmute & align playback
  useEffect(() => {
    if (audioUnlocked && status === 'ready') {
      const video = videoRef.current;
      if (video) {
        video.muted = muted;
        setNeedsGesture(false);
        void attemptPlayAndSync(false);
      }
    }
  }, [audioUnlocked, status, muted, attemptPlayAndSync]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    if (Number.isFinite(video.duration) && video.duration > 1) {
      onVideoDurationDetected(video.duration);
    }
    setStatus('ready');
    void attemptPlayAndSync(true);
  };

  const handleCanPlay = () => {
    if (status === 'loading') {
      setStatus('ready');
    }
    void attemptPlayAndSync(false);
  };

  const handleError = () => {
    setStatus('error');
  };

  const handleRetry = () => {
    setStatus('loading');
    setRetryCount((c) => c + 1);
  };

  const handleManualPlay = async () => {
    await onUnlockAudio();
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    setNeedsGesture(false);
    await attemptPlayAndSync(true);
  };

  return (
    <section
      id="scene-video"
      className="scene-layer video-scene"
      aria-label={experienceConfig.ui.sceneNames.video[locale]}
    >
      <div className="video-player-frame">
        {status !== 'fallback' && (
          <video
            key={`story-video-${retryCount}`}
            ref={videoRef}
            id="synced-story-video"
            className="cinema-video"
            src={experienceConfig.media.video}
            playsInline
            preload="auto"
            disableRemotePlayback
            data-drift-ms={driftMs}
            data-expected-sec={expectedVideoTimeSec.toFixed(3)}
            onLoadedMetadata={handleLoadedMetadata}
            onCanPlay={handleCanPlay}
            onError={handleError}
          />
        )}

        {/* Loading State */}
        {status === 'loading' && (
          <div className="video-overlay-state">
            <Sparkles size={28} color="#e6cb99" />
            <h1 className="video-fallback-title">{experienceConfig.ui.videoTitle[locale]}</h1>
            <p className="video-fallback-body">{experienceConfig.ui.videoLoading[locale]}</p>
          </div>
        )}

        {/* Error / Retry / Controlled Fallback */}
        {status === 'error' && (
          <div className="video-overlay-state" data-testid="video-error-fallback">
            <h1 className="video-fallback-title">{experienceConfig.ui.videoErrorTitle[locale]}</h1>
            <p className="video-fallback-body">{experienceConfig.ui.videoErrorBody[locale]}</p>
            <div className="video-actions">
              <button type="button" className="btn-primary" onClick={handleRetry}>
                <RefreshCw size={15} />
                {experienceConfig.ui.videoRetry[locale]}
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setStatus('fallback');
                  onForceFallbackComplete?.();
                }}
              >
                {experienceConfig.ui.videoContinueFallback[locale]}
              </button>
            </div>
          </div>
        )}

        {/* Graceful Fallback Tribute when video is unavailable */}
        {status === 'fallback' && (
          <div className="video-overlay-state">
            <motion.img
              src={experienceConfig.memories[Math.min(11, Math.floor(expectedVideoTimeSec / 3))].image}
              alt={experienceConfig.ui.videoTitle[locale]}
              style={{
                width: 'min(300px, 68vw)',
                aspectRatio: '3 / 4',
                objectFit: 'cover',
                borderRadius: 16,
                border: '1px solid rgba(212, 175, 115, 0.38)',
                boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
              }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
            />
            <p className="video-fallback-body">
              {experienceConfig.memories[Math.min(11, Math.floor(expectedVideoTimeSec / 3))].caption[locale]}
            </p>
            <p className="egg-meta">
              {formatDurationCompact(expectedVideoTimeSec)} / {formatDurationCompact(videoDurationSec)}
            </p>
          </div>
        )}

        {/* Mobile Autoplay Recovery Prompt */}
        {status === 'ready' && needsGesture && (
          <div className="video-overlay-state" style={{ background: 'rgba(8,6,5,0.68)' }}>
            <button type="button" className="btn-primary" onClick={handleManualPlay}>
              <Play size={16} />
              {experienceConfig.ui.videoPlayPrompt[locale]}
            </button>
          </div>
        )}

        {/* Minimal synced progress pill */}
        <div className="video-caption-bar" aria-hidden="true">
          <span>{experienceConfig.ui.videoTitle[locale]}</span>
          <span>·</span>
          <span>
            {formatDurationCompact(expectedVideoTimeSec)} / {formatDurationCompact(videoDurationSec)}
          </span>
        </div>
      </div>
    </section>
  );
}
