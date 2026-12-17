import { clamp01, defineEffect, ease, keys, ramp, type Fx } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { sampleFlare, sampleTube } from '../../shapes/vial-sequence.ts';

type Param = 'count' | 'spacing' | 'height' | 'level' | 'sweepTime' | 'glintSize' | 'eggs';
const duration = 2;

function sequence(fx: Fx<Param>, calm: boolean) {
  const p = fx.p;
  const n = Math.round(p.count);
  const eggs = Math.round(p.eggs);
  const unit = Math.sqrt(fx.intensity);
  const pitch = p.spacing * unit;
  const w = pitch * (eggs ? 0.53 : 0.416);
  const h = eggs ? w * (0.66 + 0.45 * p.height) : p.height * unit;
  const envelope = keys([0, 0], [0.085, 1], [0.815, 1], [0.925, 0]);
  const flash = keys([0, 0], [0.22, 1], [0.42, 0.84], [1, 0]);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * pitch;
    const at = 0.17 + p.sweepTime * i / (n - 1);
    const phase = fx.rand.angle() / (2 * Math.PI);
    const peak = calm ? 0.38 : 1;
    const pulse = (u: number) => {
      const t = clamp01((u * duration - at) / (calm ? 0.46 : 0.36));
      return peak * flash(t);
    };
    const size = (u: number) => envelope(u) * (1 + 0.105 * pulse(u));
    fx.shape(sampleTube, {
      name: 'samples', dur: duration, pos: [x, 0], size: [u => w * size(u), u => h * size(u)],
      color: 'primary', color2: i % 2 ? 'secondary' : 'accent', color3: 'core',
      p: { level: p.level + 0.13 * Math.cos(phase * 6.28), charge: pulse, egg: eggs, phase },
    });
    const radius = pitch * (calm ? 0.48 : 0.76);
    fx.shape(ring, {
      name: 'pulse', at, dur: 0.34, pos: [x, -0.17 * h],
      size: ramp(0.39 * pitch, 1.5 * radius, ease.outCubic),
      color: 'accent', color2: 'core', glow: 0.48,
      p: { radius: 0.54, width: keys([0, 0], [0.19, 0.175], [0.74, 0.115], [1, 0]) },
    });
    fx.shape(sampleFlare, {
      name: 'glints', at: at + 0.025, dur: 0.34, pos: [x + 0.39 * w, 0.79 * h],
      size: keys([0, 0], [0.21, p.glintSize * unit * (calm ? 0.55 : 1)], [1, 0]),
      rot: ramp(-0.22, 0.18), color: 'accent', color2: 'core', glow: 0.65,
    });
    fx.sound('pop', { at: at + 0.05, pitch: 0.88 * 2 ** (i / 6), volume: 0.42 });
  }
}

export default defineEffect({
  id: 'tech.vial-sequence',
  title: 'Flashing lab vials',
  category: 'tech',
  use: 'Centre the row on a lab puzzle or crafting panel to show samples activating from left to right.',
  find: {
    en: ['flashing lab vials in sequence', 'test tubes lighting up', 'chemical reaction row'],
    zh: ['试管依次闪光', '实验室样品', '药剂瓶逐个点亮'],
  },
  events: ['ui.ready'],
  timing: 'once',
  duration,
  extent: 2.15,
  extentMax: 3.15,
  kind: 'lamprow',
  objects: ['samples'],
  elemental: true,
  params: {
    count: { default: 4, min: 3, max: 5, about: 'Number of samples that light up in order.' },
    spacing: { default: 0.9, min: 0.74, max: 1.08, about: 'Distance between adjacent sample centres.' },
    height: { default: 1.01, min: 0.8, max: 1.21, about: 'Half the height of each sample.' },
    level: { default: 0.09, min: -0.33, max: 0.38, about: 'Height of the liquid in each tube.' },
    sweepTime: { default: 1.03, min: 0.69, max: 1.15, about: 'Seconds from the first flash to the last.' },
    glintSize: { default: 0.43, min: 0.27, max: 0.62, about: 'Reach of the star above each sample.' },
    eggs: { default: 0, min: 0, max: 1, about: 'Use spotted eggs at 1 or glass tubes at 0.' },
  },
  variants: {
    eggs: {
      about: 'Spotted eggs flash in sequence to announce a hatch.',
      colors: ['#ffdf91', '#e26a42', '#b4598e', '#fffff0'],
      params: { eggs: 1, count: 3, spacing: 1.06, height: 1.06 },
    },
    antidote: {
      about: 'Tall green tubes nearly full of antidote give a slow confirmation.',
      colors: ['#69faae', '#158e83', '#b6ee45'], params: { height: 1.2, level: 0.36, sweepTime: 1.15 },
    },
    trace: {
      about: 'Five short tubes register small traces in rapid succession.',
      params: { count: 5, spacing: 0.75, level: -0.29, height: 0.83, sweepTime: 0.72 },
    },
  },
  build(fx) { sequence(fx, false); },
  reduced(fx) { sequence(fx, true); },
});
