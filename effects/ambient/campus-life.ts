import { bump, defineEffect, fade, keys } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { projectorBeam, projectorSlide } from '../../shapes/ambient-campus-life.ts';

/**
 * One loop is twelve seconds: up to four slides, one click each (12 / 1, 2, 3 or 4 is a whole number of drawings at
 * 12 and 15 a second), and the dust lives 2 to 3 s, which divides it.
 */
const PERIOD = 12;
const RELEASE = 0.6;
/** Half-size, in units, of the square the beam and the slide are drawn in at reach 1. */
const BASE = 2.8;
/** Where the lens sits in that square (-1..1), and how far the beam throws to the slide's plane. Matches the shapes. */
const LENS: readonly [number, number] = [-0.76, 0.42];
const THROW = 1.06;
const SLICES = 4;

export default defineEffect({
  id: 'ambient.campus-life',
  title: 'Projector beam',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['slide'],
  use: 'A lecture hall or classroom is in session: a projector beam crosses the room with dust in it and a slide that changes with a click. Play it in the middle of the room and stop it when the lecture ends.',
  find: {
    en: ['projector beam', 'lecture hall', 'classroom', 'slideshow', 'presentation', 'campus', 'university', 'dust in light', 'light shaft', 'cinema light'],
    zh: ['投影光束', '投影仪', '阶梯教室', '课堂', '幻灯片', '校园', '灰尘光柱'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.05,
  extent: BASE,
  extentMax: 4.6,
  source: 'campus-life/projector-beam',
  params: {
    reach: { default: 1, min: 0.6, max: 1.6, about: 'Size of the whole scene, lens to slide: how far the beam throws, as a share of the usual.' },
    spread: { default: 0.24, min: 0.12, max: 0.32, about: 'Half-angle of the cone of light, in radians: 0.12 a narrow pencil, 0.32 a wide fan.' },
    tilt: { default: 0.3, min: 0.12, max: 0.45, about: 'How far the beam points down from level, in radians; more drops the slide lower.' },
    haze: { default: 1, min: 0.4, max: 1.6, about: 'How bright and thick the beam of light is; 0.4 a faint shaft, 1.6 a strong cone.' },
    shafts: { default: 5, min: 2, max: 9, about: 'Shafts of light across the beam: soft ripples in a soft style, solid rays in a flat one. Rounded to a whole number.' },
    dust: { default: 22, min: 4, max: 60, about: 'Dust motes born in the beam each second.' },
    dustSize: { default: 1, min: 0.5, max: 2, about: 'Size of the dust motes.' },
    drift: { default: 1, min: 0, max: 2, about: 'How fast and how widely the dust wanders; 0 hangs it almost still, rising only.' },
    slides: { default: 3, min: 1, max: 4, about: 'Slides shown, one after another, in each twelve second loop: 4 a click every 3 s. Rounded to a whole number.' },
    lines: { default: 5, min: 3, max: 8, about: 'Lines of text on the slides that have them.' },
    slideGlow: { default: 1, min: 0.2, max: 2, about: 'How brightly the slide flares at each click, and how many glints it throws.' },
  },
  variants: {
    cinema: {
      about: 'A warm amber cone with thick shafts and plenty of fine dust, like an old film projector.',
      colors: ['#ffb347', '#ff8a3c', '#fff0c8'], params: { shafts: 8, haze: 1.4, dust: 40, dustSize: 0.7 },
    },
    blackout: {
      about: 'A narrow cold pencil of light in a dark room, throwing far, with sparse slow dust.',
      colors: ['#7fd0ff', '#3b82ff', '#eaf7ff'], params: { spread: 0.13, reach: 1.3, haze: 1.5, dust: 8, drift: 0.4 },
    },
    dusty: {
      about: 'A hall full of chalk dust: big pale motes swirling thickly through a soft, wide beam.',
      colors: ['#f2e6c8', '#d9c9a0', '#ffffff'], params: { dust: 58, dustSize: 1.8, drift: 1.7, haze: 0.7, spread: 0.3 },
    },
    mini: {
      about: 'A small desk projector: a short, bright beam with a few motes and a slide that changes quickly.',
      params: { reach: 0.6, dust: 8, slides: 4, lines: 4 }, volume: 0.7,
    },
    bare: {
      about: 'Only the cone of light and its lens, with no slide: an empty projector warming up.',
      parts: { slide: { off: true }, glints: { off: true } },
    },
  },
  build(fx) {
    const S = BASE * fx.p.reach;
    const k = fx.intensity;
    const { tilt, spread } = fx.p;
    const slides = Math.max(1, Math.round(fx.p.slides));
    const shafts = Math.max(2, Math.round(fx.p.shafts));
    const pix = fx.look.theme.pixel > 0;
    const edge = fx.look.edge > 0.2;

    // The cone, then the lit slide on top of it, in the same quad. Both draw in toward the lens when the lecture ends.
    const shutLit = keys([0, 1], [0.55, 0], [1, 0]);
    const shutSize = keys([0, 1], [0.55, 1], [0.7, 0], [1, 0]);
    const shut = edge
      ? { alpha: keys([0, 1], [0.6, 0], [1, 0]), p: { lit: shutLit } }
      : { size: shutSize, p: { lit: shutLit } };
    fx.shape(projectorBeam, {
      name: 'beam', size: S, color: 'primary', color2: 'core', color3: 'secondary',
      glow: 0.65, p: { tilt, spread, shafts, haze: fx.p.haze }, close: shut,
    });
    fx.shape(projectorSlide, {
      name: 'slide', size: S, color: 'core', color2: 'secondary', color3: 'accent',
      glow: 0.4, p: { tilt, spread, slides, lines: Math.round(fx.p.lines), glow: fx.p.slideGlow }, close: shut,
    });

    // The lens: a hot point where the beam starts.
    const lensAt: [number, number] = [LENS[0] * S, LENS[1] * S];
    if (edge) {
      fx.shape(glow, {
        name: 'lens', pos: lensAt, size: 0.22 * S, color: 'primary', color2: 'core', glow: 1,
        alpha: 0.95, p: { power: 1.6 }, close: { alpha: keys([0, 1], [0.6, 0], [1, 0]) },
      });
    } else {
      fx.shape(disc, {
        name: 'lens', pos: lensAt, size: 0.07 * S, color: 'primary', color2: 'core', glow: 0,
        p: { radius: 0.9, hole: -1 }, close: { size: keys([0, 1], [0.55, 0], [1, 0]) },
      });
    }

    // Dust: motes drifting up through the cone in four slices that follow its widening, each born in proportion to
    // its slice of the beam. They light up as they fade in, hang, and go dim. Rising slowly, so a game's gravity
    // and wind move them.
    const up = Math.tan(spread - tilt);
    const down = Math.tan(-tilt - spread);
    const slices: { x: number; y: number; w: number; h: number; share: number }[] = [];
    let total = 0;
    for (let i = 0; i < SLICES; i++) {
      const d0 = THROW * (0.05 + (0.95 * i) / SLICES);
      const d1 = THROW * (0.05 + (0.95 * (i + 1)) / SLICES);
      const dm = (d0 + d1) / 2;
      const yTop = LENS[1] + up * dm;
      const yBottom = LENS[1] + down * dm;
      slices.push({
        x: (LENS[0] + dm) * S, y: ((yTop + yBottom) / 2) * S, w: (d1 - d0) * S, h: (yTop - yBottom) * 0.85 * S, share: dm,
      });
      total += dm;
    }
    const drift = fx.p.drift;
    const size = fx.p.dustSize;
    for (const s of slices) {
      fx.sprites({
        name: 'dust', sprite: 'mote', rate: (fx.p.dust * k * s.share) / total, life: [2, 3],
        from: { shape: 'box', w: s.w, h: s.h, at: [s.x, s.y] }, dir: Math.PI / 2, spread: Math.PI,
        speed: [0.04 * drift, 0.2 * drift], gravity: -0.12, drag: 0.5, wobble: { amp: 0.1 * drift, freq: 1.2 },
        size: [0.045 * size, 0.08 * size], sizeOver: keys([0, 0], [0.2, 1], [0.75, 1], [1, 0]),
        ...(pix ? {} : { alphaOver: fade(0.25, 0.3) }), color: ['core', 'accent', 'primary'], glow: 1,
        close: { size: keys([0, 1], [0.45, 0], [1, 0]) },
      });
    }

    // At every click the slide throws a few glints off the page, so a new slide is announced as well as drawn.
    const sh = ((LENS[1] + THROW * up) - (LENS[1] + THROW * down)) * 0.46;
    const sw = Math.min(0.28, 1.25 * sh);
    const upY = LENS[1] + THROW * up;
    const loY = LENS[1] + THROW * down;
    fx.sprites({
      name: 'glints', sprite: 'flare', count: 5 * k * Math.sqrt(fx.p.slideGlow), emit: 0.2, life: [0.35, 0.6], dur: PERIOD / slides,
      from: { shape: 'box', w: 2 * sw * S, h: 2 * sh * S, at: [(0.3 + sw) * S, ((upY + loY) / 2) * S] },
      dir: Math.PI / 2, spread: Math.PI, speed: [0.3, 1], gravity: -0.5, drag: 2,
      size: [0.07, 0.13], sizeOver: bump(0.35), ...(pix ? {} : { alphaOver: bump(0.35) }), color: ['core', 'accent'], glow: 1,
      close: { size: keys([0, 1], [0.45, 0], [1, 0]) },
    });

    fx.sound('sweep', { volume: 0.35 });
    fx.sound('pop', { when: 'stop', volume: 0.5 });
  },
});
