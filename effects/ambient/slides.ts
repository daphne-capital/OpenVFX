import { bump, defineEffect, ease, fade, keys } from '../../core/index.ts';
import { slideBar, slideCard } from '../../shapes/ambient-slides.ts';

/** Seconds in all: the slide opens, the bullets drop in one by one, rest a moment, then slide and bullets close up. */
const TOTAL = 2.7;
/** Seconds the slide and bullets take to close up at the end. */
const EXIT = 0.24;
/** How fast a bullet falls: units per second squared. Fast enough to feel dropped, slow enough to follow. */
const FALL = 22;
/** Each bullet line's length as a share of the slide's text width. */
const LENGTHS = [0.92, 0.66, 0.8, 0.54, 0.72] as const;

export default defineEffect({
  id: 'ambient.slides',
  title: 'Stacked bullets',
  category: 'ambient',
  use: 'A slide, panel or list screen fills with points. Play it centred on the panel: each bullet line drops in from above, lands with a soft bounce and the list fills from the top down.',
  find: {
    en: ['slide', 'slides', 'bullet list', 'bullet points', 'presentation', 'list fills', 'stacked drop', 'menu list', 'quest list'],
    zh: ['幻灯片', '项目符号', '列表依次落下', '演示文稿', '清单'],
  },
  events: ['ui.confirm', 'ui.select'],
  timing: 'once',
  duration: TOTAL,
  extent: 3,
  center: [0, 0.3],
  // The widest slide with the highest drop: the heading starts well above the slide's top edge.
  extentMax: 4.4,
  source: 'slides/stacked-drop',
  params: {
    bullets: { default: 4, min: 2, max: 5, about: 'How many bullet lines drop in, below the heading. Rounded to a whole number.' },
    dropHeight: { default: 1.1, min: 0.6, max: 2.4, about: 'How far above its place each line starts, in units; a higher drop lands harder.' },
    stagger: { default: 0.2, min: 0.06, max: 0.24, about: 'Seconds between one line starting to fall and the next.' },
    bounce: { default: 0.5, min: 0, max: 1.5, about: 'How far a line springs back up after it lands, and how much it squashes; 0 for a dead stop.' },
    slideWidth: { default: 2.2, min: 1.4, max: 3, about: 'Half the width of the slide, in units.' },
    dust: { default: 5, min: 0, max: 14, about: 'Puffs of dust kicked up as each line lands; 0 for none.' },
    thickness: { default: 1, min: 0.6, max: 1.6, about: 'Thickness of the bullet lines as a share of the usual thickness.' },
    dotSize: { default: 1, min: 0, max: 1.4, about: 'Size of the round bullet at the start of each line; 0 leaves plain bars.' },
  },
  variants: {
    quest: {
      about: 'A warm, gold quest log: a taller stack of thick lines that land with a firm thud.',
      colors: ['#ffb830', '#c97a14', '#ffe08a', '#ff8a3c'], params: { bullets: 5, thickness: 1.3, bounce: 0.25, dropHeight: 1.8 },
    },
    gentle: {
      about: 'A slow, soft arrival: lines settle one by one with a big springy bounce and little dust.',
      params: { stagger: 0.24, bounce: 1.3, dropHeight: 1, dust: 2 }, speed: 0.8, volume: 0.6,
    },
    rapid: {
      about: 'A quick, tight list for a menu that refreshes often: lines fall almost together and barely bounce.',
      params: { bullets: 3, stagger: 0.06, bounce: 0.1, dropHeight: 0.8, dust: 1 }, speed: 1.4, volume: 0.5,
    },
    terminal: {
      about: 'A green terminal readout: thin plain bars, no bullets, no bounce and no dust.',
      colors: ['#47ff7a', '#12b84a', '#c8ffd8', '#8cff9e'], params: { thickness: 0.65, dotSize: 0, bounce: 0, dust: 0 },
    },
    wide: {
      about: 'A wide presentation screen with large round bullets and a heavy drop.',
      params: { slideWidth: 3, dotSize: 1.3, dropHeight: 2.2, bullets: 5 }, colors: ['#8a6bff', '#4a2fd6', '#ffd0ff', '#d56bff'],
    },
  },
  build(fx) {
    const chunk = fx.look.chunk;
    const soft = fx.look.edge > 0.2;
    const W = fx.p.slideWidth;
    const H = 0.62 * W;
    const n = Math.round(fx.p.bullets);
    const drop = fx.p.dropHeight;
    const fallTime = Math.sqrt((2 * drop) / FALL);
    const spring = fx.p.bounce * 0.2;
    // Time from a line starting to fall to coming to rest: the fall, a bounce, and a smaller second one.
    const BOUNCE1 = 0.22;
    const BOUNCE2 = 0.14;
    const rest = fallTime + BOUNCE1 + BOUNCE2;
    // The heading lands first; the lines follow in order.
    const first = 0.16;
    const startOf = (i: number): number => first + 0.1 + (i + 1) * fx.p.stagger;
    const lastRest = startOf(n - 1) + rest;
    const exitAt = Math.min(lastRest + 0.4, TOTAL - EXIT);
    const closing = (t: number): number => {
      const c = 1 - ease.in(Math.min(1, Math.max(0, (t - exitAt) / EXIT)));
      return c < 0.25 ? 0 : c;
    };
    const part = (t: number, from: number, len: number): number => Math.min(1, Math.max(0, (t - from) / len));
    // Height above its place of a line that started falling `s` seconds ago.
    const lift = (s: number): number => {
      if (s < fallTime) return drop * (1 - (s / fallTime) ** 2);
      const a = part(s, fallTime, BOUNCE1);
      const b = part(s, fallTime + BOUNCE1, BOUNCE2);
      return spring * 4 * a * (1 - a) * (s < fallTime + BOUNCE1 ? 1 : 0) + spring * 0.25 * 4 * b * (1 - b) * (s >= fallTime + BOUNCE1 ? 1 : 0);
    };
    // The squash as a line lands: wide and flat for an instant, then back.
    const squash = (s: number): number => fx.p.bounce * 0.5 * bump(0.25)(part(s, fallTime, 0.16));
    const clock = (at: number, dur: number) => (u: number): number => at + u * dur;

    // ---- the slide: a blank card that opens first.
    const margin = 0.28 * H;
    const quadW = W + margin;
    const quadH = H + margin;
    const lineW = 0.045 * H * Math.sqrt(chunk);
    const open = (t: number): number => 0.7 + 0.3 * ease.outCubic(Math.min(1, t / 0.14));
    const whole = clock(0, TOTAL);
    fx.shape(slideCard, {
      name: 'slide', size: [(u) => quadW * open(whole(u)) * closing(whole(u)), (u) => quadH * open(whole(u)) * closing(whole(u))],
      color: 'accent', color2: 'primary', glow: 0.7, alpha: soft ? 0.85 : undefined,
      p: { inset: margin / quadH, width: lineW / quadH, corner: (0.14 * H) / quadH, fill: 0.28, bloom: 1 },
    });

    // ---- the heading and the lines: each a shape that falls from above and lands with a soft bounce.
    const textW = 0.82 * W;
    const rowAt = (i: number): number => (n <= 1 ? 0 : 0.14 * H - (i * 0.8 * H) / (n - 1));
    const bar = (name: string, i: number, row: number, frac: number, half: number, start: number, heading: boolean): void => {
      const len = (heading ? 0.58 : frac) * textW;
      const x = -textW + len;
      const dur = TOTAL - start;
      const at = clock(start, dur);
      const quadHalfH = half;
      const thick = heading ? 0.45 : 0.36 * fx.p.thickness;
      fx.shape(slideBar, {
        name, at: start, dur, pos: (u) => [x * closing(at(u)), (row + lift(at(u) - start)) * closing(at(u))],
        size: [
          (u) => {
            const s = at(u) - start;
            return len * (0.5 + 0.5 * ease.outCubic(Math.min(1, s / 0.08))) * (1 + 0.1 * squash(s)) * closing(at(u));
          },
          (u) => quadHalfH * (1 - 0.18 * squash(at(u) - start)) * closing(at(u)),
        ],
        color: heading ? 'secondary' : 'primary', color2: 'accent', color3: 'core', glow: 0.5,
        p: { thick, dot: heading ? 0 : 0.36 * fx.p.dotSize },
      });
      const landed = start + fallTime;
      if (fx.p.dust > 0) {
        fx.sprites({
          name: 'dust', sprite: 'mote', at: landed, count: fx.p.dust * fx.intensity * (heading ? 1.2 : 1), emit: 0.05, life: [0.28, 0.5],
          from: { shape: 'line', from: [x - len * 0.9, row - quadHalfH * 0.5], to: [x + len * 0.9, row - quadHalfH * 0.5] },
          dir: Math.PI / 2, spread: 1.1, speed: [0.3, 1.1], gravity: -0.6, drag: 2,
          size: [0.05, 0.1], sizeOver: keys([0, 0.4], [0.25, 1], [1, 0]), alphaOver: soft ? fade(0.05, 0.5) : undefined,
          color: heading ? ['secondary', 'core'] : ['accent', 'core', 'primary'], glow: 0.8,
        });
      }
      fx.sound('pop', { at: landed, volume: heading ? 0.45 : 0.32, pitch: 0.9 + 0.07 * (i + 1) });
    };
    bar('title', -1, 0.6 * H, 1, 0.25 * H, first, true);
    const halfH = 0.2 * H;
    for (let i = 0; i < n; i += 1) bar('bullets', i, rowAt(i), LENGTHS[i % LENGTHS.length] ?? 0.7, halfH, startOf(i), false);

    // The slide's light: a brief brightening as the last line lands.
    fx.light({ name: 'glow', at: startOf(n - 1) + fallTime, dur: 0.5, pos: [0, 0], color: 'primary', intensity: bump(0.2), radius: 2 * W });
    fx.sound('sparkle', { at: lastRest, volume: 0.4 });
  },
});
