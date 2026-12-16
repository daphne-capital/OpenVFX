import { bump, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { haloRing } from '../../shapes/halo-ring.ts';

type Params = 'radius' | 'height' | 'bob' | 'tilt' | 'rim' | 'shineSpeed' | 'motes' | 'twinkles';

// Two seconds: a whole number of drawings in toon (30 at 15 fps) and pixel (24 at 12 fps), so loops never stutter.
const PERIOD = 2;
// Seconds the halo takes to drop gently into place over the head before the standing loop begins.
const OPEN = 0.4;
// Seconds the ending takes after stop(): the halo lifts smoothly and fades away.
const RELEASE = 0.55;
// Extra quad margin around the ring so soft glow and upward lift never clip against the quad border.
const ROOM = 1.48;
// Standing vertical offset inside the quad (in quad half-width units) leaving room above for the stop lift.
const BASE_Y = -0.18;
// Tiny standing sentinel for `lift` (ignored below 0.005 in GLSL) so `close.p.lift` can lift smoothly on stop.
const LIFT_SENTINEL = 0.001;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for full and reduced-motion versions (`calm` removes bobbing and travelling shine spin). */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const bob = calm ? 0 : fx.p.bob;
  const tilt = fx.p.tilt;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  // Over a light background some themes turn `core` into dark ink; keep the default gold highlight luminous there.
  // When a game or variant recolours the effect (or a single part), paint through primary, secondary and accent.
  const hotDefault: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  const roleFor = (part: string, role: 'primary' | 'secondary' | 'accent'): Role => {
    if (fx.recoloured(part)) return role;
    return role === 'accent' ? hotDefault : 'gold';
  };
  const haloMain = roleFor('halo', 'primary');
  const haloSec = roleFor('halo', 'secondary');
  const haloAcc = roleFor('halo', 'accent');
  const outerMain = roleFor('outerRing', 'primary');
  const outerSec = roleFor('outerRing', 'secondary');
  const glowSec = roleFor('underGlow', 'secondary');
  const glowMain = roleFor('underGlow', 'primary');
  const twinkleColors: readonly Role[] = [roleFor('twinkles', 'accent'), roleFor('twinkles', 'accent'), roleFor('twinkles', 'primary')];
  const moteColors: readonly Role[] = [roleFor('motes', 'secondary'), roleFor('motes', 'primary'), roleFor('motes', 'secondary')];

  // Quad dimensions: quadW holds the ring + bloom; quadH leaves room for the foreshortened ellipse plus stop lift.
  const quadW = R * ROOM * k;
  const quadH = quadW * Math.min(1, 0.66 * tilt + 0.58);
  const quadShiftY = -BASE_Y * quadW;
  const ringRadius = 1 / ROOM;
  // Hard-edged themes thicken thin lines so the halo reads boldly in toon and pixel.
  const ringW = (fx.p.rim * (1 + 0.45 * (chunk - 1))) / ROOM;
  const shineTurns = calm ? 0 : Math.round(fx.p.shineSpeed);
  const phase = fx.rand.next();
  const drop = 0.58 * Math.max(0.7, R);

  // Smooth bob curve: 0 at u = 0 and u = 1 so the 2 s loop joins up seamlessly and matches the intro landing.
  const bobY = (u: number): number => Math.sin(u * TAU) * bob;
  const breathe = pulse(1);

  // Close behaviour on stop(): lifts smoothly upward from any point in the bob while thinning and fading to zero.
  // Holds clean thickness while lifting, then thins sharply to 0 by e = 0.56 so toon never shows a dashed hairline.
  const haloClose = {
    size: keys([0, 1], [0.6, 1], [0.76, 0]),
    p: {
      lift: (e: number): number => 1 + 480 * ease.outCubic(e),
      width: keys([0, 1], [0.34, 0.84], [0.56, 0]),
      shine: keys([0, 1], [0.38, 0]),
      bloom: keys([0, 1], [0.56, 0]),
    },
  };
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  // ---- Opening (0..0.4 s): thin bright ring drops gently from above while an outer ring fades as it settles.
  fx.shape(haloRing, {
    name: 'halo',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, H + quadShiftY + drop * (1 - ease.outCubic(u))],
    size: [
      (u) => quadW * (0.86 + 0.14 * ease.outCubic(u)),
      (u) => quadH * (0.86 + 0.14 * ease.outCubic(u)),
    ],
    color: haloMain,
    color2: haloSec,
    glow: 0.78,
    p: {
      radius: ringRadius,
      tilt,
      width: keys([0, ringW * 0.78], [0.4, ringW * 0.96], [1, ringW]),
      shine: 0,
      shineTurns: 0,
      phase,
      baseY: BASE_Y,
      lift: LIFT_SENTINEL,
      bloom: ramp(0.55, 1, ease.out),
      mode: 0,
    },
    close: haloClose,
  });

  fx.shape(haloRing, {
    name: 'halo',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, H + quadShiftY + drop * (1 - ease.outCubic(u))],
    size: [
      (u) => quadW * (0.86 + 0.14 * ease.outCubic(u)),
      (u) => quadH * (0.86 + 0.14 * ease.outCubic(u)),
    ],
    color: haloAcc,
    color2: haloMain,
    glow: 0.82,
    p: {
      radius: ringRadius,
      tilt,
      width: keys([0, ringW * 0.78], [0.4, ringW * 0.96], [1, ringW]),
      shine: ramp(0.35, 1, ease.out),
      shineTurns: 0,
      phase,
      baseY: BASE_Y,
      lift: LIFT_SENTINEL,
      bloom: ramp(0.55, 1, ease.out),
      mode: 1,
    },
    close: haloClose,
  });

  // Outer settling ring: starts wider above and contracts gently, thinning cleanly away as the inner halo lands.
  const outerW = quadW * 1.38;
  const outerH = outerW * Math.min(1, 0.66 * tilt + 0.42);
  fx.shape(haloRing, {
    name: 'outerRing',
    loop: false,
    dur: OPEN,
    pos: (u) => [0, H + drop * 0.72 * (1 - ease.outCubic(u))],
    size: [outerW, outerH],
    color: outerMain,
    color2: outerSec,
    glow: 0.75,
    p: {
      radius: ramp(0.86 / ROOM, 0.66 / ROOM, ease.outCubic),
      tilt,
      width: keys([0, ringW * 0.88], [0.3, ringW * 0.72], [0.88, 0]),
      shine: 0,
      shineTurns: 0,
      phase,
      baseY: 0,
      lift: LIFT_SENTINEL,
      bloom: keys([0, 0.3], [0.25, 0.9], [0.88, 0]),
      mode: 0,
    },
  });

  // ---- Standing loop (from 0.4 s): bobs slowly, glowing, with a soft glow beneath, a travelling shine and drifting motes.
  if (soft) {
    fx.shape(glow, {
      name: 'underGlow',
      at: 0.16,
      pos: (u) => [0, H - 0.44 * R + bobY(u) * 0.55],
      size: [R * 1.2 * k, R * 0.85 * k],
      color: glowSec,
      color2: glowMain,
      glow: 0.9,
      alpha: (u) => 0.34 + 0.14 * breathe(u),
      p: { power: 1.45 },
      close: {
        size: keys([0, 1], [0.6, 0.55], [0.78, 0]),
        alpha: keys([0, 1], [0.55, 0]),
      },
    });
  }

  fx.shape(haloRing, {
    name: 'halo',
    at: OPEN,
    pos: (u) => [0, H + quadShiftY + bobY(u)],
    size: [quadW, quadH],
    color: haloMain,
    color2: haloSec,
    glow: 0.78,
    p: {
      radius: ringRadius,
      tilt,
      width: ringW,
      shine: 0,
      shineTurns,
      phase,
      baseY: BASE_Y,
      lift: LIFT_SENTINEL,
      bloom: (u) => 0.88 + 0.18 * breathe(u),
      mode: 0,
    },
    close: haloClose,
  });

  fx.shape(haloRing, {
    name: 'halo',
    at: OPEN,
    pos: (u) => [0, H + quadShiftY + bobY(u)],
    size: [quadW, quadH],
    color: haloAcc,
    color2: haloMain,
    glow: 0.82,
    p: {
      radius: ringRadius,
      tilt,
      width: ringW,
      shine: 1,
      shineTurns,
      phase,
      baseY: BASE_Y,
      lift: LIFT_SENTINEL,
      bloom: (u) => 0.88 + 0.18 * breathe(u),
      mode: 1,
    },
    close: haloClose,
  });

  // Small star glints twinkling gently along the halo rim (max life 1 s divides 2 s period so loops close seamlessly).
  if (fx.p.twinkles > 0) {
    fx.sprites({
      name: 'twinkles',
      at: OPEN * 0.75,
      sprite: 'flare',
      rate: fx.p.twinkles * fx.intensity,
      life: [0.45, 1],
      from: { shape: 'box', w: R * 1.85, h: R * tilt * 1.45, at: [0, H] },
      speed: 0,
      size: [0.07, 0.125],
      sizeOver: bump(0.42),
      alphaOver: bump(0.42),
      spin: calm ? 0 : [-1.8, 1.8],
      color: twinkleColors,
      glow: 0.85,
      close: shrinkOut,
    });
  }

  // Soft golden motes drifting gently down from the halo under real gravity (responds to game gravity and wind).
  if (fx.p.motes > 0) {
    fx.sprites({
      name: 'motes',
      at: OPEN * 0.65,
      sprite: 'mote',
      rate: fx.p.motes * fx.intensity,
      life: [0.65, 1],
      from: { shape: 'box', w: R * 1.7, h: R * tilt * 1.1, at: [0, H - 0.05] },
      dir: -Math.PI / 2,
      spread: 0.65,
      speed: [0.1, 0.25],
      gravity: 2.5,
      drag: 0.55,
      wobble: { amp: calm ? 0.02 : 0.1, freq: 1.1 },
      size: [0.065, 0.11],
      sizeOver: keys([0, 0.3], [0.16, 1], [0.76, 0.78], [1, 0]),
      alphaOver: fade(0.12, 0.35),
      color: moteColors,
      glow: 0.85,
      close: shrinkOut,
    });

    // Subtle ascending motes carried up as the halo lifts away on stop, finishing before the ring clears.
    fx.sprites({
      name: 'motes',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(3, Math.round(fx.p.motes * 0.5)) * k,
      emit: 0.07,
      life: [0.16, 0.23],
      from: { shape: 'box', w: R * 1.4, h: R * tilt * 0.9, at: [0, H + 0.08] },
      dir: Math.PI / 2,
      spread: 0.55,
      speed: [0.45, 0.95],
      gravity: -2.8,
      drag: 1.2,
      size: [0.055, 0.095],
      sizeOver: keys([0, 0.85], [0.65, 0.9], [1, 0]),
      alphaOver: fade(0.05, 0.15),
      color: moteColors,
      glow: 0.85,
    });
  }

  fx.light({
    name: 'light',
    pos: [0, H],
    color: roleFor('light', 'primary'),
    intensity: (u) => 0.75 + 0.22 * breathe(u),
    radius: R * 3.4,
    close: { alpha: keys([0, 1], [0.72, 0]) },
  });

  fx.sound('sparkle', { pitch: 1.05, volume: 0.55 });
  fx.sound('heal', { at: 0.12, pitch: 1.22, volume: 0.35 });
  fx.sound('rise', { when: 'stop', pitch: 1.25, volume: 0.4 });
}

export default defineEffect({
  id: 'holy.halo',
  title: 'Halo',
  category: 'holy',
  kind: 'rim',
  objects: [],
  use: 'A ring of saintly light hovers above a character\'s head while they are blessed or protected. Play at the character\'s position and stop when the blessing ends.',
  find: {
    en: ['halo', 'holy halo', 'angel halo', 'saintly ring', 'divine crown', 'blessed', 'invincible', 'holy buff', 'angelic'],
    zh: ['圣环', '天使光环', '头顶光环', '神圣光环', '祝福', '无敌光环'],
  },
  events: ['invincible', 'buff.defense'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 1.65,
  center: [0, 0.95],
  // At radius 1.55, height 1.95 and bob 0.28, outer descent ring and lifted halo stay within 3.65 units from [0, 0.95].
  extentMax: 3.7,
  params: {
    radius: { default: 0.85, min: 0.45, max: 1.55, about: 'Horizontal radius of the halo ring in units; 0.85 sits neatly over a character\'s head.' },
    height: { default: 1.15, min: 0.5, max: 1.95, about: 'Height the halo hovers above the origin, in units.' },
    bob: { default: 0.1, min: 0, max: 0.28, about: 'How far up and down the halo bobs over each 2 s cycle, in units; 0 holds it still.' },
    tilt: { default: 0.34, min: 0.18, max: 0.62, about: 'Perspective tilt of the horizontal ring: 0.18 is nearly edge-on, 0.62 is seen from higher above.' },
    rim: { default: 0.12, min: 0.06, max: 0.25, about: 'Thickness of the halo band as a share of its radius.' },
    shineSpeed: {
      default: 1, min: -3, max: 3,
      about: 'Turns the travelling shine makes around the halo every 2 s; negative reverses direction, 0 holds it still. Rounded to a whole number.',
    },
    motes: { default: 10, min: 0, max: 28, about: 'Soft motes drifting gently downward from the halo per second; 0 for none.' },
    twinkles: { default: 3, min: 0, max: 12, about: 'Small star glints twinkling along the halo rim per second; 0 for none.' },
  },
  variants: {
    seraph: {
      about: 'A radiant archangel crown: a wide, thick blazing gold halo with brisk double-turn shine and lush star twinkles.',
      colors: ['#ffe26a', '#ff9d1c', '#ffffff'],
      params: { radius: 1.2, rim: 0.19, shineSpeed: 2, motes: 18, twinkles: 9 },
    },
    fallen: {
      about: 'A corrupted fallen halo: a steep violet-crimson ring spinning backward with heavy falling motes and no glow beneath.',
      colors: ['#c43bff', '#5b0c7a', '#ff99d6'],
      params: { tilt: 0.22, shineSpeed: -1, bob: 0.18, motes: 20, twinkles: 2 },
      parts: { underGlow: { off: true } },
    },
    cherub: {
      about: 'A petite sky-cyan spirit halo hovering lower with a lively bob and sparkling rim glints.',
      colors: ['#63e6ff', '#1b8fff', '#e8fbff'],
      params: { radius: 0.5, height: 0.85, bob: 0.2, motes: 4, twinkles: 6 },
    },
    minimal: {
      about: 'A quiet passive halo: a slim, steady warm-gold ring with no bob, motes, outer ring or under-glow.',
      colors: ['#e6be68', '#9e6e18', '#fff5d6'],
      params: { rim: 0.085, bob: 0, motes: 0, twinkles: 0 },
      parts: { outerRing: { off: true }, underGlow: { off: true } },
    },
    eclipse: {
      about: 'A solar-eclipse crown: a broad, high-tilted amber-orange ring with a rapid triple-turn corona shine.',
      colors: ['#ff8829', '#b82500', '#fff2a6'],
      params: { radius: 1.3, tilt: 0.55, rim: 0.2, shineSpeed: 3, motes: 14, twinkles: 10 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
