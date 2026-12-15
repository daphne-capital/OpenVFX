import type { Role } from '../../core/index.ts';
import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import { grindStone, wetSheen } from '../../shapes/ambient-grindstone.ts';

/**
 * One period. 3 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly,
 * and every particle life divides it.
 */
const PERIOD = 3;
// Seconds the paste takes to gather and the shine to rise and fade, before the held state begins.
const GATHER = 2.4;
const RELEASE = 0.6;
const UP = Math.PI / 2;
// The stone's own radius inside its quad; the quad is sized so the stone lands on `size` units.
const SLAB = 0.87;
const QUAD = 1 / SLAB;

export default defineEffect({
  id: 'ambient.myanmar-laos',
  title: 'Grinding stone circles',
  category: 'ambient',
  use: 'A craft or market scene where something is being ground by hand: a slab of stone, a wooden stick circling on it and pale paste gathering in its trough. Play it on the stone and stop it when the work is done.',
  find: {
    en: ['grinding stone', 'paste', 'grinding', 'mortar', 'stone slab', 'thanaka', 'wet stone', 'craft work', 'hand grinding', 'cosmetic paste', 'pestle'],
    zh: ['研磨石', '磨石', '研磨', '糊', '石板', '手工研磨', '木棍', '膏'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 1.5,
  center: [0, 0.35],
  extentMax: 2.7,
  source: 'myanmar-laos/grinding-stone-circles',
  params: {
    circles: { default: 2, min: 1, max: 4, about: 'Slow circles the wooden stick makes in each 3 second period. Rounded to a whole number so the loop has no jump.' },
    size: { default: 1, min: 0.6, max: 1.6, about: 'Radius of the stone in units; 1 suits a stone a character one unit wide could carry.' },
    thickness: { default: 0.75, min: 0.3, max: 1, about: 'How thick the paste lies in the trough and on the stone, from a thin film to a full trough.' },
    wetness: { default: 0.6, min: 0, max: 1, about: 'How much water shines on the stone while it is damp; 0 for none, a dry matte stone.' },
    scrape: { default: 12, min: 3, max: 30, about: 'Paste crumbs scraped loose and drawn toward the trough each second.' },
    stick: { default: 1.3, min: 0.7, max: 1.9, about: 'Length of the wooden stick, in units.' },
    trough: { default: 0.2, min: 0.12, max: 0.3, about: 'Width of the shallow trough round the stone, as a share of its radius.' },
    lumps: { default: 0.5, min: 0, max: 1, about: 'How uneven the paste is at its edge; 0 for a smooth band.' },
    drops: { default: 3, min: 1, max: 10, about: 'Water drops flicked up by the stick each second.' },
  },
  variants: {
    thanaka: {
      about: 'A fresh pale cream paste on a dry stone: thick, matte and with barely any drops.',
      colors: ['#f4e2b4', '#9a8b6e', '#b8895a', '#fffaf0'], params: { thickness: 1, wetness: 0.1, drops: 1, lumps: 0.8 },
    },
    jade: {
      about: 'Grinding a green jade slurry: a wet, glossy stone with plenty of drops.',
      colors: ['#8fe6b0', '#2f6b52', '#c8f56a', '#eafff3'], params: { wetness: 1, drops: 8, thickness: 0.55 },
    },
    cinnabar: {
      about: 'A red pigment being ground quickly on a smaller stone, with a short stick.',
      colors: ['#e0503a', '#6b2a24', '#f5b84b', '#ffe9d0'], params: { circles: 4, size: 0.7, stick: 0.9, scrape: 24 },
    },
    slow: {
      about: 'Patient work: one lazy circle per period on a broad stone, all in a slower hand.',
      speed: 0.6, params: { circles: 1, size: 1.3, trough: 0.28 }, parts: { droplets: { density: 0.4 } },
    },
  },
  build(fx) {
    const S = fx.p.size;
    const n = fx.intensity;
    const light = fx.look.backdrop === 'light';
    // The paste is the hot, near-white colour over a dark scene (cream), and the main colour over a light one, where core turns deep.
    const hot: Role = light ? 'primary' : 'core';
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const chunk = fx.look.chunk;
    const circles = Math.max(1, Math.round(fx.p.circles));
    // The stick's tip travels this far from the middle of the stone, a whole number of times round each period.
    const rc = 0.3 * S;
    const turn = TAU * circles;
    const thick = fx.p.thickness;
    const wet = fx.p.wetness;
    // The stone grows on the same quad in every state, so its pieces line up wherever it is drawn.
    const quad = QUAD * S;
    const stone = (paste: (u: number) => number): Record<string, (u: number) => number> => ({
      radius: () => SLAB, trough: () => 0.68, groove: () => fx.p.trough, paste, lump: () => fx.p.lumps, wear: () => 0.42, grain: () => 1, pale: () => (light ? 1 : 0),
    });
    // The paste gathers slowly, a thin smear at first, then settles into a thick, matte slurry.
    const gather = (u: number): number => thick * (0.06 + 0.94 * ease.inOut(u));
    const held = (): number => thick;

    // ---- the opening: the paste gathers and the water shines, then dries a little

    fx.shape(grindStone, {
      name: 'stone', loop: false, dur: GATHER, size: (u) => quad * (0.88 + 0.12 * ease.out(Math.min(1, u * 4))),
      color: hot, color2: 'secondary', color3: 'accent', glow: 0, alpha: (u) => (u < 1 ? 1 : 0), p: stone(gather),
    });
    // The shine rises as water seeps up, is brightest while the paste is still thin, then fades to the matte slurry.
    if (wet > 0) {
      fx.shape(wetSheen, {
        name: 'sheen', loop: false, dur: GATHER, size: quad, color: 'core', color2: 'primary', glow: 0.8,
        alpha: keys([0, 0], [0.12, 0.2 * wet + 0.1], [0.4, 0.45 + 0.5 * wet], [0.8, 0.25 * wet], [1, 0.15 * wet]),
        p: { radius: 0.5, span: 1, width: 0.1, angle: (u) => 2.2 - 1.4 * ease.out(u) },
      });
    }

    // ---- the held state: the paste sits in its trough while the stick goes round

    fx.shape(grindStone, {
      name: 'stone', at: GATHER, size: quad, color: hot, color2: 'secondary', color3: 'accent', glow: 0, p: stone(held),
      close: { size: keys([0, 1], [0.55, 0.9], [1, 0]) },
    });
    // A faint glint turns slowly over the damp stone, once each period.
    if (wet > 0) {
      fx.shape(wetSheen, {
        name: 'sheen', at: GATHER, size: quad, color: 'core', color2: 'primary', glow: 0.8, alpha: 0.15 + 0.3 * wet,
        p: { radius: 0.5, span: 0.7, width: 0.07, angle: (u) => 0.8 + TAU * u },
        close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.5, 0]) },
      });
    }

    // Crumbs of paste scraped off the middle and drawn out to the trough, turning with the stick.
    const swirl = turn / PERIOD;
    fx.sprites({
      name: 'paste', sprite: 'mote', rate: fx.p.scrape * n, life: [0.6, 1],
      from: { shape: 'disc', r: 0.42 * S }, speed: [0.7 * S, 1.1 * S], drag: 1.6, orbit: [0.6 * swirl, swirl],
      size: [0.045, 0.085], sizeOver: keys([0, 0.6], [0.2, 1], [0.7, 0.9], [1, 0]), alphaOver: pix ? undefined : fade(0.1, 0.3),
      color: [hot, hot, 'primary'], glow: 0.2, close: { size: keys([0, 1], [0.35, 0]) },
    });

    // The wooden stick, its stained tip on the stone, going round in slow circles. A ribbon rides the circle, so
    // the game's wind does not push it off the stone.
    const lean = (a: number): [number, number] => [Math.cos(a), Math.sin(a)];
    fx.ribbon({
      name: 'stick', segments: 10, head: 1, tail: 0, width: 0.2 * Math.sqrt(chunk), taper: (s) => 0.75 + 0.25 * s,
      path: (s, u) => {
        const a = turn * u;
        const d = lean(UP - 0.45 + 0.12 * Math.sin(a));
        return [rc * Math.cos(a) + s * fx.p.stick * d[0], rc * Math.sin(a) + s * fx.p.stick * d[1]];
      },
      color: ['primary', 'accent', 'accent'], glow: 0.1,
      close: { size: keys([0, 1], [0.5, 0]), alpha: keys([0, 1], [0.6, 0]) },
    });

    // Water flicked up by the stick, falling back onto the wet stone. Gravity is real, so a game's gravity reaches it.
    fx.sprites({
      name: 'droplets', sprite: 'drop', rate: fx.p.drops * wet * 2 * n + fx.p.drops * 0.2, life: [0.5, 1],
      from: { shape: 'disc', r: 0.5 * S, at: [0, 0.1 * S] }, dir: UP, spread: 1.1, speed: [1.2, 2.2], gravity: 4.5, drag: 0.3,
      size: [0.05, 0.09], sizeOver: keys([0, 0.7], [0.15, 1], [0.8, 0.9], [1, 0]), alphaOver: pix ? undefined : fade(0.05, 0.3),
      color: ['core', 'primary'], glow: 0.5, close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.light({ name: 'light', at: 0.1, pos: [0, 0.3], color: 'primary', intensity: (u) => 0.4 + 0.1 * Math.sin(turn * u), radius: 2.4 * S + 0.6 });

    // ---- the ending: the stick is lifted and a last few drops fall

    fx.sprites({
      name: 'droplets', when: 'stop', sprite: 'drop', count: 6 * n, emit: 0.1, life: [0.25, 0.4],
      from: { shape: 'disc', r: 0.4 * S }, dir: UP, spread: 0.9, speed: [1.2, 2], gravity: 5, drag: 0.4,
      size: [0.05, 0.08], sizeOver: keys([0, 1], [0.7, 0.9], [1, 0]), color: ['core', 'primary'], glow: 0.5,
    });

    fx.sound('sweep', { volume: 0.35 });
    fx.sound('pop', { when: 'stop', volume: 0.3 });
  },
});
