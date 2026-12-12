import React, { useEffect, useRef } from 'react';
import { BrewGlassId, BrewTechniqueId } from '../game/types';

interface PhysicalLiquidCanvasProps {
  glassId: BrewGlassId;
  topColor: string;
  bottomColor: string;
  fillLevel: number; // 0..1
  techniqueDone?: BrewTechniqueId | null;
  isShaking?: boolean;
  isStirring?: boolean;
  isSearing?: boolean;
  /** Incrementing impulse trigger (e.g., ingredient count) to splash the liquid */
  splashSeq: number;
}

const NUM_COLS = 26;

/**
 * Real-Time 1D Shallow-Water Spring-Wave Physics Liquid Renderer:
 * - 26 coupled spring columns with Hooke's law + wave propagation (real sloshing & damping!)
 * - Back meniscus + front dual-layer spirit body + bright specular meniscus rim + buoyant bobbing bubbles
 * - Pixel-tight per-vessel inner cavity clipping (Rocks tumbler / Coupe chalice / Bone horn mouth)
 */
export const PhysicalLiquidCanvas: React.FC<PhysicalLiquidCanvasProps> = ({
  glassId,
  topColor,
  bottomColor,
  fillLevel,
  techniqueDone = null,
  isShaking = false,
  isStirring = false,
  isSearing = false,
  splashSeq,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef({
    heights: new Float32Array(NUM_COLS),
    velocities: new Float32Array(NUM_COLS),
    currentFill: 0,
    targetFill: fillLevel,
    sloshPhase: 0,
    bubbles: Array.from({ length: 14 }, () => ({
      x: 0.25 + Math.random() * 0.5,
      y: Math.random(),
      r: 1.2 + Math.random() * 2.2,
      speed: 0.004 + Math.random() * 0.008,
      wobble: Math.random() * Math.PI * 2,
    })),
  });

  // Update target fill & inject splash impulse whenever ingredients change
  useEffect(() => {
    const sim = simRef.current;
    sim.targetFill = fillLevel;
    if (fillLevel > 0) {
      const center = Math.floor(NUM_COLS / 2);
      for (let i = center - 4; i <= center + 4; i++) {
        if (i >= 0 && i < NUM_COLS) {
          const dist = Math.abs(i - center);
          sim.velocities[i] += (5 - dist) * 1.45;
        }
      }
    }
  }, [fillLevel, splashSeq]);

  // Inject kinetic impulses during shake / stir / sear
  useEffect(() => {
    const sim = simRef.current;
    if (isShaking) {
      for (let i = 0; i < NUM_COLS; i++) {
        sim.velocities[i] += (i < NUM_COLS / 2 ? -1 : 1) * 2.4;
      }
    } else if (isStirring) {
      for (let i = 0; i < NUM_COLS; i++) {
        sim.velocities[i] += Math.sin((i / NUM_COLS) * Math.PI * 2) * 1.8;
      }
    }
  }, [isShaking, isStirring]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 220;
    const H = 220;
    canvas.width = W;
    canvas.height = H;

    let rafId = 0;
    const tension = 0.028;
    const damping = 0.052;
    const spread = 0.22;

    const stepPhysics = (t: number) => {
      const sim = simRef.current;
      sim.currentFill += (sim.targetFill - sim.currentFill) * 0.09;
      sim.sloshPhase = t * 0.0022;

      // Ambient gentle living sway + active agitation
      if (isShaking) {
        sim.velocities[2] += Math.sin(t * 0.032) * 2.8;
        sim.velocities[NUM_COLS - 3] -= Math.sin(t * 0.032) * 2.8;
      } else if (isStirring) {
        const idx = Math.floor(((t * 0.015) % 1) * (NUM_COLS - 2)) + 1;
        sim.velocities[idx] += 1.4;
      } else if (isSearing || techniqueDone === 'boston_shake') {
        const randIdx = Math.floor(Math.random() * (NUM_COLS - 2)) + 1;
        sim.velocities[randIdx] += (Math.random() - 0.5) * 1.1;
      } else {
        // Subtle organic micro-ripple so liquid always feels alive
        sim.velocities[3] += Math.sin(t * 0.003) * 0.06;
        sim.velocities[NUM_COLS - 4] += Math.cos(t * 0.0027) * 0.06;
      }

      // Hooke's law spring update
      for (let i = 0; i < NUM_COLS; i++) {
        const force = -tension * sim.heights[i] - damping * sim.velocities[i];
        sim.velocities[i] += force;
        sim.heights[i] += sim.velocities[i];
      }

      // Wave neighbor propagation (2 passes for fluid smoothness)
      const leftDeltas = new Float32Array(NUM_COLS);
      const rightDeltas = new Float32Array(NUM_COLS);
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < NUM_COLS; i++) {
          if (i > 0) {
            leftDeltas[i] = spread * (sim.heights[i] - sim.heights[i - 1]);
            sim.velocities[i - 1] += leftDeltas[i];
          }
          if (i < NUM_COLS - 1) {
            rightDeltas[i] = spread * (sim.heights[i] - sim.heights[i + 1]);
            sim.velocities[i + 1] += rightDeltas[i];
          }
        }
        for (let i = 0; i < NUM_COLS; i++) {
          if (i > 0) sim.heights[i - 1] += leftDeltas[i];
          if (i < NUM_COLS - 1) sim.heights[i + 1] += rightDeltas[i];
        }
      }
    };

    const drawClipPath = (c: CanvasRenderingContext2D) => {
      c.beginPath();
      if (glassId === 'glass_rocks') {
        // Strictly inside cut-crystal tumbler walls (19%..81% top -> 21%..79% curved base!)
        c.moveTo(W * 0.19, H * 0.16);
        c.lineTo(W * 0.81, H * 0.16);
        c.lineTo(W * 0.79, H * 0.77);
        c.quadraticCurveTo(W * 0.5, H * 0.84, W * 0.21, H * 0.77);
        c.closePath();
      } else if (glassId === 'glass_chalice') {
        // Strictly inside shallow Gothic Coupe bowl (9%..91% top, bowl bottom at 33%!)
        c.moveTo(W * 0.09, H * 0.09);
        c.lineTo(W * 0.91, H * 0.09);
        c.bezierCurveTo(W * 0.90, H * 0.24, W * 0.74, H * 0.32, W * 0.50, H * 0.33);
        c.bezierCurveTo(W * 0.26, H * 0.32, W * 0.10, H * 0.24, W * 0.09, H * 0.09);
        c.closePath();
      } else {
        // Opaque Bone Horn: open dark mouth ellipse at top-right (cx=72%, cy=9.5%)
        c.ellipse(W * 0.72, H * 0.095, W * 0.155, H * 0.048, 0, 0, Math.PI * 2);
      }
    };

    const render = (t: number) => {
      stepPhysics(t);
      const sim = simRef.current;
      ctx.clearRect(0, 0, W, H);

      if (sim.currentFill <= 0.01) {
        rafId = requestAnimationFrame(render);
        return;
      }

      if (glassId === 'glass_horn') {
        // Horn mouth: sloshing luminous pool + swirling ripple rings + rising mist
        ctx.save();
        drawClipPath(ctx);
        ctx.clip();

        const cx = W * 0.72;
        const cy = H * 0.095;
        const sloshX = Math.sin(sim.sloshPhase * 1.4) * 3.5 + sim.heights[12] * 0.4;
        const grad = ctx.createRadialGradient(cx + sloshX, cy, 2, cx, cy, W * 0.16);
        grad.addColorStop(0, '#ffffffcc');
        grad.addColorStop(0.32, `${topColor}f0`);
        grad.addColorStop(1, `${bottomColor}fa`);
        ctx.fillStyle = grad;
        ctx.fillRect(W * 0.52, H * 0.03, W * 0.4, H * 0.14);

        // Animated concentric ripple inside horn mouth
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          cx + sloshX * 0.6,
          cy,
          W * (0.07 + Math.sin(t * 0.005) * 0.02),
          H * 0.02,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();

        // Subtle glowing Norse runes along the bone spine
        ctx.save();
        ctx.strokeStyle = bottomColor;
        ctx.globalAlpha = 0.35 + Math.sin(t * 0.004) * 0.2;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.setLineDash([4, 6]);
        ctx.shadowBlur = 10;
        ctx.shadowColor = topColor;
        ctx.beginPath();
        ctx.moveTo(W * 0.45, H * 0.6);
        ctx.quadraticCurveTo(W * 0.6, H * 0.48, W * 0.67, H * 0.28);
        ctx.stroke();
        ctx.restore();

        rafId = requestAnimationFrame(render);
        return;
      }

      // Rocks Tumbler & Coupe Chalice: Full 1D Spring-Wave Physical Liquid!
      const topBound = glassId === 'glass_chalice' ? H * 0.11 : H * 0.20;
      const bottomBound = glassId === 'glass_chalice' ? H * 0.33 : H * 0.82;
      const leftX = glassId === 'glass_chalice' ? W * 0.08 : W * 0.17;
      const rightX = glassId === 'glass_chalice' ? W * 0.92 : W * 0.83;
      const spanX = rightX - leftX;

      const baseSurfaceY = bottomBound - (bottomBound - topBound) * sim.currentFill;
      const waveAmp = glassId === 'glass_chalice' ? 0.55 : 0.85;

      ctx.save();
      drawClipPath(ctx);
      ctx.clip();

      // 1. Back Meniscus Wall (3D perspective depth behind front wave!)
      ctx.beginPath();
      ctx.moveTo(leftX, bottomBound + 6);
      for (let i = 0; i < NUM_COLS; i++) {
        const px = leftX + (i / (NUM_COLS - 1)) * spanX;
        const py = baseSurfaceY - 4 - sim.heights[NUM_COLS - 1 - i] * (waveAmp * 0.5);
        ctx.lineTo(px, py);
      }
      ctx.lineTo(rightX, bottomBound + 6);
      ctx.closePath();
      ctx.fillStyle = `${bottomColor}99`;
      ctx.fill();

      // 2. Front Dual-Layer Spirit Body
      const bodyGrad = ctx.createLinearGradient(0, baseSurfaceY - 6, 0, bottomBound);
      bodyGrad.addColorStop(0, `${topColor}eb`);
      bodyGrad.addColorStop(0.55, `${topColor}d4`);
      bodyGrad.addColorStop(1, `${bottomColor}f5`);

      ctx.beginPath();
      ctx.moveTo(leftX, bottomBound + 6);
      for (let i = 0; i < NUM_COLS; i++) {
        const px = leftX + (i / (NUM_COLS - 1)) * spanX;
        const py = baseSurfaceY + sim.heights[i] * waveAmp;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(rightX, bottomBound + 6);
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // 3. Glossy Specular Meniscus Rim Curve (tracks exact spring wave!)
      ctx.beginPath();
      for (let i = 0; i < NUM_COLS; i++) {
        const px = leftX + (i / (NUM_COLS - 1)) * spanX;
        const py = baseSurfaceY + sim.heights[i] * waveAmp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = glassId === 'glass_chalice' ? 2.2 : 2.8;
      ctx.shadowBlur = 8;
      ctx.shadowColor = topColor;
      ctx.stroke();

      // 4. Buoyant Rising Bubbles (faster when shaken!)
      ctx.shadowBlur = 0;
      const bubbleSpeedMult = techniqueDone === 'boston_shake' || isShaking ? 2.4 : 1;
      for (const b of sim.bubbles) {
        b.y -= b.speed * bubbleSpeedMult;
        if (b.y < 0) {
          b.y = 1;
          b.x = 0.22 + Math.random() * 0.56;
        }
        const bx = leftX + b.x * spanX + Math.sin(t * 0.004 + b.wobble) * 2.5;
        const by = baseSurfaceY + 4 + b.y * Math.max(8, bottomBound - baseSurfaceY - 8);
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.fill();
      }

      // 5. Internal Glass Wall Caustic Highlight (left crystal edge reflection)
      const causticGrad = ctx.createLinearGradient(leftX, 0, leftX + spanX * 0.25, 0);
      causticGrad.addColorStop(0, 'rgba(255,255,255,0.28)');
      causticGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = causticGrad;
      ctx.fillRect(leftX, baseSurfaceY, spanX * 0.25, bottomBound - baseSurfaceY);

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [bottomColor, glassId, isSearing, isShaking, isStirring, techniqueDone, topColor]);

  // Mouse-over liquid slosh interaction!
  const handlePointerMove = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const col = Math.max(1, Math.min(NUM_COLS - 2, Math.floor(nx * NUM_COLS)));
    simRef.current.velocities[col] += Math.max(-2.2, Math.min(2.2, e.movementX * 0.22));
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={handlePointerMove}
      className="absolute inset-0 z-20 w-full h-full mix-blend-screen pointer-events-auto"
    />
  );
};
