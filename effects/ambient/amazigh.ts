import { bump, defineEffect, ease, fall, keys, pulse, ramp } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { tabiaTower } from '../../shapes/ambient-tabia.ts';

/** One cycle of the standing scene, in seconds: a whole number of drawings at 12 and 15 a second, and a multiple of every particle life. */
const PERIOD = 3;
/** Seconds the ending takes: the shadow climbs back up the tower, then it closes. */
const RELEASE = 0.9;
/** Where the line of sunlight starts above the tower and where it ends below it, at a tilt of 0 (it is moved by the tilt). */
const TOP = 1.45;
const BOTTOM = -1.5;
/** How far the light's line leans at the largest sun angle, per unit across the tower. */
const LEAN = 0.9;

type Params = 'slide' | 'courses' | 'sunAngle' | 'grain' | 'formwork' | 'width' | 'motes' | 'glints';

export default defineEffect({
  id: 'ambient.amazigh',
  title: 'Tower at dawn',
  category: 'ambient',
  kind: 'sweep',
  objects: ['tower'],
  use: 'A scene opens on an old earthen tower in the first sun: the light slides down its face course by course and then holds. Play it on the tower and stop it when the sun moves on.',
  find: {
    en: ['dawn', 'sunrise', 'rammed earth', 'tabia', 'earthen tower', 'clay wall', 'sun slides down wall', 'raking light', 'morning light', 'adobe', 'kasbah', 'amazigh'],
    zh: ['黎明', '日出', '夯土', '土塔', '晨光', '土墙', '阳光', '柏柏尔'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 1.9,
  center: [0, 0.45],
  // A wide tower under a high sun: the quad is 1.5 times larger, and the sun stands higher with it.
  extentMax: 3.1,
  params: {
    slide: { default: 3, min: 1, max: 5, about: 'Seconds the first sunlight takes to slide from the top of the tower to its foot.' },
    courses: { default: 8, min: 4, max: 16, about: 'Number of horizontal layers of packed clay in the tower, from a few thick courses to many thin ones. Rounded to a whole number.' },
    sunAngle: { default: 20, min: -50, max: 50, about: 'Where the sun stands, in degrees from straight overhead: negative is to the left, positive to the right. It leans the edge of the light.' },
    grain: { default: 1, min: 0, max: 2, about: 'Depth of the grain in the clay: speckle, streaks and pebbles; 0 for smooth walls.' },
    formwork: { default: 1, min: 0, max: 2, about: 'How dark the shadows of the timber formwork lines are while the light passes; 0 for none.' },
    width: { default: 1, min: 0.7, max: 1.5, about: 'Size of the tower and of the sun above it.' },
    motes: { default: 8, min: 0, max: 20, about: 'Specks of dust drifting in the sunlight each second; 0 for none.' },
    glints: { default: 5, min: 0, max: 12, about: 'Grains of clay catching the sun each second; 0 for none.' },
  },
  variants: {
    desert: {
      about: 'Warm desert clay under a gold sun: heavy grain and plenty of drifting dust.',
      colors: ['#d98b4a', '#7a3f22', '#ffb347', '#fff1c9'], params: { grain: 1.6, motes: 16, courses: 6 },
    },
    cold: {
      about: 'A pale blue-grey morning: slender courses and sparse dust, with the sun low on the left.',
      colors: ['#aebdd0', '#3f4a66', '#ffd7a8', '#ffffff'], params: { courses: 13, sunAngle: -35, motes: 3, slide: 4 },
    },
    noon: {
      about: 'A quick, flat light straight from overhead: the sun runs down the tower fast and leaves nothing to rake.',
      params: { sunAngle: 0, slide: 1.2, formwork: 0.3, grain: 0.5 },
    },
    keep: {
      about: 'A wide, heavily built tower of thick courses and deep grain, lit slowly and sparkling.',
      params: { width: 1.45, courses: 5, grain: 2, slide: 4.5, glints: 10 },
    },
    quarryShadow: {
      about: 'A cool slate shadow sliding diagonally down a broad face of rough, stepped limestone quarry rock.',
      colors: ['#1f2633', '#f2ead9', '#495261', '#e5dfd2'],
      glow: 0.1,
      params: { courses: 6, sunAngle: 35, grain: 1.9, formwork: 1.6, width: 1.25, slide: 3.5, motes: 6, glints: 0 },
      parts: {
        tower: { stretch: [1.45, 0.76] },
        sun: { off: true },
      },
    },
    blueToGold: {
      about: 'A broad stone chamber wall shifting smoothly from deep twilight blue into luminous dawn gold with drifting motes.',
      colors: ['#f0bc30', '#1850bf', '#ffe066', '#fff7d6'],
      glow: 0.85,
      params: { courses: 6, sunAngle: 22, grain: 1.5, formwork: 0.55, width: 1.2, slide: 2.8, motes: 16, glints: 9 },
      parts: {
        tower: { stretch: [1.62, 0.78] },
        sun: { off: true },
        motes: { size: 1.45 },
        glints: { size: 1.35 },
      },
    },
    sunlitRock: {
      about: 'Warm golden sunlight sliding diagonally down a broad, rugged face of dark shadowed grey rock.',
      colors: ['#e6a95c', '#2f3540', '#ffd06b', '#fff4d4'],
      glow: 0.65,
      params: { courses: 5, sunAngle: 28, grain: 2, formwork: 1.5, width: 1.2, slide: 3.2, motes: 5, glints: 7 },
      parts: {
        tower: { stretch: [1.6, 0.7] },
        sun: { off: true },
      },
    },
    dampSheen: {
      about: 'A cool, glistening damp sheen fading steadily downward across a dark, slightly textured stone wall.',
      colors: ['#232d37', '#7d9eab', '#d4f4ff', '#e8fbff'],
      glow: 0.55,
      params: { courses: 10, sunAngle: 5, grain: 0.45, formwork: 0.35, width: 1.15, slide: 2.9, motes: 0, glints: 6 },
      parts: {
        tower: { stretch: [1.6, 0.86] },
        sun: { off: true },
        glints: { size: 0.8 },
      },
    },
    caveGlowEchoes: {
      about: 'Luminous cyan-teal glow rippling down a dark, heavily layered cavern wall with sparkling mineral echoes.',
      colors: ['#257da3', '#101424', '#78f5ff', '#e0ffff'],
      glow: 1.35,
      params: { courses: 15, sunAngle: -8, grain: 1.9, formwork: 2, width: 1.22, slide: 2.8, motes: 14, glints: 12 },
      parts: {
        tower: { stretch: [1.6, 0.8] },
        sun: { off: true },
        motes: { size: 1.3 },
        glints: { size: 1.35 },
      },
    },
    dawnStrata: {
      about: 'Broad sedimentary rock layers brightening from cool pre-dawn violet shadow into warm rose-amber sunrise light.',
      colors: ['#e28452', '#26243d', '#ff9e4a', '#ffe7bd'],
      glow: 0.95,
      params: { courses: 12, sunAngle: -35, grain: 2, formwork: 2, width: 1.15, slide: 3.5, motes: 5, glints: 9 },
      parts: {
        tower: { stretch: [1.75, 0.56] },
        sun: { size: 1.05, offset: [0, -0.62] },
      },
    },
    stoneStairs: {
      about: 'Warm dawn sunlight creeping slowly down stepped grey stone stairs with crisp horizontal riser shadows.',
      colors: ['#dfd1b2', '#454e5c', '#ffda6b', '#fff7db'],
      glow: 0.6,
      params: { courses: 10, sunAngle: -14, grain: 1.15, formwork: 2, width: 1.18, slide: 3.7, motes: 9, glints: 6 },
      parts: {
        tower: { stretch: [1.38, 0.82], offset: [0, 0.18] },
        sun: { off: true },
        motes: { size: 1.15, offset: [0, 0.18] },
        glints: { offset: [0, 0.18] },
      },
    },
    steelPit: {
      about: 'Warm morning sunlight sweeping diagonally down the dark steel wall of a deep pit with bright metallic glints.',
      colors: ['#b2beca', '#15202b', '#ffc244', '#fff7e0'],
      glow: 1.05,
      params: { courses: 15, sunAngle: 32, grain: 0.1, formwork: 0.75, width: 1.22, slide: 4.4, motes: 12, glints: 12 },
      parts: {
        tower: { stretch: [1.52, 0.84], offset: [0, 0.12] },
        sun: { off: true },
        motes: { size: 1.25, offset: [0, 0.12] },
        glints: { size: 1.45, offset: [0, 0.12] },
      },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const Q = 1.5 * fx.p.width;
    const slide = fx.p.slide;
    const courses = Math.round(fx.p.courses);
    const tilt = Math.sin((fx.p.sunAngle * Math.PI) / 180) * LEAN;
    // The edge of the light starts above the highest corner of the tower and ends below the lowest, for any tilt.
    const top = TOP + Math.abs(tilt) * 0.5;
    const bottom = BOTTOM - Math.abs(tilt) * 0.5;
    const body = { grain: fx.p.grain, tilt, courses };

    // ---- the first light slides down the face, one course after the next (once, at the start).
    fx.shape(tabiaTower, {
      name: 'tower', loop: false, dur: slide, size: Q, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...body, front: ramp(top, bottom, ease.inOut), form: ramp(fx.p.formwork, fx.p.formwork * 0.35, ease.out) },
    });
    // ---- then the tower stands in the sun; the shadows of the formwork are almost gone. At the stop the shadow climbs
    // back up the tower (the front runs from the foot to the top as the release goes) and it closes.
    fx.shape(tabiaTower, {
      name: 'tower', at: slide, size: Q, color: 'primary', color2: 'secondary', color3: 'accent',
      p: { ...body, front: bottom, form: fx.p.formwork * 0.35 },
      close: {
        size: keys([0, 1], [0.72, 1], [1, 0]),
        p: { front: keys([0, 1], [0.7, -top / Math.abs(bottom)]) },
      },
    });

    // ---- the sun itself, high over the tower on the side it shines from.
    const sx = -Math.sin((fx.p.sunAngle * Math.PI) / 180) * Q * 0.95;
    const sy = Q * 1.0;
    if (flat) {
      fx.shape(disc, {
        name: 'sun', pos: [sx, sy], size: Q * 0.22, color: 'accent', color2: 'core', glow: 0.5,
        p: { radius: 0.9, hole: -1, bloom: 0 }, close: { size: fall(0) },
      });
    } else {
      fx.shape(glow, {
        name: 'sun', pos: [sx, sy], size: Q * 0.55, color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.75 + 0.2 * pulse(1)(u), p: { radius: 1, power: 1.6 }, close: { size: fall(0), alpha: fall(0) },
      });
    }

    // ---- dust hanging in the light, rising slowly, and grains of clay that catch the sun.
    if (fx.p.motes > 0) {
      fx.sprites({
        name: 'motes', at: slide * 0.4, sprite: 'mote', rate: fx.p.motes * fx.intensity, life: [0.75, 1.5],
        from: { shape: 'box', w: Q * 1.1, h: Q * 1.7, at: [0, 0] }, dir: Math.PI / 2 - tilt * 0.6, spread: 2, speed: [0.05, 0.3], gravity: -0.35,
        wobble: { amp: 0.15, freq: 2 }, size: [0.025, 0.055], sizeOver: bump(0.5), color: ['core', 'primary', 'accent'], alpha: 0.9,
        alphaOver: flat ? undefined : bump(0.5), glow: 0.9, close: { size: keys([0, 1], [0.4, 0]) },
      });
    }
    if (fx.p.glints > 0) {
      fx.sprites({
        name: 'glints', at: slide * 0.5, sprite: 'flare', rate: fx.p.glints * fx.intensity, life: [0.3, 0.75],
        from: { shape: 'box', w: Q * 0.9, h: Q * 1.6, at: [0, 0] }, speed: 0, size: [0.05, 0.1], sizeOver: bump(0.4), alphaOver: flat ? undefined : bump(0.4),
        spin: [-1.5, 1.5], color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.3, 0]) },
      });
    }

    fx.sound('sweep', { volume: 0.3, pitch: 0.7 });
    fx.sound('sweep', { when: 'stop', volume: 0.2, pitch: 0.6 });
  },
});
