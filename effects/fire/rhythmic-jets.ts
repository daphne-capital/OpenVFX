import { defineEffect, keys, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { pressureJet } from '../../shapes/rhythmic-jets.ts';

type Controls = 'count' | 'spacing' | 'height' | 'width' | 'stagger' | 'duty' | 'curl' | 'embers';

function smooth(x: number): number {
  const a = Math.max(0, Math.min(1, x));
  return a * a * (3 - 2 * a);
}

function burners(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { count, spacing, height, width, stagger, duty, curl, embers } = fx.p as Record<Controls, number>;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const close = keys([0, 1], [0.18, 0.32], [0.38, 0]);
    for (let i = 0; i < n; i++) {
      const lane = i - (n - 1) / 2;
      const x = lane * spacing;
      const offset = Math.abs(lane) * stagger;
      const h = height * fx.rand.range(0.94, 1.04) * (1 - 0.08 * Math.abs(lane));
      const phase = fx.rand.next() * TAU;
      // A pair of beats per bar. The pilot stays lit during the gap between bursts.
      const beat = (u: number) => {
        const t = (2 * u + 1.24 - offset) % 1;
        if (calm) return 0.50 - 0.12 * Math.cos(TAU * t);
        return smooth(t / (0.32 * duty)) * smooth((duty - t) / (0.55 * duty));
      };
      const fuel = (u: number) => 0.18 + 0.82 * beat(u);
      const radius = width * k;
      fx.shape(disc, {
        name: 'footlights', space: 'ground', pos: [x, 0],
        size: [u => radius * (0.80 + 0.48 * beat(u)), u => radius * (0.19 + 0.17 * beat(u))],
        color: 'secondary', color2: 'accent', glow: 0.65,
        p: { radius: 0.66, hole: -0.1, bloom: 0.32 }, close: { size: close },
      });
      fx.shape(pressureJet, {
        name: 'jets', pos: [x, 0.47 * h], size: [u => radius * (0.63 + 0.72 * beat(u)), 0.55 * h],
        color: 'accent', color2: 'primary', color3: 'secondary', glow: 0.64,
        p: { fuel, phase, waves: calm ? 1 : 5, curl: curl * (calm ? 0.26 : 1) },
        close: { p: { fuel: close }, alpha: keys([0, 1], [0.26, 1], [0.38, 0]) },
      });
      fx.sprites({
        name: 'embers', sprite: 'spark', rate: embers * fx.intensity, life: [0.32, 0.5],
        from: { shape: 'point', at: [x, 0.07] }, dir: Math.PI / 2, spread: 0.54,
        speed: [0.5 * h, (calm ? 0.85 : 1.45) * h], gravity: -2.4, drag: 0.7,
        size: [0.032 * k, 0.068 * k], aspect: [1.25, 2.5], sizeOver: keys([0, 0.6], [0.22, 1], [1, 0]),
        color: ['accent', 'primary', 'secondary'], glow: 0.85, close: { size: keys([0, 1], [0.34, 0]) },
      });
    }
    fx.sound('whoosh', { volume: 0.68, pitch: 0.86 });
    fx.sound('rain', { loop: true, volume: 0.34, pitch: 0.58 });
    fx.sound('pop', { when: 'stop', volume: 0.28, pitch: 0.7 });
  };
}

export default defineEffect({
  id: 'fire.rhythmic-jets', title: 'Rhythmic rising fire jets', category: 'fire',
  use: 'Center this row on the floor of a timed trap or stage to send repeating bursts of flame from the middle outward.',
  find: {
    en: ['rhythmic rising fire jets', 'pulsing floor flames', 'timed fire trap', 'stage pyro row', 'repeating flame geysers'],
    zh: ['节奏喷火', '地面火柱', '定时喷火陷阱', '舞台火焰喷射', '周期性火焰喷泉'],
  },
  events: ['fire.burn'], timing: 'loop', duration: 2, attack: 0.08, release: 0.5,
  extent: 2.15, extentMax: 3.9, center: [0, 1.35], elemental: true, kind: 'flame', objects: [],
  params: {
    count: { default: 3, min: 2, max: 5, about: 'Number of jets across the row.' },
    spacing: { default: 1.23, min: 0.95, max: 1.48, about: 'Distance between neighboring burners.' },
    height: { default: 3, min: 1.8, max: 3.9, about: 'Height reached by the center burst.' },
    width: { default: 0.62, min: 0.4, max: 0.77, about: 'Half-width of the flame envelope.' },
    stagger: { default: 0.38, min: 0, max: 0.44, about: 'Delay per step from the center in beats; 0 fires in unison.' },
    duty: { default: 0.85, min: 0.52, max: 0.96, about: 'Fraction of each beat the valves stay open.' },
    curl: { default: 0.88, min: 0.24, max: 1.22, about: 'How far the tongues bend away from the jet axis.' },
    embers: { default: 18, min: 6, max: 34, about: 'Glowing flecks shed per burner each second.' },
  },
  variants: {
    salvo: { about: 'Tall jets fire together in a short concert pyrotechnics cue.', params: { stagger: 0, duty: 0.56, height: 3.8, width: 0.73 }, speed: 1.22 },
    blueGas: { about: 'Two slim blue burners pulse slowly with little turbulence.', colors: ['#259aff', '#3830cb', '#6dffff'], params: { count: 2, width: 0.44, curl: 0.28, duty: 0.94, embers: 6 }, speed: 0.78 },
    fireWave: { about: 'Five low jets chase outward across a wide floor trap.', params: { count: 5, spacing: 1.13, height: 2.25, stagger: 0.33, embers: 26, width: 0.53 } },
  },
  build: burners(false), reduced: burners(true),
});
