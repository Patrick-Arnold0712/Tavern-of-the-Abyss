import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import { AssetSpec } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { useKeyedSprite } from '../hooks/useKeyedSprite';
import { soundEngine } from '../audio/soundEngine';

export type PropIdleAura = 'none' | 'ember' | 'frost' | 'thunder' | 'kindling_ember' | 'kindling_frost' | 'kindling_thunder';

interface PhysicalBarPropProps {
  assetSpec: AssetSpec;
  fallbackSvg: React.ReactNode;
  label: string;
  subTag?: string;
  noteTitle: string;
  noteBody: string;
  noteDebuff?: string;
  accentColor: string;
  isGlassMaterial?: boolean;
  idleAura?: PropIdleAura;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  /** Bounding-box ref of the central Rune Coaster to detect physical drag-drop */
  dropTargetRef: React.RefObject<HTMLDivElement | null>;
  onActivate: () => void;
}

/** Lightweight Canvas Particle Field for Abyss Kindlings (Embers / Frost Mist / Electric Arcs) */
const KindlingMiniCanvas: React.FC<{ mode: 'ember' | 'frost' | 'thunder' }> = ({ mode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 88;
    const h = 88;
    canvas.width = w;
    canvas.height = h;

    const motes = Array.from({ length: 12 }, () => ({
      x: 16 + Math.random() * 56,
      y: 16 + Math.random() * 56,
      vy: mode === 'frost' ? 0.25 + Math.random() * 0.4 : -(0.35 + Math.random() * 0.55),
      vx: (Math.random() - 0.5) * 0.4,
      r: mode === 'frost' ? 2.2 + Math.random() * 2.4 : 1.1 + Math.random() * 1.6,
      a: 0.35 + Math.random() * 0.55,
    }));

    let raf = 0;
    const loop = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      if (mode === 'thunder') {
        if (Math.sin(t * 0.018) > 0.35) {
          ctx.beginPath();
          let x = 18 + Math.random() * 52;
          let y = 14 + Math.random() * 16;
          ctx.moveTo(x, y);
          for (let s = 0; s < 4; s++) {
            x += (Math.random() - 0.5) * 20;
            y += 12 + Math.random() * 6;
            ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
          ctx.lineWidth = 1.6;
          ctx.shadowBlur = 8;
          ctx.shadowColor = '#eab308';
          ctx.stroke();
        }
      } else {
        for (const m of motes) {
          m.x += m.vx + Math.sin(t * 0.003 + m.y) * 0.2;
          m.y += m.vy;
          if (m.y < 4) m.y = h - 8;
          if (m.y > h - 4) m.y = 8;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle =
            mode === 'ember'
              ? `rgba(251, 146, 60, ${m.a})`
              : `rgba(103, 232, 249, ${m.a * 0.7})`;
          ctx.shadowBlur = mode === 'ember' ? 6 : 8;
          ctx.shadowColor = mode === 'ember' ? '#f97316' : '#38bdf8';
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] z-20"
    />
  );
};

/**
 * Inscryption-grade Physical Bar Artifact Wrapper:
 * - Auto-keys pure black background via offscreen canvas (solid wood/metal/glass)
 * - Grounded wooden-bar elliptical contact shadow (shrinks & drops on lift/drag)
 * - Mouse-tracked diagonal glass specular sheen for glass vessels/bottles
 * - Idle Life micro-animations (kindling 2.8s levitation + canvas particles; ember/frost glow pulse)
 * - Hover lift (+8px, 1.12x) + aged parchment handwritten sticky note
 * - Pointer-driven inertia drag with real-time velocityX -> ±15deg physical tilt!
 */
export const PhysicalBarProp: React.FC<PhysicalBarPropProps> = ({
  assetSpec,
  fallbackSvg,
  label,
  subTag,
  noteTitle,
  noteBody,
  noteDebuff,
  accentColor,
  isGlassMaterial = false,
  idleAura = 'none',
  selected = false,
  disabled = false,
  compact = false,
  dropTargetRef,
  onActivate,
}) => {
  const rawUrl = useAssetUrl(assetSpec);
  // Always use solid exterior keying (isGlass=false) so dark comic ink outlines stay 100% crisp & opaque!
  const keyedUrl = useKeyedSprite(rawUrl, false);

  const [hovered, setHovered] = useState(false);
  const [sheenPos, setSheenPos] = useState({ x: 50, y: 50 });
  const [tilt3D, setTilt3D] = useState({ rx: 0, ry: 0 });
  const [landThump, setLandThump] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Zero-rerender Framer Motion velocity physics pipeline: velocityX -> ±15deg inertia tilt!
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const smoothX = useSpring(dragX, { stiffness: 460, damping: 30, mass: 0.6 });
  const smoothY = useSpring(dragY, { stiffness: 460, damping: 30, mass: 0.6 });
  const xVelocity = useVelocity(dragX);
  const rawTilt = useTransform(xVelocity, [-1100, 1100], [-15, 15]);
  const inertiaRotate = useSpring(rawTilt, { stiffness: 240, damping: 20 });

  const pointerStartRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const isKindling =
    idleAura === 'kindling_ember' ||
    idleAura === 'kindling_frost' ||
    idleAura === 'kindling_thunder';

  // EVERY prop on the bar is ALWAYS physically grabbable & draggable like a real table object!
  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerStartRef.current = { x: e.clientX, y: e.clientY, moved: false };
    setIsDragging(true);
    setTilt3D({ rx: 0, ry: 0 });
    soundEngine.playButtonClick();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      setSheenPos({ x: nx * 100, y: ny * 100 });
      setTilt3D({ rx: (0.5 - ny) * 16, ry: (nx - 0.5) * 16 });
    }

    const start = pointerStartRef.current;
    if (!start || !isDragging) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.hypot(dx, dy) > 8) {
      start.moved = true;
    }
    dragX.set(dx);
    dragY.set(dy);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = pointerStartRef.current;
    if (!start) return;
    pointerStartRef.current = null;

    let droppedOnTarget = !start.moved;
    if (start.moved && dropTargetRef.current) {
      const targetRect = dropTargetRef.current.getBoundingClientRect();
      const pad = 48;
      if (
        e.clientX >= targetRect.left - pad &&
        e.clientX <= targetRect.right + pad &&
        e.clientY >= targetRect.top - pad &&
        e.clientY <= targetRect.bottom + pad
      ) {
        droppedOnTarget = true;
      }
    }

    setIsDragging(false);
    dragX.set(0);
    dragY.set(0);

    if (droppedOnTarget && !disabled) {
      onActivate();
    } else if (start.moved) {
      // Weighted physical landing squash-and-stretch + wooden table set-down sound!
      setLandThump(true);
      soundEngine.playWithdraw();
      window.setTimeout(() => setLandThump(false), 260);
    }
  };

  const isLifted = hovered || isDragging;
  const boxSize = compact ? 'w-20 h-20 md:w-24 md:h-24' : 'w-24 h-24 md:w-28 md:h-28';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setTilt3D({ rx: 0, ry: 0 });
      }}
      className={`relative flex flex-col items-center select-none ${
        isDragging ? 'z-[70]' : hovered ? 'z-50' : 'z-10'
      }`}
    >
      {/* Interactive Draggable Physical Prop Body (Framer Motion Velocity + 3D Tilt + Weighted Landing!) */}
      <motion.div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStartRef.current = null;
          setIsDragging(false);
          dragX.set(0);
          dragY.set(0);
        }}
        style={{
          x: smoothX,
          y: smoothY,
          rotate: inertiaRotate,
          perspective: 650,
          rotateX: isDragging ? 0 : tilt3D.rx,
          rotateY: isDragging ? 0 : tilt3D.ry,
        }}
        animate={
          isDragging
            ? { scale: 1.18, scaleY: 1 }
            : landThump
            ? { scaleX: [1, 1.12, 0.96, 1], scaleY: [1, 0.86, 1.04, 1], y: 0 }
            : isKindling && !hovered
            ? {
                y: [0, -7, 0],
                scale: selected ? 1.08 : 1,
              }
            : {
                y: hovered ? -9 : 0,
                scale: hovered ? 1.14 : selected ? 1.06 : 1,
              }
        }
        transition={
          isKindling && !hovered && !isDragging
            ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
            : { type: 'spring', stiffness: 320, damping: 22 }
        }
        className={`relative ${boxSize} flex items-end justify-center touch-none ${
          isDragging
            ? 'cursor-grabbing'
            : disabled
            ? 'brightness-[0.82] cursor-grab'
            : 'cursor-grab'
        }`}
      >
        {/* Idle Aura Glow (Ember / Frost / Thunder) */}
        {(idleAura !== 'none' || selected) && (
          <motion.div
            animate={{ opacity: [0.28, 0.65, 0.28], scale: [0.92, 1.06, 0.92] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-1 rounded-full blur-md"
            style={{
              background:
                idleAura === 'ember' || idleAura === 'kindling_ember'
                  ? 'radial-gradient(circle, rgba(251,146,60,0.55) 0%, transparent 72%)'
                  : idleAura === 'frost' || idleAura === 'kindling_frost'
                  ? 'radial-gradient(circle, rgba(56,189,248,0.55) 0%, transparent 72%)'
                  : idleAura === 'thunder' || idleAura === 'kindling_thunder'
                  ? 'radial-gradient(circle, rgba(234,179,8,0.6) 0%, transparent 72%)'
                  : `radial-gradient(circle, ${accentColor}66 0%, transparent 72%)`,
            }}
          />
        )}

        {/* Kindling Lightweight Canvas Particle Field */}
        {idleAura === 'kindling_ember' && <KindlingMiniCanvas mode="ember" />}
        {idleAura === 'kindling_frost' && <KindlingMiniCanvas mode="frost" />}
        {idleAura === 'kindling_thunder' && <KindlingMiniCanvas mode="thunder" />}

        {/* Real Keyed Prop Sprite OR Bespoke Dark-Comic SVG */}
        {keyedUrl ? (
          <img
            src={keyedUrl}
            alt={label}
            draggable={false}
            className="relative z-10 max-w-full max-h-full object-contain object-bottom drop-shadow-[0_6px_10px_rgba(0,0,0,0.92)] pointer-events-none"
          />
        ) : (
          <div className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none">
            {fallbackSvg}
          </div>
        )}

        {/* Silhouette-Masked Glass Specular Sheen (ZERO square box corners — hugs exact bottle/glass shape!) */}
        {isGlassMaterial && keyedUrl && hovered && !isDragging && (
          <div
            className="pointer-events-none absolute inset-0 z-20 mix-blend-soft-light transition-opacity"
            style={{
              background: `linear-gradient(125deg, transparent ${Math.max(0, sheenPos.x - 26)}%, rgba(255,255,255,0.58) ${sheenPos.x}%, transparent ${Math.min(100, sheenPos.x + 24)}%)`,
              WebkitMaskImage: `url(${keyedUrl})`,
              maskImage: `url(${keyedUrl})`,
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'bottom center',
              maskPosition: 'bottom center',
            }}
          />
        )}

        {/* Selected Ring Stamp */}
        {selected && (
          <span
            style={{ backgroundColor: accentColor }}
            className="pointer-events-none absolute -top-1 -right-1 z-30 w-5 h-5 rounded-full border-2 border-[#09090b] shadow-[2px_2px_0px_#09090b] flex items-center justify-center text-[10px] font-black text-[#09090b]"
          >
            ✓
          </span>
        )}
      </motion.div>

      {/* Wooden-Bar Elliptical Contact Shadow (Shrinks & Shifts Down When Lifted/Dragged!) */}
      <motion.div
        animate={{
          scaleX: isLifted ? 0.72 : 1,
          scaleY: isLifted ? 0.65 : 1,
          y: isLifted ? 6 : 0,
          opacity: isDragging ? 0.25 : hovered ? 0.52 : 0.9,
        }}
        transition={{ duration: 0.18 }}
        className="pointer-events-none -mt-2 w-16 md:w-20 h-4 rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.45) 52%, transparent 76%)',
        }}
      />

      {/* Compact Woodcut Prop Label */}
      <div
        style={{ borderColor: selected ? accentColor : '#09090b' }}
        className={`mt-0.5 px-1.5 py-0.2 border-2 text-[10px] font-black whitespace-nowrap shadow-[2px_2px_0px_#09090b] ${
          selected ? 'bg-[#292018] text-[#fde68a]' : 'bg-[#14100d]/95 text-[#d6cbb5]'
        }`}
      >
        {label}
      </div>
      {subTag && (
        <span
          style={{ color: accentColor }}
          className="text-[9px] font-black drop-shadow-[0_1px_2px_#000] whitespace-nowrap"
        >
          {subTag}
        </span>
      )}

      {/* Aged Parchment Handwritten Sticky Note on Hover */}
      {hovered && !isDragging && !disabled && (
        <motion.div
          initial={{ opacity: 0, y: 6, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: -1 }}
          className="pointer-events-none absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-[80] w-52 parchment-note comic-halftone-dark p-2.5 text-left"
        >
          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#991b1b] border border-[#09090b]" />
          <div className="font-calligraphy font-black text-xs text-[#09090b] border-b border-[#09090b]/30 pb-0.5 mb-1">
            {noteTitle}
          </div>
          <div className="text-[10.5px] font-bold text-[#1c1917] leading-snug">{noteBody}</div>
          {noteDebuff && (
            <div className="mt-1 text-[10px] font-black text-[#991b1b] leading-snug">
              ▼ {noteDebuff}
            </div>
          )}
          <div className="mt-1 text-[9px] font-black text-[#57534e]">
            点击或拖拽至中央卢恩杯垫
          </div>
        </motion.div>
      )}
    </div>
  );
};
