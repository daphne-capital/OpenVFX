import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { hasteChevrons, hasteWing } from '../../shapes/status-haste-icon.ts';

type Params = 'size' | 'height' | 'slide' | 'chevronWeight' | 'wingSize' | 'flap' | 'streaks' | 'sparks';

// 1 s period = 3 zip beats of 1/3 s (0.33 s) each; exact whole frames in toon (15 fps) and pixel (12 fps).
const PERIOD = 1;
const RELEASE = 0.4;
const BEATS = 3;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for normal and reduced-motion versions so both stay in step. */
function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.size;
  const H = fx.p.height;
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.edge < 0.25;
  // On light backgrounds some themes darken `core` into deep ink; keep highlight in `good` there so green stays green.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';
  const shrinkFast = { size: keys([0, 1], [0.24, 0]) };

  // Chevron quad sized so slide + chevron arms + soft halo stay strictly inside the quad border.
  const slideUnits = fx.p.slide * S * (calm ? 0.35 : 1);
  const chevQuadW = Math.max(S * 0.98, slideUnits * 1.45 + S * 0.56) * k;
  const chevQuadH = S * 0.74 * k;
  const uvSlide = Math.min(0.46, slideUnits / Math.max(chevQuadW, 0.01));
  const uvThick = Math.min(0.17, (0.1 + (flat ? 0.025 : 0)) * fx.p.chevronWeight);

  // ---- 1. Tiny stylized wing flapping at the back edge of the chevrons (3 brisk flaps per second).
  const wingQuad = S * 0.56 * fx.p.wingSize * k;
  const wingX = -slideUnits * 0.56 - S * 0.38;
  const wingY = H + S * 0.08;
  fx.shape(hasteWing, {
    name: 'wing', pos: [wingX, wingY], size: wingQuad,
    color: 'good', color2: hot, color3: 'accent',
    glow: soft ? 0.72 : 0.1, alpha: 1,
    p: { flap: calm ? 0.06 : 0.34 * fx.p.flap, beats: BEATS, bloom: 0.9 },
    close: { size: keys([0, 1], [0.3, 0]) },
  });

  // ---- 2. Two stacked forward-pointing chevrons zipping from left to right every 0.33 s.
  // Closes immediately on stop so the launching `when: 'stop'` chevron takes over cleanly with no triple-chevron clash.
  fx.shape(hasteChevrons, {
    name: 'chevrons', pos: [0, H], size: [chevQuadW, chevQuadH],
    color: 'good', color2: hot, color3: 'secondary',
    glow: soft ? 0.85 : 0.15, alpha: 1,
    p: { thick: uvThick, slide: uvSlide, beats: BEATS, single: 0, scale: 1, bloom: 1 },
    close: { size: keys([0, 1], [0.06, 0]) },
  });

  // ---- 3. Speed-line tail streaks zipping forward along +x behind the chevrons (max life 1/3 s divides 1 s cleanly).
  const streakRate = fx.p.streaks * n;
  if (streakRate > 0) {
    fx.sprites({
      name: 'speedLines', sprite: 'spark', rate: streakRate, life: [0.16, 1 / 3],
      from: { shape: 'box', w: S * 0.75 + slideUnits * 0.55, h: S * 0.54, at: [-S * 0.24, H] },
      dir: 0, spread: calm ? 0.08 : 0.15, speed: [1.5 * S, 3.1 * S],
      gravity: -0.75, drag: 2.5,
      size: [0.044 * S, 0.07 * S], aspect: [3.4, 5.8],
      sizeOver: keys([0, 0.55], [0.18, 1], [0.76, 0.65], [1, 0]),
      alphaOver: fade(0.08, 0.36),
      color: [hot, 'accent', 'good'], glow: soft ? 0.95 : 0.15,
      close: shrinkFast,
    });
  }

  // ---- 4. Light breeze motes whisked backward & buoyantly upward off the flapping wing and chevrons.
  const sparkRate = fx.p.sparks * n;
  if (sparkRate > 0) {
    fx.sprites({
      name: 'breeze', sprite: 'mote', rate: sparkRate, life: [0.2, 1 / 3],
      from: { shape: 'box', w: S * 0.75, h: S * 0.46, at: [-S * 0.25, H] },
      dir: Math.PI, spread: 0.7, speed: [0.65 * S, 1.65 * S],
      gravity: -1.15, drag: 2.6,
      size: [0.04 * S, 0.072 * S],
      sizeOver: keys([0, 0.35], [0.2, 1], [0.75, 0.7], [1, 0]),
      alphaOver: fade(0.08, 0.34),
      color: [hot, 'accent'], glow: soft ? 0.9 : 0.1,
      close: shrinkFast,
    });
  }

  // ---- 5. On stop: the last chevron shoots rapidly off forward along +x with a zip of speed lines!
  // Finishes cleanly by 0.28 s into the 0.4 s release so stepped themes (pixel 12 fps) leave zero trailing pixel dot.
  const shootStart = slideUnits * 0.25;
  const shootDist = S * 1.15 + slideUnits * 0.85;
  const shootQuad = S * 0.65 * k;
  fx.shape(hasteChevrons, {
    name: 'chevrons', when: 'stop', dur: RELEASE * 0.72,
    pos: (u) => [shootStart + shootDist * ease.outCubic(u), H],
    size: [shootQuad * 1.15, shootQuad],
    color: 'good', color2: hot, color3: 'primary',
    glow: soft ? 0.95 : 0.15, alpha: 1,
    p: {
      thick: uvThick,
      slide: 0,
      beats: 1,
      single: 1,
      scale: keys([0, 0.9], [0.16, 1.15], [0.58, 0.88], [0.88, 0], [1, 0]),
      bloom: 1,
    },
  });
  if (streakRate > 0) {
    fx.sprites({
      name: 'speedLines', when: 'stop', sprite: 'spark',
      count: Math.max(1, Math.round(streakRate * 0.45)), emit: 0.04, life: [0.12, 0.22],
      from: { shape: 'box', w: S * 0.35, h: S * 0.42, at: [S * 0.12, H] },
      dir: 0, spread: 0.22, speed: [2.6 * S, 5.0 * S], gravity: -0.6, drag: 2.8,
      size: [0.044 * S, 0.072 * S], aspect: [3.6, 6.0],
      sizeOver: keys([0, 0.7], [0.2, 1], [1, 0]), alphaOver: fade(0.05, 0.32),
      color: [hot, 'good'], glow: soft ? 1 : 0.15,
    });
  }

  // ---- 6. Light above the head and quick airy sounds.
  fx.light({
    name: 'light', pos: [0, H], color: 'good',
    intensity: (u) => 0.45 + 0.18 * Math.sin(u * TAU * BEATS),
    radius: S * 2.4 + 0.8,
    close: { alpha: keys([0, 1], [0.6, 0]) },
  });

  fx.sound('whoosh', { at: 0, pitch: 1.7, volume: 0.22 });
  fx.sound('sparkle', { at: 1 / 3, pitch: 1.55, volume: 0.2 });
  fx.sound('sweep', { when: 'stop', pitch: 1.75, volume: 0.36 });
}

export default defineEffect({
  id: 'status.haste-icon',
  title: 'Haste icon',
  category: 'status',
  use: 'A small sign over a character\'s head showing they are hasted; place it at their origin and stop it when haste ends so the last chevron shoots off forward.',
  find: {
    en: ['haste', 'haste icon', 'speed buff', 'speed up', 'status icon', 'overhead icon', 'chevrons', 'swift', 'quick'],
    zh: ['加速图标', '疾行', '加速状态', '头顶图标', '迅捷', '速度提升'],
  },
  events: ['buff.speed'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 1.55,
  // With size 1.4, height 2.6, slide 1.1 and wingSize 1.7 together, reach from center is ~3.3 units.
  extentMax: 3.6,
  center: [0.25, 1.5],
  elemental: true,
  params: {
    size: { default: 0.72, min: 0.35, max: 1.4, about: 'Overall scale of the overhead chevrons, wing and speed-line tail, in units.' },
    height: { default: 1.5, min: 0.5, max: 2.6, about: 'How high above the character\'s origin the haste sign hovers, in units.' },
    slide: { default: 0.55, min: 0.15, max: 1.1, about: 'How far each chevron zips forward along +x across the overhead sign, in units.' },
    chevronWeight: { default: 1, min: 0.55, max: 1.6, about: 'Thickness of the forward-pointing chevrons: 0.55 slim arrows, 1.6 bold wedges.' },
    wingSize: { default: 1, min: 0.4, max: 1.7, about: 'Size of the small flapping wing at the back edge of the chevrons.' },
    flap: { default: 1, min: 0.15, max: 1.8, about: 'How widely the tiny wing flaps with each chevron beat.' },
    streaks: { default: 12, min: 0, max: 30, about: 'Speed-line tail streaks zipping behind the chevrons per second; 0 for none.' },
    sparks: { default: 9, min: 0, max: 24, about: 'Light breeze motes whisked backward off the wing and chevrons per second; 0 for none.' },
  },
  variants: {
    turbo: {
      about: 'An overdrive turbo sign: blazing gold-orange bold chevrons zipping fast with heavy speed-line tails.',
      colors: ['#ffd238', '#ff6e1a', '#fff9d6'],
      speed: 1.4,
      params: { chevronWeight: 1.4, slide: 0.9, streaks: 26, sparks: 18 },
    },
    zephyr: {
      about: 'A light wind-spirit sign: bright cyan slim chevrons with a large lively wing and breezy motes.',
      colors: ['#56f0ff', '#1687c7', '#e8fdff'],
      params: { chevronWeight: 0.72, wingSize: 1.55, flap: 1.6, streaks: 10, sparks: 20 },
    },
    minimal: {
      about: 'A tidy overhead sign for crowded combat: compact chevrons with no wing and no breeze motes.',
      params: { size: 0.62, chevronWeight: 1.15, streaks: 8, sparks: 0 },
      parts: { wing: { off: true }, breeze: { off: true } },
    },
    electric: {
      about: 'A crackling lightning haste sign: jittering electric-violet chevrons snapping forward with sharp trails.',
      colors: ['#b882ff', '#5d2cff', '#f7ecff'],
      jitter: 0.5,
      params: { slide: 0.85, streaks: 24, chevronWeight: 0.85, flap: 1.4 },
    },
    boss: {
      about: 'A large crimson haste sign for a buffed boss: oversized bold chevrons, wide wing and intense glow.',
      colors: ['#ff5447', '#9e1120', '#ffe3a3'],
      params: { size: 1.25, height: 2.3, chevronWeight: 1.45, wingSize: 1.4, streaks: 22 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
