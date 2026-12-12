/**
 * ZzFX - Zuper Zmall Zound Zynth (MIT License, Copyright (c) 2019 Frank Force / KilledByAPixel)
 * Clean TypeScript ES-module port sharing a single AudioContext for crisp arcade/comic SFX.
 */

export type ZzfxParams = (number | undefined)[];

const SAMPLE_RATE = 44100;

export function playZzfx(ctx: AudioContext, ...params: ZzfxParams) {
  const [
    volume = 1,
    randomness = 0.05,
    frequency = 220,
    attack = 0,
    sustain = 0,
    release = 0.1,
    shape = 0,
    shapeCurve = 1,
    slide = 0,
    deltaSlide = 0,
    pitchJump = 0,
    pitchJumpTime = 0,
    repeatTime = 0,
    noise = 0,
    modulation = 0,
    bitCrush = 0,
    delay = 0,
    sustainVolume = 1,
    decay = 0,
    tremolo = 0,
  ] = params;

  const PI2 = Math.PI * 2;
  const startSlide = (slide * 500 * PI2) / SAMPLE_RATE / SAMPLE_RATE;
  const startFreq =
    (frequency * (1 + randomness * 2 * Math.random() - randomness) * PI2) /
    SAMPLE_RATE;

  const a = Math.max(0, attack * SAMPLE_RATE + 9);
  const d = Math.max(0, decay * SAMPLE_RATE);
  const s = Math.max(0, sustain * SAMPLE_RATE);
  const r = Math.max(0, release * SAMPLE_RATE);
  const dl = Math.max(0, delay * SAMPLE_RATE);

  const length = Math.min(SAMPLE_RATE * 3, Math.floor(a + d + s + r + dl));
  if (length <= 0) return;

  const b = new Float32Array(length);
  const dSlide = (deltaSlide * 500 * PI2) / SAMPLE_RATE ** 3;
  const pJump = (pitchJump * PI2) / SAMPLE_RATE;
  const pJumpTime = pitchJumpTime * SAMPLE_RATE;
  const rTime = Math.floor(repeatTime * SAMPLE_RATE);
  const mod = (modulation * PI2) / SAMPLE_RATE;

  let t = 0;
  let tm = 0;
  let f = startFreq;
  let sl = startSlide;
  let j = 1;
  let rCnt = 0;
  let c = 0;
  let sample = 0;

  for (let i = 0; i < length; i++) {
    if (++c >= bitCrush * 100) {
      c = 0;
      sample =
        Math.cos(t * Math.cos(tm * mod)) * (shape === 0 ? 1 : 0) ||
        (shape === 1
          ? Math.tan(Math.sin(t))
          : shape === 2
          ? Math.sin(t)
          : shape === 3
          ? ((t / PI2) % 1) * 2 - 1
          : Math.sin(t) > 0
          ? 1
          : -1);

      if (shape === 0) {
        sample = Math.sin(t);
      }

      if (shapeCurve !== 1) {
        sample = Math.sign(sample) * Math.abs(sample) ** shapeCurve;
      }

      // Envelope
      const env =
        i < a
          ? i / a
          : i < a + d
          ? 1 - ((i - a) / d) * (1 - sustainVolume)
          : i < a + d + s
          ? sustainVolume
          : i < length - dl
          ? ((length - i - dl) / Math.max(1, r)) * sustainVolume
          : 0;

      sample =
        (sample * (1 - noise) + (Math.random() * 2 - 1) * noise) *
        env *
        volume *
        0.45;

      if (tremolo) {
        sample *= 1 - tremolo / 2 + (tremolo / 2) * Math.cos((i * PI2) / (SAMPLE_RATE / 8));
      }

      // Echo delay mix
      if (dl > 0 && i >= dl) {
        sample = sample / 2 + b[i - Math.floor(dl)] / 2;
      }
    }

    b[i] = Math.max(-1, Math.min(1, sample));

    t += f;
    tm += 1;
    f += sl;
    sl += dSlide;

    if (j && pJumpTime && i >= pJumpTime) {
      f += pJump;
      j = 0;
    }

    if (rTime && ++rCnt >= rTime) {
      rCnt = 0;
      f = startFreq;
      sl = startSlide;
      j = 1;
    }
  }

  const buffer = ctx.createBuffer(1, length, SAMPLE_RATE);
  buffer.getChannelData(0).set(b);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}
