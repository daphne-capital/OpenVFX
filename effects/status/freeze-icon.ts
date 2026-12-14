import { defineEffect, ease, fade, fall, keys, pulse, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { snowflake } from '../../shapes/snowflake.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'height' | 'turnSpeed' | 'thickness' | 'branches' | 'glint' | 'motes' | 'fall';

// Three seconds: matches one full turn every 3 s and is a whole number of drawings in toon (45) and pixel (36).
const PERIOD = 3;
// Brief crisp pop-in before the standing loop begins (after attack 0.18 s, so flat themes never open half-faded).
const OPEN = 0.24;
// Seconds the six arms take to break apart, spin away and shrink cleanly after stop().
const RELEASE = 0.5;
// Quad margin around the standing snowflake so soft glow and glints never clip into flat sides.
const ROOM = 1.38;
// Tiny standing sentinel for `split` (ignored below 0.005 in GLSL) so `close.p.split` breaks the six arms seamlessly.
const SPLIT_SENTINEL = 0.001;

/** Shared builder for full and reduced-motion versions (`calm` holds the snowflake steady and softens motion). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.size;
  const H = fx.p.height;
  const turns = calm ? 0 : Math.round(fx.p.turnSpeed);
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const quad = R * ROOM * k;
  const flakeR = 1 / ROOM;
  // Slightly thicken filigree lines on hard-edged themes so pixel and toon snowflakes stay bold and unbroken.
  const thickness = fx.p.thickness * (1 + 0.18 * (chunk - 1));
  const branches = fx.p.branches;
  const glint = fx.p.glint;
  const phase = fx.rand.next();
  const breathe = pulse(1);

  // Close curve: on stop, the quad expands as `split` breaks the snowflake into six spinning arms that shrink
  // cleanly to zero by e = 0.80, then the quad closes to 0 over 0.82..0.92 so nothing lingers.
  const flakeClose = {
    size: (e: number): number => {
      if (e < 0.8) return 1 + 0.55 * ease.out(e / 0.8);
      return 1.55 * Math.max(0, 1 - (e - 0.8) / 0.12);
    },
    p: {
      split: (e: number): number => 1 + 999 * ease.out(Math.min(1, e / 0.8)),
      bloom: keys([0, 1], [0.74, 0]),
    },
  };
  const shrinkOut = { size: keys([0, 1], [0.34, 0]) };

  // ---- Opening (0..0.24 s): snowflake arms and diamond tips snap open, ending at the standing loop's angle and size.
  const introPhase = (u: number): number => phase + turns * (u - 1) * (OPEN / PERIOD);
  const introSize = (u: number): number => quad * (0.2 + 0.8 * ease.outBack(u));
  const introCommon = {
    radius: flakeR,
    turns: 0,
    phase: introPhase,
    thickness,
    branches,
    glint: ramp(0, glint, ease.out),
    glintCycles: 1,
    split: SPLIT_SENTINEL,
    bloom: ramp(0.4, 1, ease.out),
  };
  fx.shape(snowflake, {
    name: 'flake',
    loop: false,
    dur: OPEN,
    pos: [0, H],
    size: introSize,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.82,
    p: { ...introCommon, layer: 0 },
    close: flakeClose,
  });
  fx.shape(snowflake, {
    name: 'glints',
    loop: false,
    dur: OPEN,
    pos: [0, H],
    size: introSize,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.9,
    p: { ...introCommon, layer: 1 },
    close: flakeClose,
  });

  // Crisp frost ring popping once as the freeze sign activates.
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring',
      loop: false,
      dur: 0.28,
      pos: [0, H],
      size: R * 1.48 * k,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.25, 0.9, ease.outCubic), width: ramp(0.16, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'ring',
      loop: false,
      dur: 0.3,
      pos: [0, H],
      size: R * 1.52 * k,
      color: 'accent',
      color2: 'core',
      alpha: fall(0.25, ease.out),
      glow: 0.85,
      p: { radius: ramp(0.2, 0.92, ease.outCubic), width: ramp(0.16, 0.02, ease.out) },
    });
  }

  // ---- Standing loop (from 0.24 s, 3 s period): soft cold glow behind the turning snowflake + falling frost motes.
  if (soft) {
    fx.shape(glow, {
      name: 'haloGlow',
      at: 0.1,
      pos: [0, H],
      size: R * 1.42 * k,
      color: 'secondary',
      color2: 'primary',
      glow: 1,
      alpha: (u) => 0.26 + 0.12 * breathe(u),
      p: { power: 1.6 },
      close: {
        size: keys([0, 1], [0.5, 1.15], [0.72, 0]),
        alpha: keys([0, 1], [0.52, 0]),
      },
    });
  }

  const standingCommon = {
    radius: flakeR,
    turns,
    phase,
    thickness,
    branches,
    glint,
    glintCycles: 1,
    split: SPLIT_SENTINEL,
    bloom: (u: number): number => 0.88 + 0.16 * breathe(u),
  };
  fx.shape(snowflake, {
    name: 'flake',
    at: OPEN,
    pos: [0, H],
    size: quad,
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: 0.82,
    p: { ...standingCommon, layer: 0 },
    close: flakeClose,
  });
  fx.shape(snowflake, {
    name: 'glints',
    at: OPEN,
    pos: [0, H],
    size: quad,
    color: 'accent',
    color2: 'core',
    color3: 'primary',
    glow: 0.9,
    p: { ...standingCommon, layer: 1 },
    close: flakeClose,
  });

  // Small frost motes falling gently off the snowflake and fading within ~0.4 units at default `fall: 1`.
  // Max life 0.5 s divides the 3 s period cleanly (6 times) so baked loops close without a jump.
  if (fx.p.motes > 0) {
    const f = fx.p.fall;
    fx.sprites({
      name: 'motes',
      at: 0.15,
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.32, 0.5],
      from: { shape: 'disc', r: R * 0.82, at: [0, H - R * 0.05] },
      dir: -Math.PI / 2,
      spread: 0.65,
      speed: [0.06 * f, 0.16 * f],
      gravity: 2.8 * f,
      drag: 1.4,
      wobble: { amp: calm ? 0.015 : 0.06, freq: 1.8 },
      size: [0.055, 0.095],
      sizeOver: keys([0, 0.35], [0.16, 1], [0.7, 0.72], [1, 0]),
      alphaOver: fade(0.08, 0.35),
      color: ['accent', 'primary', 'secondary'],
      glow: 0.95,
      close: shrinkOut,
    });
  }

  // ---- Stop break: crisp icy shards kicking off as the six arms crack apart and spin freely into open air.
  fx.sprites({
    name: 'shatter',
    when: 'stop',
    sprite: 'shard',
    count: 10 * fx.intensity,
    emit: 0.03,
    life: [0.16, 0.26],
    from: { shape: 'ring', r: R * 0.55, at: [0, H] },
    speed: calm ? [0.6, 1.3] : [1.3, 2.8],
    drag: 4.5,
    gravity: 3.6,
    rot: [0, 6.28],
    spin: calm ? 0 : [-9, 9],
    size: [0.055, 0.095],
    aspect: [1.3, 2.2],
    sizeOver: keys([0, 0.9], [0.65, 0.85], [1, 0]),
    alphaOver: fade(0.04, 0.2),
    color: ['accent', 'primary', 'secondary'],
    glow: 0.9,
  });

  fx.light({
    name: 'light',
    pos: [0, H],
    color: 'primary',
    intensity: (u) => 0.65 + 0.18 * breathe(u),
    radius: R * 3.2,
    close: { alpha: keys([0, 1], [0.7, 0]) },
  });

  fx.sound('sparkle', { pitch: 1.35, volume: 0.55 });
  fx.sound('pop', { when: 'stop', pitch: 1.5, volume: 0.5 });
}

export default defineEffect({
  id: 'status.freeze-icon',
  title: 'Freeze icon',
  category: 'status',
  use: 'A small sign over a character\'s head showing they are frozen or chilled. Play at the character\'s position and stop when the freeze wears off.',
  find: {
    en: ['freeze icon', 'frozen status', 'chill icon', 'snowflake', 'ice status', 'cold debuff', 'frost sign', 'status icon'],
    zh: ['冰冻图标', '冰冻状态', '寒冷标记', '雪花图标', '冻结提示', '减速冰霜'],
  },
  events: ['debuff.freeze'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.18,
  extent: 1.7,
  center: [0, 1.25],
  // At size 1.35, height 2.2 and fall 2, the splitting snowflake quad and falling frost stay inside 4.0 units from [0, 1.25].
  extentMax: 4.0,
  elemental: true,
  params: {
    size: { default: 0.82, min: 0.4, max: 1.35, about: 'Radius of the six-armed snowflake icon in units; 0.82 reads crisply above a character\'s head.' },
    height: { default: 1.35, min: 0.55, max: 2.2, about: 'Height the snowflake hovers above the origin, in units.' },
    turnSpeed: {
      default: 1, min: -3, max: 3,
      about: 'Full turns the snowflake makes every 3 s; negative reverses direction, 0 holds it still. Rounded to a whole number.',
    },
    thickness: { default: 1, min: 0.55, max: 1.8, about: 'Width of the snowflake\'s arms and crystal branches: 0.55 is fine filigree, 1.8 a chunky frost badge.' },
    branches: { default: 1, min: 0.35, max: 1.6, about: 'Length of the V-shaped side barbs on each arm: 0.35 is a spiky star, 1.6 lush branching frost.' },
    glint: { default: 1, min: 0, max: 2, about: 'Size and brightness of the star glints flashing at each arm tip in turn; 0 turns glints off.' },
    motes: { default: 14, min: 0, max: 36, about: 'Small frost motes falling gently off the snowflake per second; 0 for none.' },
    fall: { default: 1, min: 0.4, max: 2, about: 'How far the falling frost motes drop beneath the snowflake before fading.' },
  },
  variants: {
    permafrost: {
      about: 'Deep glacial crystal: a wide, chunky ice-cyan snowflake turning backward with heavy falling frost.',
      colors: ['#5ce6ff', '#1b5bff', '#ffffff'],
      params: { size: 0.95, thickness: 1.45, branches: 1.4, turnSpeed: -1, motes: 28, fall: 1.5 },
    },
    chill: {
      about: 'A light chill warning: a compact, delicate mint-ice flake with sparse motes and no activation ring or glow.',
      colors: ['#9efff0', '#38b5c9', '#f0ffff'],
      opacity: 0.88,
      params: { size: 0.48, thickness: 0.72, motes: 5, glint: 0.7 },
      parts: { ring: { off: true }, haloGlow: { off: true } },
    },
    shatterStar: {
      about: 'A fierce violet-frost hex star: short sharp barbs, rapid triple spin and dazzling tip glints.',
      colors: ['#c98aff', '#5733ff', '#f5e8ff'],
      params: { branches: 0.4, turnSpeed: 3, glint: 1.85, thickness: 1.25 },
    },
    blizzard: {
      about: 'A whirling storm sign: a large sky-blue snowflake spinning briskly with wind-blown frost curtains.',
      colors: ['#7cc6ff', '#2266cc', '#e8f7ff'],
      params: { size: 1.1, turnSpeed: 2, motes: 32, fall: 1.85 },
      wind: 2.5,
    },
    darkFrost: {
      about: 'A cursed black-ice hex: bold indigo-magenta branches with diamond frost motes and no soft backing glow.',
      colors: ['#a84dff', '#300b59', '#ffd4ff'],
      shapes: { mote: 'diamond' },
      params: { thickness: 1.35, branches: 1.25, glint: 1.4 },
      parts: { haloGlow: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
