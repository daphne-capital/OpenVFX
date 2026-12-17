import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Role, Vec2 } from '../../core/index.ts';
import { burst, disc, glow } from '../../shapes/basic.ts';

/** One pull and fold. 3 s is a whole number of frames at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 3;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
/** Share of the period the hands take to come back together and the taffy to bunch up into its coil. */
const RETURN = 0.3;

export default defineEffect({
  id: 'ambient.sweets',
  title: 'Golden taffy pull',
  category: 'ambient',
  kind: 'jolt',
  objects: ['hands'],
  use: 'A candy-shop or kitchen scene: two gloved hands stretch warm taffy until it thins to a glassy strand and fold it back. Place it at the middle of the pull and leave it running as scenery.',
  find: {
    en: ['taffy', 'candy pull', 'caramel', 'sweets', 'toffee', 'candy shop', 'sticky sugar', 'pulled candy', 'confectionery', 'dessert'],
    zh: ['拉糖', '麦芽糖', '太妃糖', '糖果', '糖果店', '焦糖', '甜点', '拉丝'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.7,
  extentMax: 4.2,
  params: {
    pullLength: { default: 4.2, min: 2.4, max: 6, about: 'How far apart the hands end up at the full pull, in units: 2.4 a short tug, 6 a long, thin ribbon.' },
    folds: { default: 2, min: 1, max: 4, about: 'Times the strand doubles back on itself in the bunched-up coil between pulls: 1 a single loop, 4 a tight skein. Rounded to a whole number.' },
    sheen: { default: 1, min: 0, max: 2, about: 'How strongly the thin strand catches the light: a travelling highlight and twinkling glints. 0 for none.' },
    thickness: { default: 0.55, min: 0.3, max: 0.85, about: 'Width of the warm taffy before it is pulled, in units.' },
    thread: { default: 0.13, min: 0.06, max: 0.24, about: 'Width the strand thins to at the full pull, in units: 0.06 a hair, 0.24 a cord.' },
    sag: { default: 0.5, min: 0, max: 1, about: 'How far the strand hangs below the hands while it is soft: 0 holds it dead straight, 1 a heavy droop.' },
    hold: { default: 0.15, min: 0.05, max: 0.3, about: 'Share of the period the hands hold the full pull before they come back: 0.05 snaps straight back, 0.3 a long stretch.' },
    crumbs: { default: 8, min: 0, max: 24, about: 'Sugar crystals shaken loose and falling from the strand on each pull. 0 for none.' },
    gloves: { default: 1, min: 0.6, max: 1.5, about: 'Size of the two gloved hands, as a share of the usual size.' },
  },
  variants: {
    mint: {
      about: 'Cool mint taffy: a green strand folded into a tight skein, shedding a flurry of crystals.',
      colors: ['#5ef2b0', '#1fb987', '#e9fff6'], params: { folds: 4, crumbs: 20, thickness: 0.4 },
    },
    chewy: {
      about: 'Thick, slow caramel chew: a fat strand that barely thins, with a heavy droop and no sparkle.',
      speed: 0.7, params: { thickness: 0.85, thread: 0.24, pullLength: 3, sag: 1, sheen: 0 },
    },
    glass: {
      about: 'Spun-sugar glass: a long hair-thin strand that glitters from end to end.',
      colors: ['#ffd89a', '#ff9f5c', '#fffbe8'], params: { pullLength: 5.8, thread: 0.06, sheen: 2, sag: 0.1, crumbs: 0 },
    },
    berry: {
      about: 'Bubblegum-pink taffy: small gloves, a short quick tug and a scatter of pink sugar.',
      colors: ['#ff5fa8', '#d6246e', '#ffd3e8'], speed: 1.3, params: { gloves: 0.7, pullLength: 3, hold: 0.05, crumbs: 18 },
      parts: { sheen: { off: true } },
    },
    moltenGlass: {
      about: 'Incandescent molten glass drawn slowly from a glowing orange gather into a thin white-hot filament.',
      colors: ['#ff6a14', '#b81a00', '#ff9e3d', '#fff0a6'], speed: 0.7, glow: 1.5,
      params: { folds: 1, pullLength: 5, thickness: 0.72, thread: 0.08, sag: 0.35, hold: 0.28, sheen: 1.8, crumbs: 0, gloves: 0.6 },
      parts: { hands: { colors: ['#4a1c10', '#e03c00', '#ffd866'] }, glints: { off: true } },
    },
    coolingGlass: {
      about: 'Molten glass stretches into a fine strand that darkens as the last bright streak of heat passes along it.',
      colors: ['#ff5718', '#457a91', '#ffba59', '#fff2bd'], speed: 0.65, glow: 1.25,
      params: { folds: 1, pullLength: 4.8, thickness: 0.8, thread: 0.08, sag: 0.7, hold: 0.3, sheen: 2, crumbs: 0 },
      parts: { hands: { off: true }, glints: { off: true }, glow: { off: true } },
    },
  },
  source: 'sweets/golden-taffy-pull',
  build(fx) {
    const { thickness, thread, sag, hold, gloves } = fx.p;
    const D = fx.p.pullLength;
    const folds = Math.round(fx.p.folds);
    const sheen = fx.p.sheen;
    const crumbs = fx.p.crumbs * fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;

    // ---- the cycle: a coil, pulled out to a thin strand, held, then drawn back into the coil.
    const pullEnd = 0.7 - hold;
    const backAt = 1 - RETURN;
    /** How far the hands have pulled apart, 0 (together, in a coil) to 1 (full pull). */
    const stretch = (u: number): number => {
      if (u < pullEnd) return ease.inOut(clamp01(u / pullEnd));
      if (u < backAt) return 1;
      return 1 - ease.inOut(clamp01((u - backAt) / RETURN));
    };
    /** How coiled the strand is: 1 in the lump, unwinding as the hands part, winding up again on the way back. */
    const coil = (u: number): number => {
      if (u < pullEnd * 0.8) return 1 - ease.inOut(clamp01(u / (pullEnd * 0.8)));
      if (u < backAt) return 0;
      return ease.inOut(clamp01((u - backAt) / RETURN));
    };
    const span = (u: number): number => L0 + (D - L0) * stretch(u);
    /** Strand width at moment u: thick warm taffy thinning as it is pulled. */
    const floor = flat ? Math.max(thread, 0.1 * chunk) : thread;
    const girth = (u: number): number => thickness + (floor - thickness) * ease.out(stretch(u));
    const hands = (u: number): readonly [Vec2, Vec2] => {
      const half = span(u) / 2;
      // The hands lift a little as they pull, and bob once per period so the loop closes.
      const lift = 0.12 * Math.sin(Math.PI * stretch(u)) + 0.04 * Math.sin(2 * Math.PI * u);
      return [[-half, lift], [half, lift]];
    };

    // A point on the strand: s from the left hand (0) to the right (1) at moment u. Straight when pulled, a
    // trochoid of loops when coiled, hanging a little between the hands when soft, with a faint ripple when thin.
    const loops = folds + 1;
    // The coil is as long as its loops need, and never more than 60% of the full pull.
    const L0 = Math.min(0.6 * D, 0.8 + 0.25 * loops * (0.5 + thickness));
    const omega = 2 * Math.PI * loops;
    const amp = 0.3 + 0.8 * thickness;
    const point = (s: number, u: number): Vec2 => {
      const [a, b] = hands(u);
      const k = coil(u);
      const x = s - (k * 1.7 * Math.sin(omega * s)) / omega;
      const hang = -sag * 0.55 * (1 - stretch(u)) * (1 - k) * Math.sin(Math.PI * s);
      const loop = k * amp * (0.5 * (Math.cos(omega * s) - 1) + 0.5 * Math.sin(Math.PI * s));
      const ripple = 0.1 * stretch(u) * Math.sin(Math.PI * s) * Math.sin(2 * Math.PI * (2.5 * s - 2 * u));
      const sagBack = -0.08 * sag * stretch(u) * Math.sin(Math.PI * s);
      return [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * s + hang + loop + ripple + sagBack];
    };

    // Colours, each with its own job. Unrecoloured, taffy is golden whatever the theme: 'gold' keeps its meaning in every
    // theme. Given colours of its own (the whole play or the part) the strand takes the main colour and its deeper shade,
    // the gloves take the contrast colour and the highlights the hot core, so every colour of a list shows.
    const goldOr = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'gold');
    const strandPaint: readonly Role[] = fx.recoloured('strand') ? ['secondary', 'primary', 'primary', 'secondary'] : ['gold', 'gold', 'gold', 'gold'];
    const hot: Role = 'core';

    // A soft pool of warm light behind the strand, stronger as it thins and catches the light. Flat themes have no
    // soft light, so they draw none.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', size: [D * 0.55 + 0.3, 1.1], color: goldOr('glow', 'secondary'), color2: hot, glow: 1,
        alpha: (u) => 0.1 + 0.16 * stretch(u), p: { power: 1.7 },
        close: { alpha: keys([0, 1], [1, 0]) },
      });
    }
    fx.light({ name: 'glow', pos: [0, 0], color: 'gold', intensity: (u) => 0.4 + 0.5 * stretch(u), radius: D * 0.6 + 1 });

    // The taffy: one band from hand to hand. It is thick and coiled at first, pulled straight and thin, and winds up
    // again as the hands return. It is thicker toward the hands and thinnest in the middle.
    fx.ribbon({
      name: 'strand', path: point, head: 1, tail: 0, width: girth, taper: (s) => 0.8 + 0.2 * Math.abs(2 * s - 1) ** 1.5,
      color: strandPaint, alpha: 1, glow: 0.6, segments: 90, close: { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.4, 1], [0.5, 0]) },
    });

    // The sheen: a bright band that slides along the strand as it goes thin, and a few glints that twinkle on it.
    if (sheen > 0) {
      const lead = (u: number): number => clamp01((u - 0.18) / (pullEnd + hold * 0.5 - 0.18)) * 1.3;
      fx.ribbon({
        name: 'sheen', path: (s, u) => {
          const p = point(s, u);
          return [p[0], p[1] + 0.22 * girth(u)];
        },
        head: (u) => clamp01(lead(u)), tail: (u) => clamp01(lead(u) - 0.28),
        width: (u) => Math.min(0.6, sheen * 0.34) * girth(u) * stretch(u) ** 1.5,
        taper: (s) => Math.sin(Math.PI * s) ** 0.5,
        color: [hot, 'core'], alpha: 1, glow: 1, segments: 40, close: { size: keys([0, 1], [0.45, 0]), alpha: keys([0, 1], [0.4, 1], [0.5, 0]) },
      });
      const count = Math.max(1, Math.round(sheen * 3));
      for (let i = 0; i < count; i++) {
        const where = 0.14 + 0.72 * ((i * 0.618 + 0.17) % 1);
        const when = 0.26 + (0.6 * (i + 0.5)) / count;
        const size = (0.2 + 0.1 * sheen) * (0.8 + 0.4 * ((i * 0.37) % 1));
        fx.shape(burst, {
          name: 'glints', size: (u) => size * Math.max(0, 1 - ((u - when) / 0.07) ** 2),
          pos: (u) => point(where, u), rot: (u) => u * 2, color: 'core', color2: hot, glow: 1,
          p: { spikes: 4, sharp: 2.4, inner: 0.08, jitter: 0, radius: 1 },
          close: { size: keys([0, 1], [0.3, 0]) },
        });
      }
    }

    // The two gloved hands: a fist and a cuff each, riding the ends of the strand.
    const sides = [-1, 1].map((dir, i) => ({
      fist: (u: number): Vec2 => hands(u)[i] ?? [0, 0],
      cuff: (u: number): Vec2 => {
        const h = hands(u)[i] ?? [0, 0];
        return [h[0] + dir * 0.4 * gloves, h[1] - 0.04];
      },
    }));
    for (const side of sides) {
      fx.shape(disc, {
        name: 'hands', size: 0.41 * gloves * (1 + 0.05 * chunk), pos: side.cuff, color: 'secondary', color2: 'accent', glow: 0.3,
        p: { radius: 0.62 }, close: { size: keys([0, 1], [0.45, 0]) },
      });
      fx.shape(disc, {
        name: 'hands', size: 0.6 * gloves, pos: side.fist, color: 'accent', color2: 'core', glow: 0.4,
        p: { radius: 0.62 }, close: { size: keys([0, 1], [0.45, 0]) },
      });
    }

    // Sugar crystals shaken loose as the strand goes thin: they fall (the game's gravity and wind reach them).
    if (crumbs > 0) {
      fx.sprites({
        name: 'crumbs', sprite: 'mote', at: PERIOD * 0.4, dur: PERIOD, count: crumbs, emit: PERIOD * 0.3, life: [0.6, 1.0],
        from: { shape: 'box', w: D * 0.7, h: 0.1, at: [0, -0.1] }, dir: -Math.PI / 2, spread: 0.6, speed: [0.1, 0.5], gravity: 3.2, drag: 0.4,
        size: [0.05, 0.1], sizeOver: fade(0.1, 0.4), alphaOver: flat ? undefined : fade(0.1, 0.4), color: ['core', 'primary', 'secondary'], glow: 1,
        close: { size: keys([0, 1], [0.35, 0]) },
      });
    }

    fx.sound('sweep', { at: 0.1, volume: 0.5, pitch: 0.8 });
    if (sheen > 0) fx.sound('sparkle', { at: 0.5 * PERIOD, volume: 0.35 * Math.min(1, sheen) });
  },
});
