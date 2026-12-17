import { clamp01, defineEffect, ease, fade, fall, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { flagstone } from '../../shapes/slab-lift.ts';

type Param = 'count' | 'width' | 'thickness' | 'height' | 'rise' | 'tilt' | 'dust' | 'chips';

function lift(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count);
  const k = Math.sqrt(fx.intensity);
  const land = 1.22;
  const end = 1.62;
  const flat = fx.look.solid > 0;
  const travel = calm ? 0.46 : 1;
  const half = p.width / (n + 0.16);
  const thick = p.thickness * (1.1 - 0.065 * n);
  const grey = (name: string) => fx.recoloured(name) || fx.look.element ? 0 : 0.92;
  const powder = (name: string) => {
    const amount = grey(name);
    return (particle: Particle) => {
      const rgb = particle.rgb;
      const mean = (rgb[0] + rgb[1] + rgb[2]) / 3;
      for (const j of [0, 1, 2] as const) rgb[j] += (mean - rgb[j]) * amount;
    };
  };
  const appear = (t: number) => ease.out(clamp01(t / 0.14)) * ease.smooth(clamp01((end - t) / 0.28));

  const plates: (() => void)[] = [];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) * 0.5) * half * 1.84;
    const edge = Math.abs(i - (n - 1) * 0.5) / Math.max(1, (n - 1) * 0.5);
    const start = 0.1 + 0.12 * edge + fx.rand.next() * 0.04;
    const peak = p.height * (1 - 0.32 * edge) * travel;
    const cant = (i % 2 ? 1 : -1) * (0.5 + fx.rand.next() * 0.5) * p.tilt * travel;
    const height = (t: number) => {
      const up = ease.smooth(clamp01((t - start) / p.rise));
      const drop = clamp01((t - land + 0.31) / 0.31);
      return up * (1 - drop * drop);
    };
    const span = (u: number) => appear(u * end) * (1 - 0.49 * height(u * end));
    fx.shape(disc, {
      name: 'shadows', dur: end, pos: [x, 0], size: [u => half * span(u), u => thick * 0.53 * span(u)],
      color: 'dark', color2: 'dark', glow: 0, p: { radius: 0.84, hole: -1, bloom: 0 },
    });
    plates.push(() => fx.shape(flagstone, {
      name: 'slabs', dur: end,
      pos: u => [x, peak * height(u * end) + thick * 0.78 * appear(u * end)],
      size: [u => half * appear(u * end), u => thick * appear(u * end)],
      rot: u => cant * height(u * end),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { grain: fx.rand.next() * 6, grey: grey('slabs'), cut: 0.85 + fx.rand.next() * 0.4 },
    }));
  }

  // Both the breakaway and the landing dislodge grit. The second pulse spreads low and wide.
  for (const impact of [false, true]) {
    const at = impact ? land : 0.16;
    const width = p.width * (n - 0.12) / (n + 0.4);
    const puff = (impact ? 0.34 : 0.22) * k / fx.look.chunk;
    fx.sprites({
      name: 'dust', sprite: 'puff', at, count: p.dust * fx.intensity * (impact ? 1 : 0.56),
      from: { shape: 'line', from: [-width, 0.04], to: [width, 0.04] },
      emit: impact ? 0.06 : 0.15, life: [0.32, 0.56], dir: TAU / 4, spread: impact ? 3.05 : 2.3,
      speed: [0.72 * travel, 2.15 * travel], drag: 3.1, gravity: -0.38,
      size: [puff * 0.58, puff], aspect: [1, 1.48], rot: [-0.3, 0.3], spin: [-1, 1],
      sizeOver: keys([0, 0.24], [0.32, 1.04], [0.65, 0.88], [1, 0]),
      alphaOver: flat ? 1 : fade(0.08, 0.4), glow: 0, color: ['secondary', 'primary', 'core'],
      each: powder('dust'),
    });
    fx.sprites({
      name: 'chips', sprite: 'shard', at, count: p.chips * fx.intensity * (impact ? 0.6 : 1),
      from: { shape: 'line', from: [-width, 0.06], to: [width, 0.06] },
      emit: 0.09, life: [0.28, 0.47], dir: TAU / 4, spread: 1.75,
      speed: [2.2 * travel, (impact ? 3.4 : 4.6) * travel], gravity: 13 * travel,
      size: [0.035 * k, 0.078 * k], sizeOver: fall(0.54), spin: [-10, 10], aspect: [1.05, 1.8],
      color: ['accent', 'secondary'], glow: 0, each: powder('chips'),
    });
  }
  for (const draw of plates) draw();
  fx.feel({ at: 0.16, shake: 0.1 });
  fx.feel({ at: land, shake: 0.32, hitstop: 34 });
  fx.sound('hit', { at: 0.16, pitch: 0.63, volume: 0.45 });
  fx.sound('heavy', { at: land, pitch: 0.72, volume: 0.9 });
  fx.signal('land', land);
}

export default defineEffect({
  id: 'earth.slab-lift',
  title: 'Grey rock slabs lifting up',
  category: 'earth',
  use: 'Place at ground level where stone plates heave into the air and slam back down in a puff of dust.',
  find: {
    en: ['grey rock slabs lifting up', 'rising stone plates', 'levitating flagstones', 'earth magic slam'],
    zh: ['灰色岩板升起', '石板悬浮', '岩石落地扬尘'],
  },
  events: ['attack.heavy'],
  timing: 'once', duration: 1.93, extent: 2.05, extentMax: 2.85, center: [0, 0.93],
  kind: 'debris', objects: ['slabs'], elemental: true,
  params: {
    count: { default: 3, min: 1, max: 5, about: 'Number of separate stone plates across the lift.' },
    width: { default: 1.88, min: 1.2, max: 2.15, about: 'Half span of the broken pavement.' },
    thickness: { default: 0.39, min: 0.2, max: 0.48, about: 'Depth of each slab including its exposed edge.' },
    height: { default: 1.64, min: 0.8, max: 2.3, about: 'Clearance beneath the highest stone.' },
    rise: { default: 0.48, min: 0.25, max: 0.64, about: 'Seconds for each plate to rise.' },
    tilt: { default: 0.19, min: 0, max: 0.43, about: 'Bank angle in radians while airborne, 0 keeps the plates level.' },
    dust: { default: 19, min: 6, max: 35, about: 'Dust puffs thrown up by the landing.' },
    chips: { default: 17, min: 5, max: 32, about: 'Loose fragments released as the rock breaks free.' },
  },
  variants: {
    heavySlab: {
      about: 'One thick stone slab lifts slowly and hits with a dusty thud.',
      params: { count: 1, thickness: 0.48, dust: 34, rise: 0.62, tilt: 0.08, height: 1.26 },
    },
    faultLine: {
      about: 'Five narrow tilted blocks jerk high out of a long ground fracture.',
      params: { count: 5, width: 2, height: 2.2, tilt: 0.42, rise: 0.26, chips: 30 },
    },
    frost: {
      about: 'Two thin sheets of blue ice rise in parallel with a clean spray of chips.',
      colors: ['#69bada', '#284889', '#d0ffff'], parts: { dust: { off: true } },
      params: { count: 2, tilt: 0, thickness: 0.2, chips: 28 },
    },
  },
  build(fx) { lift(fx, false); },
  reduced(fx) { lift(fx, true); },
});
