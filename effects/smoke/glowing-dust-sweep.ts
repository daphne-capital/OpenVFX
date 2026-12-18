import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'smoke.glowing-dust-sweep',
  title: 'Faintly glowing swept dust cloud',
  category: 'smoke',
  use: 'Play at the feet of a sliding character, pointing along the slide, to brush a thin luminous cloud across the ground.',
  find: {
    en: ['faintly glowing swept dust cloud', 'windblown luminous powder', 'backlit dust rolling sideways', 'soft glowing skid dust'],
    zh: ['微光扬尘', '横扫的发光尘雾', '风卷尘埃', '滑步扬起的光尘'],
  },
  events: ['dash'],
  timing: 'once',
  duration: 1.65,
  extent: 2.55,
  extentMax: 4.4,
  center: [1.65, 0.5],
  kind: 'vapour',
  objects: [],
  params: {
    count: { default: 28, min: 14, max: 44, about: 'Number of overlapping puffs in the windward roll.' },
    speed: { default: 7.5, min: 5, max: 10, about: 'Initial horizontal speed of the sweep in units per second.' },
    radius: { default: 0.42, min: 0.26, max: 0.56, about: 'Half-width of the largest suspended dust puffs.' },
    spread: { default: 0.36, min: 0.16, max: 0.5, about: 'Opening angle of the dust fan in radians.' },
    lift: { default: 1.15, min: 0.35, max: 1.9, about: 'Buoyancy of the fine powder above the heavier wake.' },
    grains: { default: 48, min: 18, max: 80, about: 'Number of individual grains carried beyond the cloud.' },
    gleam: { default: 0.45, min: 0.16, max: 0.8, about: 'Strength of the light caught on the curling edge and grains.' },
  },
  variants: {
    moonDust: {
      about: 'A loose silver-blue drift hangs in the air after a slow step.',
      colors: ['#8ac4ee', '#5355a2', '#caf8ff'], speed: 0.76,
      params: { speed: 5.4, lift: 1.75, spread: 0.48, grains: 26 },
    },
    duneSkid: {
      about: 'A low amber brush of coarse sand follows a fast slide.',
      colors: ['#daa058', '#a45735', '#ffe093'], speed: 1.32,
      params: { speed: 9.7, lift: 0.4, spread: 0.17, grains: 74, gleam: 0.24 },
    },
    pollen: {
      about: 'A broad golden-green cloud breaks into bright pollen flecks.',
      colors: ['#b2ce52', '#4c924b', '#fff48f'], scale: 1.2,
      params: { radius: 0.54, count: 20, grains: 78, gleam: 0.76, lift: 1.5 },
    },
  },
  build(fx) {
    const { count, speed, radius, spread, lift, grains, gleam } = fx.p;
    const flat = fx.look.solid > 0;
    const body = radius * (flat ? 1 : 1.46);
    const swell = keys([0, 0.12], [0.18, 0.78], [0.44, 1], [0.72, 0.91], [1, 0]);
    const dissolve = keys([0, 0], [0.13, 1], [0.38, 0.87], [0.7, 0.34], [1, 0]);

    // A low, quick skim stretches ahead of the slower airborne powder.
    fx.sprites({
      name: 'wake', sprite: 'puff', count: count * 0.64 * fx.intensity, emit: 0.23,
      life: [0.52, 1.03], dir: 0.035, spread: spread * 0.34, speed: [speed * 0.46, speed * 1.14], drag: 2.35,
      gravity: -lift * 0.23, size: [body * 0.21, body * 0.39], aspect: [2.1, 3.25], rot: 0,
      sizeOver: swell, alphaOver: dissolve, alpha: flat ? 0.56 : 0.36,
      color: ['secondary', 'primary', 'secondary'], glow: 0.04,
    });
    fx.sprites({
      name: 'bank', sprite: 'puff', count: count * fx.intensity, emit: 0.32,
      life: [0.8, 1.21], dir: spread * 0.44, spread, speed: [speed * 0.33, speed], drag: 2.38,
      gravity: -lift, size: [body * 0.52, body], aspect: [1.06, 1.53],
      sizeOver: swell, alphaOver: dissolve, alpha: flat ? 0.66 : 0.43,
      color: ['secondary', 'secondary', 'primary'], glow: 0.06,
    });
    // The fine crest peels away from the bank after the first push.
    fx.sprites({
      name: 'crest', sprite: 'puff', at: 0.065, count: count * 0.56 * fx.intensity, emit: 0.2,
      life: [0.76, 1.18], dir: spread * 0.58, spread: spread * 0.74, speed: [speed * 0.62, speed * 1.04],
      drag: 2.48, gravity: -lift * 1.17, size: [body * 0.36, body * 0.78], aspect: [1.1, 1.6],
      sizeOver: swell, alphaOver: dissolve, alpha: (flat ? 0.79 : 0.71) * gleam,
      color: ['primary', 'accent', 'primary'], glow: gleam,
    });
    fx.sprites({
      name: 'grit', sprite: 'mote', count: grains * fx.intensity, emit: 0.31,
      life: [0.55, 1.25], dir: spread * 0.63, spread: spread * 1.62, speed: [speed * 0.3, speed * 1.13], drag: 2.18,
      gravity: 1.48, size: [0.022, 0.066], aspect: [1, 1.52],
      sizeOver: keys([0, 0.38], [0.13, 1], [0.63, 0.8], [1, 0]), alphaOver: dissolve,
      color: ['accent', 'primary', 'secondary'], alpha: 0.74, glow: gleam * 0.6,
    });
    fx.sprites({
      name: 'glints', sprite: 'mote', at: 0.12, count: grains * 0.46 * fx.intensity, emit: 0.32,
      life: [0.52, 1.14], dir: spread * 0.62, spread: spread * 1.17, speed: [speed * 0.41, speed], drag: 2.55,
      gravity: -lift * 1.3, size: [0.037, 0.083], sizeOver: swell,
      alphaOver: keys([0, 0], [0.23, 0.7], [0.42, 1], [0.72, 0.42], [1, 0]),
      color: ['primary', 'core', 'accent'], alpha: 0.45 + 0.5 * gleam, glow: gleam,
    });
    fx.sound('whoosh', { volume: 0.25 });
  },
});
