import { defineEffect, keys, type Fx } from '../../core/index.ts';
import { goldCupSweep, cupGlint } from '../../shapes/gold-cup-sweep.ts';

type Params = 'radius' | 'width' | 'tilt' | 'handles' | 'duration' | 'glint' | 'static';

function trophy(fx: Fx<Params>, calm: boolean) {
  const p = fx.p;
  const radius = p.radius * Math.sqrt(fx.intensity);
  const grow = keys([0, 0], [0.13, calm ? 1 : 1.07], [0.22, 1], [0.75, 1], [0.94, 0]);
  const size = (u: number) => radius * grow(u);
  const noise = keys([0, p.static], [0.13, p.static], [0.39, 0]);
  const start = 0.39 + 0.14 * p.static;
  const geometry = { handles: p.handles, noise };
  fx.shape(goldCupSweep, {
    name: 'cup', dur: 1.8, size, color: 'gold',
    color2: fx.recoloured('cup') ? 'secondary' : 'core',
    color3: fx.recoloured('cup') ? 'accent' : 'light', glow: 0, p: geometry,
  });
  if (p.static > 0) {
    fx.shape(goldCupSweep, {
      name: 'static', dur: 1.8, size, color: 'secondary', color2: 'accent',
      glow: 0, p: { ...geometry, pass: 2 },
    });
  }
  fx.shape(goldCupSweep, {
    name: 'sheen', dur: 1.8, size, color: 'core', color2: 'secondary', glow: 0.85,
    alpha: calm ? 0.42 : 1,
    p: { ...geometry, pass: 1, band: p.width, tilt: p.tilt,
      sweep: u => (u * 1.8 - start) * 2.4 / p.duration - 1.2 },
  });
  for (const side of [-1, 1]) {
    const x = side * 0.46;
    const at = start + (1.2 + x - p.tilt * 0.6) * p.duration / 2.4;
    fx.shape(cupGlint, {
      name: 'glints', at: at - 0.11, dur: 0.39,
      pos: u => {
        const scale = size((at - 0.11 + 0.39 * u) / 1.8);
        return [x * scale, 0.6 * scale];
      }, color: 'accent', glow: 1,
      size: keys([0, 0], [0.28, radius * p.glint * (calm ? 0.45 : 1)], [1, 0]),
      rot: u => calm ? 0 : side * (u - 0.28),
    });
  }
  fx.sound('sweep', { at: start, volume: 0.28 });
  fx.sound('sparkle', { at: start + 0.48 * p.duration, volume: 0.5 });
  if (!calm) fx.feel({ at: 0.19, zoom: 0.025 });
}

export default defineEffect({
  id: 'light.gold-cup-sweep',
  title: 'Gold cup light sweep',
  category: 'light',
  use: 'Play at the centre of a victory panel to sweep a gleam over a gold trophy.',
  find: {
    en: ['gold cup light sweep', 'winner trophy shine', 'championship award gleam'],
    zh: ['金杯扫光', '冠军奖杯闪光', '获胜奖励'],
  },
  events: ['victory', 'achievement', 'reward.big'],
  timing: 'once', duration: 1.8, extent: 1.75, extentMax: 2.4,
  kind: 'sweep', objects: ['cup'],
  params: {
    radius: { default: 1.75, min: 1.1, max: 2.1, about: 'Overall size of the trophy and glints.' },
    width: { default: 0.2, min: 0.11, max: 0.39, about: 'Width of the polished stripe.' },
    tilt: { default: 0.4, min: -0.65, max: 0.65, about: 'Lean of the travelling light.' },
    handles: { default: 0.21, min: 0.14, max: 0.31, about: 'Width of each curved handle.' },
    duration: { default: 0.72, min: 0.42, max: 0.95, about: 'Seconds for the stripe to cross the trophy.' },
    glint: { default: 0.31, min: 0.16, max: 0.46, about: 'Size of the sparkles on the lip.' },
    static: { default: 0, min: 0, max: 1, about: 'Amount of static covering the opening reveal, 0 for none.' },
  },
  variants: {
    staticReveal: { about: 'A gold cup emerges from television static for a surprise win.', params: { static: 1, width: 0.32 } },
    silver: { about: 'A wide silver trophy with a reversed slant for second place.', colors: ['#b2c4da', '#86adf3', '#f2ffff'], params: { handles: 0.31, tilt: -0.6 } },
    miniature: { about: 'A quick small cup for a minor milestone.', speed: 1.3, params: { radius: 1.12, glint: 0.42, width: 0.34 } },
  },
  build(fx) { trophy(fx, false); },
  reduced(fx) { trophy(fx, true); },
});
