import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MailOpen, X } from 'lucide-react';
import { experienceConfig, type Locale, type MemoryItem } from '../config/experienceConfig';
import { formatDurationCompact } from '../lib/timeline';

interface MemoriesSceneProps {
  locale: Locale;
  autoRevealActive: boolean;
  autoRevealProgress: number;
  remainingSec: number;
  onCardFlipSound: () => void;
  onShowFinalMessage: () => void;
}

export function MemoriesScene({
  locale,
  autoRevealActive,
  autoRevealProgress,
  remainingSec,
  onCardFlipSound,
  onShowFinalMessage,
}: MemoriesSceneProps) {
  // Each device maintains its own independent reveal state.
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [activeMemory, setActiveMemory] = useState<MemoryItem | null>(null);

  const memories = experienceConfig.memories;

  // Automatically reveal any remaining unopened cards in a graceful wave at the end of the 180s window.
  useEffect(() => {
    if (!autoRevealActive) return;

    const targetCount =
      autoRevealProgress >= 1
        ? memories.length
        : Math.ceil(autoRevealProgress * memories.length);

    setRevealedIds((prev) => {
      if (prev.size === memories.length) return prev;
      let changed = false;
      const next = new Set(prev);
      for (let i = 0; i < Math.min(targetCount, memories.length); i++) {
        const id = memories[i].id;
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [autoRevealActive, autoRevealProgress, memories]);

  const handleCardClick = (item: MemoryItem) => {
    const alreadyOpen = revealedIds.has(item.id);
    if (!alreadyOpen) {
      setRevealedIds((prev) => {
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      onCardFlipSound();
    } else {
      setActiveMemory(item);
    }
  };

  return (
    <section
      id="scene-memories"
      className="scene-layer memories-scene"
      aria-label={experienceConfig.ui.sceneNames.memories[locale]}
    >
      <header className="memories-header">
        <h1 className="memories-title">{experienceConfig.ui.memoriesHeading[locale]}</h1>
        <p className="memories-sub">{experienceConfig.ui.memoriesSubheading[locale]}</p>
        <div className="memories-stats" data-testid="memories-stats">
          <span>{experienceConfig.ui.memoriesProgress(revealedIds.size, memories.length)[locale]}</span>
          <span>·</span>
          <span>{formatDurationCompact(remainingSec)}</span>
          {autoRevealActive && revealedIds.size < memories.length && (
            <>
              <span>·</span>
              <span>{experienceConfig.ui.memoriesRevealing[locale]}</span>
            </>
          )}
        </div>
      </header>

      <div className="memories-grid">
        {memories.map((item, idx) => {
          const isRevealed = revealedIds.has(item.id);
          return (
            <motion.div
              key={item.id}
              className="memory-card-slot"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.045, 0.5), duration: 0.55 }}
            >
              <button
                id={`memory-card-${item.id}`}
                type="button"
                className={`memory-card-inner ${isRevealed ? 'memory-card-inner--flipped' : ''}`}
                data-revealed={isRevealed ? 'true' : 'false'}
                data-memory-id={item.id}
                onClick={() => handleCardClick(item)}
                aria-label={`${item.month[locale]} — ${isRevealed ? item.caption[locale] : 'Reveal memory'}`}
              >
                {/* Unopened Back Face */}
                <div className="memory-card-face memory-card-back">
                  <span className="memory-card-num">{String(idx + 1).padStart(2, '0')}</span>
                  <span className="memory-card-ornament" />
                  <span className="memory-card-month-back">{item.month[locale]}</span>
                </div>

                {/* Revealed Front Face */}
                <div className="memory-card-face memory-card-front">
                  <img
                    src={item.image}
                    alt={`${item.month[locale]} — ${item.caption[locale]}`}
                    className="memory-card-img"
                    loading="eager"
                    decoding="async"
                  />
                  <div className="memory-card-scrim">
                    <span className="memory-card-date">{item.dateLabel}</span>
                    <span className="memory-card-month">{item.month[locale]}</span>
                    <span className="memory-card-caption">{item.caption[locale]}</span>
                  </div>
                </div>
              </button>
            </motion.div>
          );
        })}
      </div>

      {revealedIds.size === memories.length && (
        <motion.div
          className="memories-finale-action"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button type="button" className="btn-primary" onClick={onShowFinalMessage}>
            <MailOpen size={16} />
            {experienceConfig.ui.openLetter[locale]}
          </button>
        </motion.div>
      )}

      {/* Editorial Memory Lightbox */}
      <AnimatePresence>
        {activeMemory && (
          <motion.div
            className="lightbox-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveMemory(null)}
          >
            <motion.article
              className="lightbox-card"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={activeMemory.image}
                alt={activeMemory.month[locale]}
                className="lightbox-media"
              />
              <div className="lightbox-body">
                <span className="memory-card-date">{activeMemory.dateLabel}</span>
                <h2 className="lightbox-month">{activeMemory.month[locale]}</h2>
                <p className="lightbox-caption">{activeMemory.caption[locale]}</p>
                <div>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setActiveMemory(null)}
                  >
                    <X size={14} />
                    {experienceConfig.ui.closeCard[locale]}
                  </button>
                </div>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
