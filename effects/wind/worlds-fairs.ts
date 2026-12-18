import { bump, defineEffect, fall, keys, TAU } from '../../core/index.ts';
import { vaultComb, vaultLight } from '../../shapes/wind-vault.ts';

/** One slow pass of the comb across the floor. A whole number of drawings at 12 and 15 a second, and the longest life of the dust. */
const PERIOD = 3;
const RELEASE = 0.9;
/** Half-size of the floor in units; the pool and its comb always fit inside it, whatever the sun angle. */
const W = 4.4;

export default defineEffect({
  id: 'wind.worlds-fairs',
  title: 'Rib comb shadows',
  category: 'wind',
  kind: 'shadow',
  objects: [],
  use: 'Afternoon sun through a glass-and-iron hall: a slow comb of rib shadows crossing a bright floor, with dust in the light. Play it on the ground where the hall is and stop it when the scene changes.',
  find: {
    en: ['glass hall', 'rib shadows', 'sunbeam', 'sunlight through windows', 'god rays', 'dust motes', 'greenhouse', 'train station', 'light and shadow', 'world fair'],
    zh: ['玻璃大厅', '阳光', '肋拱阴影', '光影', '灰尘', '温室', '博览会'],
  },
  events: ['ambient.dust', 'objective'],
  timing: 'sustained',
  elemental: true,
  duration: PERIOD,
  release: RELEASE,
  extent: W,
  params: {
    ribSpacing: { default: 0.2, min: 0.1, max: 0.4, about: 'How far apart the iron ribs are, as a share of the floor: close is a fine comb, wide a few heavy bars.' },
    sunAngle: { default: 0.25, min: -0.6, max: 0.6, about: 'The sun\'s angle in radians: it turns the pool of light and the slant of its shadows; negative leans the other way.' },
    shadowWidth: { default: 0.5, min: 0.15, max: 0.7, about: 'How much of the space between ribs is shadow: thin is a light lattice, thick is mostly dark.' },
    reach: { default: 0.8, min: 0.4, max: 1, about: 'How far across the floor each shadow stretches before it thins away at the far wall.' },
    drift: { default: 1, min: -2, max: 2, about: 'How many rib spacings the comb slides by each pass, as the sun crosses; negative slides it the other way, 0 holds it still. Rounded to a whole number.' },
    span: { default: 0.85, min: 0.5, max: 1, about: 'How much of the floor the pool of sunlight covers.' },
    glare: { default: 0.7, min: 0.2, max: 1, about: 'How strong the sunlight is on the floor.' },
    dust: { default: 14, min: 0, max: 40, about: 'How many specks of dust hang in the light; 0 for none.' },
    glints: { default: 6, min: 0, max: 20, about: 'How many bright glints twinkle off the polished marble; 0 for none.' },
  },
  variants: {
    goldenHour: {
      about: 'Low evening sun: a steep angle, long heavy shadows and a warm gold pool.',
      colors: { primary: '#ffb347', secondary: '#7a2e12', accent: '#ff7a3d', core: '#fff0c2' },
      params: { sunAngle: 0.55, shadowWidth: 0.55, reach: 1, glare: 0.9 },
    },
    greenhouse: {
      about: 'A tropical glasshouse: green light, close ribs and lots of drifting dust.',
      colors: ['#9be564', '#1f5d2c', '#e7ff9a', '#f5ffd6'],
      params: { ribSpacing: 0.12, shadowWidth: 0.3, dust: 36, glints: 14 },
    },
    moonlit: {
      about: 'Moonlight through the vault: a cold blue pool, wide bars and no glints.',
      colors: ['#8fb8ff', '#1a2a66', '#cfe0ff', '#ffffff'],
      params: { ribSpacing: 0.32, sunAngle: -0.3, glare: 0.4, glints: 0 },
      parts: { dust: { size: 0.8 } },
    },
    stilled: {
      about: 'A held moment: the comb does not slide and the dust hangs almost still.',
      params: { drift: 0, dust: 8, glints: 3 },
      speed: 0.5,
    },
    wetRoof: {
      about: 'Warm window light cast across a dark wet roof, with crisp pane shadows and twinkling rain glints.',
      colors: { primary: '#ffd270', secondary: '#142640', accent: '#ff9436', core: '#fff9e6' },
      params: { ribSpacing: 0.26, sunAngle: 0.38, shadowWidth: 0.34, reach: 0.95, drift: 0, span: 0.8, glare: 0.92, dust: 0, glints: 20 },
      parts: { dust: { off: true }, glints: { size: 1.4 } },
      speed: 0.85,
    },
    seatSunbeam: {
      about: 'A narrow band of warm sunlight drifts across a seat cushion with a few motes in the light.',
      colors: { primary: '#fff2bc', secondary: '#9c6236', accent: '#ffcf72', core: '#fffef0' },
      params: { ribSpacing: 0.4, sunAngle: -0.38, shadowWidth: 0.68, reach: 1, drift: 1, span: 0.5, glare: 1, dust: 6, glints: 0 },
      parts: { shadows: { off: true }, glints: { off: true } },
      scale: 0.85,
      glow: 1.1,
      speed: 0.6,
    },
    sunGlare: {
      about: 'Bright golden-white sun glare drifting slowly across a surface, with sparkling glints and no dark shadow bars.',
      colors: { primary: '#fff2a6', secondary: '#e88d1a', accent: '#ffd252', core: '#ffffff' },
      params: { ribSpacing: 0.4, sunAngle: -0.45, shadowWidth: 0.28, reach: 0.8, drift: 1, span: 0.95, glare: 1, dust: 0, glints: 20 },
      parts: { shadows: { off: true }, dust: { off: true }, sunlight: { blend: 'normal' }, glints: { size: 1.45 } },
      glow: 1.2,
      speed: 0.5,
    },
  },
  build(fx) {
    const n = fx.intensity;
    const frame = [W, W] as const;
    const span = fx.p.span;
    const pool = { angle: fx.p.sunAngle, span };
    const comb = { spacing: fx.p.ribSpacing, width: fx.p.shadowWidth, reach: fx.p.reach, drift: Math.round(fx.p.drift) };
    // Whatever stands at the stop leaves by closing, solid: the pool shrinks and the comb's teeth thin to nothing.
    const shut = keys([0, 1], [0.85, 0.35], [1, 0]);
    const lightClose = { size: shut, alpha: fall(0.2) };
    const combClose = { size: shut, alpha: fall(0.3), p: { width: keys([0, 1], [0.6, 0]) } };

    fx.shape(vaultLight, {
      name: 'sunlight', space: 'ground', size: frame, color: 'primary', color2: 'accent', color3: 'secondary', glow: 0.7,
      p: { ...pool, ...comb, glare: fx.p.glare }, close: { ...lightClose, p: { width: keys([0, 1], [0.6, 0]) } },
    });
    fx.shape(vaultComb, {
      name: 'shadows', space: 'ground', size: frame, color: 'secondary', color2: 'secondary', glow: 0,
      p: { ...pool, ...comb, glare: fx.p.glare }, close: combClose,
    });

    // Dust hanging in the light, climbing very slowly. A stream repeats every longest life, which divides the period.
    fx.sprites({
      name: 'dust', sprite: 'mote', rate: fx.p.dust * n, life: [0.9, PERIOD / 2],
      from: { shape: 'disc', r: 0.5 * W * span, at: [0, 0.2] }, dir: Math.PI / 2, spread: 3, speed: [0.05, 0.25], gravity: -0.1, drag: 0.5,
      size: [0.04, 0.08], sizeOver: bump(0.5), alphaOver: bump(0.5), wobble: { amp: 0.15, freq: 0.6 }, color: ['core', 'accent', 'primary'], glow: 0.9,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
    // Glints off the polished floor: small stars that flare and go out.
    fx.sprites({
      name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.6, 1.5], from: { shape: 'disc', r: 0.5 * W * span }, speed: 0,
      size: [0.1, 0.2], sizeOver: bump(0.4), alphaOver: bump(0.4), spin: [-1, 1], color: ['core', 'accent'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });

    fx.light({ name: 'light', pos: [0, 1], color: 'primary', radius: 7, intensity: (u) => fx.p.glare * (0.75 + 0.2 * Math.sin(TAU * u)), close: { alpha: fall(0.2) } });
    fx.sound('whoosh', { volume: 0.12, pitch: 0.5, loop: true });
  },
});
