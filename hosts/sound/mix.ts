import { Rng, hash, hash01 } from '../../core/rng.ts';
import type { SoundName } from '../../core/types.ts';

/** Additional information available to a host at play time, before sound events are sent. */
export interface SoundMotion {
  seed?: number;
  scale?: number;
  intensity?: number;
}

const bounded = (x = 1): number => Number.isFinite(x) ? Math.min(2, Math.max(0, x)) : 1;

export function expression(input: SoundMotion, bright: number | undefined, fallback: number, index: number) {
  const seed = hash(Number.isFinite(input.seed) ? input.seed! : fallback, index);
  const size = bounded(input.scale) - 1;
  const force = bounded(input.intensity) - 1;
  const colour = bounded(bright ?? 0.5) - 0.5;
  return {
    seed,
    pitch: 0.985 + 0.03 * hash01(seed, 1),
    gain: 0.965 + 0.05 * hash01(seed, 2),
    timing: 0.9 + 0.2 * hash01(seed, 3),
    filter: (0.965 + 0.07 * hash01(seed, 4)) * (1 + 0.21 * colour),
    edge: (1 + 0.32 * force) * (1 + 0.25 * colour),
    weight: 1 + 0.22 * size + 0.08 * force,
    decay: 1 + 0.4 * size + 0.1 * force,
  };
}

export type Expression = ReturnType<typeof expression>;

export function isHeavy(name: SoundName): boolean {
  return name === 'heavy' || name === 'explosion' || name === 'thunder';
}

/** Short mono room. The impulse is a tapped delay line followed by progressively darker scattered returns.
 * One convolver per synth, not per voice. Explicit energy scaling avoids browser-dependent IR normalisation. */
export function roomReturn(ctx: BaseAudioContext, bus: AudioNode): ConvolverNode {
  const sr = ctx.sampleRate;
  const impulse = ctx.createBuffer(1, Math.ceil(sr * 0.18), sr);
  const d = impulse.getChannelData(0);
  const random = new Rng(0xca7e);
  let low = 0;
  let bass = 0;
  let energy = 0;
  for (let i = Math.round(sr * 0.021); i < d.length; i++) {
    const t = i / sr - 0.021;
    low += (1 - Math.exp(-2 * Math.PI * 4500 * Math.exp(-12 * t) / sr)) * (random.next() * 2 - 1 - low);
    bass += (1 - Math.exp(-2 * Math.PI * 230 / sr)) * (low - bass);
    const v = (low - bass) * Math.min(1, t * 150) * Math.exp(-40 * t);
    d[i] = v;
    energy += v * v;
  }
  const trim = 0.36 / Math.sqrt(energy);
  for (let i = 0; i < d.length; i++) d[i] = (d[i] ?? 0) * trim;
  for (const [delay, gain] of [[0.009, 0.57], [0.0163, -0.41], [0.0271, 0.32], [0.038, 0.23]] as const) {
    d[Math.round(sr * delay)] = gain;
  }
  const room = ctx.createConvolver();
  room.normalize = false;
  room.buffer = impulse;
  room.connect(bus);
  return room;
}
