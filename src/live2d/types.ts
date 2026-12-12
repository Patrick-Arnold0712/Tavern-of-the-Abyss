export type ThorMotionName =
  | 'idle_drunk'
  | 'watch_cup'
  | 'drink'
  | 'hit'
  | 'charge_roar'
  | 'rage_transform';

export interface ThorLive2DParams {
  ParamAngleX: number;
  ParamAngleY: number;
  ParamAngleZ: number;
  ParamBodyAngleX: number;
  ParamBodyAngleY: number;
  ParamBodyAngleZ: number;
  ParamEyeLOpen: number;
  ParamEyeROpen: number;
  ParamEyeBallX: number;
  ParamEyeBallY: number;
  ParamBrowLY: number;
  ParamBrowRY: number;
  ParamMouthOpenY: number;
  ParamMouthForm: number;
  ParamArmRightLift: number;
  ParamModelScale: number;
  ParamEyeGlowIntensity: number;
  ParamRuneFlickerFreq: number;
  ParamDrinkRipple: number;
  ParamDrinkRippleMode: number; // 0 = electric cyan, 1 = flame orange
  ParamHitInvert: number; // 0..1 for 0.0s~0.08s B&W invert contrast(2.2)
  ParamRageMode: number; // 0..1 smooth 0.5s transition when HP < 50%

  // Pose blend weights for multi-texture 2.5D shading
  PoseFrontWeight: number; // watch_cup front stare blend
  PoseRoarWeight: number; // roar/hit expression blend
  MicroShakeX: number;
  MicroShakeY: number;
}

export interface Physics3ChainOutput {
  hairFrontX: number;
  hairFrontY: number;
  beardBraidsX: number;
  beardBraidsY: number;
  shoulderFurY: number;
  chainsLightningX: number;
  chainsLightningY: number;
}

export interface ThorRigConfig {
  meta: {
    name: string;
    engine: string;
    ffdGrid: string;
    physicsEngine: string;
    version: string;
  };
  textures: {
    idle_drunk: string;
    watch_cup: string;
    roar: string;
    Body_Rage_Overlay: string;
    FX_Chains_Lightning: string;
  };
  physics3: {
    chains: Array<{
      id: string;
      delaySec: number;
      stiffness: number;
      damping: number;
      scale: number;
    }>;
  };
}
