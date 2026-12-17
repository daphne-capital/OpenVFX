import { clamp01, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { skidLetter, skidPavers } from '../../shapes/ambient-paper-skid.ts';

type Knob = 'travel' | 'paperSize' | 'fold' | 'turn' | 'brake' | 'stones' | 'sunlight' | 'scuffs';
const duration = 1.65;

function slide(fx: Fx<Knob>, quiet: boolean) {
  const p = fx.p;
  const k = Math.sqrt(fx.intensity);
  const reach = p.travel * k * (quiet ? 0.22 : 1);
  const paper = p.paperSize * k;
  const keep = keys([0, 0], [0.09, 1], [0.77, 1], [0.94, 0]);
  const skid = (u: number) => 1 - Math.pow(1 - clamp01((u - 0.035) / p.brake), 1.85);
  const x = (u: number) => reach * (skid(u) - 0.5);
  const y = (u: number) => reach * (0.08 * Math.sin(skid(u) * Math.PI) - 0.055);
  const spin = (u: number) => p.turn * (quiet ? 0.2 : 1) * (0.65 - skid(u) * 1.36 + 0.23 * Math.sin(7 * skid(u)));
  const bend = (u: number) => p.fold * (1 + (quiet ? 0 : 0.31) * Math.sin(23 * u) * (1 - skid(u)));
  const width = (u: number) => paper * keep(u);
  const depth = (u: number) => width(u) * 0.83;

  const pavingWidth = Math.max(2.36 * k, reach * 0.5 + paper);
  const close = keys([0, 0], [0.055, 1], [0.81, 1], [0.95, 0]);
  fx.shape(skidPavers, {
    name: 'pavement', dur: duration, size: [u => pavingWidth * close(u), u => Math.max(1.14 * k, paper) * close(u)],
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { open: keys([0, 0], [0.1, 1], [0.75, 1], [0.95, 0]), stones: p.stones },
  });
  fx.shape(skidLetter, {
    name: 'shadow', dur: duration, pos: u => [x(u) + 0.055 * width(u), y(u) - 0.12 * width(u)],
    size: [width, depth], rot: spin, color: 'dark', glow: 0, p: { shade: 1, bend: 0.035 },
  });
  for (let i = 0; i < Math.round(p.scuffs); i++) {
    const lane = (i % 2 ? -1 : 1) * (0.15 + 0.11 * i);
    const start = (0.06 + i * 0.068) * p.brake;
    const run = 0.31 * p.brake;
    fx.ribbon({
      name: 'scuffs', at: duration * start, dur: duration * run,
      path: (s, u) => {
        const t = start + u * run;
        const trail = Math.min(skid(t) * 0.85, 0.31) * reach;
        return [x(t) - paper * 0.81 - (1 - s) * trail * Math.sin(Math.PI * u), y(t) + lane * paper];
      },
      width: u => (quiet ? 0.016 : 0.038) * k * Math.sin(Math.PI * u), taper: s => 0.22 + 0.78 * s,
      color: i % 2 ? 'accent' : 'primary', glow: 0.12,
    });
  }
  fx.shape(skidLetter, {
    name: 'paper', dur: duration, pos: u => [x(u), y(u)], size: [width, depth], rot: spin,
    color: 'core', color2: 'primary', color3: 'accent', glow: 0,
    p: { bend, beam: u => -1.32 + 2.74 * clamp01((u - 0.08) / 0.73), warmth: p.sunlight },
  });
  fx.sound('sweep', { at: 0.06, volume: 0.26, pitch: 1.32 });
  fx.sound('whoosh', { at: duration * p.brake * 0.68, volume: 0.14, pitch: 1.68 });
}

export default defineEffect({
  id: 'ambient.paper-skid', title: 'Folded paper slide', category: 'ambient',
  use: 'Place midway along a sidewalk where a folded note slides to a stop across the paving joints.',
  find: {
    en: ['folded paper sliding on pavement', 'paper skid', 'note skittering across sidewalk', 'windblown letter', 'creased paper slide'],
    zh: ['折纸在路面滑动', '人行道上的纸条', '滑行的信纸', '风吹折页'],
  },
  events: ['item.drop'], timing: 'once', duration, extent: 2.45, extentMax: 3.25,
  kind: 'sweep', objects: ['pavement'],
  params: {
    travel: { default: 2.46, min: 0, max: 3.3, about: 'Distance across the paving; 0 holds the note still for a light pass.' },
    paperSize: { default: 1.03, min: 0.69, max: 1.53, about: 'Half-width of the unfolded footprint.' },
    fold: { default: 0.25, min: 0.09, max: 0.36, about: 'Height of the raised accordion creases.' },
    turn: { default: 0.34, min: 0.04, max: 0.76, about: 'How far the note slews as it loses speed.' },
    brake: { default: 0.61, min: 0.38, max: 0.78, about: 'Fraction of the play spent sliding before the paper rests.' },
    stones: { default: 5, min: 3, max: 8, about: 'Paving stones across one staggered row.' },
    sunlight: { default: 0.31, min: 0.04, max: 1, about: 'Strength of the raking light travelling over the paper.' },
    scuffs: { default: 4, min: 0, max: 6, about: 'Short trailing scrape lines, 0 for none.' },
  },
  variants: {
    sunrise: {
      about: 'Sunrise slides across the creases of a still letter, turning violet shadow to honey gold.',
      colors: { primary: '#ff9e48', secondary: '#39295b', accent: '#703d83', core: '#fff4ba' },
      parts: { pavement: { off: true }, scuffs: { off: true } }, speed: 0.62,
      params: { travel: 0, turn: 0.04, paperSize: 1.53, fold: 0.34, sunlight: 1 },
    },
    gust: {
      about: 'A small bright flyer spins across narrow paving stones in a sudden gust.',
      colors: ['#63f8ce', '#324764', '#fd626a'], speed: 1.28,
      params: { travel: 3.25, paperSize: 0.74, turn: 0.74, brake: 0.46, stones: 8, scuffs: 6 },
    },
    heavyCard: {
      about: 'A broad red card slides a short distance on large flagstones with hardly a twist.',
      colors: ['#e95145', '#595677', '#922745'], speed: 0.83,
      params: { paperSize: 1.32, turn: 0.09, travel: 1.32, fold: 0.12, stones: 3, scuffs: 1 },
    },
  },
  build(fx) { slide(fx, false); },
  reduced(fx) { slide(fx, true); },
});
