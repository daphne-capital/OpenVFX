import { bump, defineEffect, ease, fade, keys, pulse } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { turfRing, shootRing } from '../../shapes/ambient-fae.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'radius' | 'bandWidth' | 'darkness' | 'patches' | 'shoots' | 'shootHeight' | 'front' | 'motes' | 'glow';

/** One round of the growth front. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon). */
const PERIOD = 3;
/** Seconds the ending takes after stop(). */
const RELEASE = 0.7;
/** Seconds the looping layers take to come in. */
const OPEN = 0.5;

/** Both versions share one builder; `calm` is the reduced-motion one: the shoots and the front hold still, no motes. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const W = fx.p.bandWidth;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // The quad that holds the ring: its edge, the band's outer side, with room for the edge's wobble and glow.
  const Q = (R + 0.5 * W) * 1.14 + 0.12;
  const radius = R / Q;
  const width = W / Q;

  // Unrecoloured, the ring is a dark green turf with pale green shoots: the theme's own colours would not read as
  // grass (a pink or violet band). Given colours of its own (the whole play, or the part) the turf takes the main
  // colour and its second shade, the shoots and the front the accent and the hot core, so every colour of a list
  // shows. The dark patches in the turf are the theme's own dark, which a recolour does not reach, so the
  // recoloured turf uses its second shade for them.
  const hot: Role = fx.look.backdrop === 'light' ? 'good' : 'core';
  const turfBody: Role = fx.recoloured('turf') ? 'primary' : 'good';
  const turfPatch: Role = fx.recoloured('turf') ? 'secondary' : 'dark';
  const shootRoot: Role = fx.recoloured('shoots') ? 'accent' : 'good';
  const shootTip: Role = fx.recoloured('shoots') ? 'core' : hot;
  const frontPaint: Role = fx.recoloured('front') ? 'accent' : 'good';
  const motePaint: Role = fx.recoloured('motes') ? 'core' : hot;
  const glowPaint: Role = fx.recoloured('glow') ? 'secondary' : 'good';

  // The faint dark of the turf: a level of opacity, drawn as thinner turf in flat themes (no see-through paint there).
  const level = Math.min(1, 0.7 * fx.p.darkness);
  // How the flat ring is drawn in over the opening and drawn in again over the release: it grows from the middle and
  // shrinks back to it, solid all the way, not faded.
  const shut = flat ? { size: (e: number): number => Math.max(0, 1 - ease.in(e) * 1.15) } : undefined;
  // Hard-edged themes draw bigger marks: the blades keep at least that much width.
  const blade = 0.02 * Math.sqrt(chunk) * (pix ? 1.4 : 1);

  // ---- the pool of pale light that lies over the ring, in soft themes
  if (soft && fx.p.glow > 0) {
    fx.shape(glow, {
      name: 'glow', space: 'ground', size: Q * 0.98, color: glowPaint, color2: hot, glow: 1,
      alpha: (u) => fx.p.glow * (0.07 + 0.04 * Math.sin(Math.PI * 2 * u) ** 2), p: { power: 1.5 },
    });
  }

  // ---- the turf: the dark ring of grass, always there, with the second shade in blotches
  const turf = {
    radius, width, patch: fx.p.patches, scale: 7 * (R / 1.6) ** 0.5, bloom: 0.8,
  };
  fx.shape(turfRing, {
    name: 'turf', space: 'ground', size: Q, color: turfBody, color2: turfPatch, glow: 0.5, alpha: level, p: turf, close: shut,
  });

  // ---- the growth front: a pale ring that leaves the inside of the band and slows to its edge, once a period. A
  // line that thins as it goes, not one that fades, so flat themes show no ghost.
  if (fx.p.front > 0 && !calm) {
    const reach = (u: number): number => radius * (1 - 0.3 * fx.p.front * (1 - ease.out(u)));
    if (flat) {
      fx.shape(solidRing, {
        name: 'front', space: 'ground', size: Q, color: frontPaint, color2: hot, glow: 0, close: shut,
        p: { radius: reach, width: (u) => Math.max(0, 0.06 * Math.sqrt(chunk) * Math.min(1, (1 - u) * 2.2) * Math.min(1, u * 8)) },
      });
    } else {
      fx.shape(ring, {
        name: 'front', space: 'ground', size: Q, color: frontPaint, color2: hot, glow: 0.8, alpha: keys([0, 0], [0.12, 0.6], [1, 0]),
        p: { radius: reach, width: (u) => 0.035 + 0.02 * u, bloom: 0.8 },
      });
    }
  }

  // ---- the shoots: pale blades in a narrow band just inside the edge, each coming up and sinking in its own time
  fx.shape(shootRing, {
    name: 'shoots', space: 'ground', size: Q, color: shootRoot, color2: shootTip, glow: 0.4, close: shut,
    p: {
      radius: radius - 0.45 * width, count: Math.max(6, Math.round(fx.p.shoots * (R / 1.6) ** 0.5)),
      reach: Math.min(0.3, 0.8 * width * fx.p.shootHeight + 0.02), blade: blade / Q * 4, fullness: 0.8,
    },
  });

  // ---- the glamour: motes of pale light lifting off the ring and drifting up, a little at a time all round it
  if (!calm) {
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.motes * R * fx.intensity * 0.5, life: [0.8, 1.5], from: { shape: 'ring', r: R },
      dir: Math.PI / 2, spread: 0.6, speed: [0.1, 0.4], drag: 0.8, gravity: -0.5, wobble: { amp: 0.12, freq: 1 },
      size: [0.04, 0.085], sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.8, 0.8], [1, 0]) : bump(0.4), alphaOver: pix ? undefined : fade(0.2, 0.5),
      color: motePaint, glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });
  }

  fx.light({ name: 'light', pos: [0, 0.2], color: glowPaint, intensity: (u) => 0.25 + 0.15 * pulse(1)(u), radius: R * 1.8 + 1 });
  fx.sound('sparkle', { volume: 0.4 });
  fx.sound('sweep', { when: 'stop', volume: 0.3 });
}

export default defineEffect({
  id: 'ambient.fae',
  title: 'Fairy ring',
  category: 'ambient',
  kind: 'creep',
  objects: [],
  use: 'A ring of enchanted ground: a dark band of grass with pale shoots standing along its inner edge. Play it on the floor round the spot a game marks as faerie ground, and stop it when the spell lifts.',
  find: {
    en: ['fairy ring', 'fae circle', 'mushroom ring', 'enchanted circle', 'magic circle', 'sacred ground', 'faerie ground', 'dark grass ring', 'toadstool circle', 'spore ring'],
    zh: ['仙女环', '精灵圈', '蘑菇圈', '魔法阵', '魔法圈', '神圣之地', '草地圆环'],
  },
  events: ['spawn.portal', 'buff.luck'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.5,
  // At radius 3 and the widest band the quad reaches 4.1 units, and the motes lift off it a little more.
  extentMax: 4.7,
  source: 'fae/ring-spread',
  params: {
    radius: { default: 1.6, min: 0.8, max: 3, about: 'Radius of the ring to the middle of its band, in units; 1.6 rings a few characters.' },
    bandWidth: { default: 0.5, min: 0.2, max: 1, about: 'Width of the band of dark turf, in units.' },
    darkness: { default: 1, min: 0.4, max: 1.4, about: 'How dark the turf is laid: 0.4 a faint band, 1.4 solid and deep.' },
    patches: { default: 0.6, min: 0.1, max: 1, about: 'How much of the turf shows its second shade in blotches: 0.1 an even band, 1 patchy.' },
    shoots: { default: 36, min: 10, max: 70, about: 'Places round the ring where a shoot may come up. Rounded to a whole number.' },
    shootHeight: { default: 1, min: 0.5, max: 1.6, about: 'How far the tallest shoots stand inward from the edge, as a share of the usual.' },
    front: { default: 1, min: 0, max: 1.6, about: 'How far the pale growth front travels out through the band each breath; 0 for none.' },
    motes: { default: 6, min: 0, max: 20, about: 'Motes of light lifted off each unit of the ring every second; 0 for none.' },
    glow: { default: 1, min: 0, max: 2, about: 'Strength of the pale pool of light over the ring in soft styles; 0 for none.' },
  },
  variants: {
    blight: {
      about: 'A sick violet ring: a broad, deep band with a slow rot-bright front and a few ashen motes, for a cursed circle.',
      colors: ['#8a3fd1', '#4b1f7a', '#d9b2ff'], params: { bandWidth: 0.8, darkness: 1.3, patches: 1, motes: 3, shoots: 24 },
    },
    gold: {
      about: 'A shining golden ring with tall pale shoots and plenty of motes, for a blessed grove.',
      colors: ['#ffc93c', '#c98a14', '#fff2b8'], params: { shootHeight: 1.5, motes: 16, glow: 1.6, darkness: 0.7 },
    },
    mini: {
      about: 'A small ring a character stands inside, with a narrow band and fewer shoots.',
      params: { radius: 0.9, bandWidth: 0.25, shoots: 18, motes: 3 }, volume: 0.6,
    },
    meadow: {
      about: 'A plain dark turf ring in a field: no front, no motes and no light, only the grass and its shoots.',
      params: { front: 0, motes: 0, glow: 0 }, parts: { front: { off: true }, motes: { off: true }, glow: { off: true } },
    },
    fadingGleam: {
      about: 'A pale silvery-mint gleam ring that brightens and fades across a quiet ring of green grass.',
      speed: 0.85, glow: 1.8,
      params: { radius: 1.7, bandWidth: 0.44, darkness: 0.95, patches: 0.45, shoots: 26, shootHeight: 0.75, front: 1.6, motes: 0, glow: 1.5 },
      parts: {
        turf: { colors: ['#3ca342', '#236b2c', '#66c758'], brightness: 1.15 },
        shoots: { colors: ['#4eb848', '#2c7a30', '#7ae068'] },
        front: { colors: ['#80ffd4', '#a6ffe2', '#ccfff0'], brightness: 1.6, blend: 'add' },
        glow: { colors: ['#66ffc2', '#99ffd6', '#e0fff2'], brightness: 1.3, blend: 'add' },
        motes: { off: true },
      },
    },
    morningGlow: {
      about: 'A radiant golden glowing ring resting over bright sunlit morning grass with rising dew motes.',
      glow: 2, intensity: 1.2,
      params: { radius: 1.55, bandWidth: 0.56, darkness: 1.2, patches: 0.45, shoots: 34, shootHeight: 0.9, front: 1.3, motes: 14, glow: 2 },
      parts: {
        turf: { colors: ['#6ee344', '#3da632', '#b8ff6b'], brightness: 1.25 },
        shoots: { colors: ['#8bf054', '#50b83c', '#d8ff70'], brightness: 1.15 },
        front: { colors: ['#ffae00', '#ffc824', '#ffe04d'], brightness: 1.6, blend: 'add' },
        glow: { colors: ['#ffaa00', '#ffcc29', '#ffe866'], brightness: 1.5, blend: 'add' },
        motes: { colors: ['#ffd038', '#ffe066', '#fff299'], size: 1.2, blend: 'add' },
      },
    },
    forestRipple: {
      about: 'A pale ripple travels outward through a circle of dark foliage edged with dense shoots.',
      colors: ['#15492e', '#071e19', '#489e54', '#8dc375'], speed: 1.6, glow: 0,
      params: { radius: 1.4, bandWidth: 0.82, darkness: 1.4, patches: 0.9, shoots: 66, shootHeight: 1.4, front: 1.6, motes: 0, glow: 0 },
      parts: { front: { brightness: 2, colors: ['#53ab63', '#77bf65', '#acee8a'] }, motes: { off: true }, glow: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
