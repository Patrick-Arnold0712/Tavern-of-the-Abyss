import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkipForward, RotateCcw, Sparkles, Zap, Award } from 'lucide-react';
import { ASSETS_MANIFEST } from '../config/assetsManifest';
import { useAssetUrl } from '../hooks/useAssetAvailability';
import { soundEngine } from '../audio/soundEngine';

interface VictoryStoryOverlayProps {
  onPlayAgain: () => void;
}

type StoryPhase = 'act0_unfurl' | 'act1_ragnarok' | 'act2_corruption' | 'act3_tavern' | 'rolling_up' | 'loot';

interface ActMeta {
  phase: StoryPhase;
  audioPath: string;
  fallbackSec: number;
  title: string;
  subtitle: string;
}

const STORY_ACTS: ActMeta[] = [
  {
    phase: 'act0_unfurl',
    audioPath: ASSETS_MANIFEST.audio.voiceThor00,
    fallbackSec: 4.8,
    title: '序幕 · 黑雷消散',
    subtitle: '“……呵，好烈的酒。好久没这么清醒过了，凡人店长。你想知道我为什么躲在归墟边缘酗酒吗？”',
  },
  {
    phase: 'act1_ragnarok',
    audioPath: ASSETS_MANIFEST.audio.voiceThor01,
    fallbackSec: 8.5,
    title: '第一卷 · 方舟焚神计划',
    subtitle: '“归墟静默潮汐袭来前夜，我亲眼看见独眼父神奥丁启动了冷酷的【方舟焚神计划】——以献祭阿斯加德的凡人与年轻神明为燃料，换取神王独活。”',
  },
  {
    phase: 'act2_corruption',
    audioPath: ASSETS_MANIFEST.audio.voiceThor02,
    fallbackSec: 8.5,
    title: '第二卷 · 碎桥背名与虚无毒侵',
    subtitle: '“为了掩护他们撤离，我亲手用妙尔尼尔砸碎了彩虹桥，背上叛徒与逃兵的骂名。虚无黑潮顺着伤口钻进我的神格，啃噬着我的理智……”',
  },
  {
    phase: 'act3_tavern',
    audioPath: ASSETS_MANIFEST.audio.voiceThor03,
    fallbackSec: 8.5,
    title: '第三卷 · 归墟酒馆的微光',
    subtitle: '“所以我逃到归墟边缘，靠最烈的酒麻痹体内的虚无毒素。谢谢你的这杯灵魂烈酒，店长——这间酒馆，今后由我的雷霆罩着。”',
  },
];

/**
 * Real-Time Transparent Canvas Particle Layer Over the Unfurled Parchment Scroll:
 * - Act 1: Drifting amber fire embers
 * - Act 2: Abyssal purple sparks & crackling cyan micro-arcs
 * - Act 3: Warm golden tavern hearth motes
 */
const ScrollParticleCanvas: React.FC<{ actIndex: number }> = ({ actIndex }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const actRef = useRef(actIndex);
  actRef.current = actIndex;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * 1200,
      y: Math.random() * 440,
      vx: -0.35 + Math.random() * 0.7,
      vy: -0.45 - Math.random() * 0.75,
      size: 1.5 + Math.random() * 2.8,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    const render = (now: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const act = actRef.current;
      const t = now * 0.002;

      for (const p of particles) {
        p.x += p.vx + Math.sin(t + p.phase) * 0.35;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const flicker = 0.65 + 0.35 * Math.sin(t * 2.6 + p.phase);
        ctx.save();
        ctx.globalAlpha = p.alpha * flicker;

        if (act === 1) {
          // Amber fire embers
          ctx.fillStyle = p.phase > 3.1 ? '#ffb703' : '#ff6b00';
          ctx.shadowColor = '#ff6b00';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (act === 2) {
          // Abyssal purple & electric cyan micro-arcs
          ctx.fillStyle = p.phase > 3.5 ? '#00f0ff' : '#b829ff';
          ctx.shadowColor = '#b829ff';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
          ctx.fill();

          if (p.phase > 5.4 && Math.sin(t * 7 + p.phase) > 0.72) {
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + (Math.random() - 0.5) * 34, p.y + (Math.random() - 0.5) * 26);
            ctx.stroke();
          }
        } else {
          // Warm golden tavern hearth motes
          ctx.fillStyle = '#fde68a';
          ctx.shadowColor = '#ffb703';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={1200}
      height={440}
      className="pointer-events-none absolute inset-0 z-20 w-full h-full"
    />
  );
};

/**
 * Engraved Woodcut Parchment Panel Fallback (shown if `scroll_panel_0X_*.png` not yet placed)
 */
const WoodcutPlaceholderPanel: React.FC<{
  index: number;
  title: string;
  filename: string;
  accent: string;
}> = ({ index, title, filename, accent }) => (
  <div className="relative w-full h-full bg-[#e6d5b8] text-[#1c130d] flex flex-col items-center justify-center p-8 border-r-2 border-dashed border-[#5c432d]/40 overflow-hidden">
    {/* Aged parchment vignette & ink crosshatch */}
    <div
      className="absolute inset-0 opacity-20"
      style={{
        backgroundImage:
          'repeating-linear-gradient(45deg, #2b1d12 0px, #2b1d12 1px, transparent 1px, transparent 9px)',
      }}
    />
    <div
      className="absolute inset-0"
      style={{
        background:
          'radial-gradient(ellipse at center, transparent 40%, rgba(45,28,16,0.45) 100%)',
      }}
    />
    <div className="relative z-10 max-w-xl text-center">
      <div
        style={{ borderColor: accent }}
        className="inline-block px-4 py-1 border-2 bg-[#1c130d] text-[#f5e6cc] font-black text-xs tracking-widest mb-3"
      >
        卷轴画卷 0{index} · 21:9 版画插画位
      </div>
      <h3 className="text-3xl md:text-4xl font-black tracking-wider text-[#1a0f0a] mb-2">
        {title}
      </h3>
      <p className="text-xs font-mono text-[#4a3525]/80 bg-[#d8c39e]/80 px-3 py-1 border border-[#5c432d]/40 inline-block">
        放入 public/assets/scroll/{filename} 即可无缝热替换
      </p>
    </div>
  </div>
);

/**
 * VictoryStoryOverlay:
 * 4-Act Physical Parchment Scroll Unfurl driven 1:1 by Thor's English Voiceover (`voice_thor_00~03.mp3`)
 * with automatic 8.5s linear fallback timer, ZERO scale zoom, real-time ember/arc particle canvas,
 * and final 【残响雷霆酒晶】 Loot Modal!
 */
export const VictoryStoryOverlay: React.FC<VictoryStoryOverlayProps> = ({ onPlayAgain }) => {
  const [actIndex, setActIndex] = useState(0); // 0..3 -> 4 (rolling up) -> 5 (loot)
  const [actProgress, setActProgress] = useState(0); // 0..1 linear progress of current act
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const panel01Url = useAssetUrl(ASSETS_MANIFEST.scroll.panel01Ragnarok);
  const panel02Url = useAssetUrl(ASSETS_MANIFEST.scroll.panel02Corruption);
  const panel03Url = useAssetUrl(ASSETS_MANIFEST.scroll.panel03Tavern);

  const isScrollOpen = actIndex >= 1 && actIndex <= 3;
  const isRollingUp = actIndex === 4;
  const isLootPhase = actIndex === 5;
  const currentMeta = actIndex <= 3 ? STORY_ACTS[actIndex] : null;

  // Duck BGM/synth volume to 15% during narration, restore on loot/unmount
  useEffect(() => {
    if (actIndex <= 3) {
      soundEngine.setDucking(0.15);
    } else {
      soundEngine.setDucking(1.0);
    }
    return () => soundEngine.setDucking(1.0);
  }, [actIndex]);

  // Audio-driven (with 8.5s fallback) linear progression for Acts 0..3
  useEffect(() => {
    if (actIndex > 3) return;

    const meta = STORY_ACTS[actIndex];
    setActProgress(0);

    let rafId = 0;
    let fallbackMode = false;
    let fallbackStart = performance.now();
    let finished = false;

    const audio = new Audio(meta.audioPath);
    audio.muted = soundEngine.muted;
    audioRef.current = audio;

    const advanceAct = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      audio.pause();
      setActProgress(1);
      setActIndex((prev) => prev + 1);
    };

    const startFallbackTimer = () => {
      if (fallbackMode) return;
      fallbackMode = true;
      fallbackStart = performance.now();
    };

    audio.addEventListener('error', startFallbackTimer);
    audio.addEventListener('ended', advanceAct);

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch(() => {
        startFallbackTimer();
      });
    }

    // If metadata hasn't loaded within 650ms (e.g. missing MP3), seamlessly switch to fallback timer
    const probeTimeout = window.setTimeout(() => {
      if (audio.readyState < 1 || !isFinite(audio.duration) || audio.duration <= 0) {
        startFallbackTimer();
      }
    }, 650);

    const tick = (now: number) => {
      if (finished) return;
      if (!fallbackMode && isFinite(audio.duration) && audio.duration > 0) {
        const p = Math.min(1, audio.currentTime / audio.duration);
        setActProgress(p);
        if (p >= 0.998) {
          advanceAct();
          return;
        }
      } else if (fallbackMode) {
        const elapsedSec = (now - fallbackStart) / 1000;
        const p = Math.min(1, elapsedSec / meta.fallbackSec);
        setActProgress(p);
        if (p >= 1) {
          advanceAct();
          return;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      finished = true;
      window.clearTimeout(probeTimeout);
      cancelAnimationFrame(rafId);
      audio.pause();
      audio.removeEventListener('error', startFallbackTimer);
      audio.removeEventListener('ended', advanceAct);
    };
  }, [actIndex]);

  // Rolling up transition (actIndex === 4 -> 5 after 700ms)
  useEffect(() => {
    if (actIndex !== 4) return;
    const t = window.setTimeout(() => {
      setActIndex(5);
    }, 700);
    return () => window.clearTimeout(t);
  }, [actIndex]);

  const handleSkipStory = () => {
    soundEngine.playButtonClick();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setActIndex(5);
  };

  /**
   * Pure linear horizontal pan across the 3 stitched 21:9 panels (ZERO scale zoom!):
   * - Act 1: 0% -> 33.333%
   * - Act 2: 33.333% -> 66.666%
   * - Act 3: 66.666% -> 100%
   */
  const panelWidthPct = 100 / 3;
  const globalScrollPct =
    actIndex === 1
      ? actProgress * panelWidthPct
      : actIndex === 2
      ? panelWidthPct + actProgress * panelWidthPct
      : actIndex >= 3
      ? panelWidthPct * 2 + actProgress * panelWidthPct
      : 0;

  // Scroll viewport width: opens during Act 0 (12% -> 92%), stays 92% in Acts 1-3, rolls shut in Act 4
  const scrollOpenWidth =
    actIndex === 0
      ? `${10 + actProgress * 82}%`
      : isScrollOpen
      ? '92%'
      : isRollingUp
      ? '0%'
      : '0%';

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center pointer-events-auto">
      {/* Darkening Vignette Over Underlying Tavern Bar (Thor clearly visible in Act 0 & Loot!) */}
      <motion.div
        animate={{
          backgroundColor: isLootPhase
            ? 'rgba(5, 2, 12, 0.55)'
            : actIndex === 0
            ? `rgba(5, 2, 12, ${0.35 + actProgress * 0.45})`
            : 'rgba(5, 2, 12, 0.84)',
        }}
        transition={{ duration: 0.4 }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Top-Right Skip Story Button (Acts 0..4) */}
      {!isLootPhase && (
        <button
          type="button"
          onClick={handleSkipStory}
          className="fixed top-4 right-4 z-[60] flex items-center gap-1.5 px-4 py-2 bg-[#1c0f36]/90 hover:bg-[#2d1654] text-amber-100 border-[3px] border-black shadow-comic font-black text-xs md:text-sm tracking-wider cursor-pointer"
        >
          <span>跳过故事</span>
          <SkipForward className="w-4 h-4" />
        </button>
      )}

      {/* ==================== ACTS 0 ~ 4: PHYSICAL PARCHMENT SCROLL ==================== */}
      {!isLootPhase && (
        <div className="relative z-10 w-full max-w-[1280px] px-4 flex flex-col items-center">
          {/* Scroll Assembly with Left & Right Charred Wooden Rollers */}
          <div
            style={{
              width: scrollOpenWidth,
              transition: isRollingUp ? 'width 0.65s cubic-bezier(0.4, 0, 0.2, 1)' : 'none',
            }}
            className="relative h-[44vh] min-h-[260px] max-h-[420px] flex items-center justify-center"
          >
            {/* Left Ancient Charred Wooden Roller with Red Cord & Norse Runes */}
            <div className="relative z-30 shrink-0 w-7 md:w-9 h-[112%] rounded-full bg-gradient-to-r from-[#1a0e08] via-[#4a2b18] to-[#120905] border-[3px] border-black shadow-[8px_0_24px_rgba(0,0,0,0.92)] flex flex-col items-center justify-between py-3">
              <div className="w-full h-3 bg-[#991b1b] border-y-2 border-black" />
              <div className="text-[10px] font-black text-[#00f0ff]/85 leading-none select-none flex flex-col items-center gap-1">
                <span>ᚠ</span>
                <span>ᚦ</span>
                <span>ᚨ</span>
              </div>
              <div className="w-full h-3 bg-[#991b1b] border-y-2 border-black" />
            </div>

            {/* Unfurled Parchment Window (Pure Horizontal Linear Pan, ZERO Scale Zoom) */}
            <div className="relative flex-1 h-full overflow-hidden border-y-[4px] border-black bg-[#1b120b] shadow-[inset_0_16px_28px_rgba(0,0,0,0.85),inset_0_-16px_28px_rgba(0,0,0,0.85)]">
              {/* Stitched 3-Panel 21:9 Ultra-Wide Scroll Canvas */}
              <div
                style={{
                  width: '300%',
                  transform: `translate3d(-${globalScrollPct}%, 0, 0)`,
                }}
                className="flex h-full will-change-transform"
              >
                {/* Panel 1: Ragnarök / Ark */}
                <div className="w-1/3 h-full shrink-0 relative">
                  {panel01Url ? (
                    <img
                      src={panel01Url}
                      alt="第1幕：方舟焚神计划"
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <WoodcutPlaceholderPanel
                      index={1}
                      title="方舟焚神计划"
                      filename="scroll_panel_01_ragnarok.png"
                      accent="#ffb703"
                    />
                  )}
                </div>

                {/* Panel 2: Shattered Bifrost & Corruption */}
                <div className="w-1/3 h-full shrink-0 relative">
                  {panel02Url ? (
                    <img
                      src={panel02Url}
                      alt="第2幕：粉碎彩虹桥与虚无侵蚀"
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <WoodcutPlaceholderPanel
                      index={2}
                      title="碎桥背名 · 虚无毒侵"
                      filename="scroll_panel_02_corruption.png"
                      accent="#b829ff"
                    />
                  )}
                </div>

                {/* Panel 3: Tavern of the Abyss */}
                <div className="w-1/3 h-full shrink-0 relative">
                  {panel03Url ? (
                    <img
                      src={panel03Url}
                      alt="第3幕：退守归墟酒馆"
                      className="w-full h-full object-cover block"
                    />
                  ) : (
                    <WoodcutPlaceholderPanel
                      index={3}
                      title="归墟酒馆的微光"
                      filename="scroll_panel_03_tavern.png"
                      accent="#00f0ff"
                    />
                  )}
                </div>
              </div>

              {/* Singed Top & Bottom Jagged Parchment Edge Vignette */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-5 z-10"
                style={{
                  background:
                    'linear-gradient(to bottom, rgba(12,6,3,0.92), transparent)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-5 z-10"
                style={{
                  background:
                    'linear-gradient(to top, rgba(12,6,3,0.92), transparent)',
                }}
              />

              {/* Real-Time Canvas Ember / Purple-Arc Particle Layer */}
              {isScrollOpen && <ScrollParticleCanvas actIndex={actIndex} />}
            </div>

            {/* Right Ancient Charred Wooden Roller with Red Cord & Norse Runes */}
            <div className="relative z-30 shrink-0 w-7 md:w-9 h-[112%] rounded-full bg-gradient-to-l from-[#1a0e08] via-[#4a2b18] to-[#120905] border-[3px] border-black shadow-[-8px_0_24px_rgba(0,0,0,0.92)] flex flex-col items-center justify-between py-3">
              <div className="w-full h-3 bg-[#991b1b] border-y-2 border-black" />
              <div className="text-[10px] font-black text-[#ffb703]/85 leading-none select-none flex flex-col items-center gap-1">
                <span>ᚱ</span>
                <span>ᚲ</span>
                <span>ᛟ</span>
              </div>
              <div className="w-full h-3 bg-[#991b1b] border-y-2 border-black" />
            </div>
          </div>

          {/* Bottom Fixed Dark-Parchment Cinema Subtitle Bar */}
          {currentMeta && (
            <div className="mt-7 w-full max-w-3xl bg-[#140d09]/95 border-[3px] border-[#5c4028] shadow-[0_10px_30px_rgba(0,0,0,0.95),0_0_0_2px_#000] px-6 py-4 relative overflow-hidden">
              {/* Thin Sync Progress Bar Along Top Edge */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-black/80">
                <div
                  style={{ width: `${Math.round(actProgress * 100)}%` }}
                  className="h-full bg-gradient-to-r from-[#ffb703] via-[#ff6b00] to-[#00f0ff]"
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-black tracking-widest text-[#ffb703] mb-1.5">
                <span>{currentMeta.title}</span>
                <span className="text-amber-200/60">ACT 0{actIndex} / 03</span>
              </div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={actIndex}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="text-sm md:text-base font-bold text-[#f5e6cc] leading-relaxed text-center"
                >
                  {currentMeta.subtitle}
                </motion.p>
              </AnimatePresence>
            </div>
          )}
        </div>
      )}

      {/* ==================== FINAL LOOT MODAL: 【残响雷霆酒晶】 (Unfurled Dark Parchment Scroll) ==================== */}
      <AnimatePresence>
        {isLootPhase && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="relative z-20 max-w-xl w-[92vw]"
          >
            {/* Top Charred Wooden Scroll Roller */}
            <div className="h-5 w-[104%] -ml-[2%] bg-gradient-to-b from-[#4a2b18] via-[#27150b] to-[#120905] border-[3px] border-[#09090b] shadow-[0_4px_12px_rgba(0,0,0,0.9)] flex items-center justify-between px-4">
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
              <span className="font-engraved text-[9px] text-[#ffb703]/85 tracking-[0.25em]">
                RELIC UNLOCKED
              </span>
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
            </div>

            {/* Scroll Body */}
            <div className="ink-panel p-6 text-center border-y-0">
              <div className="parchment-tag inline-flex items-center gap-1.5 px-3 py-0.5 text-xs font-black tracking-widest mb-3">
                <Award className="w-3.5 h-3.5" /> 净化心魔 · 战利品结算
              </div>

              {/* Hexagonal Crystal Relic Emblem */}
              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="mx-auto my-3 w-20 h-20 hex-rune-token bg-gradient-to-br from-[#00f0ff] via-[#b829ff] to-[#ffb703] flex items-center justify-center text-[#09090b] shadow-[0_0_28px_rgba(0,240,255,0.65)]"
              >
                <Zap className="w-10 h-10 stroke-[2.8]" />
              </motion.div>

              <h2 className="font-calligraphy text-3xl font-black text-[#ffb703] comic-text-stroke-sm tracking-wider">
                【残响雷霆酒晶】
              </h2>
              <p className="mt-1 text-xs font-black text-[#38bdf8] flex items-center justify-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> 索尔恢复清明 · 归墟酒馆迎来第一位常驻神明客卿
              </p>

              <div className="mt-4 bg-[#0f0c0a] border-[2.5px] border-[#09090b] p-3.5 text-xs md:text-sm text-[#e7dcc8] leading-relaxed font-medium">
                已永久解锁索尔本命基酒 <span className="font-black text-[#ffb703]">【阿斯加德雷霆蜜酒】</span>：
                每回合首次填满 3 格灵魂酒杯时，追加 <span className="font-black text-[#38bdf8]">25 点雷霆真实伤害</span> 并恢复 <span className="font-black text-[#4ade80]">5 点吧台结界</span>！
              </div>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playButtonClick();
                  onPlayAgain();
                }}
                className="mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-b from-[#f5d061] via-[#d99b26] to-[#854d0e] hover:brightness-110 text-[#09090b] border-[3px] border-[#09090b] shadow-[4px_5px_0px_#09090b] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none font-black text-base tracking-wider cursor-pointer transition-all"
              >
                <RotateCcw className="w-5 h-5 stroke-[3]" />
                <span>再来一局（切换流派 / 体验雷霆蜜酒）</span>
              </button>
            </div>

            {/* Bottom Charred Wooden Scroll Roller */}
            <div className="h-5 w-[104%] -ml-[2%] bg-gradient-to-t from-[#4a2b18] via-[#27150b] to-[#120905] border-[3px] border-[#09090b] shadow-[0_6px_14px_rgba(0,0,0,0.95)] flex items-center justify-between px-4">
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
              <span className="text-[10px] text-[#d6cbb5]/60 font-black tracking-widest">
                ᚠ ᚦ ᚨ ᚱ ᚲ ᛟ
              </span>
              <span className="w-2.5 h-full bg-[#991b1b] border-x-2 border-[#09090b]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
