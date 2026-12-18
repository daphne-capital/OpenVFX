import { defineEffect } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { drainPlate, drainVoice } from '../../shapes/drain-hum.ts';

const turn = Math.PI * 2;
const close = { size: (u: number) => Math.pow(Math.max(0, 1 - u * 1.18), 2) };

export default defineEffect({
  id: 'ambient.drain-hum',
  title: 'Hollow drain hum',
  category: 'ambient',
  use: 'Place at a floor drain to hint at a low, repeating vibration in the pipes beneath it.',
  find: {
    en: ['echoing hollow hum from drain', 'sewer grate resonance', 'drainpipe drone', 'low rumble under a floor grate', 'plumbing sound waves'],
    zh: ['地漏传来空洞的嗡鸣回声', '下水道低鸣', '排水管共振', '井盖声波'],
  },
  events: ['world.quake'],
  timing: 'loop', duration: 2, release: 0.52, attack: 0.18,
  extent: 1.95, extentMax: 2.55,
  kind: 'rings', objects: ['grate'],
  params: {
    radius: { default: 0.77, min: 0.52, max: 0.98, about: 'Radius of the strainer and the mouth of the shaft.' },
    slots: { default: 5, min: 3, max: 7, about: 'Number of vertical drain openings, rounded to an odd count.' },
    depth: { default: 0.63, min: 0.44, max: 0.88, about: 'Apparent depth of the foreshortened drain and sound waves.' },
    reach: { default: 1.78, min: 1.36, max: 2.28, about: 'Outer radius where a hum dies away.' },
    count: { default: 3, min: 2, max: 5, about: 'Number of successive waves in a two-second phrase.' },
    width: { default: 0.125, min: 0.05, max: 0.18, about: 'Thickness of each wave at its crest.' },
    tremor: { default: 0.042, min: 0.012, max: 0.084, about: 'How far the harmonics bend the sound fronts.' },
    delay: { default: 0.32, min: 0.18, max: 0.48, about: 'Fraction of a beat between each low note and its reflection.' },
  },
  variants: {
    cistern: { about: 'A broad, slow blue echo from a deep storm drain.', colors: ['#57ccec', '#29417a', '#86ffe0'], pitch: 0.8, speed: 0.8, params: { radius: 0.94, reach: 2.2, count: 2, delay: 0.44 } },
    rattling: { about: 'Uneven amber waves crowd around a loose metal cover.', colors: ['#f9b148', '#813c35', '#ff7543'], params: { count: 5, tremor: 0.08, slots: 7, depth: 0.5, reach: 1.52 } },
    whisper: { about: 'A small violet grate sends out thin, nearly smooth notes.', colors: ['#bf92ff', '#4f377f', '#ebbdff'], volume: 0.42, params: { radius: 0.55, slots: 3, width: 0.05, tremor: 0.014, count: 2, depth: 0.82 } },
  },
  build(fx) {
    const { radius, slots, depth, reach, count, width, tremor, delay } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const n = Math.round(count);
    const tilt = fx.rand.range(-0.46, 0.46);
    const seed = fx.rand.angle();
    const beat = (u: number) => 0.5 + 0.5 * Math.cos(turn * n * u);
    const size = radius * k;
    fx.shape(disc, {
      name: 'throat', space: 'ground', size: [size, size * depth], close,
      color: 'secondary', color2: 'accent', glow: 0.12,
      p: { hole: -0.1, radius: u => 0.71 + 0.12 * beat(u), bloom: 0.4 },
    });
    fx.shape(drainPlate, {
      name: 'grate', space: 'ground', size: [size, size * depth], close,
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { slots: 2 * Math.round((slots - 1) / 2) + 1, tilt },
    });
    // Offset the two trains by a fraction of one beat, not a whole wave lifetime.
    for (let i = 0; i < n; i++) {
      for (const echo of [false, true]) {
        const age = (u: number) => (u + (i + 1 - (echo ? delay : 0)) / n) % 1;
        const front = (u: number) => {
          const t = age(u);
          return k * (radius + (reach - radius) * (1 - (1 - t) ** 1.55)) / 0.8;
        };
        const envelope = (u: number) => Math.sin(Math.PI * age(u)) ** 0.74;
        fx.shape(drainVoice, {
          name: echo ? 'echo' : 'hum', space: 'ground', close,
          size: [front, u => front(u) * depth],
          color: echo ? 'secondary' : 'primary', color2: echo ? 'accent' : 'core', color3: 'accent',
          glow: echo ? 0.16 : 0.38,
          alpha: u => fx.look.solid > 0 ? 1 : envelope(u) * (echo ? 0.66 : 0.94),
          p: {
            width: u => width * k * (echo ? 0.68 : 1) * envelope(u) / front(u),
            phase: u => seed + turn * (2 * u - 0.4 * age(u)) + (echo ? 0.4 * (1 - age(u)) : 0),
            tremor: u => tremor * (1 - 0.78 * age(u)), span: echo ? 0.8 : 1.13,
          },
        });
      }
    }
    fx.sound('portal', { loop: true, pitch: 0.54, volume: 0.38 });
    fx.sound('portal', { loop: true, at: delay * fx.duration / n, pitch: 0.57, volume: 0.16 });
  },
  reduced(fx) {
    const { radius, depth, slots, width, reach, count, delay, tremor } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const size = radius * k;
    const tilt = fx.rand.range(-0.46, 0.46);
    const phase = fx.rand.angle();
    fx.shape(disc, { name: 'throat', space: 'ground', size: [size, size * depth], close, color: 'secondary', color2: 'accent', p: { hole: -0.1, radius: 0.78 } });
    fx.shape(drainPlate, { name: 'grate', space: 'ground', size: [size, size * depth], close, color: 'primary', color2: 'secondary', color3: 'core', glow: 0, p: { slots: 2 * Math.round((slots - 1) / 2) + 1, tilt } });
    for (const echo of [false, true]) {
      const r = k * (radius + (reach - radius) * (echo ? 0.82 : 0.38)) / 0.8;
      fx.shape(drainVoice, {
        name: echo ? 'echo' : 'hum', space: 'ground', size: [r, r * depth], close,
        color: echo ? 'secondary' : 'primary', color2: 'accent', color3: 'core',
        p: { phase, tremor: tremor * 0.5, span: echo ? 0.86 : 1.13, width: u => width * k * (0.85 + 0.15 * Math.cos(turn * u)) / r },
      });
    }
    fx.sound('portal', { loop: true, pitch: 0.54, volume: 0.38 });
    fx.sound('portal', { loop: true, at: delay * fx.duration / Math.round(count), pitch: 0.57, volume: 0.16 });
  },
});
