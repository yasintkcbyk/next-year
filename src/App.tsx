import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, Clock3, Sparkles } from 'lucide-react';
import { experienceConfig, type Locale } from './config/experienceConfig';
import { useGlobalTimeline } from './hooks/useGlobalTimeline';
import { AudioEngine } from './lib/audioEngine';
import { PrestartScene } from './components/PrestartScene';
import { FireworksScene } from './components/FireworksScene';
import { EggScene } from './components/EggScene';
import { MemoriesScene } from './components/MemoriesScene';
import { FinaleScene } from './components/FinaleScene';
import { SyncDrawer } from './components/SyncDrawer';

declare global {
  interface Window {
    __NEW_YEAR_SYNC__?: {
      getState: () => {
        startIso: string;
        elapsedMs: number;
        elapsedSec: number;
        scene: string;
        sceneElapsedSec: number;
        expectedVideoTimeSec: number;
        videoDurationSec: number;
        offsetMs: number;
        calibrated: boolean;
        source: string;
      };
    };
  }
}

export function App() {
  const [locale, setLocale] = useState<Locale>(experienceConfig.defaultLocale);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const [syncDrawerOpen, setSyncDrawerOpen] = useState(false);
  const [finalMessageOpen, setFinalMessageOpen] = useState(false);
  const audioRef = useRef<AudioEngine | null>(null);

  const {
    startIso,
    isStartOverride,
    snapshot,
    calibration,
    getNowMs,
    getElapsedMs,
    recalibrate,
  } = useGlobalTimeline(null);
  const displayScene = finalMessageOpen ? 'finale' : snapshot.scene;

  // Initialize AudioEngine once
  useEffect(() => {
    const engine = new AudioEngine();
    audioRef.current = engine;
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
  }, []);

  // Keep ambient soundtrack aligned with current scene
  useEffect(() => {
    audioRef.current?.syncScene(displayScene, displayScene === 'finale' || snapshot.finaleLetterStage);
  }, [displayScene, snapshot.finaleLetterStage]);

  // Expose read-only telemetry hook for automated two-session sync verification
  useEffect(() => {
    window.__NEW_YEAR_SYNC__ = {
      getState: () => {
        const elapsedMs = getElapsedMs();
        return {
          startIso,
          elapsedMs,
          elapsedSec: elapsedMs / 1000,
          scene: displayScene,
          sceneElapsedSec: displayScene === snapshot.scene ? snapshot.sceneElapsedSec : 0,
          expectedVideoTimeSec: snapshot.expectedVideoTimeSec,
          videoDurationSec: snapshot.videoDurationSec,
          offsetMs: calibration.offsetMs,
          calibrated: calibration.calibrated,
          source: calibration.source,
        };
      },
    };
    return () => {
      delete window.__NEW_YEAR_SYNC__;
    };
  }, [startIso, getElapsedMs, snapshot, calibration, displayScene]);

  const handleUnlockAudio = useCallback(async () => {
    if (!audioRef.current) return;
    await audioRef.current.unlock();
    setAudioUnlocked(true);
    audioRef.current.syncScene(snapshot.scene, snapshot.finaleLetterStage);
  }, [snapshot.scene, snapshot.finaleLetterStage]);

  const handleToggleMute = useCallback(() => {
    if (!audioRef.current) return;
    if (!audioUnlocked) {
      void handleUnlockAudio();
      return;
    }
    const nextMuted = audioRef.current.toggleMute();
    setMuted(nextMuted);
  }, [audioUnlocked, handleUnlockAudio]);

  const handleEggTapSound = useCallback((stage: 1 | 2 | 3) => {
    audioRef.current?.playEggTapSfx(stage);
  }, []);

  const handleCardFlipSound = useCallback(() => {
    audioRef.current?.playCardFlipSfx();
  }, []);

  const handleCountdownTickSound = useCallback((secondsLeft: number) => {
    audioRef.current?.playCountdownTickSfx(secondsLeft);
  }, []);

  // Deterministic twinkling background stardust positions
  const ambientStars = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${(i * 37 + 11) % 98}%`,
      top: `${(i * 53 + 7) % 96}%`,
      dur: `${4 + (i % 5) * 1.1}s`,
      delay: `${(i % 7) * 0.6}s`,
      size: i % 4 === 0 ? 2.5 : 1.5,
    }));
  }, []);

  const snowflakes = useMemo(() => {
    return Array.from({ length: 42 }, (_, i) => ({
      id: i,
      left: `${(i * 43 + 17) % 100}%`,
      size: `${1.5 + (i % 5) * 0.65}px`,
      duration: `${15 + (i % 8) * 1.7}s`,
      delay: `${-((i * 7) % 24)}s`,
      drift: `${((i * 17) % 61) - 30}px`,
      endDrift: `${((i * 29) % 51) - 25}px`,
      restTop: `${(i * 31 + 9) % 92}%`,
      opacity: 0.2 + (i % 5) * 0.07,
    }));
  }, []);

  const msRemaining = Math.max(0, -snapshot.elapsedMs);
  const isFinalTenSeconds = snapshot.scene === 'prestart' && msRemaining > 0 && msRemaining <= 10_000;
  const nowMs = getNowMs();
  const totalShowSec = Math.max(1, snapshot.boundaries.finaleStart);
  const globalProgressPct =
    snapshot.scene === 'prestart'
      ? 0
      : snapshot.scene === 'finale'
      ? 100
      : Math.min(100, Math.max(0, (snapshot.elapsedSec / totalShowSec) * 100));

  const { ui } = experienceConfig;

  return (
    <main
      className="experience-root"
      data-scene={displayScene}
      data-elapsed-sec={snapshot.elapsedSec.toFixed(2)}
    >
      <div className="cinema-grain" aria-hidden="true" />

      <div className="snowfall-layer" aria-hidden="true">
        {snowflakes.map((flake) => (
          <span
            key={flake.id}
            className="snowflake"
            style={{
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              // @ts-expect-error custom CSS variables
              '--snow-duration': flake.duration,
              '--snow-delay': flake.delay,
              '--snow-drift': flake.drift,
              '--snow-end-drift': flake.endDrift,
              '--snow-rest-top': flake.restTop,
            }}
          />
        ))}
      </div>

      {/* Subtle ambient starfield */}
      {displayScene !== 'fireworks' && displayScene !== 'video' && !isFinalTenSeconds && (
        <div className="ambient-stars" aria-hidden="true">
          {ambientStars.map((st) => (
            <span
              key={st.id}
              className="ambient-star"
              style={{
                left: st.left,
                top: st.top,
                width: st.size,
                height: st.size,
                // @ts-expect-error custom CSS variables
                '--dur': st.dur,
                '--delay': st.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Minimal Floating Top Chrome (fades away completely for final 10s countdown) */}
      <nav
        className={`hud-bar ${isFinalTenSeconds ? 'hud-bar--hidden' : ''}`}
        aria-label="Experience controls"
        aria-hidden={isFinalTenSeconds}
      >
        <div className="hud-group">
          <span className="hud-scene-label" data-testid="active-scene-label">
            {ui.sceneNames[displayScene][locale]}
          </span>
        </div>

        <div className="hud-group">
          <div className="locale-switch" role="group" aria-label="Language">
            {(['kk', 'tr', 'en'] as Locale[]).map((code) => (
              <button
                key={code}
                type="button"
                className={`locale-btn ${locale === code ? 'locale-btn--active' : ''}`}
                onClick={() => setLocale(code)}
              >
                {code === 'kk' ? 'ҚАЗ' : code === 'tr' ? 'TR' : 'EN'}
              </button>
            ))}
          </div>

          <button
            id="sync-drawer-toggle"
            type="button"
            className="hud-btn"
            onClick={() => setSyncDrawerOpen(true)}
            aria-label={ui.syncLabel[locale]}
          >
            <span
              className={`sync-dot ${calibration.calibrated ? '' : 'sync-dot--fallback'}`}
              aria-hidden="true"
            />
            <Clock3 size={14} />
          </button>

          <button
            id="audio-mute-toggle"
            type="button"
            className="hud-btn hud-btn--icon"
            onClick={handleToggleMute}
            aria-label={muted || !audioUnlocked ? ui.audioUnmute[locale] : ui.audioMute[locale]}
          >
            {muted || !audioUnlocked ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </nav>

      {/* Active Synchronized Scene */}
      <AnimatePresence mode="wait">
        {displayScene === 'prestart' && (
          <motion.div
            key="prestart"
            className="scene-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65 }}
          >
            <PrestartScene
              locale={locale}
              nowMs={nowMs}
              msRemaining={msRemaining}
              isFinalTenSeconds={isFinalTenSeconds}
              onTickSound={handleCountdownTickSound}
            />
          </motion.div>
        )}

        {displayScene === 'fireworks' && (
          <motion.div
            key="fireworks"
            className="scene-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0 }}
          >
            <FireworksScene
              locale={locale}
              getElapsedMs={getElapsedMs}
              sceneStartSec={snapshot.boundaries.fireworksStart}
              sceneDurationSec={experienceConfig.durations.fireworksSec}
            />
          </motion.div>
        )}

        {displayScene === 'egg' && (
          <motion.div
            key="egg"
            className="scene-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
          >
            <EggScene
              locale={locale}
              eggShouldAutoBreak={snapshot.eggShouldAutoBreak}
              eggRemainingSec={snapshot.eggRemainingSec}
              onTapSound={handleEggTapSound}
            />
          </motion.div>
        )}

        {displayScene === 'memories' && (
          <motion.div
            key="memories"
            className="scene-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9 }}
          >
            <MemoriesScene
              locale={locale}
              autoRevealActive={snapshot.memoriesAutoRevealActive}
              autoRevealProgress={snapshot.memoriesAutoRevealProgress}
              remainingSec={snapshot.memoriesRemainingSec}
              onCardFlipSound={handleCardFlipSound}
              onShowFinalMessage={() => setFinalMessageOpen(true)}
            />
          </motion.div>
        )}

        {displayScene === 'finale' && (
          <motion.div
            key="finale"
            className="scene-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.0 }}
          >
            <FinaleScene locale={locale} autoLetterStage={finalMessageOpen} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Initial Explicit User Gesture Overlay (required for mobile audio/video autoplay) */}
      <AnimatePresence>
        {!audioUnlocked && (
          <motion.div
            id="audio-entry-gate"
            className="gate-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="gate-content">
              <span className="gate-eyebrow">
                <Sparkles size={12} style={{ marginRight: 7, verticalAlign: '-1px' }} />
                2026 → 2027
              </span>
              <h1 className="gate-title">{ui.experienceTitle[locale]}</h1>
              <p className="gate-subtitle">
                {snapshot.scene === 'prestart'
                  ? ui.experienceSubtitle[locale]
                  : ui.lateJoinNotice[locale]}
              </p>
              <div className="gate-divider" />
              <button
                id="enter-experience-btn"
                type="button"
                className="btn-primary"
                onClick={() => void handleUnlockAudio()}
              >
                <Volume2 size={16} />
                {ui.enterExperience[locale]}
              </button>
              <p className="gate-hint">{ui.soundOnHint[locale]}</p>
              <div className="gate-locale-row">
                <div className="locale-switch" role="group" aria-label="Choose language">
                  {(['kk', 'tr', 'en'] as Locale[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      className={`locale-btn ${locale === code ? 'locale-btn--active' : ''}`}
                      onClick={() => setLocale(code)}
                    >
                      {code === 'kk' ? 'ҚАЗ' : code === 'tr' ? 'TR' : 'EN'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Diagnostic Calibration Drawer */}
      <SyncDrawer
        open={syncDrawerOpen}
        onClose={() => setSyncDrawerOpen(false)}
        locale={locale}
        startIso={startIso}
        isStartOverride={isStartOverride}
        calibration={calibration}
        snapshot={snapshot}
        onRecalibrate={recalibrate}
      />

      {/* Discreet global timeline hairline */}
      {!isFinalTenSeconds && (
        <div className="timeline-hairline" aria-hidden="true">
          <div className="timeline-hairline-fill" style={{ width: `${globalProgressPct}%` }} />
        </div>
      )}
    </main>
  );
}

export default App;
