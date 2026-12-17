import { clamp01, defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { sigil } from '../../shapes/ambient-sigil.ts';
import { solidRing } from '../../shapes/solid.ts';

/** Seconds the sigil takes to drop, from its height to the floor. */
const LAND = 0.3;
/** Seconds the whole effect lasts: the drop, then the longest fade (fadeTime 1.4: 1.1 s for each unit of it). */
const TOTAL = 1.9;
/** The sigil shape draws its outer ring at 0.85 of its quad, so a quad this much bigger than the ring holds it. */
const FIT = 1 / 0.85;

export default defineEffect({
  id: 'ambient.raids',
  title: 'Chalk sigil stamp',
  category: 'ambient',
  kind: 'glyph',
  objects: [],
  use: 'A raid leader or caller marks a spot: place it on the arena floor where the sigil should land, and it drops, stamps and fades to a scuff.',
  find: {
    en: ['sigil', 'chalk', 'rune', 'stamp', 'raid marker', 'ground marker', 'summoning circle', 'caller mark', 'arena', 'floor decal'],
    zh: ['魔法阵', '粉笔', '符文', '团队标记', '地面标记', '印记', '召唤阵'],
  },
  events: ['attack.warning', 'spawn', 'checkpoint'],
  timing: 'once',
  duration: TOTAL,
  extent: 3.1,
  center: [0, 1],
  extentMax: 6.4,
  params: {
    stampHeight: { default: 2.5, min: 1, max: 5, about: 'How high above the floor the sigil starts, in units; the higher it starts the harder it lands.' },
    radius: { default: 1.3, min: 0.8, max: 2.2, about: 'Radius of the sigil\'s outer ring on the floor, in units.' },
    dustCount: { default: 14, min: 0, max: 30, about: 'Puffs of dust the landing kicks up; 0 for none.' },
    fadeTime: { default: 1, min: 0.5, max: 1.4, about: 'How long the sigil glows and takes to fade into a scuff: 0.5 is gone in a blink, 1.4 lingers.' },
    points: { default: 5, min: 3, max: 9, about: 'Points of the star drawn inside the rings. Rounded to a whole number.' },
    chalk: { default: 1, min: 0.5, max: 2.2, about: 'Thickness of the chalk lines, as a share of the usual line: 0.5 a thin scratch, 2.2 a thick stroke.' },
    scuff: { default: 0.3, min: 0, max: 0.6, about: 'How much of the sigil stays as a faint scuff on the stone before it is gone; 0 for none.' },
    flecks: { default: 8, min: 0, max: 20, about: 'Chips of chalk thrown off the rim when it lands; 0 for none.' },
  },
  variants: {
    blood: {
      about: 'A dark ritual: a deep red sigil with a thick line, heavy dust and a long scuff.',
      colors: ['#e0243a', '#7a0c1c', '#ff7a5c', '#ffd0c0'], params: { chalk: 1.6, scuff: 0.5, fadeTime: 1.3, dustCount: 24 },
    },
    holy: {
      about: 'A holy seal: a gold nine-pointed sigil with a bright glow, thin lines and little dust.',
      colors: ['#ffd24a', '#ff9d1f', '#fff3b0', '#ffffff'], params: { points: 9, chalk: 0.7, dustCount: 4, scuff: 0.15 },
    },
    mini: {
      about: 'A small quick mark: a little sigil that drops from low and is gone fast.',
      scale: 0.75, speed: 1.2, params: { stampHeight: 1.2, fadeTime: 0.8, chalk: 1.5, dustCount: 8, flecks: 3 },
    },
    quiet: {
      about: 'A silent mark: the sigil drops and fades with no dust and no flying chalk.',
      parts: { dust: { off: true }, flecks: { off: true }, shock: { off: true } },
    },
    arcane: {
      about: 'An arcane circle: violet and cyan, a triple-pointed star in thin lines that lingers a long while.',
      colors: ['#8a5cff', '#2fd0ff', '#d9c6ff', '#ffffff'], params: { points: 3, chalk: 0.6, fadeTime: 1.4, scuff: 0.45 },
    },
    forgedEmblem: {
      about: 'A cooling stamped metal emblem: a heavy six-pointed brand punches down with hot sparks and pale steam, glowing ember-orange before settling into dull iron.',
      colors: ['#e06a22', '#9c3214', '#a8b5c2', '#ffe6bf'],
      speed: 0.85,
      params: { stampHeight: 1, radius: 1.3, points: 6, chalk: 2.2, fadeTime: 1.4, scuff: 0.6, dustCount: 26, flecks: 18 },
      parts: {
        sigil: { glow: 0.45 },
        glow: { colors: ['#ff731c', '#cc2e0c', '#ffc95c'], size: 1.15 },
        shock: { colors: ['#ff8c38', '#ffd480', '#fff2cc'], size: 0.88 },
        dust: { colors: ['#dce5ee', '#a8b6c4', '#f2f6fa'], size: 1.8, speed: 0.7, glow: 0.2 },
        flecks: { colors: ['#ff9424', '#ffd866', '#fff7d6'], size: 1.4, glow: 1 },
      },
    },
  },
  source: 'raids/chalk-sigil-stamp',
  build(fx) {
    const { stampHeight, radius, fadeTime, scuff, chalk } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const hot: Role = 'core';
    // The sigil's second colour: the hot centre of its lines in soft light, the inner ring in a flat style.
    const inner: Role = flat ? 'secondary' : hot;
    const points = Math.round(fx.p.points);
    const S = radius * FIT;
    // Pixel art breaks a line under about two art pixels into dashes: there the chalk keeps at least that.
    const line = Math.max(0.05 * chalk * (1 + 0.3 * (chunk - 1)), pix ? 0.12 / S : 0);
    const shape = { radius: 0.85, width: line, points, dip: 0.42, inner: 0.55, turn: Math.PI / 2, bloom: 1 };

    // ---- the drop: the sigil grows as it comes down from its height and is on the floor at LAND
    fx.shape(sigil, {
      name: 'sigil', dur: LAND, pos: (u) => [0, stampHeight * (1 - ease.in(u))], size: (u) => S * lerp(0.35, 1, ease.out(u)),
      color: 'primary', color2: inner, color3: 'accent', glow: 0.8, p: shape,
    });

    // ---- the stamp: bright for a moment, fading to a scuff the stone keeps, then gone. After landing, t is in seconds.
    const span = TOTAL - LAND;
    const bright = 0.2 * fadeTime;
    const sink = 0.7 * fadeTime;
    const gone = 0.2 * fadeTime;
    const level = (u: number): number => {
      const t = u * span;
      if (t < bright) return 1;
      if (t < bright + sink) return lerp(1, scuff, ease.out(clamp01((t - bright) / sink)));
      return scuff * (1 - clamp01((t - bright - sink) / gone));
    };
    fx.shape(sigil, {
      name: 'sigil', at: LAND, space: 'ground', size: S,
      color: 'primary', color2: inner, color3: 'accent', glow: 0.8, alpha: level, p: shape,
    });

    // ---- the pool of light under it, soft themes only, and the shock ring that leaves it at the stamp.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: LAND, dur: 0.9 * fadeTime, space: 'ground', size: S * 1.25, color: 'secondary', color2: 'primary', glow: 1,
        alpha: keys([0, 0.8], [0.25, 0.55], [1, 0]), p: { power: 1.6 },
      });
    }
    const shockLife = 0.35;
    if (flat) {
      fx.shape(solidRing, {
        name: 'shock', at: LAND, dur: shockLife, space: 'ground', size: S * 1.5, color: 'secondary', color2: 'primary', glow: 0,
        p: { radius: (u) => lerp(0.4, 0.9, ease.outCubic(u)), width: (u) => 0.07 * chunk * (1 - ease.in(u)) },
      });
    } else {
      fx.shape(ring, {
        name: 'shock', at: LAND, dur: shockLife, space: 'ground', size: S * 1.5, color: 'secondary', color2: hot, glow: 0.8,
        alpha: keys([0, 0.9], [1, 0]), p: { radius: (u) => lerp(0.4, 0.9, ease.outCubic(u)), width: (u) => 0.09 * (1 - 0.7 * u), bloom: 0.7 },
      });
    }

    // ---- the dust and the chips
    // The dust rolls outward from the rim, low, and settles: a ring of small puffs rather than a cloud over the sigil.
    fx.sprites({
      name: 'dust', sprite: 'puff', count: fx.p.dustCount * n, at: LAND, emit: 0.05, life: [0.4, 0.7],
      from: { shape: 'ring', r: 0.85 * radius }, speed: [0.5, 1.5], drag: 2.2, gravity: 0.3,
      size: [0.1, 0.19], sizeOver: keys([0, 0.5], [0.3, 1], [1, 0.3]), alphaOver: soft ? keys([0, 0], [0.12, 0.5], [1, 0]) : undefined,
      color: ['secondary', 'accent', 'primary'], glow: 0.2,
    });
    fx.sprites({
      name: 'flecks', sprite: 'mote', count: fx.p.flecks * n, at: LAND, emit: 0.05, life: [0.3, 0.6],
      from: { shape: 'ring', r: radius }, dir: Math.PI / 2, spread: 2.6, speed: [1, 2.8], gravity: 4, drag: 1,
      size: [0.04, 0.08], sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: ['primary', 'accent', 'core'], glow: 0.6,
    });

    fx.light({ name: 'light', at: LAND, dur: 0.9 * fadeTime, pos: [0, 0.2], color: 'primary', intensity: keys([0, 1.4], [1, 0]), radius: 2.5 * radius + 1 });
    fx.feel({ at: LAND, shake: 0.05 });
    fx.sound('whoosh', { volume: 0.4 });
    fx.sound('heavy', { at: LAND, volume: 0.5 });
  },
});
