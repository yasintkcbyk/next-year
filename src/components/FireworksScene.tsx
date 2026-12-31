import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { experienceConfig, type Locale } from '../config/experienceConfig';
import { mulberry32, SHARED_FIREWORKS_SHOW, type DeterministicShell } from '../lib/fireworksTimeline';

interface FireworksSceneProps {
  locale: Locale;
  getElapsedMs: () => number;
  sceneStartSec: number;
  sceneDurationSec: number;
}

interface ParticleSpec {
  angle: number;
  speed: number;
  drag: number;
  gravity: number;
  life: number;
  size: number;
  useAccent: boolean;
  twinkleOffset: number;
}

const particleCache = new Map<number, ParticleSpec[]>();

function getParticlesForShell(shell: DeterministicShell): ParticleSpec[] {
  const cached = particleCache.get(shell.id);
  if (cached) return cached;

  const rng = mulberry32(shell.seed);
  const specs: ParticleSpec[] = [];
  const count = shell.particleCount;

  for (let i = 0; i < count; i++) {
    let angle: number;
    let speed: number;
    let gravity = 78;
    let drag = 1.65;
    let life = 2.4 + rng() * 0.9;
    let size = 1.7 + rng() * 1.8;

    if (shell.style === 'ring') {
      angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.03;
      speed = (118 + rng() * 12) * shell.power;
      drag = 1.45;
      life = 2.1 + rng() * 0.45;
      size = 1.9 + rng() * 1.1;
    } else if (shell.style === 'willow') {
      angle = rng() * Math.PI * 2;
      speed = (52 + rng() * 98) * shell.power;
      gravity = 112;
      drag = 1.3;
      life = 3.1 + rng() * 1.1;
      size = 1.6 + rng() * 1.3;
    } else if (shell.style === 'chrysanthemum') {
      const layer = i % 3;
      angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.08;
      speed = (layer === 0 ? 150 : layer === 1 ? 108 : 66) * (0.9 + rng() * 0.2) * shell.power;
      drag = 1.7;
      life = 2.5 + rng() * 0.8;
      size = layer === 0 ? 2.4 : 1.7;
    } else {
      angle = rng() * Math.PI * 2;
      speed = (35 + Math.pow(rng(), 0.55) * 135) * shell.power;
    }

    specs.push({
      angle,
      speed,
      drag,
      gravity,
      life,
      size,
      useAccent: rng() > 0.58,
      twinkleOffset: rng() * Math.PI * 2,
    });
  }

  particleCache.set(shell.id, specs);
  return specs;
}

/** Evaluates analytic damped ballistic position at age `t` seconds after burst. */
function evalBallistic(vx: number, vy: number, drag: number, gravity: number, t: number): [number, number] {
  const expTerm = 1 - Math.exp(-drag * t);
  const dx = (vx / drag) * expTerm;
  const dy = (vy / drag) * expTerm + (gravity / drag) * (t - expTerm / drag);
  return [dx, dy];
}

function traceHeartPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.moveTo(x, y + size * 0.62);
  ctx.bezierCurveTo(x - size * 1.24, y - size * 0.08, x - size * 0.92, y - size * 1.13, x, y - size * 0.5);
  ctx.bezierCurveTo(x + size * 0.92, y - size * 1.13, x + size * 1.24, y - size * 0.08, x, y + size * 0.62);
  ctx.closePath();
}

export function FireworksScene({
  locale,
  getElapsedMs,
  sceneStartSec,
  sceneDurationSec,
}: FireworksSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastFrameAt = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawSkyBackdrop = (elapsed: number) => {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#050b0a');
      grad.addColorStop(0.55, '#0b1713');
      grad.addColorStop(0.86, '#102119');
      grad.addColorStop(1, '#171b12');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Deterministic gentle starfield
      const starRng = mulberry32(4409);
      for (let i = 0; i < 65; i++) {
        const sx = starRng() * width;
        const sy = starRng() * height * 0.68;
        const sr = 0.7 + starRng() * 1.4;
        const phase = starRng() * Math.PI * 2;
        const alpha = 0.18 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * 1.4 + phase));
        ctx.fillStyle = `rgba(249, 232, 198, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const renderFrame = (frameTime: number) => {
      if (prefersReducedMotion && frameTime - lastFrameAt < 1000 / 30) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }
      lastFrameAt = frameTime;

      const elapsedSec = getElapsedMs() / 1000 - sceneStartSec;
      const t = Math.max(0, Math.min(sceneDurationSec + 2, elapsedSec));
      const scale = Math.min(width, height) / 560;

      ctx.globalCompositeOperation = 'source-over';
      drawSkyBackdrop(t);

      // Subtle warm atmospheric haze flash from active bursts
      let skyGlow = 0;
      for (const shell of SHARED_FIREWORKS_SHOW) {
        const age = t - shell.burstSec;
        if (age >= 0 && age < 0.85) {
          skyGlow += (1 - age / 0.85) * 0.11 * shell.power;
        }
      }
      if (skyGlow > 0.005) {
        const haze = ctx.createRadialGradient(width * 0.5, height * 0.3, 10, width * 0.5, height * 0.3, width * 0.7);
        haze.addColorStop(0, `rgba(232, 186, 114, ${Math.min(0.22, skyGlow).toFixed(3)})`);
        haze.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = haze;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.globalCompositeOperation = 'lighter';

      for (const shell of SHARED_FIREWORKS_SHOW) {
        // Ascending rocket trail
        if (t >= shell.launchSec && t < shell.burstSec) {
          const flightDur = shell.burstSec - shell.launchSec;
          const p = (t - shell.launchSec) / flightDur;
          const easeP = 1 - Math.pow(1 - p, 2.1);

          const startX = shell.startX * width;
          const startY = height * 0.94;
          const targetX = shell.burstX * width;
          const targetY = shell.burstY * height;

          const headX = startX + (targetX - startX) * p;
          const headY = startY + (targetY - startY) * easeP;

          const tailP = Math.max(0, p - 0.14);
          const tailEase = 1 - Math.pow(1 - tailP, 2.1);
          const tailX = startX + (targetX - startX) * tailP;
          const tailY = startY + (targetY - startY) * tailEase;

          const trailGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
          trailGrad.addColorStop(0, 'rgba(245, 210, 148, 0)');
          trailGrad.addColorStop(1, 'rgba(255, 238, 198, 0.92)');

          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = Math.max(1.4, 2.2 * scale);
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(headX, headY);
          ctx.stroke();

          ctx.fillStyle = '#fff6dc';
          ctx.beginPath();
          ctx.arc(headX, headY, Math.max(2, 2.8 * scale), 0, Math.PI * 2);
          ctx.fill();
        }

        // Expanding analytic burst particles
        const age = t - shell.burstSec;
        if (age >= 0 && age < 4.3) {
          const bx = shell.burstX * width;
          const by = shell.burstY * height;
          const particles = getParticlesForShell(shell);

          // Core burst bloom flash
          if (age < 0.42) {
            const flashAlpha = (1 - age / 0.42) * 0.38;
            const flashR = (14 + age * 100) * scale;
            const fg = ctx.createRadialGradient(bx, by, 1, bx, by, flashR);
            fg.addColorStop(0, `rgba(255, 248, 228, ${flashAlpha.toFixed(3)})`);
            fg.addColorStop(0.5, `rgba(235, 190, 118, ${(flashAlpha * 0.35).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(bx, by, flashR, 0, Math.PI * 2);
            ctx.fill();
          }

          if (shell.style === 'heart') {
            const heartProgress = Math.min(1, age / 0.7);
            const heartAlpha = Math.max(0, 1 - age / 2.7);
            const heartSize = 48 * scale * heartProgress;
            ctx.save();
            ctx.globalAlpha = heartAlpha * 0.9;
            ctx.strokeStyle = shell.accentColor;
            ctx.lineWidth = Math.max(1.5, 2.4 * scale);
            ctx.shadowColor = shell.color;
            ctx.shadowBlur = 12 * scale;
            ctx.beginPath();
            traceHeartPath(ctx, bx, by, heartSize);
            ctx.stroke();
            ctx.restore();
          }

          for (let particleIndex = 0; particleIndex < particles.length; particleIndex++) {
            const pt = particles[particleIndex];
            if (age > pt.life) continue;
            const lifeFrac = age / pt.life;
            const vx = Math.cos(pt.angle) * pt.speed * scale;
            const vy = Math.sin(pt.angle) * pt.speed * scale;
            const grav = pt.gravity * scale;

            const [px, py] = evalBallistic(vx, vy, pt.drag, grav, age);
            const tailAge = Math.max(0, age - (shell.style === 'willow' ? 0.16 : 0.085));
            const [tx, ty] = evalBallistic(vx, vy, pt.drag, grav, tailAge);

            const twinkle = lifeFrac > 0.58 ? 0.84 + 0.16 * Math.sin(age * 3.2 + pt.twinkleOffset) : 1;
            const alpha = Math.max(0, Math.pow(1 - lifeFrac, 1.45) * twinkle);

            ctx.strokeStyle = pt.useAccent ? shell.accentColor : shell.color;
            ctx.globalAlpha = alpha * 0.72;
            ctx.lineWidth = Math.max(0.9, pt.size * 0.75 * scale * (1 - lifeFrac * 0.5));
            ctx.beginPath();
            ctx.moveTo(bx + tx, by + ty);
            ctx.lineTo(bx + px, by + py);
            ctx.stroke();

            ctx.fillStyle = pt.useAccent ? '#fffaf0' : shell.color;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            if (shell.style === 'heart' && particleIndex % 6 === 0) {
              traceHeartPath(ctx, bx + px, by + py, Math.max(2.5, pt.size * scale * 1.4));
            } else {
              ctx.arc(bx + px, by + py, Math.max(0.8, pt.size * scale * (1 - lifeFrac * 0.55)), 0, Math.PI * 2);
            }
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      // Soft closing horizon shimmer near end of 30s
      if (t > sceneDurationSec - 2.2) {
        const fade = Math.min(1, (t - (sceneDurationSec - 2.2)) / 2.2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgba(11, 9, 7, ${(fade * 0.45).toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [getElapsedMs, sceneStartSec, sceneDurationSec]);

  return (
    <section
      id="scene-fireworks"
      className="scene-layer fireworks-scene"
      aria-label={experienceConfig.ui.sceneNames.fireworks[locale]}
    >
      <canvas ref={canvasRef} className="fireworks-canvas" data-testid="fireworks-canvas" />
      <div className="fireworks-overlay">
        <motion.h1
          className="fireworks-year"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        >
          2027
        </motion.h1>
        <motion.p
          className="fireworks-subtitle"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45, duration: 1.2 }}
        >
          {experienceConfig.ui.experienceTitle[locale]}
        </motion.p>
      </div>
    </section>
  );
}
