import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MailOpen, Sparkles } from 'lucide-react';
import { experienceConfig, type Locale } from '../config/experienceConfig';

interface FinaleSceneProps {
  locale: Locale;
  autoLetterStage: boolean;
}

export function FinaleScene({ locale, autoLetterStage }: FinaleSceneProps) {
  const [manualView, setManualView] = useState<'auto' | 'character' | 'letter'>('auto');
  // Letter always opens in authentic Kazakh by default while offering instant trilingual reading toggle.
  const [letterLocale, setLetterLocale] = useState<Locale>('kk');

  const showLetter =
    manualView === 'letter' ? true : manualView === 'character' ? false : autoLetterStage;

  const { finalLetter, media, ui } = experienceConfig;

  return (
    <section
      id="scene-finale"
      className="scene-layer finale-scene"
      aria-label={ui.sceneNames.finale[locale]}
    >
      <AnimatePresence mode="wait">
        {!showLetter ? (
          <motion.div
            key="character-intro"
            className="character-stage"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="character-frame">
              <img
                src={media.characterMain}
                alt={ui.characterTitle[locale]}
                className="character-img"
              />
              <div className="character-halo" aria-hidden="true" />
            </div>

            <h1 className="character-title">{ui.characterTitle[locale]}</h1>
            <p className="character-whisper">{ui.characterWhisper[locale]}</p>

            <button
              id="open-letter-btn"
              type="button"
              className="btn-primary"
              onClick={() => setManualView('letter')}
            >
              <MailOpen size={16} />
              {ui.openLetter[locale]}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="letter-view"
            className="letter-stage"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="letter-companion">
              <motion.div
                className="character-frame"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.0 }}
              >
                <img
                  src={media.characterMain}
                  alt={ui.characterTitle[locale]}
                  className="character-img"
                />
                <div className="character-halo" aria-hidden="true" />
              </motion.div>
            </div>

            <motion.article
              id="final-love-letter"
              className="letter-paper"
              initial={{ opacity: 0, y: 24, rotateX: 8 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ delay: 0.15, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="letter-top-row">
                <span className="letter-heading">
                  <Sparkles size={12} style={{ marginRight: 6, verticalAlign: '-1px' }} />
                  {ui.letterHeading[letterLocale]}
                </span>
                <span className="letter-datestamp">{finalLetter.dateStamp}</span>
              </div>

              <h1 className="letter-salutation">{finalLetter.salutation[letterLocale]}</h1>

              <div className="letter-body">
                {finalLetter.paragraphs.map((p, idx) => (
                  <p key={idx} className="letter-paragraph">
                    {p[letterLocale]}
                  </p>
                ))}
              </div>

              <p className="letter-closing">{finalLetter.closing[letterLocale]}</p>
              <p className="letter-signature">{finalLetter.signature[letterLocale]}</p>

              <div className="letter-actions">
                <div className="letter-lang-pill" role="group" aria-label="Letter language">
                  {(['kk', 'tr', 'en'] as Locale[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      className={`letter-lang-btn ${letterLocale === code ? 'letter-lang-btn--active' : ''}`}
                      onClick={() => setLetterLocale(code)}
                    >
                      {code === 'kk' ? 'ҚАЗ' : code === 'tr' ? 'TR' : 'EN'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="letter-back-btn"
                  onClick={() => setManualView('character')}
                >
                  {ui.viewCharacter[locale]}
                </button>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
