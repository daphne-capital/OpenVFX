import { clamp01, defineEffect, ease, keys, lerp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, glow } from '../../shapes/basic.ts';
import { dustVeil, stoneCourses } from '../../shapes/ambient-chamber.ts';

type Param = 'density' | 'drain' | 'softness' | 'bricks' | 'courses' | 'reach' | 'slide' | 'gap' | 'embers' | 'motes';

/** Seconds the whole effect lasts: the torch flares, the veil drains, the chamber holds, then the stones go out. */
const DURATION = 3;
/** Half-size of the chamber patch, in units: about three characters either side of the origin. */
const HALF = 3;
/** Where the torch hangs in the patch, in its own coordinates (-1 left, 1 right, 1 top). */
const TORCH: readonly [number, number] = [-0.6, 0.2];
/** Seconds the last stones go before the end, so the final drawings are empty. */
const TAIL = 0.12;
/** The wall fills the patch above this height, the flagstones below it. */
const SPLIT = -0.28;

/**
 * The chamber. A torch flares; a gray veil of dust drains off the flagstones outward from it and slides sideways, and
 * each stone of the floor and the far wall grows into place as the veil thins over it, warm where the torch is near.
 * The chamber holds, then the stones shrink away in a random order. `calm` is the reduced-motion version: a gentler
 * flare, the veil clears without sliding and no embers or loose dust fly.
 */
function chamber(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const drain = fx.p.drain;
  const start = 0.1;
  const clearedAt = start + drain;
  const retireFrom = Math.max(clearedAt + 0.5, 1.7);
  const retireTo = DURATION - TAIL;
  const t = (u: number): number => u * DURATION;
  /** 0 to about 1: how far the veil's clearing has got. */
  const clearing = (u: number): number => lerp(-0.1, 1.15, ease.inOut(clamp01((t(u) - start) / drain)));
  /** The stones come in a little behind the veil. */
  const reveal = (u: number): number => lerp(0, 1.2, ease.inOut(clamp01((t(u) - start - 0.1) / (drain + 0.1))));
  /** The floor leads the wall: the veil drains off the flagstones first. */
  const revealFloor = (u: number): number => reveal(u) + 0.22;
  const retire = (u: number): number => lerp(-0.2, 1.3, ease.in(clamp01((t(u) - retireFrom) / (retireTo - retireFrom))));
  /** The torch's light on the stones: a flare in the first moments, then a steady light that goes out with the stones. */
  const flare = (u: number): number => {
    const s = t(u);
    if (s >= retireTo) return 0;
    const lead = calm ? clamp01(s / 0.3) * 0.7 : clamp01(s / 0.07) * (0.65 + 0.9 * Math.exp(-s / 0.22));
    return lead * (1 - clamp01((s - retireFrom) / (retireTo - retireFrom)) ** 2);
  };

  // Unrecoloured, a torch is gold, as its meaning asks; given colours of its own it takes the accent and the stones are
  // lit in it. A fixed dust gray is drawn light over a dark scene and dark over a light one unless the game recolours it.
  const torchRole = (part: string): Role => (fx.recoloured(part) ? 'accent' : 'gold');
  const veilRole = (part: string): Role => (fx.recoloured(part) ? 'secondary' : fx.look.backdrop === 'light' ? 'dark' : 'light');
  const tx = TORCH[0];
  const ty = TORCH[1];
  const torchAt: readonly [number, number] = [tx * HALF, ty * HALF];
  // Everything the plane draws goes out in the last drawings; the alpha closes it for certain.
  const alpha = keys([0, 1], [0.94, 1], [1, 0]);
  const quad = { dur: DURATION, size: HALF, alpha } as const;
  const stones = {
    cols: Math.round(fx.p.bricks), rows: Math.round(fx.p.courses), gap: 0.12 * fx.p.gap, tx, ty, reach: fx.p.reach, flare, retire,
  };

  fx.shape(stoneCourses, {
    ...quad, name: 'flagstones', color: 'primary', color2: torchRole('flagstones'), color3: 'core',
    p: { ...stones, cols: Math.max(3, Math.round(fx.p.bricks * 0.55)), rows: 3, y0: -1, y1: SPLIT - 0.04, round: 0.45, reveal: revealFloor },
  });
  fx.shape(stoneCourses, {
    ...quad, name: 'bricks', color: 'secondary', color2: torchRole('bricks'), color3: 'core',
    p: { ...stones, y0: SPLIT, y1: 0.95, round: 0.25, reveal },
  });
  fx.shape(dustVeil, {
    ...quad, name: 'veil', color: veilRole('veil'), color2: 'primary',
    p: { tx, ty, drain: clearing, slide: calm ? 0 : fx.p.slide, soft: fx.p.softness, density: fx.p.density },
  });
  // Flat styles have no soft light, and a see-through glow is a checker there: a solid disc that shrinks as the torch dies.
  if (fx.look.solid > 0) {
    fx.shape(disc, {
      ...quad, name: 'torch', pos: torchAt, size: (u) => 0.5 * Math.sqrt(fx.p.reach) * Math.min(1, flare(u)), color: torchRole('torch'), color2: 'core',
      alpha: 1, glow: 1, p: { radius: 0.8, hole: 0, bloom: 0 },
    });
  } else {
    fx.shape(glow, {
      ...quad, name: 'torch', pos: torchAt, size: 0.85 * Math.sqrt(fx.p.reach), color: torchRole('torch'), color2: 'core',
      alpha: (u) => Math.min(1, flare(u)) * (calm ? 0.5 : 0.8), glow: 1, p: { radius: 1, power: 1.6 },
    });
  }
  fx.sprites({
    name: 'flame', sprite: 'flare', rate: 16, dur: DURATION - 0.7, loop: false, life: [0.22, 0.4], from: { shape: 'disc', r: 0.07, at: torchAt },
    dir: Math.PI / 2, spread: 0.5, speed: [0.4, 1.1], gravity: -1.5, size: [0.16, 0.3], sizeOver: keys([0, 0.8], [0.3, 1], [1, 0]),
    color: ['core', torchRole('torch'), torchRole('torch')], glow: 1,
  });
  if (!calm) {
    fx.sprites({
      name: 'embers', sprite: 'spark', count: fx.p.embers * n, emit: 0.35, life: [0.6, 1.4], from: { shape: 'disc', r: 0.15, at: torchAt },
      dir: Math.PI / 2, spread: 1.2, speed: [1, 2.2], gravity: -0.8, drag: 1, size: [0.04, 0.08], sizeOver: keys([0, 1], [0.6, 0.8], [1, 0]),
      aspect: [1, 2], color: ['core', torchRole('torch')], glow: 1,
    });
    fx.sprites({
      name: 'dust', sprite: 'mote', count: fx.p.motes * n, at: start, emit: drain, life: [0.9, 1.7],
      from: { shape: 'box', w: HALF * 1.6, h: HALF * 1.2, at: [0, -HALF * 0.1] },
      dir: 0, spread: 0.9, speed: [0.5, 1.4], drag: 0.6, size: [0.05, 0.11], sizeOver: keys([0, 0.2], [0.25, 1], [0.7, 0.9], [1, 0]),
      color: [veilRole('dust'), veilRole('dust'), 'primary'],
    });
  }
  fx.light({ name: 'torch', color: torchRole('torch'), intensity: (u) => 1.6 * flare(u), radius: 4, pos: torchAt });
  fx.sound('pop');
  fx.sound('whoosh', { at: start, pitch: 0.8 });
}

export default defineEffect({
  id: 'ambient.roguelike',
  title: 'Dust veil drain',
  category: 'ambient',
  use: 'A dungeon room comes into being: a torch flares, the dust veil drains off the floor and the far wall appears stone by stone. Play it centred on the room when the player enters it or a level begins.',
  find: {
    en: ['dust veil', 'room reveal', 'dungeon reveal', 'roguelike room', 'stone wall', 'torch flare', 'fog lifts', 'chamber reveal', 'brick wall appears'],
    zh: ['尘埃面纱', '房间揭示', '地牢', '火把', '石墙', '迷雾散去', '砖墙显现'],
  },
  events: ['level.start', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: HALF,
  params: {
    density: { default: 1, min: 0.3, max: 1.5, about: 'Thickness of the dust veil: 0.3 a thin haze, 1.5 a heavy pall.' },
    drain: { default: 1.2, min: 0.6, max: 1.8, about: 'Seconds the veil takes to drain off the room: 0.6 a quick sweep, 1.8 a slow lifting.' },
    softness: { default: 1, min: 0.2, max: 2, about: 'Softness of the veil\'s edge in soft styles: 0.2 a crisp edge, 2 a long feathered one. Flat styles keep a hard edge.' },
    bricks: { default: 9, min: 5, max: 14, about: 'Stones in each row of the far wall (the flagstones follow). Rounded to a whole number.' },
    courses: { default: 7, min: 4, max: 10, about: 'Rows of stones in the far wall. Rounded to a whole number.' },
    reach: { default: 1.2, min: 0.5, max: 2, about: 'How far the torch\'s warm light carries over the stones and its own glow: 0.5 a small pool near it, 2 most of the room.' },
    slide: { default: 0.6, min: 0, max: 1.5, about: 'How far the dust cloud slides sideways while it drains, away from the torch; 0 for none.' },
    gap: { default: 1, min: 0.4, max: 2, about: 'Width of the joints between the stones, as a share of the usual: 0.4 tight, 2 wide.' },
    embers: { default: 10, min: 0, max: 30, about: 'Embers the torch throws up as it flares; 0 for none.' },
    motes: { default: 24, min: 0, max: 60, about: 'Loose specks of dust blown along while the veil drains; 0 for none.' },
  },
  variants: {
    crypt: {
      about: 'A cold crypt: a pale blue torch over blue-gray stone, with a thin haze that clears fast.',
      colors: ['#6f8fc4', '#2f3f63', '#a8d4ff', '#ffffff'], params: { density: 0.6, drain: 0.8, reach: 1.6 },
    },
    furnace: {
      about: 'A furnace hall: a fierce red-orange glow over dark stone, a crowd of embers and almost no dust.',
      colors: ['#7a3a2a', '#3b1a14', '#ff6a1c', '#fff2b0'], params: { reach: 2, embers: 30, motes: 6, density: 0.4 },
    },
    ruins: {
      about: 'Ancient ruins: big, loose blocks with wide joints under a heavy, slow-lifting pall of dust.',
      params: { bricks: 5, courses: 4, gap: 1.8, density: 1.4, drain: 1.7, slide: 1.2, motes: 50 },
    },
    mist: {
      about: 'A haunted mist: a long, feathered veil in cold violet that barely slides, over fine small stones.',
      colors: ['#8a78c8', '#4a3d7a', '#d8c8ff', '#ffffff'], params: { bricks: 13, courses: 10, softness: 2, slide: 0.1, embers: 0 }, speed: 0.85,
    },
  },
  source: 'roguelike/dust-veil-drain',
  build(fx) {
    chamber(fx, false);
  },
  reduced(fx) {
    chamber(fx, true);
  },
});
