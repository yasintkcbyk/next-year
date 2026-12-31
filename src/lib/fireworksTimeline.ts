export type FireworkStyle = 'peony' | 'chrysanthemum' | 'willow' | 'ring' | 'heart';

export interface DeterministicShell {
  id: number;
  /** Time (seconds from scene start) when the rocket launches. */
  launchSec: number;
  /** Time (seconds from scene start) when the shell explodes. */
  burstSec: number;
  /** Normalized launch X coordinate [0.1, 0.9]. */
  startX: number;
  /** Normalized burst X coordinate [0.14, 0.86]. */
  burstX: number;
  /** Normalized burst Y coordinate [0.14, 0.44]. */
  burstY: number;
  /** Primary champagne/gold/rose palette hex. */
  color: string;
  /** Secondary highlight hex. */
  accentColor: string;
  /** Explosion style. */
  style: FireworkStyle;
  /** Particle count (scaled gently on narrow screens). */
  particleCount: number;
  /** Explosion radius scale. */
  power: number;
  /** Deterministic seed for each particle's angle/speed variance. */
  seed: number;
}

const PALETTES: [string, string][] = [
  ['#e7bd53', '#fff3c8'], // New Year Gold
  ['#c94b58', '#ffd4c8'], // Cranberry
  ['#3caa79', '#c4f1d9'], // Evergreen
  ['#82c8e8', '#e3f7ff'], // Winter Blue
  ['#f18a61', '#ffe1c7'], // Celebration Coral
  ['#f4e8d0', '#ffffff'], // Snowlight
];

const STYLES: FireworkStyle[] = ['peony', 'chrysanthemum', 'willow', 'ring'];

/** Simple deterministic Mulberry32 PRNG so every browser computes identical fireworks. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a fixed 30-second choreographed fireworks show derived solely
 * from deterministic seeds. Because particles are evaluated analytically
 * as a function of `sceneElapsedSec`, two devices opening at different times
 * still render the exact same bursts at identical coordinates and colors.
 */
export function buildFireworksSchedule(durationSec = 30): DeterministicShell[] {
  const rng = mulberry32(20261231);
  const shells: DeterministicShell[] = [];
  let id = 0;

  const pushShell = (burstSec: number, burstX: number, burstY: number, power = 1, style?: FireworkStyle) => {
    const flightTime = 0.85 + rng() * 0.35;
    const palette = PALETTES[Math.floor(rng() * PALETTES.length)];
    const chosenStyle = style ?? STYLES[Math.floor(rng() * STYLES.length)];
    shells.push({
      id: id++,
      launchSec: burstSec - flightTime,
      burstSec,
      startX: Math.min(0.88, Math.max(0.12, burstX + (rng() - 0.5) * 0.1)),
      burstX,
      burstY,
      color: palette[0],
      accentColor: palette[1],
      style: chosenStyle,
      particleCount: chosenStyle === 'willow' ? 88 : chosenStyle === 'ring' ? 68 : 96,
      power,
      seed: Math.floor(rng() * 1_000_000),
    });
  };

  // Opening solemn burst
  pushShell(1.4, 0.5, 0.27, 1.15, 'chrysanthemum');

  // Act I: Paired volleys build a lively opening without rapid full-screen flashes.
  for (let t = 3.1; t < 12.2; t += 1.15) {
    const burstSec = t + (rng() - 0.5) * 0.28;
    const burstX = 0.18 + rng() * 0.64;
    const burstY = 0.17 + rng() * 0.25;
    pushShell(
      burstSec,
      burstX,
      burstY,
      0.95 + rng() * 0.35
    );
    pushShell(burstSec + 0.26, 1 - burstX, burstY + 0.035, 0.78 + rng() * 0.25);
  }
  pushShell(8.7, 0.32, 0.2, 0.95, 'heart');

  // Act II: Twin mirrored harmonies (12.5s - 21.5s)
  pushShell(13.2, 0.28, 0.24, 1.05, 'ring');
  pushShell(13.45, 0.72, 0.24, 1.05, 'ring');
  pushShell(15.6, 0.5, 0.2, 1.25, 'willow');
  pushShell(17.5, 0.22, 0.3, 0.95, 'peony');
  pushShell(17.85, 0.78, 0.28, 0.95, 'peony');
  pushShell(19.9, 0.38, 0.22, 1.1, 'chrysanthemum');
  pushShell(20.3, 0.62, 0.25, 1.1, 'chrysanthemum');
  pushShell(18.9, 0.72, 0.21, 0.92, 'heart');

  // Act III: Dense alternating volleys create a broad celebratory canopy.
  for (let t = 22.0; t < durationSec - 2.2; t += 0.62) {
    const burstSec = t + (rng() - 0.5) * 0.14;
    const burstX = 0.15 + rng() * 0.7;
    const burstY = 0.14 + rng() * 0.28;
    pushShell(
      burstSec,
      burstX,
      burstY,
      1.05 + rng() * 0.4
    );
    pushShell(burstSec + 0.2, 1 - burstX, Math.max(0.13, burstY - 0.045), 0.82 + rng() * 0.35);
  }
  pushShell(24.8, 0.5, 0.18, 1.08, 'heart');

  // Final crown triad bursting cleanly before transition to the egg scene at 30s
  pushShell(durationSec - 3.6, 0.3, 0.24, 1.18, 'willow');
  pushShell(durationSec - 3.4, 0.7, 0.24, 1.18, 'willow');
  pushShell(durationSec - 2.8, 0.5, 0.19, 1.4, 'chrysanthemum');

  return shells.sort((a, b) => a.launchSec - b.launchSec);
}

export const SHARED_FIREWORKS_SHOW = buildFireworksSchedule(30);
