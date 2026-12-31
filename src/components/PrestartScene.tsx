import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { experienceConfig, type Locale } from '../config/experienceConfig';
import { formatCountdownParts } from '../lib/timeline';

interface PrestartSceneProps {
  locale: Locale;
  nowMs: number;
  msRemaining: number;
  isFinalTenSeconds: boolean;
  onTickSound: (secondsLeft: number) => void;
}

const LOCALE_INTL: Record<Locale, string> = {
  kk: 'kk-KZ',
  tr: 'tr-TR',
  en: 'en-US',
};

export function PrestartScene({
  locale,
  nowMs,
  msRemaining,
  isFinalTenSeconds,
  onTickSound,
}: PrestartSceneProps) {
  const { ui } = experienceConfig;
  const countdown = formatCountdownParts(msRemaining);
  const secondsLeft = Math.max(1, Math.min(10, Math.ceil(msRemaining / 1000)));
  const lastPlayedSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isFinalTenSeconds) {
      lastPlayedSecRef.current = null;
      return;
    }
    if (lastPlayedSecRef.current !== secondsLeft) {
      lastPlayedSecRef.current = secondsLeft;
      onTickSound(secondsLeft);
    }
  }, [isFinalTenSeconds, secondsLeft, onTickSound]);

  const intlTag = LOCALE_INTL[locale];
  const nowDate = new Date(nowMs);

  let dateFormatted: string;
  let timeFormatted: string;
  try {
    dateFormatted = new Intl.DateTimeFormat(intlTag, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(nowDate);
    timeFormatted = new Intl.DateTimeFormat(intlTag, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(nowDate);
  } catch {
    dateFormatted = nowDate.toDateString();
    timeFormatted = nowDate.toTimeString().slice(0, 8);
  }

  return (
    <section
      id="scene-prestart"
      className={`scene-layer prestart-scene ${isFinalTenSeconds ? 'prestart-scene--final10' : ''}`}
      data-final-ten={isFinalTenSeconds ? 'true' : 'false'}
      aria-label={ui.sceneNames.prestart[locale]}
    >
      <AnimatePresence mode="wait">
        {!isFinalTenSeconds ? (
          <motion.div
            key="waiting-clock"
            className="prestart-content"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Live Synchronized Real-Time Date & Clock */}
            <div className="live-clock-block" data-testid="live-clock-block">
              <span className="live-clock-date">{dateFormatted}</span>
              <span className="live-clock-time">{timeFormatted}</span>
            </div>

            <div className="gate-divider" />

            <span className="gate-eyebrow">2026 → 2027</span>
            <h1 className="gate-title">{ui.experienceTitle[locale]}</h1>
            <p className="gate-subtitle">{ui.countdownLabel[locale]}</p>

            <div className="countdown-row" aria-live="polite">
              {Number(countdown.days) > 0 && (
                <>
                  <div className="countdown-unit">
                    <span className="countdown-value">{countdown.days}</span>
                    <span className="countdown-caption">d</span>
                  </div>
                  <span className="countdown-sep">:</span>
                </>
              )}
              <div className="countdown-unit">
                <span className="countdown-value">{countdown.hours}</span>
                <span className="countdown-caption">h</span>
              </div>
              <span className="countdown-sep">:</span>
              <div className="countdown-unit">
                <span className="countdown-value">{countdown.minutes}</span>
                <span className="countdown-caption">m</span>
              </div>
              <span className="countdown-sep">:</span>
              <div className="countdown-unit">
                <span className="countdown-value">{countdown.seconds}</span>
                <span className="countdown-caption">s</span>
              </div>
            </div>

            <p className="gate-hint">{ui.waitingNote[locale]}</p>
          </motion.div>
        ) : (
          <motion.div
            key="final-ten-fullscreen"
            className="final10-stage"
            data-testid="final-ten-countdown"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.12 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            aria-live="assertive"
            aria-atomic="true"
          >
            {/* Ambient radial golden glow intensifying on the final 3 seconds */}
            <motion.div
              key={`glow-${secondsLeft}`}
              className="final10-glow"
              initial={{ opacity: 0.85, scale: 0.72 }}
              animate={{ opacity: 0.25, scale: secondsLeft <= 3 ? 1.55 : 1.28 }}
              transition={{ duration: 0.92, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
            />

            {/* Expanding concentric pulse ring synchronized to each second */}
            <motion.div
              key={`ring-${secondsLeft}`}
              className="final10-ring"
              initial={{ opacity: 0.75, scale: 0.45 }}
              animate={{ opacity: 0, scale: 2.15 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
              aria-hidden="true"
            />

            <AnimatePresence mode="popLayout">
              <motion.span
                key={secondsLeft}
                className={`final10-digit ${secondsLeft <= 3 ? 'final10-digit--peak' : ''}`}
                data-testid="final-ten-digit"
                initial={{ opacity: 0, scale: 1.32, y: 12, filter: 'blur(10px)' }}
                animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 0.82, y: -14, filter: 'blur(8px)' }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
              >
                {secondsLeft}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
