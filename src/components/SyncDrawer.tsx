import { RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { experienceConfig, type Locale } from '../config/experienceConfig';
import type { ClockCalibrationState } from '../lib/clockSync';
import type { TimelineSnapshot } from '../lib/timeline';

interface SyncDrawerProps {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  startIso: string;
  isStartOverride: boolean;
  calibration: ClockCalibrationState;
  snapshot: TimelineSnapshot;
  onRecalibrate: () => Promise<void>;
}

export function SyncDrawer({
  open,
  onClose,
  locale,
  startIso,
  isStartOverride,
  calibration,
  snapshot,
  onRecalibrate,
}: SyncDrawerProps) {
  const labels = experienceConfig.ui.syncDrawer;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="sync-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.aside
            id="sync-diagnostic-drawer"
            className="sync-drawer"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sync-drawer-header">
              <h2 className="sync-drawer-title">{labels.title[locale]}</h2>
              <button
                type="button"
                className="hud-btn hud-btn--icon"
                onClick={onClose}
                aria-label="Close"
              >
                <X size={15} />
              </button>
            </div>

            <dl className="sync-grid">
              <dt className="sync-key">{labels.startTime[locale]}</dt>
              <dd className="sync-val" data-testid="sync-start-iso">
                {startIso}
                {isStartOverride ? ' (QA)' : ''}
              </dd>

              <dt className="sync-key">{labels.elapsed[locale]}</dt>
              <dd className="sync-val" data-testid="sync-elapsed-sec">
                {snapshot.elapsedSec.toFixed(2)}s
              </dd>

              <dt className="sync-key">{labels.offset[locale]}</dt>
              <dd className="sync-val" data-testid="sync-offset-ms">
                {calibration.offsetMs >= 0 ? '+' : ''}
                {calibration.offsetMs} ms
              </dd>

              <dt className="sync-key">{labels.rtt[locale]}</dt>
              <dd className="sync-val">{calibration.medianRttMs} ms</dd>

              <dt className="sync-key">{labels.samples[locale]}</dt>
              <dd className="sync-val">{calibration.sampleCount}</dd>

              <dt className="sync-key">{labels.source[locale]}</dt>
              <dd className="sync-val">
                {calibration.source === 'http-date' ? 'HTTP Date + monotonic' : 'Device clock'}
              </dd>
            </dl>

            <p className="sync-note">{labels.localOnlyNote[locale]}</p>

            <button
              type="button"
              className="btn-ghost"
              style={{ width: '100%' }}
              disabled={calibration.calibrating}
              onClick={() => void onRecalibrate()}
            >
              <RefreshCw size={14} className={calibration.calibrating ? 'spin' : ''} />
              {labels.recalibrate[locale]}
            </button>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
