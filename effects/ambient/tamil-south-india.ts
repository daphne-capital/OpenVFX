import { bump, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import { flourGrid, pinchTips, sweptStone } from '../../shapes/ambient-flour.ts';

// Timeline, in seconds. The stone is swept first, the fingers then drop dots one by one on a grid, and the whole
// pattern is brushed away at the end.
const DURATION = 3.4;
const START = 0.3; // the first dot's pinch
const LONGEST = 2.4; // the most time the pinching may take, however many dots and however slow

export default defineEffect({
  id: 'ambient.tamil-south-india',
  title: 'Flour dot grid',
  category: 'ambient',
  kind: 'lamprow',
  objects: ['stone', 'fingers'],
  source: 'tamil-south-india/flour-dot-grid',
  use: 'A grid of white flour dots is laid on swept stone, one pinch at a time, then brushed away. Place it on the ground where the pattern should be drawn: a doorway, a shrine step, a festival floor.',
  find: {
    en: ['flour dot grid', 'kolam', 'rangoli', 'rice flour dots', 'pulli', 'threshold pattern', 'floor pattern', 'dots on stone', 'festival floor art'],
    zh: ['米粉点阵', '地面花纹', '门前图案', '撒粉成点', '节日地画', '点阵'],
  },
  events: ['checkpoint', 'ui.confirm'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  // Seven by seven dots 0.9 units apart, with the stone's margin and the fingers beyond it.
  extentMax: 3.95,
  params: {
    spacing: { default: 0.55, min: 0.3, max: 0.9, about: 'Distance between neighbouring dots, in units; the stone grows with it.' },
    cols: { default: 5, min: 3, max: 7, about: 'Dots in each row.' },
    rows: { default: 5, min: 3, max: 7, about: 'Rows of dots.' },
    pinchRate: { default: 14, min: 8, max: 30, about: 'Dots laid per second; a grid too big for the time is laid faster than this so that it always finishes.' },
    dotSize: { default: 1, min: 0.5, max: 1.8, about: 'Size of each flour dot; 2 would be twice as wide.' },
    fingerSize: { default: 1, min: 0.6, max: 1.6, about: 'Size of the thumb and forefinger.' },
    broomMarks: { default: 4, min: 0, max: 8, about: 'How many broom streaks show on the swept stone; 0 for a plain slab.' },
    dust: { default: 10, min: 0, max: 30, about: 'How many puffs of loose flour rise from the pattern; 0 for none.' },
    glints: { default: 8, min: 0, max: 20, about: 'How many glints twinkle over the finished pattern; 0 for none.' },
  },
  variants: {
    marigold: {
      about: 'Warm saffron, marigold and cream with larger dots and more glints, for a festival morning.',
      colors: ['#ffb22e', '#c4521a', '#fff0c2'], params: { dotSize: 1.3, glints: 14 },
    },
    tiny: {
      about: 'A quick three by three of small dots, for a small mark such as a stepping stone or a checkpoint.',
      params: { cols: 3, rows: 3, spacing: 0.4, pinchRate: 22, dust: 4, glints: 4 }, speed: 1.25, volume: 0.7,
    },
    ritual: {
      about: 'A slow, careful laying of a wide-spaced grid with plenty of glints, for a shrine or a doorway.',
      params: { cols: 5, rows: 5, spacing: 0.7, pinchRate: 8, glints: 16, broomMarks: 2 }, volume: 0.8,
    },
    grand: {
      about: 'A wide seven by seven field laid quickly with fine dots, for a courtyard or a great hall.',
      params: { cols: 7, rows: 7, spacing: 0.7, pinchRate: 30, dotSize: 0.7, dust: 20 },
    },
    sandRows: {
      about: 'Four rows of sand grains settle on the ground and dwindle to nothing.',
      colors: ['#d6a15e', '#854419', '#f1b454'],
      parts: { stone: { off: true }, fingers: { off: true } },
      params: { cols: 7, rows: 4, spacing: 0.45, dotSize: 0.8, pinchRate: 30, dust: 10, glints: 0 },
      glow: 0, volume: 0,
    },
    bare: {
      about: 'Only the dots and their dust, with no stone and no fingers, to lay over a floor the game already draws.',
      parts: { stone: { off: true }, fingers: { off: true } }, params: { dotSize: 1.2 },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const cols = Math.round(fx.p.cols);
    const rows = Math.round(fx.p.rows);
    const total = cols * rows;
    const gap = fx.p.spacing;
    // A big grid is laid faster than asked, so that every dot is down before the pattern is brushed away.
    const rate = Math.max(fx.p.pinchRate, total / (LONGEST - 0.2));
    const hw0 = (cols - 1) * 0.5 * gap;
    const hh0 = (rows - 1) * 0.5 * gap;
    const pad = 0.5 * gap + 0.25;
    const hw = hw0 + pad;
    const hh = hh0 + pad;
    const half = Math.max(hw, hh);
    // Flat themes draw small marks bigger; keep neighbouring dots apart.
    const dot = Math.min(0.12 * fx.p.dotSize * Math.sqrt(fx.look.chunk), 0.4 * gap);
    const place = Math.min(total / rate, LONGEST);
    const fing = fx.p.fingerSize;

    // The snaking path: row by row from the top, every second row backwards.
    const markAt = (k: number): [number, number] => {
      const i = Math.max(0, Math.min(total - 1, Math.floor(k)));
      const r = Math.floor(i / cols);
      const c0 = i % cols;
      const c = r % 2 === 0 ? c0 : cols - 1 - c0;
      return [(c - (cols - 1) / 2) * gap, ((rows - 1) / 2 - r) * gap];
    };

    // The slab is swept clean first.
    const sweepTime = 0.45;
    const clearStart = Math.min(LONGEST + 0.2, place + 0.35) + START + 0.1;
    fx.shape(sweptStone, {
      name: 'stone', dur: DURATION, space: 'ground', size: half, color: 'secondary', color2: 'accent',
      alpha: keys([0, 1], [0.97, 1], [1, 0]),
      p: {
        hw, hh, corner: 0.22 * Math.min(1, gap * 2), marks: fx.p.broomMarks, bend: 0.12,
        sweep: (u) => ease.outCubic(Math.min(1, (u * DURATION) / sweepTime)),
        clear: (u) => ease.inCubic(Math.max(0, Math.min(1, (u * DURATION - clearStart) / (DURATION - 0.1 - clearStart)))),
      },
    });

    // The dots, laid one by one; every dot sits on its own mark. At the end they shrink to nothing.
    const gridLen = DURATION - START;
    const meltStart = Math.min(LONGEST + 0.2, place + 0.35) / gridLen;
    const meltEnd = 0.93;
    fx.shape(flourGrid, {
      name: 'dots', at: START, dur: gridLen, space: 'ground', size: half, color: 'core', color2: 'secondary', color3: 'accent',
      alpha: (u) => (u > 0.95 ? Math.max(0, (1 - u) / 0.05) : 1),
      p: {
        cols, rows, gap, dot,
        shown: (u) => Math.min(total, rate * Math.min(u * gridLen, LONGEST)),
        melt: (u) => ease.inCubic(Math.max(0, Math.min(1, (u - meltStart) / Math.max(0.05, meltEnd - meltStart)))),
      },
    });

    // The fingers carry a pinch to each mark, open to let the flour fall, and lift away when the last dot is down.
    const fingerDur = place + 0.4;
    fx.shape(pinchTips, {
      name: 'fingers', at: START, dur: fingerDur, space: 'ground', size: 0.9 * fing, color: 'primary', color2: 'accent', color3: 'core',
      alpha: keys([0, 0], [0.12 / fingerDur, 1], [1 - 0.3 / fingerDur, 1], [1, 0]),
      pos: (u) => {
        const t = u * fingerDur;
        const s = Math.min(rate * t, total - 1 + 0.0001);
        const f = s - Math.floor(s);
        const move = f < 0.5 || s >= total - 1 ? 0 : ease.smooth((f - 0.5) / 0.5);
        const [x0, y0] = markAt(s);
        const [x1, y1] = markAt(s + 1);
        const away = ease.inCubic(Math.max(0, (t - place) / 0.4));
        return [x0 + (x1 - x0) * move + 0.55 * away, y0 + (y1 - y0) * move + 0.55 * away];
      },
      p: {
        reach: 0.7, thick: 0.13 * fing,
        open: (u) => {
          const s = rate * u * fingerDur;
          return 0.08 + 0.2 * (0.5 + 0.5 * Math.cos(2 * Math.PI * s)) * fing;
        },
      },
    });

    // Loose flour rises as each pinch lets go, and a few glints twinkle on the finished pattern.
    const dustWindow = Math.min(place, 1.7);
    fx.sprites({
      name: 'dust', sprite: 'puff', at: START + 0.1, dur: DURATION - START - 0.1, count: fx.p.dust * fx.intensity, emit: dustWindow,
      life: [0.5, 0.9], from: { shape: 'box', w: 2 * hw0 + 0.2, h: 2 * hh0 + 0.2 }, dir: Math.PI / 2, spread: 1.6,
      speed: [0.05, 0.3], drag: 1, gravity: -0.15, size: [0.06, 0.11], sizeOver: flat ? fall(0.3) : bump(0.4),
      color: ['core', 'primary'], alpha: flat ? 1 : 0.55, alphaOver: flat ? fade(0, 0) : fade(0.2, 0.6), glow: 0.4,
    });
    const glintAt = Math.min(START + place, 2.2);
    fx.sprites({
      name: 'glints', sprite: 'spark', at: glintAt, dur: DURATION - glintAt, count: fx.p.glints * fx.intensity, emit: 0.3,
      life: [0.35, 0.65], from: { shape: 'box', w: 2 * hw0 + 0.2, h: 2 * hh0 + 0.2 }, speed: [0, 0.2], drag: 2,
      size: [0.06, 0.12], sizeOver: bump(0.4), rot: [0, 1.5], spin: [-2, 2],
      color: ['accent', 'core'], alphaOver: flat ? fade(0, 0) : fade(0.1, 0.4), glow: 1,
    });

    fx.sound('sweep', { volume: 0.5 });
    fx.sound('sparkle', { at: glintAt, volume: 0.45 });
  },
});
