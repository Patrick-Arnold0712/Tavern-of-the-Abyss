/**
 * Mythic Dark Tavern Acoustic Web Audio Synthesizer
 * Zero chiptune/arcade oscillators: uses resonant crystal glass partials,
 * deep Nordic war-drum sub-bass, low-passed thunder/flame noise, and a warm
 * dark-hall feedback delay tail for a Hades / Darkest Dungeon atmosphere.
 */

import { ASSETS_MANIFEST } from '../config/assetsManifest';

export type BgmScene = 'tavern' | 'battle' | 'rift';

type SfxSampleKey =
  | 'hit_punch'
  | 'hit_heavy'
  | 'boss_slam'
  | 'glass_shatter'
  | 'ice_clink'
  | 'ice_reflect'
  | 'shield_clang'
  | 'service_bell'
  | 'wood_thud';

const SFX_SAMPLE_URLS: Record<SfxSampleKey, string> = {
  hit_punch: './assets/audio/sfx/sfx_hit_punch.ogg',
  hit_heavy: './assets/audio/sfx/sfx_hit_heavy.ogg',
  boss_slam: './assets/audio/sfx/sfx_boss_slam.ogg',
  glass_shatter: './assets/audio/sfx/sfx_glass_shatter.ogg',
  ice_clink: './assets/audio/sfx/sfx_ice_clink.ogg',
  ice_reflect: './assets/audio/sfx/sfx_ice_reflect.ogg',
  shield_clang: './assets/audio/sfx/sfx_shield_clang.ogg',
  service_bell: './assets/audio/sfx/sfx_service_bell.ogg',
  wood_thud: './assets/audio/sfx/sfx_wood_thud.ogg',
};

export const BGM_META: Record<BgmScene, { label: string; subtitle: string; url: string; baseVolume: number }> = {
  tavern: {
    label: '归墟夜话',
    subtitle: 'Smoky Female Vocal',
    url: ASSETS_MANIFEST.audio.bgmTavern,
    baseVolume: 0.42,
  },
  battle: {
    label: '心魔对决',
    subtitle: '重低音加强版',
    url: ASSETS_MANIFEST.audio.bgmBattle,
    baseVolume: 0.44,
  },
  rift: {
    label: '时间裂隙',
    subtitle: '北欧民谣与虚空竖琴',
    url: ASSETS_MANIFEST.audio.bgmRift,
    baseVolume: 0.44,
  },
};

const BGM_SOURCES = BGM_META;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: DelayNode | null = null;
  private _muted = false;

  // Scene BGM state (smooth crossfade + autoplay unlock + voiceover ducking + Gramophone lock)
  private bgmElements = new Map<BgmScene, HTMLAudioElement>();
  private currentBgm: BgmScene | null = null;
  private desiredBgm: BgmScene | null = null;
  private lockedBgm: BgmScene | null = null;
  private lastAutoScene: BgmScene = 'tavern';
  private duckLevel = 1.0;
  private bgmFadeRaf = 0;
  private unlockBound = false;
  private bgmListeners = new Set<() => void>();
  private sfxBuffers = new Map<SfxSampleKey, AudioBuffer>();
  private sfxLoading = new Set<SfxSampleKey>();

  private preloadSfx(key: SfxSampleKey) {
    if (this.sfxBuffers.has(key) || this.sfxLoading.has(key)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.sfxLoading.add(key);
    fetch(SFX_SAMPLE_URLS[key])
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
      .then((arr) => ctx.decodeAudioData(arr))
      .then((buf) => {
        this.sfxBuffers.set(key, buf);
      })
      .catch(() => {
        // Fallback to procedural Web Audio synth if sample unavailable
      })
      .finally(() => {
        this.sfxLoading.delete(key);
      });
  }

  /** Play a real CC0 Kenney Impact audio sample with polyphony, pitch control, and dark-hall reverb */
  private playSample(key: SfxSampleKey, volume = 0.72, playbackRate = 1.0, withReverb = true): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    const buf = this.sfxBuffers.get(key);
    if (!buf) {
      this.preloadSfx(key);
      return false;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    this.connectOut(gain, withReverb);
    src.start(ctx.currentTime);
    return true;
  }

  public subscribeBgm(fn: () => void): () => void {
    this.bgmListeners.add(fn);
    return () => {
      this.bgmListeners.delete(fn);
    };
  }

  private notifyBgmChange() {
    this.bgmListeners.forEach((fn) => fn());
  }

  public getActiveBgm(): BgmScene {
    return this.lockedBgm ?? this.desiredBgm ?? this.lastAutoScene;
  }

  public getLockedBgm(): BgmScene | null {
    return this.lockedBgm;
  }

  /** Manual Gramophone switcher: pass a scene to lock it (400ms crossfade), or null to restore auto scene switching */
  public setManualBgm(scene: BgmScene | null) {
    this.lockedBgm = scene;
    const target = scene ?? this.lastAutoScene;
    this.startBgmInternal(target, 400);
    this.notifyBgmChange();
  }

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(val: boolean) {
    this._muted = val;
    if (val) {
      this.stopFadeLoop();
      this.bgmElements.forEach((audio) => {
        audio.volume = 0;
        if (!audio.paused) audio.pause();
      });
    } else if (this.desiredBgm) {
      const target = this.desiredBgm;
      this.currentBgm = null;
      this.playBgm(target, 500);
    }
  }

  private getOrCreateBgm(scene: BgmScene): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    let audio = this.bgmElements.get(scene);
    if (!audio) {
      audio = new Audio(BGM_SOURCES[scene].url);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      this.bgmElements.set(scene, audio);
    }
    return audio;
  }

  private bindAutoplayUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlock = () => {
      if (this._muted || !this.desiredBgm) return;
      const active = this.getOrCreateBgm(this.desiredBgm);
      if (active && active.paused) {
        const target = this.desiredBgm;
        this.currentBgm = null;
        this.playBgm(target, 700);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  private stopFadeLoop() {
    if (this.bgmFadeRaf) {
      cancelAnimationFrame(this.bgmFadeRaf);
      this.bgmFadeRaf = 0;
    }
  }

  /**
   * Auto scene-driven BGM crossfade (honors manual Gramophone lock if set).
   */
  public playBgm(scene: BgmScene, fadeMs = 850) {
    this.lastAutoScene = scene;
    if (this.lockedBgm) {
      // User manually locked a track on the Gramophone — keep playing locked track
      this.startBgmInternal(this.lockedBgm, 400);
      return;
    }
    this.startBgmInternal(scene, fadeMs);
    this.notifyBgmChange();
  }

  private startBgmInternal(scene: BgmScene, fadeMs = 400) {
    this.desiredBgm = scene;
    this.bindAutoplayUnlock();

    if (this._muted) return;

    const nextAudio = this.getOrCreateBgm(scene);
    if (!nextAudio) return;

    // Already playing this exact scene track — just ensure volume matches duckLevel
    if (this.currentBgm === scene && !nextAudio.paused) {
      this.fadeBgmVolumes(scene, 350);
      return;
    }

    const prevScene = this.currentBgm;
    this.currentBgm = scene;

    // Start incoming track (if browser blocks autoplay before first click, unlock listener retries)
    nextAudio.play().then(
      () => {
        this.fadeBgmVolumes(scene, fadeMs, prevScene);
      },
      () => {
        // Blocked by browser autoplay policy until first user interaction
        this.currentBgm = null;
      }
    );
  }

  private fadeBgmVolumes(activeScene: BgmScene, durationMs: number, prevScene?: BgmScene | null) {
    this.stopFadeLoop();
    const startTime = performance.now();
    const duration = Math.max(80, durationMs);

    const startVolumes = new Map<BgmScene, number>();
    this.bgmElements.forEach((audio, key) => {
      startVolumes.set(key, audio.volume);
    });

    const tick = (now: number) => {
      if (this._muted) {
        this.bgmFadeRaf = 0;
        return;
      }
      const t = Math.min(1, (now - startTime) / duration);
      // Smooth cubic ease-in-out
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      this.bgmElements.forEach((audio, key) => {
        const from = startVolumes.get(key) ?? 0;
        const target =
          key === activeScene
            ? BGM_SOURCES[key].baseVolume * this.duckLevel
            : 0;
        const nextVol = Math.max(0, Math.min(1, from + (target - from) * ease));
        audio.volume = nextVol;

        if (t >= 1 && key !== activeScene && !audio.paused) {
          audio.pause();
          // Reset non-active track to beginning only if it wasn't just paused briefly
          if (key === prevScene && key === 'battle') {
            audio.currentTime = 0;
          }
        }
      });

      if (t < 1) {
        this.bgmFadeRaf = requestAnimationFrame(tick);
      } else {
        this.bgmFadeRaf = 0;
      }
    };

    this.bgmFadeRaf = requestAnimationFrame(tick);
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.85;
        this.masterGain.connect(this.ctx.destination);

        // Subtle dark-hall cavern tail (filtered stereo-like feedback delay)
        const delay = this.ctx.createDelay(0.5);
        delay.delayTime.value = 0.14;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.24;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1350;
        const wet = this.ctx.createGain();
        wet.gain.value = 0.28;

        delay.connect(lp);
        lp.connect(feedback);
        feedback.connect(delay);
        lp.connect(wet);
        wet.connect(this.masterGain);

        this.reverbSend = delay;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private connectOut(node: AudioNode, withReverb = true) {
    if (!this.masterGain) return;
    node.connect(this.masterGain);
    if (withReverb && this.reverbSend) {
      node.connect(this.reverbSend);
    }
  }

  /** Helper: play a warm filtered noise burst (parchment, flame whoosh, thunder rumble) */
  private playFilteredNoise(
    duration: number,
    startFreq: number,
    endFreq: number,
    volume: number,
    filterType: BiquadFilterType = 'lowpass',
    q = 1.0,
    withReverb = true
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink/brown-tinted smooth noise
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 3.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.03, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    this.connectOut(gain, withReverb);
    src.start(now);
  }

  /** Helper: deep mythic war-drum / cello sub-thump */
  private playWarDrum(startFreq: number, endFreq: number, duration: number, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration * 0.75);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    this.connectOut(gain, true);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  /** Smoothly duck master synth gain & active BGM volume (e.g. down to 15% during voiceover narration) */
  public setDucking(level: number) {
    const clamped = Math.max(0.05, Math.min(1.0, level));
    this.duckLevel = clamped;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.85 * clamped, this.ctx.currentTime, 0.25);
    }
    if (this.currentBgm && !this._muted) {
      this.fadeBgmVolumes(this.currentBgm, 500);
    }
  }

  /** Hover is intentionally silent to prevent audio clutter */
  public playCardHover() {
    // Kept silent for calm, non-fatiguing UX
  }

  /** Soft parchment card slide on new turn */
  public playCardDraw() {
    this.playFilteredNoise(0.14, 900, 420, 0.14, 'bandpass', 1.2, false);
  }

  /** Realistic crystal glass + ice clink (CC0 Kenney glass sample + warm pitch climb 1/3 -> 2/3 -> 3/3) */
  public playIceClink(fillLevel: 1 | 2 | 3) {
    const pitchRates = [0.92, 1.08, 1.26];
    this.playSample('ice_clink', 0.68, pitchRates[Math.min(fillLevel - 1, 2)], true);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Dark mythic D-minor crystal harmonics: D5 -> F5 -> A5
    const fundamentals = [587.33, 698.46, 880.0];
    const f0 = fundamentals[Math.min(fillLevel - 1, 2)];

    // Crystal glass partials (1x, 2.756x) for authentic glassware ring
    [
      { ratio: 1.0, vol: 0.16, dur: 0.42 },
      { ratio: 2.756, vol: 0.06, dur: 0.22 },
    ].forEach(({ ratio, vol, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0 * ratio, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      this.connectOut(gain, true);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });

    // Subtle soft ice clink tap
    this.playFilteredNoise(0.06, 2200, 1200, 0.08, 'bandpass', 3.0, false);

    // Warm dark fifth resonance on full 3/3 cup
    if (fillLevel === 3) {
      const fifth = ctx.createOscillator();
      const fGain = ctx.createGain();
      fifth.type = 'triangle';
      fifth.frequency.setValueAtTime(f0 * 1.5, now + 0.05);
      fGain.gain.setValueAtTime(0.001, now + 0.05);
      fGain.gain.linearRampToValueAtTime(0.11, now + 0.09);
      fGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      fifth.connect(fGain);
      this.connectOut(fGain, true);
      fifth.start(now + 0.05);
      fifth.stop(now + 0.58);
    }
  }

  /** Soft muffled cocktail shaker swirl before serve */
  public playGlassShake() {
    this.playFilteredNoise(0.22, 1600, 750, 0.14, 'bandpass', 1.8, false);
    setTimeout(() => {
      if (!this.muted) this.playFilteredNoise(0.18, 1900, 900, 0.12, 'bandpass', 1.8, false);
    }, 130);
  }

  /** Gentle low wood/glass tap when withdrawing a card */
  public playWithdraw() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    this.connectOut(gain, false);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  /**
   * Mythic Dark-Tavern Ascending Combo Scale (D-minor / Dorian: D4 -> F4 -> A4 -> D5 -> F5)
   * Warm bell-harp chime + deep war-drum impact — Balatro escalation without 8-bit buzz.
   */
  public playBalatroStep(stepIndex: number, isCrit = false) {
    const rate = 0.92 + Math.min(stepIndex, 5) * 0.08;
    this.playSample(isCrit ? 'hit_heavy' : 'hit_punch', isCrit ? 0.85 : 0.72, rate, true);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const scale = [293.66, 349.23, 440.0, 587.33, 698.46, 880.0];
    const freq = scale[Math.min(stepIndex, scale.length - 1)];

    // Deep resonant drum thump underneath
    this.playWarDrum(isCrit ? 120 : 98, 42, isCrit ? 0.34 : 0.22, isCrit ? 0.36 : 0.24);

    // Warm mythic harp/bell fundamental + octave overtone
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isCrit ? 2200 : 1500, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.45);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isCrit ? 0.26 : 0.19, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.6 : 0.42));

    osc.connect(filter);
    filter.connect(gain);
    this.connectOut(gain, true);
    osc.start(now);
    osc.stop(now + 0.64);

    // Soft octave bell shimmer
    const over = ctx.createOscillator();
    const oGain = ctx.createGain();
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 2, now + 0.01);
    oGain.gain.setValueAtTime(0.001, now + 0.01);
    oGain.gain.linearRampToValueAtTime(isCrit ? 0.14 : 0.09, now + 0.025);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    over.connect(oGain);
    this.connectOut(oGain, true);
    over.start(now + 0.01);
    over.stop(now + 0.4);
  }

  public playActionCard() {
    this.playFilteredNoise(0.18, 1200, 500, 0.16, 'bandpass', 1.4, true);
  }

  /** Soft crystal swirl for Bar Spoon Stir */
  public playStir() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880.0].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.13, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.38);
      osc.connect(gain);
      this.connectOut(gain, true);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.4);
    });
  }

  /** Deep dark flame whoosh for Caramel Torch */
  public playIgnite() {
    this.playWarDrum(110, 48, 0.28, 0.25);
    this.playFilteredNoise(0.38, 680, 180, 0.32, 'lowpass', 1.2, true);
  }

  /** Low ember crackle for burning a card */
  public playBurnCard() {
    this.playFilteredNoise(0.28, 950, 260, 0.22, 'lowpass', 1.0, true);
  }

  /** Heavy Nordic war-hammer thunder impact (CC0 Kenney heavy metal slam + war-drum sub) */
  public playBossHit(isHeavy = false) {
    this.playSample(isHeavy ? 'boss_slam' : 'hit_heavy', isHeavy ? 0.92 : 0.76, isHeavy ? 0.84 : 0.98, true);
    this.playWarDrum(isHeavy ? 96 : 115, 32, isHeavy ? 0.55 : 0.3, isHeavy ? 0.44 : 0.28);
    this.playFilteredNoise(
      isHeavy ? 0.55 : 0.26,
      isHeavy ? 540 : 620,
      90,
      isHeavy ? 0.32 : 0.18,
      'lowpass',
      0.9,
      true
    );
  }

  /** Crystalline dark-frost counter chime (CC0 Kenney ice-pick strike + frost overtone) */
  public playIceReflect() {
    this.playSample('ice_reflect', 0.78, 1.12, true);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880.0, 1174.66].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.035);
      gain.gain.setValueAtTime(0.001, now + i * 0.035);
      gain.gain.linearRampToValueAtTime(0.14, now + i * 0.035 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.32);
      osc.connect(gain);
      this.connectOut(gain, true);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.35);
    });
  }

  /** Resonant thunder-shield shatter (CC0 Kenney heavy glass shatter + war-drum) */
  public playShieldBreak() {
    this.playSample('glass_shatter', 0.9, 0.95, true);
    this.playWarDrum(130, 38, 0.4, 0.34);
    this.playFilteredNoise(0.42, 2400, 320, 0.22, 'bandpass', 0.8, true);
  }

  /** Warm metallic barrier chime (CC0 Kenney plate clang) */
  public playShieldGain() {
    this.playSample('shield_clang', 0.58, 1.06, true);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(349.23, now);
    osc.frequency.exponentialRampToValueAtTime(440.0, now + 0.16);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    this.connectOut(gain, true);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  /** Heavy tavern door boom + warm mythic D-minor chord */
  public playDoorOpen() {
    (Object.keys(SFX_SAMPLE_URLS) as SfxSampleKey[]).forEach((k) => this.preloadSfx(k));
    this.playSample('wood_thud', 0.78, 0.82, true);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playWarDrum(88, 36, 0.42, 0.32);

    [293.66, 349.23, 440.0, 587.33].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.06 + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + 0.06 + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.09 + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7 + idx * 0.08);
      osc.connect(gain);
      this.connectOut(gain, true);
      osc.start(now + 0.06 + idx * 0.08);
      osc.stop(now + 0.75 + idx * 0.08);
    });
  }

  /** Epic mythic thunder-hammer shatter + resonant D-major resolution chord */
  public playShatterVictory() {
    this.playSample('glass_shatter', 0.95, 0.78, true);
    this.playSample('boss_slam', 0.85, 0.72, true);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.playWarDrum(100, 28, 0.75, 0.5);
    this.playFilteredNoise(0.65, 1800, 140, 0.34, 'lowpass', 0.8, true);

    // Dark D-minor resolving into radiant D-major mythic brass/harp chord
    [293.66, 369.99, 440.0, 587.33, 739.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.22 + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + 0.22 + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.13, now + 0.28 + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
      osc.connect(gain);
      this.connectOut(gain, true);
      osc.start(now + 0.22 + i * 0.07);
      osc.stop(now + 1.9);
    });
  }

  /** Crisp tarnished brass service bell ring when pressing 【递酒】 */
  public playServiceBell() {
    if (this.playSample('service_bell', 0.75, 1.08, true)) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1174.66, 2349.32, 3520.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.06 / i, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (i === 0 ? 0.75 : 0.4));
      osc.connect(gain);
      this.connectOut(gain, true);
      osc.start(now);
      osc.stop(now + 0.8);
    });
  }

  /** Muffled wooden barrel thud + acid fizz when dropping a card into the Slop Bucket */
  public playBucketThud() {
    this.playSample('wood_thud', 0.78, 0.9, false);
    this.playWarDrum(115, 44, 0.22, 0.24);
    this.playFilteredNoise(0.28, 720, 220, 0.16, 'bandpass', 1.4, false);
  }

  /** Subtle muted dark wooden tap for UI buttons */
  public playButtonClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    this.connectOut(gain, false);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}

export const soundEngine = new SoundEngine();
