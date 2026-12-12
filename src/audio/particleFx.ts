import confetti from 'canvas-confetti';

/**
 * Restrained Mythic Particle FX
 * Reserved strictly for rare climax moments (Boss Shield Shatter & Victory Finale)
 * so routine card plays and normal hits stay clean, readable, and atmospheric.
 */

export function burstGlassSplash(_color: string) {
  // Intentionally restrained: handled cleanly by SoulGlass's built-in liquid pour & wave
}

export function burstOverloadSparks() {
  // Intentionally restrained: handled by SoulGlass's ominous 100% neon glow pulse
}

export function burstBossImpact(_theme: 'ice' | 'flame' | 'pierce' | 'thunder') {
  // Intentionally restrained: handled cleanly by CombatVfxLayer's focused projectile
}

export function burstBarrierBlock() {
  // Intentionally restrained: keeps player turn & boss multi-hit readable
}

/** Focused themed burst at the Soul Glass when a card dives into the cup */
export function burstCardIntoCup(theme: 'ice' | 'flame' | 'utility' | 'curse' | 'thunder') {
  const palette =
    theme === 'ice'
      ? ['#38bdf8', '#00f0ff', '#e0f2fe']
      : theme === 'flame'
      ? ['#fb923c', '#ff6b00', '#ffb703']
      : theme === 'thunder'
      ? ['#fde047', '#eab308', '#a855f7']
      : theme === 'curse'
      ? ['#581c87', '#a855f7', '#1e1b4b']
      : ['#a3e635', '#38bdf8', '#c084fc'];

  confetti({
    particleCount: 16,
    spread: 62,
    startVelocity: 22,
    gravity: 1.1,
    scalar: 0.72,
    ticks: 42,
    origin: { x: 0.5, y: 0.62 },
    colors: palette,
    shapes: theme === 'ice' ? ['square'] : ['circle'],
    disableForReducedMotion: true,
  });
}

/** Dramatic crystal shard scatter when Boss Thunder Shield shatters */
export function burstShieldShatter() {
  confetti({
    particleCount: 28,
    spread: 90,
    startVelocity: 28,
    gravity: 0.9,
    scalar: 0.85,
    ticks: 55,
    origin: { x: 0.5, y: 0.22 },
    colors: ['#00f0ff', '#bae6fd', '#818cf8'],
    shapes: ['square'],
    disableForReducedMotion: true,
  });
}

/** Mythic gold & frost embers on Boss defeat */
export function burstVictoryExplosion() {
  const colors = ['#ffb703', '#00f0ff', '#b829ff'];
  confetti({
    particleCount: 36,
    angle: 60,
    spread: 55,
    startVelocity: 38,
    gravity: 0.85,
    scalar: 0.9,
    origin: { x: 0.15, y: 0.65 },
    colors,
    disableForReducedMotion: true,
  });
  confetti({
    particleCount: 36,
    angle: 120,
    spread: 55,
    startVelocity: 38,
    gravity: 0.85,
    scalar: 0.9,
    origin: { x: 0.85, y: 0.65 },
    colors,
    disableForReducedMotion: true,
  });
}
