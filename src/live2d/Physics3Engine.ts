import { Physics3ChainOutput } from './types';

interface PendulumNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  stiffness: number;
  damping: number;
}

/**
 * Physics3 Coupled Multi-Pendulum Spring Engine
 * Drives Hair_Front, Beard_Braids, Shoulder_Fur, and FX_Chains_Lightning
 * with ~0.25s inertial delay, secondary hit-rebound whip, and +50% amplitude in Rage Mode.
 */
export class Physics3Engine {
  private hairFront: PendulumNode = { x: 0, y: 0, vx: 0, vy: 0, stiffness: 22, damping: 4.2 };
  private beardBraids: PendulumNode = { x: 0, y: 0, vx: 0, vy: 0, stiffness: 18, damping: 3.8 };
  private shoulderFur: PendulumNode = { x: 0, y: 0, vx: 0, vy: 0, stiffness: 28, damping: 5.5 };
  private chains: PendulumNode = { x: 0, y: 0, vx: 0, vy: 0, stiffness: 16, damping: 3.2 };

  // Ring buffer for 0.25s inertial delay
  private history: Array<{ t: number; ax: number; ay: number }> = [];
  private simTime = 0;

  /** Inject an instant velocity whip (e.g. during Hit rebound or Drink head-throw) */
  public injectImpulse(ix: number, iy: number) {
    this.hairFront.vx += ix * 1.15;
    this.hairFront.vy += iy * 1.05;
    this.beardBraids.vx += ix * 1.3;
    this.beardBraids.vy += iy * 1.15;
    this.shoulderFur.vy += iy * 0.85;
    this.chains.vx += ix * 1.45;
    this.chains.vy += iy * 1.25;
  }

  private stepNode(
    node: PendulumNode,
    targetX: number,
    targetY: number,
    dt: number,
    ampScale: number
  ) {
    const dx = targetX * ampScale - node.x;
    const dy = targetY * ampScale - node.y;
    const fx = dx * node.stiffness - node.vx * node.damping;
    const fy = dy * node.stiffness - node.vy * node.damping;
    node.vx += fx * dt;
    node.vy += fy * dt;
    node.x += node.vx * dt;
    node.y += node.vy * dt;

    // Clamp to safe normalized deformation range
    node.x = Math.max(-1.4, Math.min(1.4, node.x));
    node.y = Math.max(-1.4, Math.min(1.4, node.y));
  }

  public update(
    dt: number,
    headTiltZ: number,
    bodyAngleY: number,
    bodyAngleZ: number,
    rageMode: number
  ): Physics3ChainOutput {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    this.simTime += safeDt;

    // Record driver motion for 0.25s inertial lag
    const driverX = headTiltZ * 0.85 + bodyAngleZ * 0.65;
    const driverY = bodyAngleY * 0.75;
    this.history.push({ t: this.simTime, ax: driverX, ay: driverY });
    while (this.history.length > 2 && this.simTime - this.history[0].t > 0.35) {
      this.history.shift();
    }

    // Sample 0.25s delayed target
    let delayedX = driverX;
    let delayedY = driverY;
    const targetT = this.simTime - 0.25;
    for (let i = this.history.length - 1; i >= 0; i--) {
      if (this.history[i].t <= targetT) {
        delayedX = this.history[i].ax;
        delayedY = this.history[i].ay;
        break;
      }
    }

    // +50% sway amplitude when ParamRageMode reaches 1.0
    const rageAmp = 1.0 + rageMode * 0.5;
    const rageAmbientWave =
      rageMode > 0.05 ? Math.sin(this.simTime * 5.6) * 0.22 * rageMode : 0;

    this.stepNode(
      this.hairFront,
      delayedX + rageAmbientWave,
      delayedY,
      safeDt,
      rageAmp
    );
    this.stepNode(
      this.beardBraids,
      delayedX * 1.15 - rageAmbientWave * 0.7,
      delayedY * 1.1,
      safeDt,
      rageAmp
    );
    this.stepNode(this.shoulderFur, delayedX * 0.4, bodyAngleY * 0.8, safeDt, 1.0 + rageMode * 0.25);
    this.stepNode(
      this.chains,
      delayedX * 1.2 + Math.sin(this.simTime * 4.4) * 0.28 * rageMode,
      delayedY + Math.cos(this.simTime * 3.8) * 0.16 * rageMode,
      safeDt,
      rageAmp
    );

    return {
      hairFrontX: this.hairFront.x,
      hairFrontY: this.hairFront.y,
      beardBraidsX: this.beardBraids.x,
      beardBraidsY: this.beardBraids.y,
      shoulderFurY: this.shoulderFur.y,
      chainsLightningX: this.chains.x,
      chainsLightningY: this.chains.y,
    };
  }
}
