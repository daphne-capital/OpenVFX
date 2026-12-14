import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { disc, glow, ring } from '../../shapes/basic.ts';

type Params = 'size' | 'puffs' | 'puffSize' | 'rise' | 'stars' | 'starSize' | 'ring' | 'burst';

const DURATION = 0.8;
/** Margin around the pop ring so its soft halo never clips against the quad edge. */
const ROOM = 1.25;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for full and reduced-motion versions so both stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const R = fx.p.size * k;
  const puffMul = fx.p.puffSize;
  const rise = (calm ? 0.55 : 1) * fx.p.rise;
  const burst = (calm ? 0.65 : 1) * fx.p.burst;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Use core as bright highlight on dark backdrops; on light backdrops primary holds crisp colour.
  const hot: Role = fx.look.backdrop === 'dark' && lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';
  const cloudPaint: readonly Role[] = [hot, 'primary', 'secondary'];

  // ---- 1. Brief central pop flash right as the cloud snaps open (hides the instant of appearance).
  if (soft) {
    fx.shape(glow, {
      name: 'flash', dur: 0.16, size: R * 1.15, color: 'primary', color2: hot, glow: 1,
      alpha: keys([0, 0.9], [0.28, 0.75], [1, 0]), p: { power: 1.5 },
    });
  } else {
    fx.shape(disc, {
      name: 'flash', dur: 0.13, size: ramp(R * 0.65, 0, ease.in), color: 'primary', color2: hot,
      glow: 0.5, alpha: 1, p: { radius: 0.85, bloom: 0.3 },
    });
  }

  // ---- 2. Quick playful pop ring expanding outward around the burst in ~0.18 s.
  if (fx.p.ring >= 0.05) {
    const ringW = (soft ? 0.14 : 0.22 * Math.sqrt(chunk)) / ROOM;
    fx.shape(ring, {
      name: 'ring', at: 0.01, dur: soft ? 0.21 : 0.16, size: R * 1.24 * fx.p.ring * ROOM, color: 'primary', color2: hot,
      glow: 0.85, alpha: soft ? fall(0.35, ease.out) : 1,
      p: {
        radius: ramp(0.24 / ROOM, 0.9 / ROOM, ease.outCubic),
        width: keys([0, ringW], [0.25, ringW * 1.05], [0.72, ringW * 0.65], [1, 0]),
        bloom: soft ? 0.9 : 0.2,
      },
    });
  }

  // ---- 3. Central billowy core puffs: round discs swell fast by 0.1 s to fully hide the spot on 'covered', then lift away.
  const basePuff = R * puffMul * (soft ? 1.12 : 0.88);
  fx.sprites({
    name: 'coreCloud', sprite: 'disc', count: 7 * fx.intensity, emit: 0.02, life: [0.36, 0.56],
    from: { shape: 'disc', r: R * 0.34 }, speed: [0.45 * R * burst, 1.15 * R * burst], drag: 4.4,
    gravity: -1.8 * rise, size: [0.35 * basePuff, 0.49 * basePuff],
    sizeOver: keys([0, 0.3], [0.15, 1.14], [0.56, 0.95], [1, 0]),
    alpha: soft ? 0.84 : 1, alphaOver: fade(0.05, 0.45), color: cloudPaint, glow: soft ? 0.44 : 0.08,
  });

  // ---- 4. Eight to twelve round puffs bursting outward from a character-sized ring in 0.1 s, merging and rolling upward.
  fx.sprites({
    name: 'puffs', sprite: 'disc', count: fx.p.puffs * fx.intensity, emit: 0.025, life: [0.46, 0.7],
    from: { shape: 'ring', r: R * 0.42 }, speed: [2.2 * R * burst, 3.6 * R * burst], drag: 5.0,
    gravity: -2.3 * rise, wobble: calm ? { amp: 0.03, freq: 1.5 } : { amp: 0.09, freq: 2.5 },
    size: [0.26 * basePuff, 0.39 * basePuff],
    sizeOver: keys([0, 0.32], [0.14, 1.1], [0.52, 1.02], [0.82, 0.72], [1, 0]),
    alpha: soft ? 0.78 : 1, alphaOver: fade(0.05, 0.48), color: cloudPaint, glow: soft ? 0.38 : 0.06,
  });

  // ---- 5. Smaller light wisps rolling off the upper edge of the cloud as it thins out before 0.8 s.
  fx.sprites({
    name: 'wisps', at: 0.06, sprite: 'disc', count: Math.max(4, Math.round(fx.p.puffs * 0.65)) * fx.intensity,
    emit: 0.07, life: [0.42, 0.62], from: { shape: 'ring', r: R * 0.56 },
    speed: [1.2 * R * burst, 2.4 * R * burst], drag: 4.0, gravity: -2.8 * rise,
    wobble: calm ? { amp: 0.04, freq: 1.4 } : { amp: 0.13, freq: 2.6 },
    size: [0.13 * basePuff, 0.22 * basePuff],
    sizeOver: keys([0, 0.25], [0.22, 1], [0.75, 0.78], [1, 0]),
    alpha: soft ? 0.65 : 0.96, alphaOver: fade(0.08, 0.46), color: ['primary', 'secondary'], glow: soft ? 0.32 : 0.04,
  });

  // ---- 6. Playful small stars popping outward past the cloud's edge.
  if (fx.p.stars >= 1) {
    const sSize = R * fx.p.starSize * (soft ? 1.22 : pixel ? 0.92 : 1.0);
    fx.sprites({
      name: 'stars', at: 0.03, sprite: 'flare', count: fx.p.stars * fx.intensity, emit: 0.05, life: [0.36, 0.58],
      from: { shape: 'ring', r: R * 0.84 }, speed: [2.7 * R * burst, 4.4 * R * burst], drag: 3.1,
      gravity: -1.1 * rise, size: [0.15 * sSize, 0.23 * sSize],
      rot: pixel ? 0 : [0, TAU], spin: calm || pixel ? 0 : [-4.5, 4.5],
      sizeOver: keys([0, 0.1], [0.2, 1.18], [0.72, 0.88], [1, 0]),
      alphaOver: fade(0.04, 0.34), color: [hot, 'gold', 'primary'], glow: 1,
    });
  }

  // ---- 7. Signal for swapping the entity under cover, ambient light, soft pop sound and gentle feel.
  fx.signal('covered', 0.1);
  fx.light({ name: 'light', dur: 0.32, color: 'primary', intensity: keys([0, 0.9], [0.25, 1], [1, 0]), radius: R * 3.2 });
  fx.feel({ shake: 0.05, zoom: 0.02 });
  fx.sound('pop', { pitch: 0.92, volume: 0.72 });
  fx.sound('sparkle', { at: 0.08, pitch: 1.25, volume: 0.25 });
}

export default defineEffect({
  id: 'spawn.poof',
  title: 'Smoke poof',
  category: 'spawn',
  use: 'Something appears or vanishes behind a quick, friendly cloud of smoke and popping stars; play it centred on the character and swap them in or out on the "covered" signal at 0.1 s.',
  find: {
    en: ['smoke poof', 'poof', 'spawn puff', 'cartoon smoke', 'vanish puff', 'magic poof', 'ninja smoke', 'pop in', 'appear cloud'],
    zh: ['烟雾出现', '噗一声', '白烟', '变身烟雾', '登场烟雾', '卡通烟雾', '魔法烟雾'],
  },
  events: ['spawn', 'spawn.enemy'],
  timing: 'once',
  duration: DURATION,
  // Cloud rolls upward as it thins out, so centre slightly above the origin.
  center: [0, 0.35],
  extent: 2.15,
  // At size 1.8, burst 1.7, rise 2, ring 1.8 and puffSize 1.7, the cloud and popping stars reach ~4.7 units from center.
  extentMax: 4.9,
  elemental: true,
  source: 'teleportation/puff-cover',
  params: {
    size: { default: 1, min: 0.5, max: 1.8, about: 'Overall radius of the cloud in units; 1 hides a character-sized target.' },
    puffs: { default: 10, min: 4, max: 24, about: 'Number of round puffs bursting outward round the cloud\'s ring.' },
    puffSize: { default: 1, min: 0.55, max: 1.7, about: 'Plumpness of each individual cloud puff, as a share of the usual size.' },
    rise: { default: 1, min: 0.2, max: 2, about: 'How strongly the cloud rolls upward as it thins out; 0.2 barely lifts, 2 climbs briskly.' },
    stars: { default: 7, min: 0, max: 20, about: 'How many small stars pop outward from the cloud\'s edge; 0 leaves a plain smoke puff.' },
    starSize: { default: 1, min: 0.5, max: 2, about: 'Size of the stars popping from the cloud\'s edge.' },
    ring: { default: 1, min: 0, max: 1.8, about: 'Size of the quick pop ring round the burst; 0 leaves it out.' },
    burst: { default: 1, min: 0.45, max: 1.7, about: 'How far outward the puffs and stars kick before rolling up.' },
  },
  variants: {
    ninja: {
      about: 'A stealthy ninja smoke vanish: smoky slate puffs bursting wide and fast with no cartoon stars.',
      colors: ['#8c9bb0', '#384354', '#d8e2f0'],
      params: { puffs: 16, puffSize: 1.25, burst: 1.35, stars: 0, rise: 1.3 },
    },
    magic: {
      about: 'A stage magician\'s trick: dazzling violet-pink cloud packed with large twinkling stars and a wide ring.',
      colors: ['#d46bff', '#6e24c9', '#fff0a6'],
      params: { puffs: 10, stars: 18, starSize: 1.55, ring: 1.45, size: 1.15 },
    },
    toxic: {
      about: 'A bubbling swamp spawn: heavy toxic-green puffs rising slowly with no ring or stars.',
      colors: ['#7dff47', '#2b7a12', '#e8ff99'],
      params: { puffs: 14, puffSize: 1.3, rise: 0.5, stars: 0, burst: 0.85 },
      parts: { ring: { off: true } },
    },
    mini: {
      about: 'A tiny cute pop for a critter or pickup: compact cloud, six fluffy puffs and a few small stars.',
      params: { size: 0.6, puffs: 6, stars: 4, burst: 0.75 },
      pitch: 1.35,
    },
    boss: {
      about: 'A dramatic grand entrance: a huge billowing golden cloud with a bold pop ring and dense rising wisps.',
      colors: ['#ffd54a', '#d97214', '#fff8d6'],
      params: { size: 1.6, puffs: 20, puffSize: 1.2, ring: 1.5, stars: 14, rise: 1.4 },
      shake: 2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
