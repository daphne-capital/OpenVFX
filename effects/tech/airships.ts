import { clamp01, defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

/** Seconds the whole effect lasts: the burn, then the longest dimming (fadeTime 1.5). */
const TOTAL = 1.9;
/** Seconds the jet takes to leap up from the burner. */
const IGNITE = 0.14;
/** Seconds into the burn that the valve starts to close, and the seconds the jet then takes to die. */
const VALVE = 0.7;
const PINCH = 0.2;
/** The ring and the glow are drawn in a quad this much bigger than the ring, so their soft edges are never cut off flat. */
const ROOM = 1.25;

export default defineEffect({
  id: 'tech.airships',
  title: 'Burner jet',
  category: 'tech',
  kind: 'flame',
  objects: [],
  use: 'A hot-air balloon or airship burner fires: place it at the burner and a jet leaps up into the envelope, whose fabric flushes with heat above the mouth, then dims.',
  find: {
    en: ['burner', 'hot air balloon', 'blimp', 'airship', 'propane jet', 'gas burner', 'flame jet', 'envelope glow', 'balloon heater'],
    zh: ['热气球', '燃烧器', '飞艇', '喷火', '火焰喷射', '气球加热'],
  },
  events: ['spawn', 'jump'],
  timing: 'once',
  duration: TOTAL,
  extent: 2.3,
  center: [0, 1.2],
  extentMax: 5.4,
  params: {
    jetLength: { default: 1.5, min: 0.8, max: 2.4, about: 'How far up the burner\'s jet reaches, in units; the envelope\'s mouth sits at a share of it.' },
    jetWidth: { default: 0.35, min: 0.15, max: 0.7, about: 'Thickness of the jet at its base, in units.' },
    glowSpread: { default: 1.2, min: 0.6, max: 1.9, about: 'How wide the flush on the fabric spreads at its widest, in units.' },
    fadeTime: { default: 1, min: 0.5, max: 1.5, about: 'How long the fabric takes to dim after the valve closes: 0.5 is a quick cooling, 1.5 a long afterglow.' },
    heat: { default: 1, min: 0.4, max: 1.6, about: 'How strongly the fabric flushes and glows: 0.4 a faint warmth, 1.6 a white-hot patch.' },
    flutter: { default: 0.12, min: 0, max: 0.4, about: 'How much the jet wavers sideways as it burns; 0 holds it dead straight.' },
    mouth: { default: 0.9, min: 0.6, max: 1.1, about: 'Where the envelope\'s open mouth sits, as a share of the jet\'s length: 0.6 swallows the jet, 1.1 leaves a gap above its tip.' },
    embers: { default: 8, min: 0, max: 24, about: 'Glowing specks lifted up into the envelope by the hot air; 0 for none.' },
  },
  variants: {
    propane: {
      about: 'A classic blue propane jet with an orange-flushed fabric, the same in every art style.',
      colors: ['#3fa8ff', '#ff8a2a', '#ffcf8a', '#eaf6ff'],
    },
    roar: {
      about: 'A full blast: a long, thick, restless jet and a broad, white-hot flush that lingers.',
      params: { jetLength: 2.2, jetWidth: 0.55, glowSpread: 1.7, heat: 1.4, flutter: 0.3, embers: 18, fadeTime: 1.3 }, scale: 1.1,
    },
    pilot: {
      about: 'A pilot light: a tiny steady flame and a faint, quick warmth in the fabric.',
      params: { jetLength: 0.9, jetWidth: 0.18, glowSpread: 0.8, heat: 0.6, flutter: 0.04, embers: 2, fadeTime: 0.6 },
    },
    cold: {
      about: 'A frost burner: pale ice-blue light with no flying embers and a steady jet.',
      colors: ['#7fe7ff', '#2f6bff', '#e8fbff'], params: { flutter: 0.03 }, parts: { embers: { off: true } },
    },
    dusk: {
      about: 'Only the jet and its light: no fabric ring, for a burner seen from below at dusk.',
      parts: { flush: { off: true }, mouth: { off: true } }, params: { embers: 14, jetLength: 2.2 },
    },
    engineThroat: {
      about: 'A glowing orange engine throat cutting off and cooling to black: a brief straight orange exhaust shuts down while the hot nozzle ring and bell glow fade into darkness.',
      colors: ['#ff4500', '#d93d00', '#ff8811', '#ffc44d'], glow: 1.4,
      parts: { embers: { off: true } },
      params: { jetLength: 0.95, jetWidth: 0.5, glowSpread: 1.05, fadeTime: 0.95, heat: 1.55, flutter: 0, mouth: 0.85 },
    },
  },
  source: 'airships/blue-throat',
  build(fx) {
    const { jetLength, jetWidth, glowSpread, fadeTime, heat, flutter, mouth } = fx.p;
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const hot: Role = 'core';
    // The jet is blue and the fabric orange in every art style: the theme's blue is its main colour in soft light and its
    // accent in flat styles, and its orange is the gold in soft light and the secondary in flat styles.
    const jet: Role = flat ? 'accent' : 'primary';
    const fabric: Role = flat ? 'secondary' : 'gold';
    const mouthY = jetLength * mouth;
    const W = glowSpread;
    const squash = 0.4;
    const t = (u: number, dur: number): number => u * dur;

    // ---- the jet: it leaps up from the burner, wavers while the valve is open, then pinches off from the bottom
    const BURN = VALVE + PINCH;
    const sway = (s: number, u: number): number => flutter * s * s * (Math.sin(s * 7 - u * 38) + 0.5 * Math.sin(s * 13 - u * 61));
    const reach = (u: number): number => ease.outCubic(clamp01(t(u, BURN + 0.1) / IGNITE));
    const pinch = (u: number): number => ease.in(clamp01((t(u, BURN + 0.1) - VALVE) / PINCH));
    const pathAt = (s: number, u: number): [number, number] => [sway(s, u), jetLength * s * reach(u)];
    const pix2 = pix ? 0.12 / Math.max(jetWidth, 0.1) : 0;
    const body = jetWidth * 1.6;
    const slim = jetWidth * 0.5;
    const flick = (u: number): number => 1 + 0.12 * Math.sin(u * 120) + 0.08 * Math.sin(u * 77);
    const jetPaint: Role | readonly Role[] = soft ? [jet, jet, jet] : [jet, jet, hot];
    for (const [width, paint] of [[body, jetPaint], [slim, [hot, hot, jet] as readonly Role[]]] as const) {
      fx.ribbon({
        name: 'jet', at: 0, dur: BURN + 0.1, path: pathAt, head: reach, tail: pinch,
        width: (u) => Math.max(width, pix2) * flick(u) * (u * (BURN + 0.1) < VALVE ? 1 : 1 - 0.3 * pinch(u)) * clamp01(t(u, BURN + 0.1) / 0.05),
        taper: (s) => Math.max(0, 0.2 + 0.8 * Math.sin(Math.PI * Math.min(1, s * 0.5 + 0.5) ** 1.3)) * (1 - 0.8 * s ** 2),
        color: paint, alpha: (u) => (t(u, BURN + 0.1) < BURN + 0.05 ? 1 : 0), glow: soft ? 0.9 : 0, segments: 20,
      });
    }

    // ---- the mouth: the open throat of the envelope, a faint ellipse that the heat passes through
    const mouthR = 0.15 + 0.3 * W;
    const mouthLife = VALVE + 0.2 + 0.5 * fadeTime;
    const mouthLive = (u: number): number => (t(u, mouthLife) < IGNITE ? 0 : 1 - ease.in(clamp01((t(u, mouthLife) - VALVE) / (0.2 + 0.5 * fadeTime))));
    if (flat) {
      fx.shape(solidRing, {
        name: 'mouth', dur: mouthLife, pos: [0, mouthY], size: [mouthR * 1.3, mouthR * 1.3 * squash], color: 'accent', color2: 'secondary', glow: 0,
        p: { radius: 0.8, width: (u) => 0.1 * chunk * mouthLive(u) },
      });
    } else {
      fx.shape(ring, {
        name: 'mouth', dur: mouthLife, pos: [0, mouthY], size: [mouthR * 1.3, mouthR * 1.3 * squash], color: 'accent', color2: hot, glow: 0.6,
        alpha: (u) => 0.7 * mouthLive(u), p: { radius: 0.8, width: 0.1, bloom: 0.6 },
      });
    }

    // ---- the flush: a ring widening across the fabric above the mouth, a pool of heat in the cloth, and the dimming.
    const FLUSH = 0.22;
    const dim = 0.2 + 0.7 * fadeTime;
    const flushLife = VALVE + dim;
    const grow = (u: number): number => ease.outCubic(clamp01((t(u, flushLife) - FLUSH) / 0.55));
    const fade = (u: number): number => 1 - ease.in(clamp01((t(u, flushLife) - VALVE) / dim));
    const flushOn = (u: number): number => (t(u, flushLife) < FLUSH ? 0 : heat * fade(u));
    const rW = W * ROOM;
    fx.shape(flat ? solidRing : ring, {
      name: 'flush', at: FLUSH, dur: flushLife, pos: [0, mouthY + 0.05], size: [rW, rW * squash], color: fabric, color2: flat ? 'primary' : fabric, color3: 'accent', glow: 0.8,
      alpha: (u) => (flat ? (flushOn(u) > 0.01 ? 1 : 0) : Math.min(1, flushOn(u))),
      p: flat
        ? { radius: (u) => lerp(0.25, 0.85, grow(u)) / ROOM, width: (u) => 0.16 * chunk * Math.min(1, heat) * fade(u) / ROOM * flushOn(u) / Math.max(heat, 1e-6) }
        : { radius: (u) => lerp(0.25, 0.85, grow(u)) / ROOM, width: (u) => lerp(0.2, 0.07, grow(u)) / ROOM, bloom: 0.9 },
    });
    if (soft) {
      // A wider, fainter wash of the theme's third colour round the pool, so the fabric glows in more than two tones.
      fx.shape(glow, {
        name: 'flush', at: FLUSH, dur: flushLife, pos: (u) => [0, mouthY + 0.5 * W * grow(u)], size: [(u) => W * (0.9 + 0.6 * grow(u)), (u) => W * (0.7 + 0.6 * grow(u))],
        color: 'accent', color2: 'secondary', glow: 1, alpha: (u) => Math.min(1, 0.4 * flushOn(u)), p: { power: 1.3 },
      });
      fx.shape(glow, {
        name: 'flush', at: FLUSH, dur: flushLife, pos: (u) => [0, mouthY + 0.35 * W * grow(u)], size: [(u) => W * (0.5 + 0.55 * grow(u)), (u) => W * (0.45 + 0.55 * grow(u))],
        color: 'secondary', color2: fabric, glow: 1, alpha: (u) => Math.min(1, 0.7 * flushOn(u)), p: { power: 1.5 },
      });
    } else {
      // Flat themes have no soft heat in the cloth: a flat patch of colour above the mouth that shrinks away as it cools.
      fx.shape(disc, {
        name: 'flush', at: FLUSH, dur: flushLife, pos: (u) => [0, mouthY + 0.3 * W * grow(u)], size: [(u) => W * 0.85 * grow(u) * fade(u) ** 0.5, (u) => W * 0.4 * grow(u) * fade(u) ** 0.5],
        color: fabric, color2: 'primary', glow: 0, alpha: 1, p: { radius: 0.85, hole: -1 },
      });
    }

    // ---- embers lifted into the envelope, and the light
    fx.sprites({
      name: 'embers', sprite: 'spark', count: fx.p.embers * n, at: 0.2, emit: 0.4, life: [0.5, 1],
      from: { shape: 'disc', r: mouthR, at: [0, mouthY] }, dir: Math.PI / 2, spread: 0.7, speed: [0.5, 1.6], gravity: -0.5, drag: 0.6,
      size: [0.04, 0.08], aspect: [1, 2], sizeOver: keys([0, 0.4], [0.2, 1], [1, 0]), color: ['accent', 'secondary', 'core'], glow: 1,
    });
    fx.light({ name: 'light', dur: flushLife, pos: [0, mouthY], color: 'secondary', intensity: (u) => Math.max(0, 1.2 * heat * (t(u, flushLife) < FLUSH ? t(u, flushLife) / FLUSH : fade(u))), radius: 2.2 * W + 1.5 });
    fx.sound('whoosh', { volume: 0.5 });
    fx.sound('rise', { at: 0.15, volume: 0.35 });
  },
});
