import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { experienceConfig, type Locale } from '../config/experienceConfig';
import { formatDurationCompact } from '../lib/timeline';

interface EggSceneProps {
  locale: Locale;
  eggShouldAutoBreak: boolean;
  eggRemainingSec: number;
  onTapSound: (stage: 1 | 2 | 3) => void;
}

const SHARD_ANGLES = [0, 32, 65, 98, 130, 165, 200, 232, 265, 298, 330];

export function EggScene({
  locale,
  eggShouldAutoBreak,
  eggRemainingSec,
  onTapSound,
}: EggSceneProps) {
  // Independent local tap state — never synchronized across devices.
  const [tapCount, setTapCount] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const [autoBroken, setAutoBroken] = useState(false);

  useEffect(() => {
    if (eggShouldAutoBreak && tapCount < 3) {
      setTapCount(3);
      setAutoBroken(true);
    }
  }, [eggShouldAutoBreak, tapCount]);

  const effectiveStage = Math.min(3, tapCount);
  const isBroken = effectiveStage >= 3;
  const remainingTaps = Math.max(0, 3 - effectiveStage);

  const handleEggTap = () => {
    if (effectiveStage >= 3) return;
    const next = (effectiveStage + 1) as 1 | 2 | 3;
    setTapCount(next);
    setShakeKey((k) => k + 1);
    onTapSound(next);
  };

  return (
    <section
      id="scene-egg"
      className="scene-layer egg-scene"
      aria-label={experienceConfig.ui.sceneNames.egg[locale]}
    >
      <div className="egg-stage">
        <div
          className="egg-aura"
          style={{
            transform: `scale(${1 + effectiveStage * 0.16})`,
            opacity: isBroken ? 1 : 0.65 + effectiveStage * 0.12,
          }}
        />

        {/* Burst particles on final break */}
        <AnimatePresence>
          {isBroken && (
            <>
              {SHARD_ANGLES.map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const dist = 105 + (idx % 3) * 28;
                return (
                  <motion.span
                    key={deg}
                    className="egg-shard"
                    initial={{ x: 0, y: 0, opacity: 1, scale: 1.2 }}
                    animate={{
                      x: Math.cos(rad) * dist,
                      y: Math.sin(rad) * dist,
                      opacity: 0,
                      scale: 0.25,
                    }}
                    transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      width: idx % 2 === 0 ? 7 : 5,
                      height: idx % 2 === 0 ? 7 : 5,
                      background: idx % 3 === 0 ? '#fff6dc' : '#e6cb99',
                    }}
                  />
                );
              })}
            </>
          )}
        </AnimatePresence>

        <button
          id="interactive-egg-btn"
          type="button"
          className="egg-button"
          onClick={handleEggTap}
          disabled={isBroken}
          data-crack-stage={effectiveStage}
          data-auto-broken={autoBroken ? 'true' : 'false'}
          aria-label={experienceConfig.ui.eggPrompt[locale]}
        >
          <motion.div
            key={`egg-shake-${shakeKey}`}
            style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            initial={{ scale: 0.94, opacity: 0.9 }}
            animate={
              isBroken
                ? { scale: 1.08, opacity: 1, rotate: 0 }
                : shakeKey > 0
                ? {
                    scale: [1, 1.05, 0.97, 1.02, 1],
                    rotate: [0, -5, 5, -3, 0],
                    opacity: 1,
                  }
                : {
                    y: [0, -6, 0],
                    scale: 1,
                    opacity: 1,
                  }
            }
            transition={
              shakeKey > 0 && !isBroken
                ? { duration: 0.42, ease: 'easeOut' }
                : { duration: 3.8, repeat: isBroken ? 0 : Infinity, ease: 'easeInOut' }
            }
            whileHover={isBroken ? undefined : { scale: 1.04 }}
            whileTap={isBroken ? undefined : { scale: 0.95 }}
          >
          <svg className="egg-svg" viewBox="0 0 220 290" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="eggShell" cx="36%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#fff4dc" />
                <stop offset="32%" stopColor="#e8c992" />
                <stop offset="72%" stopColor="#b98d4f" />
                <stop offset="100%" stopColor="#4f371e" />
              </radialGradient>
              <radialGradient id="innerGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fffaf0" stopOpacity="1" />
                <stop offset="45%" stopColor="#f5c977" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#c48a69" stopOpacity="0" />
              </radialGradient>
              <clipPath id="eggClip">
                <path d="M110 18 C64 18 24 98 24 172 C24 236 62 272 110 272 C158 272 196 236 196 172 C196 98 156 18 110 18 Z" />
              </clipPath>
            </defs>

            {/* Inner glowing treasure emerging when cracked */}
            <motion.ellipse
              cx="110"
              cy="152"
              rx={isBroken ? 68 : 28 + effectiveStage * 12}
              ry={isBroken ? 88 : 34 + effectiveStage * 14}
              fill="url(#innerGlow)"
              animate={{
                opacity: isBroken ? 1 : effectiveStage * 0.25,
                scale: isBroken ? [1, 1.12, 1.04] : 1,
              }}
              transition={{ duration: 0.7 }}
            />

            {/* Main Egg Body */}
            <g clipPath="url(#eggClip)">
              {/* Bottom Shell */}
              <motion.g
                animate={isBroken ? { y: 20, rotate: 2 } : { y: 0, rotate: 0 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                style={{ originX: '110px', originY: '220px' }}
              >
                <path
                  d="M0 150 L56 138 L92 162 L134 134 L172 158 L220 142 L220 290 L0 290 Z"
                  fill="url(#eggShell)"
                />
                {/* Ornate gold band */}
                <path
                  d="M16 196 Q110 226 204 196"
                  stroke="#fff0cf"
                  strokeOpacity="0.48"
                  strokeWidth="2.5"
                  fill="none"
                />
                <path
                  d="M22 206 Q110 236 198 206"
                  stroke="#725027"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  fill="none"
                />
              </motion.g>

              {/* Top Shell */}
              <motion.g
                animate={
                  isBroken
                    ? { y: -38, x: -8, rotate: -14, opacity: 0.85 }
                    : effectiveStage === 2
                    ? { y: -4, rotate: -2 }
                    : { y: 0, rotate: 0 }
                }
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                style={{ originX: '110px', originY: '130px' }}
              >
                <path
                  d="M0 0 L220 0 L220 144 L172 160 L134 136 L92 164 L56 140 L0 152 Z"
                  fill="url(#eggShell)"
                />
                {/* Delicate upper filigree arcs */}
                <path
                  d="M36 96 Q110 66 184 96"
                  stroke="#fff0cf"
                  strokeOpacity="0.38"
                  strokeWidth="2"
                  fill="none"
                />
                <circle cx="110" cy="64" r="4.5" fill="#fff5de" fillOpacity="0.7" />
              </motion.g>

              {/* Stage 1 crack */}
              {effectiveStage >= 1 && (
                <motion.path
                  d="M92 163 L106 135 L122 146 L134 135"
                  stroke="#fff7e2"
                  strokeWidth={effectiveStage >= 2 ? 3.5 : 2.2}
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.3 }}
                />
              )}

              {/* Stage 2 extended fractures */}
              {effectiveStage >= 2 && (
                <>
                  <motion.path
                    d="M56 139 L74 152 L92 163"
                    stroke="#fff7e2"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.28 }}
                  />
                  <motion.path
                    d="M134 135 L154 148 L172 159"
                    stroke="#fff7e2"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.28 }}
                  />
                  <motion.path
                    d="M106 135 L100 98 L112 78"
                    stroke="#f7dfa4"
                    strokeWidth="2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.32 }}
                  />
                </>
              )}
            </g>

            {/* Outer delicate rim outline */}
            {!isBroken && (
              <path
                d="M110 18 C64 18 24 98 24 172 C24 236 62 272 110 272 C158 272 196 236 196 172 C196 98 156 18 110 18 Z"
                stroke="#f5dfb2"
                strokeOpacity="0.45"
                strokeWidth="1.5"
                fill="none"
              />
            )}
          </svg>
          </motion.div>
        </button>
      </div>

      <motion.h1
        className="egg-caption"
        key={isBroken ? 'cracked' : `stage-${effectiveStage}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {isBroken
          ? experienceConfig.ui.eggCracked[locale]
          : effectiveStage === 0
          ? experienceConfig.ui.eggPrompt[locale]
          : experienceConfig.ui.eggTapsLeft(remainingTaps)[locale]}
      </motion.h1>

      <div className="egg-tap-dots" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`egg-tap-dot ${effectiveStage >= step ? 'egg-tap-dot--filled' : ''}`}
          />
        ))}
      </div>

      <p className="egg-meta">
        {experienceConfig.ui.eggAutoNote[locale]} · {formatDurationCompact(eggRemainingSec)}
      </p>
    </section>
  );
}
