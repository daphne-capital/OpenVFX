import { defineEffect, ease, fade, keys, pulse, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { bubble } from '../../shapes/ambient-potions.ts';
import { glow } from '../../shapes/basic.ts';

type Params = 'rate' | 'tension' | 'depth' | 'glow' | 'size' | 'wobble' | 'width' | 'steam' | 'glints';

/** One cycle. 3 s is a whole number of drawings at 12 and 15 fps. Every bubble's rise and burst fits inside it. */
const PERIOD = 3;
/** Seconds a ring takes to open at the surface after its bubble bursts. */
const POP = 0.45;
/** Most bubbles in one cycle: each is one shape layer, and the library allows 16 draw items. */
const MOST = 12;
/** The bubble shape's own radius inside its quad. */
const BODY = 0.7;
/** How much wider than tall a burst ring is drawn: the surface seen at a slant. */
const FLAT = 1.8;
/** Seconds the cauldron takes to settle after stop(). */
const RELEASE = 0.6;

/** Both versions share one builder; `calm` is the reduced-motion one: half the bubbles, hardly any wobble, no sparkle. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const half = fx.p.width / 2;
  const depth = fx.p.depth;
  const amount = fx.p.glow;
  const wob = fx.p.wobble * (calm ? 0.25 : 1);
  const tough = 0.7 + 0.3 * fx.p.tension;
  const hot: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';

  // Colours. Unrecoloured the broth is green and the firelight on the bubbles gold, as the meaning asks; given colours
  // of their own, the whole play or a part, the film takes the main colour, the rings and the surface the second, and
  // the lit rims and sparkles the third, so every colour of a game's list shows.
  const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
  const filmPaint = own('bubbles', 'primary', 'good');
  const rimPaint = own('bubbles', 'accent', 'gold');
    const surfacePaint = own('surface', 'secondary', 'good');
  const brothPaint = own('broth', 'secondary', 'good');
  const steamPaint = own('steam', 'secondary', 'good');
  const glintPaint: readonly Role[] = fx.recoloured('glints') ? ['accent', 'core', 'primary'] : [hot, 'gold'];
  const shrink = { size: keys([0, 1], [0.4, 0]) };

  // How long one bubble takes to rise, in seconds: deeper broth takes longer, and the burst after it still fits.
  const life = Math.min(0.5 + 0.6 * depth, PERIOD - POP - 0.05);
  const count = Math.min(MOST, Math.max(1, Math.round(fx.p.rate * PERIOD * n * (calm ? 0.5 : 1))));

  // ---- broth: the glow of the liquid under the surface, breathing slowly (soft themes only: flat ones have no soft paint)
  if (soft) {
    const breathe = pulse(1);
    fx.shape(glow, {
      name: 'broth', pos: [0, -0.5 * depth], size: [half + 0.3, 0.5 * depth + 0.25], color: brothPaint, color2: 'core', glow: 1,
      alpha: (u) => Math.min(1, (0.16 + 0.08 * breathe(u)) * amount), p: { power: 1.6 },
    });
  }

  // ---- surface: the line of the liquid, with a slow ripple along it. A ribbon, so it stays level in any wind.
  const wave = pulse(1);
  fx.ribbon({
    name: 'surface',
    path: (s, u) => [-half + 2 * half * s, 0.035 * Math.sin(TAU * (2 * s + u)) * (0.5 + 0.5 * wave(u))],
    head: 1, tail: 0, width: 0.07 * Math.max(1, 0.7 * chunk), taper: (s) => Math.sin(Math.PI * s) ** 0.5,
    color: [surfacePaint, hot, surfacePaint], glow: 0.8, alpha: soft ? 0.55 : 1, segments: 20,
  });

  // ---- bubbles and their bursts: one pair of shape layers for each bubble in the cycle. Each has its own clock, offset
  // so they rise one after another, yet every cycle joins up. A bubble swells as it climbs, wobbles from side to side and
  // squashes a little, then bursts at the surface and a ring opens there.
  for (let i = 0; i < count; i++) {
    const shift = (i + fx.rand.range(0.05, 0.95)) / count;
    const x0 = fx.rand.range(-0.85, 0.85) * half;
    const sway = fx.rand.range(0, 1);
    const swing = fx.rand.range(0.8, 1.3);
    const clock = (u: number): number => ((u + shift) % 1) * PERIOD;
    const near = (c: number): number => Math.min(1, c / life);
    const across = (c: number): number => x0 + 0.1 * wob * swing * Math.sin(TAU * (1.1 * c + sway));
    // Half-size of the bubble in units: it swells from half its size at the bottom to full at the surface.
    const radius = (p: number): number => 0.32 * fx.p.size * tough * (0.5 + 0.8 * p);
    const reach = radius(1);

    // The burst: from the moment it breaks, the same layer draws the ring alone, opening flat across the surface.
    const spread = reach * (0.95 + 0.6 * fx.p.tension);
    const burst = (u: number): number => (clock(u) - life) / POP;
    const popping = (u: number): boolean => burst(u) >= 0 && burst(u) < 1;
    fx.shape(bubble, {
      name: 'bubbles',
      pos: (u) => [across(clock(u)), popping(u) ? 0 : -depth * 0.95 * (1 - near(clock(u)) ** 1.5)],
      size: (u) => {
        const c = clock(u);
        if (popping(u)) return spread;
        return c < life ? (radius(c / life) / BODY) * ease.smooth(Math.min(1, c / life / 0.12)) : 0;
      },
      color: filmPaint, color2: hot, color3: rimPaint, glow: 0.7, alpha: (u) => (popping(u) ? 0.9 * (1 - 0.6 * burst(u)) : 0.92),
      p: {
        radius: (u) => (popping(u) ? Math.min(0.92, reach / spread + (0.92 - reach / spread) * ease.outCubic(burst(u))) / FLAT : BODY),
        width: (u) => {
          const base = (flat ? 0.2 : 0.16) * Math.max(1, 0.5 * chunk);
          return popping(u) ? base * (1 - 0.7 * burst(u)) * (flat ? 1.1 : 0.7) : base;
        },
        film: soft ? 0.12 : 0,
        squash: (u) => (popping(u) ? FLAT : 1 + 0.12 * wob * Math.sin(TAU * (2.2 * clock(u) + sway))),
        burst: (u) => (popping(u) ? 1 : 0),
      },
      close: shrink,
    });
  }

  // ---- glints: the firelight winking on the surface
  if (!calm && fx.p.glints > 0) {
    fx.sprites({
      name: 'glints', sprite: 'flare', rate: fx.p.glints * n, life: [0.25, 0.55],
      from: { shape: 'line', from: [-half, 0.02], to: [half, 0.02] }, dir: Math.PI / 2, spread: 0.6, speed: [0.05, 0.25], drag: 1,
      size: [0.07 * fx.p.size, 0.13 * fx.p.size], sizeOver: keys([0, 0], [0.3, 1], [1, 0]), rot: [0, 1], spin: [-1.5, 1.5],
      color: glintPaint, glow: 1, close: shrink,
    });
  }

  // ---- steam: faint wisps lifting off the surface, in the air above the broth
  if (fx.p.steam > 0) {
    fx.sprites({
      name: 'steam', sprite: 'puff', rate: fx.p.steam * n, life: [1.2, PERIOD],
      from: { shape: 'line', from: [-half * 0.9, 0.05], to: [half * 0.9, 0.05] }, dir: Math.PI / 2, spread: 0.5, speed: [0.15, 0.4], gravity: -0.25, drag: 0.4,
      wobble: { amp: 0.1, freq: 1 / PERIOD },
      size: [0.18 * fx.p.size, 0.3 * fx.p.size], sizeOver: keys([0, 0.4], [0.5, 1], [1, 0.9]), alpha: 0.28, alphaOver: fade(0.25, 0.5),
      color: steamPaint, glow: 0.5, close: shrink,
    });
  }

  fx.light({ name: 'broth', pos: [0, -0.3 * depth], color: filmPaint, radius: 1.5 + half + depth * 0.5, intensity: (u) => (0.3 + 0.1 * wave(u)) * amount });

  fx.sound('rise', { loop: true, volume: 0.15, pitch: 0.55 });
}

export default defineEffect({
  id: 'ambient.potions',
  title: 'Simmering cauldron',
  category: 'ambient',
  kind: 'bubbles',
  objects: [],
  use: 'A pot, cauldron or flask simmers. Play it with the origin at the liquid\'s surface, in the middle of the pot, and stop it when the brew goes cold.',
  find: {
    en: ['cauldron', 'potion', 'bubbling', 'simmer', 'brew', 'boiling pot', 'witch brew', 'bubbles', 'broth', 'alchemy'],
    zh: ['坩埚', '药水', '冒泡', '炖煮', '魔药', '沸腾', '气泡', '炼金'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.4,
  extent: 1.8,
  center: [0, -0.25],
  // A wide, deep pot with big bubbles and a thick steam: the glow of its liquid reaches down, the steam up.
  extentMax: 4,
  params: {
    rate: { default: 2.5, min: 0.5, max: 4, about: 'Bubbles rising per second: 0.5 a slow simmer, 4 a rolling boil.' },
    tension: { default: 1, min: 0.3, max: 2, about: 'How tough the surface film is: low bursts small bubbles in tiny rings, high lets them swell big and burst in wide rings.' },
    depth: { default: 1.4, min: 0.6, max: 3, about: 'How deep the broth is, in units: bubbles rise from the bottom, and deeper broth takes them longer.' },
    glow: { default: 1, min: 0.4, max: 2, about: 'How brightly the broth glows from below and lights the scene.' },
    size: { default: 1, min: 0.5, max: 2, about: 'Size of every bubble, burst, sparkle and wisp of steam.' },
    wobble: { default: 1, min: 0.2, max: 2, about: 'How much each bubble wanders from side to side and squashes as it rises.' },
    width: { default: 2.4, min: 1, max: 4.5, about: 'Width of the surface the bubbles rise through, in units.' },
    steam: { default: 2, min: 0, max: 6, about: 'Wisps of steam rising off the surface per second; 0 for none.' },
    glints: { default: 3, min: 0, max: 10, about: 'Sparkles of firelight winking on the surface per second; 0 for none.' },
  },
  variants: {
    boil: {
      about: 'A rolling boil: many quick bubbles bursting in small rings under thick steam.',
      params: { rate: 4, tension: 0.5, wobble: 1.6, steam: 6, depth: 1 },
    },
    witchBrew: {
      about: 'A purple witch\'s brew: big slow bubbles with green-gold sparkle and little steam.',
      colors: ['#a24dff', '#5a2aa8', '#7dff8a', '#fff0a0'], params: { rate: 1.2, tension: 1.7, size: 1.3, glints: 6, steam: 1 },
    },
    elixir: {
      about: 'A golden elixir: a bright glow and many sparkles over fine bubbles.',
      colors: ['#ffc83c', '#d9801a', '#fff2b0', '#ffe27a'], params: { glow: 1.8, glints: 9, size: 0.7, rate: 3.2, steam: 0 },
    },
    simmer: {
      about: 'A lazy simmer: a few slow bubbles in a calm pot, with no steam or sparkle.',
      params: { rate: 0.8, wobble: 0.5, steam: 0, glints: 0, glow: 0.6 },
    },
    inkBubbles: {
      about: 'Glowing cyan-violet bubbles rising from dark indigo ink with luminous surface glints.',
      colors: ['#18d8f0', '#161233', '#8f3dff', '#b8f4ff'],
      glow: 1.7,
      params: { rate: 2.8, tension: 1.35, depth: 1.7, glow: 1.8, size: 1.15, wobble: 0.85, steam: 1.5, glints: 7 },
      parts: {
        broth: { colors: ['#181238', '#332470'], blend: 'normal', glow: 0.25 },
        surface: { colors: ['#1b183d', '#5e70d4'], glow: 0.5 },
        bubbles: { glow: 1.6, saturation: 1.2 },
        steam: { colors: ['#2b225e'], blend: 'normal', glow: 0.25 },
      },
    },
    copperBoil: {
      about: 'Glowing molten copper boiling with brisk luminous bubbles, warm vapour and bright embers.',
      colors: ['#ff6e20', '#cc3f0a', '#ffa44a', '#ffe2bd'],
      glow: 1.8,
      speed: 1.15,
      params: { rate: 4, tension: 0.65, depth: 1.1, glow: 2, size: 0.92, wobble: 1.5, steam: 4.5, glints: 7 },
      parts: {
        bubbles: { glow: 1.8, saturation: 1.2 },
        steam: { colors: ['#ff7d30'], glow: 1.2 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
