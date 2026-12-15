import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

// Seconds the whole play takes. The flush climbs, holds and sinks back inside it.
const DURATION = 2.4;
// The cheek slopes up toward the ear, so the patch is tilted by this much, in radians.
const TILT = 0.32;

export default defineEffect({
  id: 'ambient.warmth',
  title: 'Cheek flush',
  category: 'ambient',
  use: 'A character is flustered, flattered or charmed. Play it on the cheek or face, once; the rosy tint climbs toward the ear, holds a moment and sinks back.',
  find: {
    en: ['blush', 'cheek flush', 'flushed cheeks', 'embarrassed', 'flustered', 'warm glow', 'compliment', 'charmed', 'shy', 'rosy cheeks'],
    zh: ['脸红', '害羞', '红晕', '腮红', '羞涩', '温暖', '被夸'],
  },
  events: ['ui.confirm', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 1.5,
  center: [0.3, 0.15],
  extentMax: 3.1,
  params: {
    reach: { default: 0.55, min: 0.15, max: 1.1, about: 'How far the tint climbs from the cheekbone toward the ear, in units.' },
    patch: { default: 1, min: 0.5, max: 1.6, about: 'Size of the flushed patch, as a share of the usual size.' },
    flushTime: { default: 0.7, min: 0.35, max: 1, about: 'Seconds the tint takes to climb to its peak; the longer, the shyer.' },
    hold: { default: 0.45, min: 0, max: 0.8, about: 'Seconds the tint holds at its peak before it sinks back; 0 sinks straight away.' },
    warmth: { default: 1, min: 0.45, max: 1.5, about: 'How strong the tint is at its peak.' },
    sheen: { default: 1, min: 0.4, max: 1.8, about: 'Length and breadth of the bright line that sweeps along the cheekbone.' },
    halo: { default: 1, min: 0.5, max: 1.8, about: 'How far the warm ring spreads when the compliment lands.' },
    motes: { default: 8, min: 0, max: 24, about: 'Warm specks that drift up off the cheek; 0 for none.' },
    drift: { default: 1, min: 0.4, max: 1.6, about: 'How high the specks float, as a share of the usual height.' },
  },
  variants: {
    shy: {
      about: 'A small, pale, quick blush that creeps up slowly and is gone almost at once.',
      colors: ['#ff9fb8', '#ffc2d1', '#fff0f4'], params: { patch: 0.65, reach: 0.3, flushTime: 1, hold: 0.1, warmth: 0.7, motes: 3 },
    },
    fever: {
      about: 'A deep, hot red flush that spreads wide and stays a long while, with no sheen or specks.',
      colors: ['#ff2a1f', '#b3000f', '#ff7a45', '#ffd9c2'], params: { patch: 1.45, reach: 0.9, hold: 0.8, warmth: 1.4, halo: 1.5 },
      parts: { sheen: { off: true }, motes: { off: true } },
    },
    smitten: {
      about: 'A pink glow with a ring of warmth and many bright specks drifting up like a crush.',
      colors: ['#ff4f9a', '#ff9ccb', '#ffe36e', '#fff2f8'], params: { motes: 22, drift: 1.5, halo: 1.6, sheen: 1.4, patch: 1.2 },
    },
    sunburn: {
      about: 'A golden-orange heat that lies close to the skin: wide, slow to fade, with no ring.',
      colors: ['#ff8a1f', '#ffb347', '#e8541c', '#fff0d0'], params: { patch: 1.3, flushTime: 0.95, hold: 0.8, reach: 0.35, warmth: 1.1, motes: 0 },
      parts: { halo: { off: true } },
    },
    quick: {
      about: 'A brisk flash of colour that climbs and drains in an instant.',
      speed: 1.6, params: { flushTime: 0.4, hold: 0, warmth: 1.2 },
    },
  },
  build(fx) {
    const flush = fx.p.flushTime;
    const hold = fx.p.hold;
    const D = DURATION;
    const n = fx.intensity;
    const P = fx.p.patch;
    const reach = fx.p.reach * Math.sqrt(P);
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const chunk = fx.look.chunk;
    // The tint over the whole play: 0 before, 1 at its peak, 0 after. It climbs fast and eases in, holds, and sinks
    // back slowly. Layers are the length of the play, so a layer's u maps straight onto it.
    const sinkAt = flush + hold;
    const env = (u: number): number => {
      const t = u * D;
      if (t < flush) return ease.out(clamp01(t / flush));
      if (t < sinkAt) return 1;
      return 1 - ease.smooth(clamp01((t - sinkAt) / Math.max(0.05, D - sinkAt)));
    };
    // The roles. Unrecoloured, a blush is a rosy red washed with pale core, and the warm light is gold; given colours of
    // its own (the whole play or the part), the patch takes primary and secondary, the hot spot accent and the sheen and
    // the ring core, so every colour of a game's combination shows.
    const own = (part: string, role: Role, plain: Role): Role => (fx.recoloured(part) ? role : plain);
    const rose = own('blush', 'primary', 'bad');
    const deep = own('blush', 'secondary', 'bad');
    const heat = own('heat', 'accent', 'bad');
    const ringPaint = own('halo', 'secondary', 'bad');
    const sparkPaint = own('motes', 'accent', 'gold');
    // Over a light background core turns deep ink, so there the sheen's highlight is the rose itself.
    const hot: Role = fx.look.backdrop === 'light' ? (fx.recoloured() ? 'accent' : 'bad') : 'core';
    const sheenPaint: readonly Role[] = fx.recoloured('sheen') ? [hot, 'accent', 'primary'] : [hot, hot, 'bad'];

    const ox = -0.1 * P;
    const oy = -0.04 * P;
    // Where the patch is centred, over the play.
    const at = (u: number): readonly [number, number] => {
      const e = env(u);
      return [ox + reach * e * Math.cos(TILT), oy + reach * e * Math.sin(TILT) * 1.1];
    };
    const size = (k: number, over: number) => (u: number): number => P * k * (over + (1 - over) * env(u));

    // The tint: a broad patch that spreads as it climbs.
    if (soft) {
      fx.shape(glow, {
        name: 'blush', dur: D, pos: at, size: [size(1.05, 0.55), size(0.7, 0.55)], rot: TILT, color: rose, color2: deep, glow: 1,
        alpha: (u) => Math.min(0.85, 0.62 * fx.p.warmth * env(u)), p: { power: 1.5 },
      });
    } else {
      fx.shape(disc, {
        name: 'blush', dur: D, pos: at, size: [size(0.92, 0.5), size(0.6, 0.5)], rot: TILT, color: rose, color2: deep, glow: 0.2,
        alpha: (u) => Math.min(1, 0.6 * fx.p.warmth * env(u)), p: { radius: 0.9, bloom: 0 },
      });
    }
    // The hot spot at the heart of the flush, which peaks a beat after the rest and leaves first.
    fx.shape(glow, {
      name: 'heat', at: 0.1, dur: D - 0.1, pos: at, size: [size(0.55, 0.3), size(0.4, 0.3)], rot: TILT, color: heat, color2: hot, glow: 1,
      alpha: (u) => Math.min(0.8, 0.5 * fx.p.warmth * env(u) * env(u)), p: { power: 1.3 },
    });

    // The ring of warmth that spreads out when the compliment lands.
    const ringSize = 0.9 * P * fx.p.halo;
    if (flat) {
      fx.shape(solidRing, {
        name: 'halo', dur: 0.8, pos: [ox, oy], size: ringSize, color: ringPaint, color2: hot, glow: 0,
        p: { radius: ramp(0.25, 0.9, ease.outCubic), width: keys([0, 0.05 * chunk], [1, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'halo', dur: 0.9, pos: [ox, oy], size: ringSize, color: ringPaint, color2: hot, glow: 0.8,
        alpha: keys([0, 0], [0.15, 0.4], [1, 0]), p: { radius: ramp(0.25, 0.92, ease.outCubic), width: ramp(0.12, 0.03, ease.out), bloom: 0.6 },
      });
    }

    // The bright line along the cheekbone: sweeps out toward the ear as the tint climbs, then draws in after it.
    const sh = fx.p.sheen;
    const lay = flush + hold + 0.45;
    fx.ribbon({
      name: 'sheen', at: 0.08, dur: lay,
      path: (s) => {
        const x = (-0.45 + 1.55 * s) * P * (0.7 + 0.3 * sh);
        const y = (0.02 + 0.28 * s - 0.2 * s * s) * P * (0.7 + 0.3 * sh);
        return [ox + x * 0.9, oy + y + 0.12 * P];
      },
      head: (u) => ease.outCubic(clamp01(u * lay / flush)),
      tail: (u) => ease.inOut(clamp01((u * lay - flush - hold * 0.6) / 0.5)),
      width: (u) => (0.05 + 0.07 * sh * Math.min(1, u * lay / flush)) * Math.min(1, 0.3 + u * 6) * chunk,
      color: sheenPaint, alpha: 0.9, glow: 0.7,
    });

    // Warm specks drift up off the cheek while it flushes.
    fx.sprites({
      name: 'motes', sprite: 'mote', at: 0.1, count: fx.p.motes * n, emit: flush + hold * 0.5, life: [0.9, 1.5],
      from: { shape: 'disc', r: 0.55 * P, at: [0.25 * reach, 0] }, dir: Math.PI / 2, spread: 0.7, speed: [0.25, 0.6], gravity: -0.5 * fx.p.drift, drag: 0.6,
      size: [0.04, 0.08], sizeOver: keys([0, 0], [0.15, 1], [0.7, 0.85], [1, 0]), alphaOver: keys([0, 0], [0.15, 1], [0.7, 0.9], [1, 0]),
      wobble: { amp: 0.06, freq: 1.3 }, color: sparkPaint, glow: 1,
    });

    fx.light({
      name: 'light', dur: D, pos: [0.3 * reach, 0.1], color: rose, radius: 2.2 * P,
      intensity: (u) => 0.55 * fx.p.warmth * env(u),
    });

    fx.sound('sparkle', { volume: 0.4, pitch: 0.9 });
  },
});
