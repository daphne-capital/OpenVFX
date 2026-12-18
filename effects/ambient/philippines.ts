import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { parolStar, parolWedges } from '../../shapes/ambient-parol.ts';

/** One turn of the loop. 3 s is a whole number of drawings in the stepped themes, and the lantern turns whole rib steps in it. */
const PERIOD = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.6;

const sway = (amp: number, phase: number, u: number): number => amp * Math.sin(TAU * (u + phase));

export default defineEffect({
  id: 'ambient.philippines',
  title: 'Star lantern',
  category: 'ambient',
  kind: 'lightcast',
  objects: ['star', 'string', 'tassel'],
  use: 'A festival lantern hangs and turns, its ribs throwing narrow wedges of warm light across the wall. Play it at the lantern for a fiesta, a street at Christmas or a craft stall, and stop it when the night ends.',
  find: {
    en: ['parol', 'star lantern', 'paper lantern', 'festival lantern', 'fiesta', 'christmas lantern', 'bamboo lantern', 'hanging lantern', 'warm light', 'filipino'],
    zh: ['灯笼', '星星灯笼', '节日灯笼', '纸灯笼', '竹灯笼', '圣诞灯', '菲律宾'],
  },
  events: ['ambient.fireflies', 'objective'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 5,
  // At size 2 with wedges 6 units long, the wedges reach 6 and the tassel hangs to 2 + 3.
  extentMax: 8,
  center: [0, 0.3],
  params: {
    ribs: { default: 5, min: 4, max: 12, about: 'How many points and bamboo ribs the star has, rounded to a whole number: 5 is the classic parol.' },
    size: { default: 1.7, min: 0.8, max: 2.6, about: 'Radius of the lantern to its points, in units.' },
    paper: { default: 0.3, min: 0, max: 1, about: 'How thick the paper is: 0 is thin and blazing, with long bright wedges; 1 is thick and dim, with short faint ones.' },
    warmth: { default: 0.7, min: 0, max: 1, about: 'How warm the glow is: 0 is a pale white light, 1 the full colour of the paper.' },
    reach: { default: 3.1, min: 2.4, max: 6, about: 'How far the wedges of light reach, in units from the centre.' },
    wedge: { default: 0.4, min: 0.1, max: 0.9, about: 'How wide each wedge of light is at its root, as a share of the space between two ribs.' },
    turn: {
      default: 1, min: -3, max: 3,
      about: 'Rib steps the lantern turns every three seconds; negative turns it the other way, 0 holds it still. Rounded to a whole number so the loop has no jump.',
    },
    tassel: { default: 2, min: 0.5, max: 3, about: 'Length of the tassels that hang below the lantern, in units.' },
    sway: { default: 0.25, min: 0, max: 0.8, about: 'How far the tassels swing; 0 hangs them still.' },
    embers: { default: 5, min: 0, max: 20, about: 'Warm sparks drifting up from the lantern each second; 0 for none.' },
  },
  variants: {
    christmas: {
      about: 'A Christmas parol: a bigger red and gold star with long tassels and a lively sway.',
      colors: { primary: '#e8283c', secondary: '#a8111f', accent: '#ffc93c', core: '#fff2c4' },
      params: { size: 1.6, tassel: 2.8, sway: 0.5, wedge: 0.5 },
    },
    moonlit: {
      about: 'A cool, pale lantern: white-blue light that barely turns, with fine wedges and no sparks.',
      colors: { primary: '#3f7bff', secondary: '#2a3fa8', accent: '#7aa8ff', core: '#ffffff' },
      params: { warmth: 0, turn: 0, wedge: 0.45, embers: 0, paper: 0.3, size: 2 },
    },
    fiesta: {
      about: 'A fiesta lantern with twelve ribs, spinning fast and throwing a crowd of sparks.',
      params: { ribs: 12, turn: 3, wedge: 0.6, embers: 16, reach: 4.5 },
    },
    dim: {
      about: 'An old lantern with thick, stained paper: a dull brown glow with only short wedges and few sparks.',
      colors: { primary: '#c98a3c', secondary: '#6e4b1e', accent: '#e0b070', core: '#fff0d0' },
      params: { paper: 0.9, reach: 3.2, size: 2.4, wedge: 0.55, warmth: 1, embers: 4, sway: 0.08 },
    },
    ashen: {
      about: 'A dim, still amber lantern veiled in pale grey ash drifting and settling across it.',
      colors: { primary: '#a66d34', secondary: '#45382e', accent: '#c98e4c', core: '#f0cfa0' },
      intensity: 1.8,
      density: 1.8,
      glow: 0.7,
      gravity: 3.5,
      wind: 0.45,
      params: { ribs: 10, paper: 0.85, reach: 2.8, size: 2.1, wedge: 0.45, warmth: 0.9, turn: 0, embers: 20, tassel: 0.6, sway: 0.04 },
      parts: {
        tassel: { off: true },
        wedges: { brightness: 0.75 },
        embers: { colors: ['#e2ded7', '#aba69e', '#6d6963'], blend: 'normal', offset: [0, 1.1], rotation: Math.PI, stretch: [1.1, 0.7], size: 1.8, speed: 0.8 },
      },
    },
    rainLantern: {
      about: 'A warm glowing paper lantern with swaying tassels beneath cool falling light rain.',
      colors: { primary: '#ff8a3d', secondary: '#9e3b1a', accent: '#ffd27a', core: '#fff7db' },
      intensity: 1.25,
      density: 2.8,
      gravity: 0,
      wind: -0.9,
      params: { ribs: 6, paper: 0.4, reach: 3.3, size: 1.75, wedge: 0.36, warmth: 0.9, turn: 1, embers: 20, tassel: 2.5, sway: 0.8 },
      parts: {
        embers: { colors: ['#eef8ff', '#a2d5ff', '#5fa4e0'], blend: 'normal', brightness: 1.25, offset: [0, 0.5], rotation: Math.PI - 0.1, stretch: [1.0, 2.8], size: 1.05, speed: 2.0 },
      },
    },
    prismPoints: {
      about: 'A faceted crystal prism turning slowly, casting narrow rainbow rays and drifting prismatic light points.',
      colors: { primary: '#4ce8ff', secondary: '#7d4dff', accent: '#ff6ae0', core: '#ffffff' },
      speed: 0.45,
      density: 1.8,
      glow: 1.25,
      gravity: 0,
      params: { ribs: 6, paper: 0, reach: 5.2, size: 0.8, wedge: 0.14, warmth: 0, turn: 1, embers: 20, tassel: 0.5, sway: 0 },
      parts: {
        string: { off: true },
        tassel: { off: true },
        glow: { brightness: 0.45 },
        star: { size: 0.65, brightness: 1.2 },
        wedges: { colors: ['#52f0ff', '#ff6be6', '#ffe96b'], brightness: 1.25 },
        embers: { colors: ['#66f8ff', '#ff6ef0', '#ffe966'], size: 1.5, speed: 0.5, stretch: [2.4, 2.4], brightness: 1.4 },
      },
    },
    spinningPaper: {
      about: 'A four-pointed white paper star spinning rapidly, trailing bright golden light rays and glowing sparks.',
      colors: { primary: '#f5f0e6', secondary: '#b8afa0', accent: '#ffd966', core: '#ffffff' },
      speed: 2,
      density: 1.8,
      glow: 1.25,
      gravity: 0,
      params: { ribs: 4, paper: 0.25, reach: 4.2, size: 1.5, wedge: 0.28, warmth: 0.35, turn: 3, embers: 20, tassel: 0.5, sway: 0 },
      parts: {
        string: { off: true },
        tassel: { off: true },
        glow: { brightness: 0.6 },
        wedges: { colors: ['#ffe580', '#fff6cc'], brightness: 1.2 },
        embers: { colors: ['#ffffff', '#ffe066', '#ffb833'], size: 1.4, speed: 1.3, stretch: [1.6, 0.7], brightness: 1.3 },
      },
    },
    rustEmbers: {
      about: 'Bright embers drift up through the amber beams of a hanging rust-red lantern.',
      colors: { primary: '#a13816', secondary: '#522111', accent: '#f57b2b', core: '#ffc275' },
      speed: 0.65,
      glow: 0.75,
      density: 1.5,
      params: { ribs: 8, size: 1.55, paper: 0.15, warmth: 1, reach: 5.5, wedge: 0.28, turn: 0, embers: 18, tassel: 1.15, sway: 0.1 },
      parts: {
        string: { colors: ['#d97838'], size: 1.6 },
        wedges: { brightness: 1.3 },
        embers: { colors: ['#fff2a8', '#ff912e', '#dc4114'], size: 2, stretch: [1.3, 1.6], speed: 1.5 },
      },
    },
    giltRosette: {
      about: 'A gold flower ornament turns slowly around a faceted central star.',
      colors: { primary: '#f6aa12', secondary: '#874306', accent: '#ffac04', core: '#ffdd63' },
      glow: 0.45,
      params: { ribs: 12, size: 1.55, paper: 0, warmth: 1, reach: 2.65, wedge: 0.9, turn: 1, embers: 0 },
      parts: {
        string: { off: true },
        tassel: { off: true },
        wedges: { brightness: 2, colors: ['#ff9e00', '#ffbf0a'] },
      },
    },
  },
  build(fx) {
    const R = fx.p.size;
    const n = fx.intensity;
    const ribs = Math.round(fx.p.ribs);
    const turn = Math.round(fx.p.turn);
    const paper = fx.p.paper;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    const gone = (e: number): number => 1 - ease.smooth(Math.min(1, e / 0.7));
    const shrink = { size: gone };
    // A ribbon leaves by width and by alpha together: the gate counts a ribbon's alpha.
    const away = { size: gone, alpha: gone };
    // Thin paper lets more light out: longer, brighter wedges.
    const lightOut = 1 - 0.7 * paper;
    const reach = fx.p.reach * (0.6 + 0.4 * lightOut) ;

    // The pool of warm light on the wall behind the lantern, for soft themes.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', size: 0.85 * reach + R, color: 'secondary', color2: 'accent', glow: 1,
        alpha: (u) => (0.4 + 0.1 * Math.sin(TAU * u)) * lightOut, p: { power: 1.6 }, close: { alpha: (e) => 1 - e },
      });
    }

    // The wedges of light, turning with the lantern.
    fx.shape(parolWedges, {
      name: 'wedges', size: reach / 0.95, color: 'accent', color2: 'core', glow: 0.8,
      alpha: flat ? 1 : (u) => lightOut * (0.8 + 0.2 * Math.sin(TAU * (u + 0.25))),
      p: { radius: 0.95, ribs, inner: 0.25 * R / reach + 0.05, width: fx.p.wedge * (0.6 + 0.4 * lightOut), turn, bloom: 1 },
      close: shrink,
    });

    // The string it hangs from.
    const top = R * 1.05 + 1.8;
    fx.ribbon({
      name: 'string', path: (s, u) => [0.03 * s * Math.sin(TAU * u), R * 0.95 + s * (top - R * 0.95)], width: 0.05 * Math.max(1, chunk * 0.8), color: 'secondary',
      alpha: 1, taper: () => 1, segments: 2, close: away,
    });

    // The tassels: three streamers hanging from the lowest point, swaying out of step.
    const hang = fx.p.tassel;
    const swing = fx.p.sway * (0.5 + 0.5 * Math.min(1, hang / 2));
    [[0, 0, 'primary'], [-0.25, 0.3, 'accent'], [0.25, 0.6, 'secondary']].forEach(([dx, ph, tone]) => {
      fx.ribbon({
        name: 'tassel', path: (s, u) => [(dx as number) * R * s + sway(swing * s * s, ph as number, u), -R * 0.95 - s * hang],
        width: 0.32, taper: (s) => 1 - 0.6 * s, color: [tone as 'primary', 'core', tone as 'primary'], alpha: 1, segments: 12, close: away,
      });
    });

    // The lantern itself.
    fx.shape(parolStar, {
      name: 'star', size: R / 0.85, color: 'primary', color2: 'core', color3: 'secondary', glow: 0.5,
      p: { radius: 0.85, ribs, plump: 0.3, rib: 0.03 * chunk, paper, warm: fx.p.warmth, turn },
      close: shrink,
    });

    // Warm sparks drifting up from the points.
    if (fx.p.embers >= 1) {
      fx.sprites({
        name: 'embers', sprite: 'mote', rate: fx.p.embers * n, life: [1.0, 1.5], from: { shape: 'ring', r: R * 0.9 },
        dir: Math.PI / 2, spread: 0.9, speed: [0.3, 0.9], gravity: -0.5, drag: 0.4, size: [0.05, 0.1],
        sizeOver: keys([0, 0.4], [0.2, 1], [0.7, 0.8], [1, 0]), alphaOver: flat ? undefined : fade(0.15, 0.4), wobble: { amp: 0.08, freq: 1 },
        color: ['core', 'accent', 'primary'], glow: 1, close: { size: (e) => 1 - ease.in(Math.min(1, e * 3)) },
      });
    }

    fx.light({ name: 'light', color: 'primary', radius: 2.5 * R + 2, intensity: (u) => (0.7 + 0.1 * Math.sin(TAU * u)) * lightOut });
    fx.sound('sparkle', { volume: 0.3 });
  },
});
