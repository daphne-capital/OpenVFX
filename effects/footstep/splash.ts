import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { splashCrown } from '../../shapes/puddle.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'droplets' | 'dropSize' | 'height' | 'spread' | 'rippleSize' | 'rippleWidth' | 'crown';

const UP = Math.PI / 2;
// Extra quad margin around soft rings so their outer glow never clips into a visible square.
const ROOM = 1.22;
// Coolness (blue minus red) and luminance: lets themes with a warm primary and cool blue accent (toon, pixel) draw
// water blue without turning yellow-green on light backgrounds, while letting any game recolour win cleanly.
const cool = (c: Rgb): number => c[2] - c[0];
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Both full and reduced-motion versions share one builder; `calm` keeps droplets low and gentle. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const re = fx.recoloured();
  const water: Role = !re && cool(fx.look.rgb.accent) - cool(fx.look.rgb.primary) > 0.6 ? 'accent' : 'primary';
  // On light backdrops in flat themes, `core` turns warm yellow/orange; keep foam in the water colour there.
  const foam: Role = re ? 'accent' : water === 'accent' && lum(fx.look.rgb.core) < 0.88 ? water : 'core';
  const deep: Role = re ? 'secondary' : water === 'accent' ? water : 'secondary';

  // ---- Outer ground ripple: spreads across the puddle floor and finishes cleanly before 0.5 s.
  // Flat themes use solidRing holding visible width until late, then thinning cleanly to 0 with no ghosting.
  const outerR = fx.p.rippleSize * S * k;
  const rw = fx.p.rippleWidth;
  if (flat) {
    const w0 = (0.16 * Math.sqrt(chunk) * rw) / ROOM;
    const minVisible = fx.look.theme.pixel > 0 ? 0.095 / ROOM : 0.045 / ROOM;
    fx.shape(solidRing, {
      name: 'ripple', space: 'ground', dur: 0.4, size: outerR * ROOM,
      color: water, color2: foam, glow: 0,
      p: {
        radius: ramp(0.16 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: keys([0, w0], [0.48, Math.max(minVisible, w0 * 0.5)], [0.8, minVisible], [0.94, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ripple', space: 'ground', dur: 0.45, size: outerR * ROOM,
      color: water, color2: foam, glow: 0.8, alpha: keys([0, 0.9], [0.22, 0.95], [0.7, 0.42], [1, 0]),
      p: {
        radius: ramp(0.16 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: ramp((0.14 * rw) / ROOM, (0.025 * rw) / ROOM, ease.out),
        bloom: 0.75,
      },
    });
  }

  // ---- Second, smaller trailing ground ripple following behind the first (finishes last so the final frame is small).
  const innerR = outerR * 0.62;
  if (flat) {
    const w0 = (0.14 * Math.sqrt(chunk) * rw) / ROOM;
    const minVisible = fx.look.theme.pixel > 0 ? 0.105 / ROOM : 0.048 / ROOM;
    fx.shape(solidRing, {
      name: 'innerRipple', space: 'ground', at: 0.08, dur: 0.35, size: innerR * ROOM,
      color: deep, color2: foam, glow: 0,
      p: {
        radius: ramp(0.15 / ROOM, 0.86 / ROOM, ease.outCubic),
        width: keys([0, w0], [0.5, Math.max(minVisible, w0 * 0.52)], [0.8, minVisible], [0.94, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'innerRipple', space: 'ground', at: 0.08, dur: 0.37, size: innerR * ROOM,
      color: foam, color2: deep, glow: 0.7, alpha: keys([0, 0], [0.16, 0.85], [0.7, 0.38], [1, 0]),
      p: {
        radius: ramp(0.15 / ROOM, 0.86 / ROOM, ease.outCubic),
        width: ramp((0.12 * rw) / ROOM, (0.022 * rw) / ROOM, ease.out),
        bloom: 0.7,
      },
    });
  }

  // ---- Brief scalloped liquid splash crown snapping up around the foot and collapsing into the droplets.
  const crownH = fx.p.crown * (calm ? 0.65 : 1);
  const crownSize = 0.56 * S * (0.65 + 0.35 * crownH) * k;
  const crownPeaks = Math.min(7, Math.max(3, Math.round(fx.p.droplets * 0.9)));
  fx.shape(splashCrown, {
    name: 'crown', dur: 0.2, pos: [0, 0.22 * S * (0.65 + 0.35 * crownH)], size: [crownSize * 1.18, crownSize * 0.92],
    color: water, color2: foam, color3: deep, glow: flat ? 0 : 0.7,
    alpha: flat ? 1 : keys([0, 0.85], [0.28, 1], [0.88, 0.25], [1, 0]),
    p: {
      inner: ramp(0.16, 0.52, ease.outCubic),
      thick: keys([0, 0.14], [0.28, 0.42 * Math.min(1.45, 0.5 + 0.5 * crownH)], [0.88, 0], [1, 0]),
      span: Math.min(1.28, 0.82 + 0.2 * fx.p.spread),
      peaks: crownPeaks,
      phase: fx.rand.next(),
      solid: flat ? 1 : 0,
    },
  });

  // ---- Crown of leaping droplets: jump up around the foot and arc back down under real gravity.
  const hScale = fx.p.height * (calm ? 0.55 : 1);
  const speedBase = (3.0 + 0.9 * Math.sqrt(S)) * Math.sqrt(hScale);
  // Gravity scales with launch speed so droplets always arc up cleanly and fall back into the puddle before 0.42 s.
  const dropGravity = (15.5 + 4.5 * Math.sqrt(S)) * Math.sqrt(hScale);
  const dScale = (fx.p.dropSize * (0.65 + 0.35 * S)) / Math.pow(chunk, 0.25);
  fx.sprites({
    name: 'droplets', sprite: 'drop', count: Math.round(fx.p.droplets * fx.intensity), emit: 0.025,
    life: [0.26, 0.39], from: { shape: 'line', from: [-0.24 * S, 0.02], to: [0.24 * S, 0.02] },
    dir: UP, spread: fx.p.spread, speed: [speedBase * 0.74, speedBase * 1.15],
    gravity: dropGravity, drag: 0.35, rot: 'velocity',
    size: [0.064 * dScale, 0.094 * dScale], aspect: [1.35, 1.85],
    sizeOver: keys([0, 0.55], [0.16, 1], [0.8, 0.88], [1, 0.12]),
    alphaOver: fade(0.04, 0.2), color: [foam, water, deep], glow: 0.85,
  });

  // ---- Fine surface spray flecks popping low off the puddle around the impact (skipped in reduced motion).
  if (!calm) {
    const sprayCount = Math.max(2, Math.round(fx.p.droplets * 0.8 * fx.intensity));
    const sprayScale = dScale / Math.pow(chunk, 0.35);
    fx.sprites({
      name: 'spray', sprite: 'mote', count: sprayCount, at: 0.02, emit: 0.04,
      life: [0.16, 0.28], from: { shape: 'ring', r: 0.25 * S },
      dir: UP, spread: Math.min(2.3, fx.p.spread * 1.2), speed: [speedBase * 0.42, speedBase * 0.75],
      gravity: dropGravity * 0.85, drag: 1.4,
      size: [0.032 * sprayScale, 0.052 * sprayScale], sizeOver: bump(0.28),
      alphaOver: fade(0.05, 0.35), color: [foam, deep], glow: 0.85,
    });
  }

  // ---- Subtle brief water glint on the puddle surface.
  fx.light({ name: 'light', dur: 0.22, pos: [0, 0.08], color: water, intensity: fall(0, ease.out), radius: 1.6 * S });

  // Light water plop + faint droplet twinkle, kept quiet so it feels crisp on every footstep.
  fx.sound('pop', { volume: 0.45, pitch: 1.35 });
  fx.sound('sparkle', { at: 0.04, volume: 0.16, pitch: 1.55 });
}

export default defineEffect({
  id: 'footstep.splash',
  title: 'Wet footstep',
  category: 'footstep',
  use: 'A character steps in a puddle or shallow water: a small crown of droplets jumps up and falls back while two concentric ripples spread on the floor.',
  find: {
    en: ['wet footstep', 'puddle step', 'puddle splash', 'water footstep', 'shallow splash', 'step in water', 'rain puddle'],
    zh: ['踩水', '水坑脚步', '浅水溅射', '涉水脚步', '水花脚步', '水洼'],
  },
  events: ['footstep', 'water.splash'],
  timing: 'once',
  duration: 0.5,
  extent: 1.05,
  center: [0, 0.1],
  // At size 2, rippleSize 1.15, height 1.9, spread 2.3, dropSize 2, crown 2: outer ripple quad reaches ~2.91.
  extentMax: 2.95,
  params: {
    size: { default: 1, min: 0.5, max: 2, about: 'Overall size of the wet footstep splash, crown and floor ripples; 1 suits a character one unit wide.' },
    droplets: { default: 5, min: 2, max: 18, about: 'Number of water droplets leaping up in a crown around the foot.' },
    dropSize: { default: 1, min: 0.5, max: 2, about: 'Size multiplier for each leaping droplet and surface spray speck.' },
    height: { default: 1, min: 0.45, max: 1.9, about: 'How high the droplets jump before gravity pulls them back into the puddle.' },
    spread: { default: 1.45, min: 0.5, max: 2.3, about: 'Fan angle in radians of the droplet crown: 0.5 is a tight upward spurt, 2.3 a wide low splash.' },
    rippleSize: { default: 0.72, min: 0.45, max: 1.15, about: 'Radius of the outer water ripple spreading on the floor, in units at size 1.' },
    rippleWidth: { default: 1, min: 0.45, max: 2.2, about: 'Thickness of the two concentric water ripples on the floor.' },
    crown: { default: 1, min: 0.25, max: 2, about: 'Height and fullness of the brief liquid splash crown snapping up around the foot.' },
  },
  variants: {
    stomp: {
      about: 'A heavy boot stomp in a deep puddle: a tall, wide splash of fourteen droplets and bold floor ripples.',
      params: { size: 1.5, droplets: 14, height: 1.45, rippleSize: 1.05, rippleWidth: 1.5, crown: 1.6 },
      volume: 1.4, pitch: 0.8,
    },
    tiptoe: {
      about: 'A light tiptoe across shallow rain: small delicate ripples, four fine droplets and no splash crown.',
      params: { size: 0.85, droplets: 4, height: 0.72, dropSize: 0.92, rippleSize: 0.66, rippleWidth: 0.95 },
      parts: { crown: { off: true }, spray: { off: true } },
      volume: 0.5, pitch: 1.35,
    },
    mud: {
      about: 'Stepping in thick mud: earthy brown clumps hopping low with heavy ripples and a wide splash.',
      colors: ['#8c5a32', '#4a2c14', '#c99b6d'],
      shapes: { mote: 'smoke' },
      speed: 0.8, pitch: 0.7,
      params: { droplets: 8, dropSize: 1.4, height: 0.65, spread: 1.9, rippleWidth: 1.7, crown: 1.3 },
    },
    slime: {
      about: 'Squelching through toxic ooze: glowing acid-green droplets and slow, thick bubbling ripples.',
      colors: ['#7dff2a', '#246e18', '#e6ff8c'],
      glow: 1.4, speed: 0.85, pitch: 0.85,
      params: { droplets: 7, dropSize: 1.35, height: 0.85, rippleWidth: 1.6, crown: 1.4 },
    },
    lava: {
      about: 'Stepping across molten magma: bright fiery orange droplets leaping high with glowing embers and a tight inner ring.',
      colors: ['#ff7b1a', '#b31b00', '#ffe875'],
      glow: 1.5, pitch: 0.75,
      params: { droplets: 10, height: 1.35, rippleSize: 0.85, crown: 1.2 },
      parts: { innerRipple: { size: 0.7 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
