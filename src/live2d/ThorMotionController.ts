import { Physics3Engine } from './Physics3Engine';
import { Physics3ChainOutput, ThorLive2DParams, ThorMotionName } from './types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) ** 3;
}

/**
 * ThorMotionController
 * Implements all 6 standardized combat motions & expressions for Thor's Inner Demon:
 * 1. idle_drunk (3.6s breath, 5.2s drunk sway, -0.18 head tilt, mouse focus, 4~6s lazy blink)
 * 2. watch_cup (glass >= 66% -> forward lean -0.5, scale 1.03, focus cup, brows -0.7, 1.5x eye glow)
 * 3. drink (1.4s: 0-0.4s raise arm -> 0.4-1.0s guzzle +0.85 head back -> 1.0-1.4s slam + chest/throat shader ripple)
 * 4. hit (0.38s interruptible: 0-0.08s B&W invert contrast(2.2) + shake, 0-0.12s +0.9 back/±0.75 tilt -> 0.12-0.38s spring whip)
 * 5. charge_roar (1.2s: 0-0.3s crouch -> 0.3-1.2s roar +0.75 head, mouth 1.0, camera zoom)
 * 6. rage_transform (permanent HP < 50%: ParamRageMode 0->1 in 0.5s, 1.6x breath, +50% physics, cyan/purple flicker)
 */
export class ThorMotionController {
  public readonly physics = new Physics3Engine();

  private elapsed = 0;
  private breathPhase = 0;

  // Base continuous state
  private watchCupActive = false;
  private rageTarget = 0;
  private rageValue = 0;

  // Gaze focus target (-1..1)
  private focusTargetX = 0;
  private focusTargetY = 0;
  private focusCurrentX = 0;
  private focusCurrentY = 0;

  // Lazy blink timer (4~6s)
  private nextBlinkAt = 4.2;
  private blinkTimer = -1;

  // Active one-shot motion overrides
  private drinkTimer = -1;
  private drinkRippleMode = 0; // 0 = cyan, 1 = flame

  private hitTimer = -1;
  private hitTiltDir = 1;

  private roarTimer = -1;

  public currentMotion: ThorMotionName = 'idle_drunk';

  public params: ThorLive2DParams = {
    ParamAngleX: 0,
    ParamAngleY: 0,
    ParamAngleZ: -0.18,
    ParamBodyAngleX: 0,
    ParamBodyAngleY: 0,
    ParamBodyAngleZ: 0,
    ParamEyeLOpen: 0.85,
    ParamEyeROpen: 0.85,
    ParamEyeBallX: 0,
    ParamEyeBallY: 0,
    ParamBrowLY: 0,
    ParamBrowRY: 0,
    ParamMouthOpenY: 0,
    ParamMouthForm: 0,
    ParamArmRightLift: 0,
    ParamModelScale: 1.0,
    ParamEyeGlowIntensity: 1.0,
    ParamRuneFlickerFreq: 1.0,
    ParamDrinkRipple: 0,
    ParamDrinkRippleMode: 0,
    ParamHitInvert: 0,
    ParamRageMode: 0,
    PoseFrontWeight: 0,
    PoseRoarWeight: 0,
    MicroShakeX: 0,
    MicroShakeY: 0,
  };

  public physicsOut: Physics3ChainOutput = {
    hairFrontX: 0,
    hairFrontY: 0,
    beardBraidsX: 0,
    beardBraidsY: 0,
    shoulderFurY: 0,
    chainsLightningX: 0,
    chainsLightningY: 0,
  };

  /** Set real-time gaze focus (normalized -1..1) for mouse tracking or cup locking */
  public focus(normX: number, normY: number) {
    this.focusTargetX = Math.max(-1, Math.min(1, normX));
    this.focusTargetY = Math.max(-1, Math.min(1, normY));
  }

  /** Motion 2: toggle watch_cup when Soul Glass reaches 66% or 100% OVERLOAD */
  public setWatchCup(active: boolean) {
    this.watchCupActive = active;
  }

  /** Motion 3: trigger 1.4s drink animation when player clicks Serve */
  public triggerDrink(isFlameDominant: boolean) {
    this.drinkTimer = 0;
    this.drinkRippleMode = isFlameDominant ? 1 : 0;
    this.roarTimer = -1;
    this.physics.injectImpulse(0.4, -0.6);
  }

  /** Motion 4: trigger 0.38s interruptible hit stagger (supports rapid multi-hit retrigger!) */
  public triggerHit() {
    this.hitTimer = 0;
    this.drinkTimer = -1;
    this.hitTiltDir = Math.random() < 0.5 ? -1 : 1;
    // Strong impulse for violent Physics3 secondary whip on hair, beard, fur & chains
    this.physics.injectImpulse(this.hitTiltDir * 4.2, -3.4);
  }

  /** Motion 5: trigger 1.2s charge_roar for Boss Storm Drinking / Ragnarök */
  public triggerChargeRoar() {
    this.roarTimer = 0;
    this.drinkTimer = -1;
    this.physics.injectImpulse(0, 2.2);
  }

  /** Motion 6: permanent rage_transform when Boss HP < 50% (0.5s smooth transition) */
  public setRageMode(active: boolean) {
    this.rageTarget = active ? 1 : 0;
  }

  /** Reset controller on battle restart */
  public reset() {
    this.watchCupActive = false;
    this.rageTarget = 0;
    this.rageValue = 0;
    this.drinkTimer = -1;
    this.hitTimer = -1;
    this.roarTimer = -1;
    this.currentMotion = 'idle_drunk';
  }

  /** Step controller and Physics3 solver each animation frame */
  public update(dt: number): { params: ThorLive2DParams; physics: Physics3ChainOutput } {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.elapsed += safeDt;

    // 6. Smooth ParamRageMode interpolation over 0.5s
    if (this.rageValue !== this.rageTarget) {
      const step = safeDt / 0.5;
      if (this.rageValue < this.rageTarget) {
        this.rageValue = Math.min(this.rageTarget, this.rageValue + step);
      } else {
        this.rageValue = Math.max(this.rageTarget, this.rageValue - step);
      }
    }

    // Breathing phase: 3.6s period normally, 1.6x faster in Rage Mode
    const breathSpeed = ((Math.PI * 2) / 3.6) * (1 + this.rageValue * 0.6);
    this.breathPhase += safeDt * breathSpeed;

    // Smooth gaze tracking
    this.focusCurrentX = lerp(this.focusCurrentX, this.focusTargetX, safeDt * 7);
    this.focusCurrentY = lerp(this.focusCurrentY, this.focusTargetY, safeDt * 7);

    // Lazy blink every 4~6 seconds (0.85 -> 0.1 -> 0.85)
    let eyeOpen = 0.85;
    if (this.blinkTimer >= 0) {
      this.blinkTimer += safeDt;
      const blinkDur = 0.32;
      if (this.blinkTimer >= blinkDur) {
        this.blinkTimer = -1;
        this.nextBlinkAt = this.elapsed + 4 + Math.random() * 2;
      } else {
        const half = blinkDur / 2;
        const p =
          this.blinkTimer < half
            ? this.blinkTimer / half
            : 1 - (this.blinkTimer - half) / half;
        eyeOpen = lerp(0.85, 0.1, p);
      }
    } else if (this.elapsed >= this.nextBlinkAt) {
      this.blinkTimer = 0;
    }

    // ==================== 1. BASE: idle_drunk ====================
    // ParamBodyAngleY: -0.3 ~ +0.4 over 3.6s breath
    const breathNorm = Math.sin(this.breathPhase); // -1..1
    let bodyY = 0.05 + breathNorm * 0.35; // -0.30 .. +0.40
    // ParamBodyAngleZ: -0.25 ~ +0.25 over 5.2s drunken sway
    let bodyZ = Math.sin((this.elapsed * Math.PI * 2) / 5.2) * 0.25;
    let bodyX = this.focusCurrentX * 0.12;
    let angleX = this.focusCurrentX * 0.35;
    let angleY = this.focusCurrentY * 0.22;
    let angleZ = -0.18 + Math.sin((this.elapsed * Math.PI * 2) / 5.2 - 0.4) * 0.06;
    let browY = -0.15;
    let mouthOpen = 0;
    let mouthForm = -0.1;
    let armLift = 0;
    let scale = 1.0;
    let eyeGlow = 1.0;
    let runeFreq = 1.0 + this.rageValue * 1.2;
    let drinkRipple = 0;
    let hitInvert = 0;
    let frontWeight = 0;
    let roarWeight = 0;
    let microShakeX = 0;
    let microShakeY = 0;

    this.currentMotion = this.rageValue > 0.5 ? 'rage_transform' : 'idle_drunk';

    // ==================== 2. OVERLAY: watch_cup (66% / 100%) ====================
    if (this.watchCupActive) {
      this.currentMotion = 'watch_cup';
      bodyY = -0.5 + breathNorm * 0.12;
      bodyZ *= 0.25;
      angleZ = 0; // Head straightens to stare directly at the Soul Glass
      angleX = this.focusCurrentX * 0.25;
      angleY = -0.22; // Looking down toward cup
      scale = 1.03;
      browY = -0.7;
      eyeOpen = 0.96;
      eyeGlow = 1.5;
      runeFreq = 2.6;
      frontWeight = 1.0;
    }

    // ==================== 3. ONE-SHOT: drink (1.4s) ====================
    if (this.drinkTimer >= 0) {
      this.drinkTimer += safeDt;
      const t = this.drinkTimer;
      if (t >= 1.4) {
        this.drinkTimer = -1;
      } else {
        this.currentMotion = 'drink';
        frontWeight = 0;
        if (t < 0.4) {
          // Stage A (0.0s ~ 0.4s): raise tankard arm toward face, head dips slightly
          const k = easeOutCubic(t / 0.4);
          armLift = k;
          angleY = lerp(angleY, -0.24, k);
          angleZ = lerp(angleZ, -0.05, k);
        } else if (t < 1.0) {
          // Stage B (0.4s ~ 1.0s): head throws back (+0.85), body leans back (+0.45), mouth opens 0.8
          const k = easeOutCubic((t - 0.4) / 0.3);
          armLift = 1.0;
          angleY = lerp(-0.24, 0.85, k);
          bodyY = lerp(bodyY, 0.45, k);
          mouthOpen = lerp(0, 0.8, k);
          eyeOpen = 0.25;
          if (t < 0.48) {
            this.physics.injectImpulse(-0.3, -1.2);
          }
        } else {
          // Stage C (1.0s ~ 1.4s): snap head back to neutral + rising chest/throat shader ripple
          const k = (t - 1.0) / 0.4;
          const snap = easeOutCubic(Math.min(1, k * 2.2));
          armLift = lerp(1.0, 0, snap);
          angleY = lerp(0.85, 0.0, snap);
          bodyY = lerp(0.45, -0.1, snap);
          mouthOpen = lerp(0.8, 0.1, snap);
          drinkRipple = k; // 0 -> 1 rising ripple across chest & throat
          eyeGlow = 1.6;
        }
      }
    }

    // ==================== 5. ONE-SHOT: charge_roar (1.2s) ====================
    if (this.roarTimer >= 0) {
      this.roarTimer += safeDt;
      const t = this.roarTimer;
      if (t >= 1.2) {
        this.roarTimer = -1;
      } else {
        this.currentMotion = 'charge_roar';
        if (t < 0.3) {
          // 0.0s ~ 0.3s: shoulders hunched, head dips to gather power
          const k = easeOutCubic(t / 0.3);
          angleY = lerp(angleY, -0.42, k);
          bodyY = lerp(bodyY, -0.35, k);
          browY = -0.85;
          scale = lerp(1.0, 1.04, k);
          roarWeight = k * 0.45;
        } else {
          // 0.3s ~ 1.2s: head snaps up roaring (+0.75), mouth 1.0, camera zoom-in
          const k = easeOutCubic(Math.min(1, (t - 0.3) / 0.2));
          const fade = t > 0.95 ? 1 - (t - 0.95) / 0.25 : 1;
          angleY = lerp(-0.42, 0.75, k) * fade;
          bodyY = lerp(-0.35, 0.35, k) * fade;
          mouthOpen = 1.0 * fade;
          browY = -0.9;
          eyeGlow = 1.9;
          runeFreq = 3.5;
          scale = 1.0 + 0.09 * k * fade;
          roarWeight = k * fade;
          microShakeX = (Math.random() - 0.5) * 0.012 * fade;
          microShakeY = (Math.random() - 0.5) * 0.012 * fade;
        }
      }
    }

    // ==================== 4. HIGHEST PRIORITY: hit (0.38s, interruptible) ====================
    if (this.hitTimer >= 0) {
      this.hitTimer += safeDt;
      const t = this.hitTimer;
      if (t >= 0.38) {
        this.hitTimer = -1;
      } else {
        this.currentMotion = 'hit';
        // 0.0s ~ 0.08s: high-contrast B&W invert + micro high-freq screen shake
        if (t < 0.08) {
          hitInvert = 1.0;
          microShakeX = (Math.random() - 0.5) * 0.045;
          microShakeY = (Math.random() - 0.5) * 0.035;
        }

        if (t < 0.12) {
          // Impact transient: snap up & back (+0.9), random ±0.75 head tilt, eyes shut, grit teeth
          const k = easeOutCubic(t / 0.06);
          bodyY = lerp(bodyY, 0.9, k);
          angleY = lerp(angleY, 0.55, k);
          angleZ = lerp(angleZ, this.hitTiltDir * 0.75, k);
          eyeOpen = 0;
          mouthForm = -0.8;
          mouthOpen = 0.25;
          roarWeight = 0.85;
        } else {
          // 0.12s ~ 0.38s: damped spring rebound back to pose
          const u = (t - 0.12) / 0.26;
          const springDecay = Math.exp(-5.2 * u) * Math.cos(u * Math.PI * 2.2);
          bodyY = lerp(bodyY, 0.9, Math.max(0, springDecay));
          angleZ = lerp(angleZ, this.hitTiltDir * 0.75, springDecay);
          angleY = lerp(angleY, 0.55, Math.max(0, springDecay));
          eyeOpen = lerp(0, 0.85, Math.min(1, u * 1.6));
          mouthForm = lerp(-0.8, -0.1, u);
          roarWeight = Math.max(0, 0.85 * (1 - u));
        }
      }
    }

    // Smoothly apply parameters to state object
    const p = this.params;
    const smoothRate = this.hitTimer >= 0 && this.hitTimer < 0.12 ? 32 : 14;
    const alpha = Math.min(1, safeDt * smoothRate);

    p.ParamAngleX = lerp(p.ParamAngleX, angleX, alpha);
    p.ParamAngleY = lerp(p.ParamAngleY, angleY, alpha);
    p.ParamAngleZ = lerp(p.ParamAngleZ, angleZ, alpha);
    p.ParamBodyAngleX = lerp(p.ParamBodyAngleX, bodyX, alpha);
    p.ParamBodyAngleY = lerp(p.ParamBodyAngleY, bodyY, alpha);
    p.ParamBodyAngleZ = lerp(p.ParamBodyAngleZ, bodyZ, alpha);
    p.ParamEyeLOpen = lerp(p.ParamEyeLOpen, eyeOpen, Math.min(1, safeDt * 24));
    p.ParamEyeROpen = lerp(p.ParamEyeROpen, eyeOpen, Math.min(1, safeDt * 24));
    p.ParamEyeBallX = this.focusCurrentX;
    p.ParamEyeBallY = this.focusCurrentY;
    p.ParamBrowLY = lerp(p.ParamBrowLY, browY, alpha);
    p.ParamBrowRY = lerp(p.ParamBrowRY, browY, alpha);
    p.ParamMouthOpenY = lerp(p.ParamMouthOpenY, mouthOpen, alpha);
    p.ParamMouthForm = lerp(p.ParamMouthForm, mouthForm, alpha);
    p.ParamArmRightLift = lerp(p.ParamArmRightLift, armLift, alpha);
    p.ParamModelScale = lerp(p.ParamModelScale, scale, alpha);
    p.ParamEyeGlowIntensity = lerp(p.ParamEyeGlowIntensity, eyeGlow, alpha);
    p.ParamRuneFlickerFreq = lerp(p.ParamRuneFlickerFreq, runeFreq, alpha);
    p.ParamDrinkRipple = drinkRipple;
    p.ParamDrinkRippleMode = this.drinkRippleMode;
    p.ParamHitInvert = hitInvert;
    p.ParamRageMode = this.rageValue;
    p.PoseFrontWeight = lerp(p.PoseFrontWeight, frontWeight, Math.min(1, safeDt * 9));
    p.PoseRoarWeight = lerp(p.PoseRoarWeight, roarWeight, Math.min(1, safeDt * 12));
    p.MicroShakeX = microShakeX;
    p.MicroShakeY = microShakeY;

    // Step Physics3 spring chains
    this.physicsOut = this.physics.update(
      safeDt,
      p.ParamAngleZ,
      p.ParamBodyAngleY,
      p.ParamBodyAngleZ,
      p.ParamRageMode
    );

    return { params: p, physics: this.physicsOut };
  }
}
