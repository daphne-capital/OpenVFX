import { defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Particle } from '../../core/index.ts';
import { abyssDepths, abyssRim, abyssWell } from '../../shapes/dark-abyss.ts';

type Params =
  | 'radius' | 'squash' | 'jagged' | 'tiers' | 'depthSpeed'
  | 'cracks' | 'rimWidth' | 'mist' | 'debris';

// Two seconds: exact whole number of drawings in toon (30 at 15 fps) and pixel (24 at 12 fps).
const PERIOD = 2;
// Opening fracture duration; standing layers take over seamlessly at OPEN, past attack.
const OPEN = 0.35;
// Release after stop(): the chasm heaves briefly, then seals shut cleanly well before the release ends.
const RELEASE = 0.75;
// Share of the release when the sealing chasm reaches zero (leaves 2+ stepped frames empty in toon/pixel).
const GONE = 0.76;

/** Size curve over release (0..1): a brief ominous heave followed by a clean collapse to zero. */
function closeChasm(e: number): number {
  if (e < 0.12) return 1 + 0.06 * ease.out(e / 0.12);
  if (e >= GONE) return 0;
  const s = 1.06 * (1 - ease.inCubic((e - 0.12) / (GONE - 0.12)));
  return s < 0.05 ? 0 : s;
}

/** Shared builder for full and reduced-motion plays. `calm` holds the sinking depth strata still. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const sq = fx.p.squash;
  const jag = fx.p.jagged;
  const tiers = Math.round(fx.p.tiers);
  const depthSpeed = calm ? 0 : Math.round(fx.p.depthSpeed);
  const cracks = Math.round(fx.p.cracks);
  const rimW = fx.p.rimWidth;
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  // Keep enough quad margin around jagged crags and radiating fissures so nothing ever clips a quad edge.
  const baseR = 0.58 / (1 + 0.52 * jag);
  const quad = R / baseR;
  const shared = { radius: baseR, squash: sq, jagged: jag, phase };

  // Opening handoff: the fractured pit rips open and arrives at shift = 0 right as standing layers start at U = 0.
  const introGrow = (u: number): number => calm ? 0.18 + 0.82 * ease.outCubic(u) : 0.14 + 0.86 * ease.outBack(u);
  const introSize = (u: number): number => u >= 1 - 1e-8 ? 0 : quad * introGrow(u);
  const introShift = (u: number): number => depthSpeed * (u - 1) * (OPEN / PERIOD);
  const introAlpha = flat ? 1 : fade(0.14, 0);

  // ---- 1. Opening tear (loop: false, ends cleanly at OPEN)
  fx.shape(abyssWell, {
    name: 'chasm', loop: false, dur: OPEN, size: introSize,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0, alpha: introAlpha,
    p: { ...shared, tiers, speed: 0, shift: introShift },
  });
  fx.shape(abyssDepths, {
    name: 'depths', loop: false, dur: OPEN, size: introSize,
    color: 'accent', color2: 'core', color3: 'secondary', glow: soft ? 0.74 : 0.12, alpha: introAlpha,
    p: { ...shared, tiers, speed: 0, shift: introShift, width: 0.7 + 0.3 * rimW },
  });
  fx.shape(abyssRim, {
    name: 'rim', loop: false, dur: OPEN, size: introSize,
    color: 'primary', color2: 'accent', color3: 'core', glow: soft ? 0.84 : 0.15, alpha: introAlpha,
    p: { ...shared, cracks, width: rimW, pulse: 0 },
  });

  // ---- 2. Standing abyss: dark terraced chasm body -> luminous sinking depth rings -> fractured glowing rim
  fx.shape(abyssWell, {
    name: 'chasm', at: OPEN, size: quad,
    color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
    p: { ...shared, tiers, speed: depthSpeed, shift: 0 },
    close: { size: closeChasm },
  });
  fx.shape(abyssDepths, {
    name: 'depths', at: OPEN, size: quad,
    color: 'accent', color2: 'core', color3: 'secondary', glow: soft ? 0.74 : 0.12,
    p: { ...shared, tiers, speed: depthSpeed, shift: 0, width: 0.7 + 0.3 * rimW },
    close: { size: closeChasm },
  });
  fx.shape(abyssRim, {
    name: 'rim', at: OPEN, size: quad,
    color: 'primary', color2: 'accent', color3: 'core', glow: soft ? 0.84 : 0.15,
    p: { ...shared, cracks, width: rimW, pulse: calm ? 0 : 1 },
    close: { size: closeChasm },
  });

  // ---- 3. Cold abyssal wisps rising from around the chasm rim (keeps the pitch-black throat clear and unobstructed)
  const mistRate = fx.p.mist * fx.intensity;
  if (mistRate > 0) {
    fx.sprites({
      name: 'mist', sprite: flat ? 'mote' : 'puff', rate: mistRate, life: [0.55, 1],
      from: { shape: 'ring', r: R * 0.78 },
      speed: [0.08, 0.28], gravity: -2.0, drag: 0.9,
      wobble: calm ? { amp: 0.04, freq: 1.5 } : { amp: 0.16, freq: 3.0 },
      size: flat ? [0.055, 0.09] : [0.09, 0.17],
      sizeOver: pix ? keys([0, 0.35], [0.18, 1], [0.7, 0.75], [1, 0]) : keys([0, 0.22], [0.22, 1], [0.78, 0.82], [1, 0]),
      alpha: soft ? 0.72 : 0.9,
      alphaOver: pix ? undefined : fade(0.16, 0.34),
      color: ['secondary', 'accent', 'primary'],
      glow: soft ? 0.72 : 0.08,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
  }

  // ---- 4. Crumbling rim shards tumbling down into the bottomless throat (real positive gravity + inward pull)
  const debrisRate = fx.p.debris * fx.intensity;
  const drain = (u: number): number => u ** 1.35;
  const swallow = (p: Particle): void => {
    const r = Math.hypot(p.x, p.y / Math.max(sq, 0.3));
    // Vanish cleanly as each shard plunges into the pitch-black abyssal throat.
    const fadeInCore = Math.max(0, Math.min(1, (r - R * 0.28) / Math.max(R * 0.24, 0.15)));
    p.size *= fadeInCore;
  };
  if (debrisRate > 0) {
    // Opening fracture chips kicked off the cracking rim before tumbling into the void.
    fx.sprites({
      name: 'debris', loop: false, sprite: 'shard', count: Math.max(4, Math.round(fx.p.debris * 0.55 * k)),
      emit: 0.16, life: [0.32, 0.5],
      from: { shape: 'ring', r: R * 0.88 }, speed: [0.35, 1.15], gravity: 4.2, drag: 1.4,
      pull: { to: [0, 0], over: (u) => 0.68 * drain(u) },
      size: [0.052, 0.088], aspect: [1.15, 1.8], spin: [-5, 5],
      sizeOver: keys([0, 0.4], [0.14, 1], [0.75, 0.75], [1, 0]),
      alphaOver: pix ? undefined : fade(0.06, 0.25),
      color: ['core', 'primary', 'secondary'], glow: soft ? 0.75 : 0.1,
      each: swallow,
    });
    // Standing stream of crumbling shards tumbling off the lip into the abyss.
    fx.sprites({
      name: 'debris', sprite: 'shard', rate: debrisRate, life: [0.5, 1],
      from: { shape: 'ring', r: R * 0.94 }, speed: [-0.35, -0.05], gravity: 3.8, drag: 0.6,
      orbit: calm ? 0 : [-0.7, 0.7],
      pull: { to: [0, 0], over: drain },
      size: [0.052, 0.088], aspect: [1.15, 1.85], spin: [-4.5, 4.5],
      sizeOver: keys([0, 0.3], [0.15, 1], [0.76, 0.7], [1, 0]),
      alphaOver: pix ? undefined : fade(0.1, 0.24),
      color: ['core', 'primary', 'secondary'], glow: soft ? 0.78 : 0.12,
      each: swallow,
      close: { size: keys([0, 1], [0.32, 0]) },
    });
    // Closing suction burst as the pit seals shut (gone by 0.46 s, well before RELEASE = 0.75 s).
    fx.sprites({
      name: 'debris', when: 'stop', sprite: 'shard', count: Math.max(5, Math.round(fx.p.debris * 0.5 * k)),
      emit: 0.12, life: [0.2, 0.3],
      from: { shape: 'ring', r: R * 0.96 }, speed: [-0.6, -0.2], gravity: 3.2,
      pull: { to: [0, 0], over: drain },
      size: [0.052, 0.085], aspect: [1.2, 1.8], spin: [-6, 6],
      sizeOver: keys([0, 0.35], [0.2, 1], [1, 0]),
      color: ['secondary', 'accent', 'primary'], glow: soft ? 0.8 : 0.1,
      each: swallow,
    });
  }

  // ---- 5. Ominous abyssal light, camera rumble, and resonant sounds
  fx.light({
    name: 'light', color: 'primary', radius: R * 3.2,
    intensity: (u) => (0.85 + 0.15 * Math.cos(u * TAU)) * k,
    close: { alpha: keys([0, 1], [0.12, 1.25], [GONE, 0]) },
  });
  fx.feel({ shake: 0.16, zoom: -0.025 });
  fx.sound('heavy', { pitch: 0.62, volume: 0.55 });
  fx.sound('portal', { loop: true, pitch: 0.68, volume: 0.72 });
  fx.sound('whoosh', { when: 'stop', pitch: 0.72, volume: 0.65 });
}

export default defineEffect({
  id: 'shadow.dark-abyss',
  title: 'Dark abyss',
  category: 'shadow',
  kind: 'vortex',
  objects: [],
  use: 'A yawning, bottomless dark abyss with receding terraced depths, fractured glowing rim fissures, rising cold mist and crumbling falling debris; play it on the ground or wall and stop it to seal the chasm shut.',
  find: {
    en: ['abyss', 'dark abyss', 'bottomless pit', 'chasm', 'void pit', 'abyssal rift', 'dark gulf', 'sinkhole', 'underworld pit', 'shadow chasm'],
    zh: ['深渊', '黑暗深渊', '无底洞', '深渊裂隙', '虚空深渊', '地狱裂口', '暗影深坑'],
  },
  events: ['absorb', 'debuff.curse', 'portal.open'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  extent: 2.55,
  // Largest radius (2.4) with maximum jaggedness (0.42), broad fissures and rising mist.
  extentMax: 4.9,
  elemental: true,
  params: {
    radius: { default: 1.5, min: 0.7, max: 2.4, about: 'Half-width of the dark abyss mouth in units.' },
    squash: { default: 0.72, min: 0.42, max: 1.0, about: 'Vertical foreshortening of the pit: 0.42 a steep floor chasm, 1 a round vertical shaft.' },
    jagged: { default: 0.22, min: 0.04, max: 0.42, about: 'How craggy and fractured the chasm rim is: 0.04 smooth, 0.42 deeply jagged.' },
    tiers: { default: 5, min: 2, max: 8, about: 'Number of stepped depth ledges descending into the abyss.' },
    depthSpeed: { default: 1, min: 0, max: 3, about: 'Cycles the depth contours sink per 2 s loop; rounded to a whole number, 0 holds still.' },
    cracks: { default: 7, min: 3, max: 12, about: 'Number of glowing fracture fissures radiating from the abyss rim.' },
    rimWidth: { default: 1.0, min: 0.35, max: 2.0, about: 'Thickness of the glowing chasm lip and fissures: 0.35 fine, 2 broad.' },
    mist: { default: 16, min: 0, max: 40, about: 'Cold abyssal wisps rising from the chasm rim per second; 0 for none.' },
    debris: { default: 14, min: 0, max: 36, about: 'Crumbling edge shards tumbling into the chasm per second; 0 for none.' },
  },
  variants: {
    hellmouth: {
      about: 'A molten chasm to the underworld: blazing orange rim, fast-sinking depths and heavy crumbling debris.',
      colors: ['#ff5a1f', '#520c08', '#ffbb33'],
      params: { depthSpeed: 2, cracks: 11, rimWidth: 1.5, debris: 30, jagged: 0.34 },
    },
    frozen: {
      about: 'A glacial abyssal crevasse: pale ice-blue fractures, steep smooth walls and thick rising frost mist.',
      colors: ['#70e4ff', '#0b2c4d', '#d6f8ff'],
      params: { jagged: 0.12, tiers: 7, depthSpeed: 1, mist: 32, debris: 6, squash: 0.56 },
    },
    chasm: {
      about: 'A wide, jagged floor rift: sharply foreshortened with broad cracks, falling shards and no rising mist.',
      params: { radius: 2.1, squash: 0.45, jagged: 0.38, cracks: 10, mist: 0, debris: 24 },
    },
    shaft: {
      about: 'A deep round vertical well: smooth walls, dense stepped tiers and slow eerie mist with no debris.',
      colors: ['#8a4dff', '#180838', '#48ffd4'],
      params: { squash: 0.98, jagged: 0.08, tiers: 8, rimWidth: 0.55, mist: 22, debris: 0 },
    },
    dormant: {
      about: 'A quiet, shadowed sinkhole: smaller, still and subdued with faint mist and minimal debris.',
      scale: 0.72, speed: 0.65,
      params: { depthSpeed: 0, rimWidth: 0.45, mist: 6, debris: 4 },
      parts: { depths: { opacity: 0.55 } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
