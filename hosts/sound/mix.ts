import { hash, hash01 } from '../../core/rng.ts';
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

/** Short mono room: four early reflections, then three damped echoes that scatter and darken as they decay.
 * Built from delay lines, not a ConvolverNode: a convolver's output differed between two offline renders of one
 * clip, and the same clip must sound the same twice. One room per synth, not per voice. */
export function roomReturn(ctx: BaseAudioContext, bus: AudioNode): { input: AudioNode; dispose(): void } {
  const nodes: AudioNode[] = [];
  const make = <T extends AudioNode>(node: T): T => { nodes.push(node); return node; };
  const input = make(ctx.createGain());
  for (const [time, gain] of [[0.009, 0.57], [0.0163, -0.41], [0.0271, 0.32], [0.038, 0.23]] as const) {
    const tap = make(ctx.createDelay(0.05));
    tap.delayTime.value = time;
    const level = make(ctx.createGain());
    level.gain.value = gain;
    input.connect(tap).connect(level).connect(bus);
  }
  // The tail falls as exp(-40 t) and loses its top with each pass. Its total energy is fixed here, so the level
  // does not depend on how a browser would normalise an impulse.
  const tail = make(ctx.createBiquadFilter());
  tail.type = 'highpass';
  tail.frequency.value = 230;
  tail.connect(bus);
  const echoes = [[0.0297, 1], [0.0371, -1], [0.0437, 1]] as const;
  let energy = 0;
  for (const [time] of echoes) energy += 1 / (1 - Math.exp(-80 * time));
  const level = 0.36 / Math.sqrt(energy);
  for (const [time, sign] of echoes) {
    const delay = make(ctx.createDelay(0.1));
    delay.delayTime.value = time;
    const damp = make(ctx.createBiquadFilter());
    damp.type = 'lowpass';
    damp.frequency.value = 3600;
    const back = make(ctx.createGain());
    back.gain.value = Math.exp(-40 * time);
    const send = make(ctx.createGain());
    send.gain.value = sign * level;
    input.connect(delay);
    delay.connect(damp).connect(back).connect(delay);
    delay.connect(send).connect(tail);
  }
  return { input, dispose() { for (const node of nodes) node.disconnect(); } };
}
