import { defineEffect } from '../../core/index.ts';
import { shuffleDomino } from '../../shapes/shuffle-domino.ts';

function smooth(x: number) {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
}

function appear(u: number) {
  return smooth(u / 0.13) * (1 - smooth((u - 0.70) / 0.213));
}

export default defineEffect({
  id: 'ui.domino-hover-shuffle',
  title: 'Domino hover shuffle',
  category: 'ui',
  use: 'Play at the centre of a domino rack or menu button on pointer entry to lift the end tile and tuck it into the opposite slot.',
  find: {
    en: ['domino tiles shuffle on hover', 'domino rack mouseover', 'shuffle pipped tiles', 'board game hover feedback'],
    zh: ['悬停洗骨牌', '鼠标移入多米诺骨牌换位', '牌架重排'],
  },
  events: ['ui.select'],
  timing: 'once',
  duration: 0.96,
  extent: 2.48,
  extentMax: 3.8,
  kind: 'hud',
  objects: ['tiles', 'jumper'],
  params: {
    count: { default: 3, min: 3, max: 5, about: 'How many dominoes form the rack.' },
    size: { default: 0.93, min: 0.71, max: 1.06, about: 'Size of each tile and its place in the row.' },
    spacing: { default: 1.14, min: 1.04, max: 1.32, about: 'Distance between centres in tile lengths.' },
    lift: { default: 1.53, min: 1.08, max: 1.86, about: 'Height of the front tile above the rack during the exchange.' },
    tilt: { default: 0.47, min: 0.12, max: 0.95, about: 'Bank angle of the tile as it crosses the others.' },
    pipSize: { default: 0.081, min: 0.059, max: 0.094, about: 'Radius of each inlaid spot on a tile.' },
    travel: { default: 0.46, min: 0.32, max: 0.55, about: 'Share of the cue spent exchanging places before the rack locks.' },
    traceWidth: { default: 0.085, min: 0.044, max: 0.15, about: 'Thickness of the curved slipstream and slot markers.' },
  },
  variants: {
    ivory: { about: 'Four ivory pieces with dark blue edges and a red lead tile for a tabletop rack.', colors: ['#fff4db', '#20374f', '#e45442', '#fffdf0'], params: { count: 4, tilt: 0.24, travel: 0.54 } },
    quickPick: { about: 'A small, fast three-tile swap for a compact toolbar.', scale: 0.72, speed: 1.38, params: { lift: 1.12, spacing: 1.07, tilt: 0.8 }, parts: { slipstream: { off: true } } },
    parade: { about: 'Five turquoise dominoes and a gold jumper take a wide sweeping path.', colors: ['#38d7bd', '#13346c', '#ffbf45'], params: { count: 5, lift: 1.86, tilt: 0.9, traceWidth: 0.135 }, speed: 0.84 },
  },
  build(fx) {
    const { count, size, spacing, lift, tilt, pipSize, travel, traceWidth } = fx.p;
    const n = Math.round(count);
    const k = Math.sqrt(fx.intensity);
    const w = size * k;
    const step = w * spacing;
    const end = (n - 1) * step / 2;
    const dir = fx.rand.sign();
    const y = -0.34 * w;
    const progress = (u: number) => smooth((u - 0.135) / travel);
    const arch = (s: number) => 4 * s * (1 - s);
    const lock = 0.135 + travel;
    const dur = fx.duration;
    fx.ribbon({
      name: 'slipstream', dur, color: ['secondary', 'primary', 'accent'], glow: 0.28,
      path: s => [dir * end * (1 - 2 * s), y + lift * k * arch(s)],
      head: progress, tail: u => progress(u - 0.21),
      width: u => 1.65 * traceWidth * k * (1 - smooth((u - lock + 0.04) / 0.19)),
      taper: s => 0.52 + 0.48 * s,
    });
    for (let i = 0; i < n; i++) {
      const x = dir * (i * step - end);
      fx.ribbon({
        name: 'slots', dur: dur * 0.913, color: i === 0 ? 'accent' : 'secondary',
        path: (s, u) => [x + (s - 0.5) * w * 0.69 * appear(u * 0.913), y - w * (1.08 + 0.26 * arch(progress(u * 0.913))) + 0.033 * w * arch(s)],
        width: u => traceWidth * k * appear(u * 0.913) * (0.7 + 0.7 * arch(progress(u * 0.913))),
      });
    }
    for (let i = 0; i < n - 1; i++) {
      const x = dir * (i * step - end);
      const slide = (u: number) => smooth((u - 0.175 - (n - i - 2) * 0.023) / (travel * 0.77));
      fx.shape(shuffleDomino, {
        name: 'tiles', dur, color: i % 2 ? 'secondary' : 'primary', color2: 'core', color3: 'secondary', glow: 0,
        pos: u => [x + dir * step * slide(u), y - w * 0.32 * arch(slide(u))],
        rot: u => -dir * tilt * 0.33 * arch(slide(u)),
        size: u => w * appear(u) * (1 - 0.1 * arch(slide(u))),
        p: { face: i, pip: pipSize, shine: u => arch(slide(u)) },
      });
    }
    fx.shape(shuffleDomino, {
      name: 'jumper', dur, color: 'accent', color2: 'core', color3: 'secondary', glow: 0,
      pos: u => [dir * end * (1 - 2 * progress(u)), y + lift * k * arch(progress(u))],
      rot: u => dir * tilt * Math.sin(2 * Math.PI * progress(u)),
      size: u => w * appear(u) * (1 + 0.09 * arch(progress(u)) - 0.065 * arch(smooth((u - lock) / 0.1))),
      p: { face: n - 1, pip: pipSize, shine: u => arch(progress(u)) },
    });
    fx.sound('sweep', { at: 0.135 * dur, volume: 0.16, pitch: 1.5 });
    fx.sound('pop', { at: lock * dur, volume: 0.36, pitch: 1.65 });
  },
  reduced(fx) {
    const n = Math.round(fx.p.count);
    const w = fx.p.size * Math.sqrt(fx.intensity);
    const dir = fx.rand.sign();
    for (let i = 0; i < n; i++) {
      const x = dir * (i - (n - 1) / 2) * w * fx.p.spacing;
      fx.shape(shuffleDomino, {
        name: i ? 'tiles' : 'jumper', dur: fx.duration, color: i ? (i % 2 ? 'primary' : 'secondary') : 'accent',
        color2: 'core', color3: 'secondary', glow: 0, pos: [x, -0.34 * w],
        size: u => w * appear(u), p: { face: i, pip: fx.p.pipSize, shine: u => Math.exp(-100 * (u - 0.3 - i * 0.07) ** 2) },
      });
      fx.ribbon({
        name: 'slots', dur: fx.duration * 0.913, color: i ? 'secondary' : 'accent',
        path: s => [x + (s - 0.5) * 0.69 * w, -1.42 * w], width: u => fx.p.traceWidth * appear(u * 0.913),
      });
    }
    fx.sound('sweep', { at: 0.135 * fx.duration, volume: 0.16, pitch: 1.5 });
    fx.sound('pop', { at: (0.135 + fx.p.travel) * fx.duration, volume: 0.36, pitch: 1.65 });
  },
});
