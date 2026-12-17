import { bump, defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { cosmicPillar } from '../../shapes/cosmic-pillar.ts';

// Three seconds: a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. The
// longest particle life (1.5 s) divides it.
const PERIOD = 3;
// Seconds the pillar takes to rise into view; the standing pillar and its sheets start there.
const OPEN = 0.5;
// Seconds the ending takes after stop().
const RELEASE = 0.9;
// Half-size of the pillar's quad at the default height and girth, in units. The column fills 0.42 of the width.
const QW = 1.5;
const QH = 2.1;
// The column's bottom edge inside its quad (see the shape): the rise keeps it fixed on the ground.
const BASE = 0.92;

export default defineEffect({
  id: 'cosmic.nebulae',
  title: 'Nebulae and star birth',
  category: 'cosmic',
  kind: 'vapour',
  objects: [],
  use: 'A pillar of cold gas worn away by a nearby star: place it where a space scene needs a living gas column, a star nursery or an eroding cloud. It holds until stopped, then the pillar is eaten away.',
  find: {
    en: ['nebula', 'gas pillar', 'ionised skin', 'photoevaporation', 'star birth', 'star nursery', 'pillar of creation', 'peeling gas', 'space cloud', 'eroding cloud'],
    zh: ['星云', '气体柱', '电离层', '恒星诞生', '星际云', '剥落', '太空气体'],
  },
  events: ['objective', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 3.1,
  center: [-0.5, 0.2],
  // The tallest, widest pillar with the widest halo, its sheets thrown farthest and largest.
  extentMax: 5.3,
  params: {
    skinDepth: { default: 0.3, min: 0.12, max: 0.6, about: 'How deep the bright ionised skin goes into the lit face of the column, as a share of its width.' },
    peelRate: { default: 1, min: 0.3, max: 2.5, about: 'How often thin sheets of skin lift away, as a share of the usual rate.' },
    glowWidth: { default: 1, min: 0.4, max: 2, about: 'How wide the starlight glows along the lit face and round the star.' },
    height: { default: 1, min: 0.6, max: 1.5, about: 'Height of the column, as a share of the usual height.' },
    girth: { default: 1, min: 0.6, max: 1.4, about: 'Width of the column, as a share of the usual width.' },
    drift: { default: 1, min: 0.4, max: 2, about: 'How fast the sheets sail away from the face, as a share of the usual speed.' },
    sheetSize: { default: 1, min: 0.5, max: 2, about: 'Length and width of each sheet of skin, as a share of the usual size.' },
    flecks: { default: 7, min: 1, max: 24, about: 'Bright ionised flecks thrown off the lit face per second.' },
    ragged: { default: 1, min: 0, max: 2, about: 'How ragged the outline of the column is; 0 leaves a smooth outline.' },
  },
  variants: {
    emission: {
      about: 'A red hydrogen nebula: a deep red column with a wide pink glow and long, slow sheets.',
      colors: ['#ff3355', '#9b1030', '#ff9ab0', '#ffe3e8'], params: { glowWidth: 1.5, drift: 0.6, sheetSize: 1.5 },
    },
    stormy: {
      about: 'A violent pillar: a thin, ragged spire shedding fast sheets and many flecks.',
      colors: ['#7bd1ff', '#2c4cc0', '#d6c2ff', '#f4fbff'], params: { girth: 0.7, ragged: 2, peelRate: 2.2, drift: 1.8, flecks: 18 },
    },
    dwarf: {
      about: 'A small, calm knot of gas with a thin bright skin and few sheets, for a distant corner of the scene.',
      colors: ['#ffb347', '#a35a1c', '#ffe08a', '#fff6dc'], params: { height: 0.6, girth: 0.8, skinDepth: 0.15, peelRate: 0.4, flecks: 2 },
    },
    toxic: {
      about: 'A sickly green column with a thick, glowing skin and a bare halo, no starlight pool.',
      colors: ['#8dff4a', '#2f6b10', '#d8ff9a', '#f6ffe0'], params: { skinDepth: 0.55, glowWidth: 1.8 }, parts: { starlight: { off: true } },
    },
    peelingVeils: {
      about: 'Pale turquoise layers peel off a dark gas cloud and fade to blue as they drift away.',
      colors: ['#429eaa', '#314b75', '#83b8ea', '#86dace'], speed: 0.78,
      params: { height: 0.85, girth: 1.18, skinDepth: 0.5, glowWidth: 0.95, ragged: 0.65, peelRate: 1.55, drift: 1.35, sheetSize: 1.35 },
      parts: { flecks: { off: true }, starlight: { off: true }, wisps: { size: 1.75 } },
    },
  },
  build(fx) {
    const n = fx.intensity;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const W = QW * fx.p.girth;
    const H = QH * fx.p.height;
    const gw = fx.p.glowWidth;
    // Half-width of the column in units, and the face it shows to the star. The lean and lumps shift it a little.
    const face = 0.42 * W * 0.9;
    // Halo radius, in the quad's own half-size: it never reaches past the quad's edge (the halo is cut there).
    const halo = Math.min(0.13 * gw, 0.5);
    // Flat themes read bands of skin, so the skin is a little deeper there to keep them wide enough to see.
    const skin = Math.min(0.7, fx.p.skinDepth * (flat ? 1.2 : 1.15));
    // Hard-edged styles draw bigger marks and thicker bands.
    const bands = flat ? 2 : 3;
    const pillar = {
      width: 0.42, top: 0.55, skin, rag: fx.p.ragged, lean: 0.05, bands, drift: 1, peel: 0.4, halo, bloom: 1, shimmer: 1,
    };

    // ---- the star's own light, behind everything: a wide pool on the lit side. Soft styles only: a pool of see-through
    // light is a grey ghost in toon and a dotted grid in pixel.
    if (soft) {
      fx.shape(glow, {
        name: 'starlight', pos: [-1.7 * W * 0.8, 0.5 * H], size: [0.9 * gw + 0.5, 1.15 * H], color: 'accent', color2: 'core', glow: 1,
        alpha: (u) => 0.2 + 0.07 * Math.cos(2 * Math.PI * u), p: { power: 1.7 },
        close: { alpha: keys([0, 1], [0.7, 0]) },
      });
    }

    // ---- cooled gas: big dim wisps that the sheets have become, far from the star
    fx.sprites({
      name: 'wisps', sprite: 'puff', rate: (flat ? 1 : 1.6) * n, life: [1.5, 3], from: { shape: 'box', w: 1.2 * W, h: 1.6 * H, at: [-0.9 * W, 0.15 * H] },
      dir: 2.2, spread: 0.6, speed: [0.2, 0.5], drag: 0.2, size: flat ? [0.12 * W, 0.22 * W] : [0.35 * W, 0.6 * W], sizeOver: pix ? keys([0, 0.4], [0.3, 1], [0.8, 1], [1, 0]) : bump(0.45),
      alphaOver: pix ? undefined : keys([0, 0], [0.25, 0.28], [1, 0]), color: ['secondary', 'accent'], glow: 0.4, close: { size: keys([0, 1], [0.5, 0]) },
    });

    // ---- the pillar. It rises from the ground solid (a fade would be a grey ghost in toon), and the standing copy starts
    // exactly where it ends: skin bands unmoved, the breath at its top.
    const rise = (u: number): number => 0.2 + 0.8 * ease.outCubic(u);
    // The column's body and, over it, its lit skin: two parts of one pillar, sharing every size and every motion.
    const layers = [
      { name: 'pillar', color: 'secondary', color2: 'secondary', mode: 0 },
      { name: 'skin', color: 'primary', color2: 'core', mode: 1 },
    ] as const;
    for (const l of layers) {
      const look = { name: l.name, color: l.color, color2: l.color2, color3: 'accent', glow: 0.5 } as const;
      fx.shape(cosmicPillar, {
        ...look, loop: false, dur: OPEN, pos: (u) => [0, -BASE * H * (1 - rise(u))], size: [(u) => W * rise(u), (u) => H * rise(u)],
        p: { ...pillar, mode: l.mode, drift: 0, skin: ramp(skin * 0.5, skin, ease.out) },
      });
      fx.shape(cosmicPillar, {
        ...look, at: OPEN, size: [W, H], p: { ...pillar, mode: l.mode },
        // The ending eats the column away to a thin spire, then shrinks what is left: solid all the way.
        close: { size: keys([0, 1], [0.8, 1], [1, 0]), p: { keep: keys([0, 1], [0.75, 0.2], [1, 0.2]), skin: keys([0, 1], [0.5, 1.4]) } },
      });
    }

    // ---- thin sheets of skin lifting off the lit face and sailing away, cooling as they go: hot white at the face, the
    // main colour in the glow, the deep colour as they leave it.
    const sheetLen = fx.p.sheetSize;
    const sheetLook = {
      sprite: 'spark' as const, life: [1, 1.5] as [number, number], from: { shape: 'box' as const, w: 0.5 * W, h: 1.9 * H, at: [-face, -0.1 * H] as [number, number] },
      dir: 2.2, spread: 0.55, speed: [0.5 * fx.p.drift, 1.1 * fx.p.drift] as [number, number], drag: 0.5,
      size: [0.07 * sheetLen, 0.11 * sheetLen] as [number, number], aspect: (flat ? [3, 6] : [5, 10]) as [number, number] as [number, number], rot: 'velocity' as const,
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.8, 0.9], [1, 0]) : keys([0, 0.5], [0.2, 1], [1, 0.4]),
      wobble: { amp: 0.12, freq: 0.9 }, color: ['core', 'primary', 'secondary'] as const, glow: 1,
    };
    fx.sprites({
      name: 'sheets', ...sheetLook, rate: (flat ? 5 : 8) * fx.p.peelRate * n, alphaOver: pix ? undefined : fade(0.12, 0.45), close: { size: keys([0, 1], [0.4, 0]) },
    });
    // Right at the start the skin ignites and a first run of sheets lifts at once.
    fx.sprites({
      name: 'sheets', ...sheetLook, loop: false, at: 0.1, count: (flat ? 5 : 9) * fx.p.peelRate * n, emit: 0.35, alphaOver: pix ? undefined : fade(0.12, 0.45),
    });
    // The last shed: a quick run of sheets as the star's light is cut, gone while the pillar is still there.
    fx.sprites({
      name: 'sheets', ...sheetLook, when: 'stop', count: 10 * fx.p.peelRate * n, emit: 0.25, life: [0.25, 0.4],
      speed: [2 * fx.p.drift, 3.6 * fx.p.drift], drag: 1, sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]),
      alphaOver: undefined,
    });

    // ---- bright ionised flecks striking off the face
    fx.sprites({
      name: 'flecks', sprite: 'mote', rate: fx.p.flecks * n, life: [0.5, 1.5], from: { shape: 'box', w: 0.3 * W, h: 1.7 * H, at: [-face, -0.1 * H] },
      dir: 2.5, spread: 0.9, speed: [0.3, 0.9], drag: 0.8, size: [0.04, 0.08], sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.8, 0.9], [1, 0]) : bump(0.3),
      alphaOver: pix ? undefined : fade(0.1, 0.4), color: ['core', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
    });

    fx.light({ name: 'light', pos: [-face - 0.4, 0.4 * H], color: 'primary', intensity: (u) => 0.55 + 0.1 * Math.cos(2 * Math.PI * u), radius: 3.4 * gw + 1 });

    fx.sound('rise', { volume: 0.35 });
    fx.sound('sparkle', { when: 'stop', volume: 0.3 });
  },
});
