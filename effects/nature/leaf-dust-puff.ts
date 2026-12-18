import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { dryLeaf, leafDustRing } from '../../shapes/nature-leaf-dust-puff.ts';

type Params = 'leafSize' | 'puffCount' | 'puffSize' | 'dustSpread' | 'crumbCount' | 'gravity' | 'uncurl';

// Cleanly finishes by ~0.68 s so the final stepped frame in toon (15 fps) and pixel (12 fps) is completely empty.
const DURATION = 0.78;
const RING_ROOM = 1.18;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const leafS = fx.p.leafSize * Math.sqrt(fx.intensity);
  const puffCount = fx.p.puffCount * fx.intensity;
  const puffS = fx.p.puffSize * Math.sqrt(fx.intensity);
  const spread = fx.p.dustSpread * (calm ? 0.78 : 1);
  const crumbCount = fx.p.crumbCount * fx.intensity;
  const grav = fx.p.gravity;
  const uncurl = fx.p.uncurl;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Flat themes enlarge small sprites via `chunk`; keep dust puffs billowy and clear without clumping.
  const P = puffS / Math.sqrt(chunk);

  // Subtle per-play seed variation on the leaf angle so repeated plays feel natural.
  const baseRot = -0.4 + fx.rand.range(-0.22, 0.22);
  const phase = fx.rand.next();

  // ---- 1. Low, softly scalloped ground dust wave spreading outward beneath the leaf.
  const ringQuad = 1.24 * spread * Math.max(0.84, Math.sqrt(leafS)) * RING_ROOM;
  const ringW = (flat ? (pix ? 0.18 : 0.165) : 0.16) * Math.max(0.75, Math.min(1.25, puffS));
  const ringDur = 0.36;
  fx.shape(leafDustRing, {
    name: 'dustRing',
    space: 'ground',
    at: 0.04,
    dur: ringDur,
    pos: [0, -0.26],
    size: ringQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    alpha: flat ? 1 : keys([0, 0.6], [0.18, 0.78], [0.74, 0.22], [1, 0]),
    p: {
      radius: ramp(0.24 / RING_ROOM, 0.88 / RING_ROOM, ease.outCubic),
      width: (u) => {
        if (flat) {
          if (u > 0.68) return 0;
          const w = u < 0.14 ? ringW * (0.6 + 0.4 * (u / 0.14)) : ringW * (1 - (u - 0.14) / 0.54);
          return w < (pix ? 0.082 : 0.072) ? 0 : w / RING_ROOM;
        }
        return ramp(ringW / RING_ROOM, (ringW * 0.14) / RING_ROOM, ease.out)(u);
      },
      lobes: 6,
      phase,
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Billowing dust puff clouds bursting outward from behind & around the leaf, settling under gravity.
  const puffColors: readonly Role[] = ['primary', 'secondary', 'accent'];
  const puffSizeCurve = keys([0, 0.38], [0.22, 1.12], [0.7, 0.82], [1, 0]);
  const puffAlphaCurve = fade(0.05, 0.38);
  const puffBaseSize: readonly [number, number] = soft ? [0.22 * P, 0.36 * P] : [0.16 * P, 0.26 * P];

  // Twin side billows puffing strongly left and right off the leaf edges and settling back under gravity.
  for (const side of [-1, 1] as const) {
    fx.sprites({
      name: 'dustPuff',
      sprite: 'puff',
      at: 0.04,
      emit: 0.05,
      count: Math.max(2, puffCount * 0.34),
      life: [0.36, 0.54],
      from: { shape: 'disc', r: 0.1 * leafS, at: [side * 0.46 * leafS, -0.12] },
      dir: side > 0 ? 0.4 : Math.PI - 0.4,
      spread: 0.46,
      speed: [2.4 * spread, 4.0 * spread],
      drag: 3.0,
      gravity: grav * 0.94,
      size: [puffBaseSize[0] * 1.08, puffBaseSize[1] * 1.18],
      sizeOver: puffSizeCurve,
      rot: [0, TAU],
      spin: calm ? 0 : [side * -2.6, side * -0.7],
      color: ['secondary', 'primary', 'accent'],
      alpha: soft ? 0.88 : 0.96,
      alphaOver: puffAlphaCurve,
      glow: soft ? 0.36 : 0,
    });
  }

  // Upper & outer billowing plume blooming outward around the leaf perimeter.
  fx.sprites({
    name: 'dustPuff',
    sprite: 'puff',
    at: 0.05,
    emit: 0.06,
    count: Math.max(3, puffCount * 0.46),
    life: [0.34, 0.52],
    from: { shape: 'ring', r: 0.48 * Math.min(1.25, leafS), at: [0, -0.02] },
    dir: Math.PI * 0.5,
    spread: Math.PI * 0.72,
    speed: [2.1 * spread, 3.6 * spread],
    drag: 3.1,
    gravity: grav * 0.82,
    size: puffBaseSize,
    sizeOver: puffSizeCurve,
    rot: [0, TAU],
    spin: calm ? [-0.5, 0.5] : [-2.4, 2.4],
    color: puffColors,
    alpha: soft ? 0.85 : 0.95,
    alphaOver: puffAlphaCurve,
    glow: soft ? 0.34 : 0,
  });

  // Subtle puff light sharing the `dustPuff` part name.
  fx.light({
    name: 'dustPuff',
    at: 0.04,
    dur: 0.3,
    pos: [0, 0],
    color: 'accent',
    intensity: (u) => 0.54 * fall(0.12)(u),
    radius: 2.3 * spread,
  });

  // ---- 3. The dry leaf itself (object part): rendered cleanly in front of the dust cloud so its veins & silhouette pop.
  //         In default (`uncurl = 0`) it lands, twitches curled as the dust erupts, then fades cleanly;
  //         with `uncurl` raised it starts crisp dry `primary`, unrolls wide open and floods `secondary` from stem to tip.
  const leafDur = uncurl > 0.3 ? 0.7 : 0.64;
  const leafQuad = 0.88 * leafS;
  fx.shape(dryLeaf, {
    name: 'leaf',
    at: 0,
    dur: leafDur,
    pos: (u) => {
      const drop = u < 0.12 ? (1 - ease.outCubic(u / 0.12)) * 0.24 * leafS : 0;
      const lift = uncurl * 0.16 * ease.outCubic(Math.max(0, (u - 0.12) / 0.6));
      const sway = calm ? 0 : Math.sin(u * TAU * 1.5) * 0.03 * (1 - u);
      return [sway, drop + lift - 0.08];
    },
    rot: (u) => {
      const twitch = calm ? 0 : Math.sin(u * TAU * 2) * 0.12 * Math.max(0, 1 - u * 1.45);
      const straighten = uncurl * 0.44 * ease.outCubic(Math.min(1, u / 0.68));
      return baseRot + twitch + straighten;
    },
    size: (u) => {
      const popIn = u < 0.12 ? 0.35 + 0.65 * ease.outBack(u / 0.12) : 1;
      const bloom = 1 + uncurl * 0.18 * ease.outCubic(Math.min(1, u / 0.6));
      if (flat) {
        if (u >= 0.88) return 0;
        const tail = u < 0.74 ? 1 : 1 - (u - 0.74) / 0.14;
        return leafQuad * popIn * bloom * tail;
      }
      const tail = u < 0.72 ? 1 : 1 - 0.72 * ease.in((u - 0.72) / 0.28);
      return leafQuad * popIn * bloom * tail;
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.28 : 0,
    alpha: (u) => (flat ? (u < 0.88 ? 1 : 0) : fade(0.05, 0.24)(u)),
    p: {
      open: (u) => {
        const dryOpen = 0.44 - 0.08 * ease.out(Math.min(1, u * 1.4));
        const uncurled = 0.22 + 0.78 * ease.outCubic(Math.min(1, Math.max(0, (u - 0.08) / 0.58)));
        return dryOpen + (uncurled - dryOpen) * uncurl;
      },
      fresh: (u) => {
        if (uncurl <= 0.001) return 0;
        return uncurl * ease.inOut(Math.min(1, Math.max(0, (u - 0.08) / 0.56)));
      },
      glow: soft ? 0.45 : 0,
      // Keep full dual-tone shading in default dry leaf, and start pure crisp dry primary when uncurling.
      dualTone: Math.max(0.15, 1 - uncurl * 0.85),
    },
  });

  // ---- 4. Crisp dry leaf flakes and brittle crumbs arcing cleanly outward past the leaf perimeter under gravity.
  fx.sprites({
    name: 'crumbs',
    sprite: 'shard',
    at: 0.05,
    emit: 0.07,
    count: Math.max(2, crumbCount),
    life: [0.34, 0.52],
    from: { shape: 'ring', r: 0.46 * leafS, at: [0, -0.04] },
    dir: Math.PI * 0.5,
    spread: Math.PI * 0.84,
    speed: [2.3 * spread, 4.0 * spread],
    drag: 2.3,
    gravity: grav * 1.12,
    size: pix ? [0.068, 0.11] : [0.068, 0.12],
    aspect: [1.35, 1.85],
    sizeOver: keys([0, 0.55], [0.16, 1], [0.76, 0.82], [1, 0]),
    rot: [0, TAU],
    spin: calm ? [-2, 2] : [-10, 10],
    color: ['secondary', 'primary', 'accent'],
    alpha: soft ? 0.94 : 1,
    alphaOver: fade(0.04, 0.34),
    glow: soft ? 0.38 : 0,
  });

  // ---- 5. Fine airborne dust grains (or buoyant rising fresh pollen motes when uncurling).
  const moteGrav = grav * (0.55 - 1.15 * uncurl);
  fx.sprites({
    name: 'motes',
    sprite: 'mote',
    at: 0.05,
    emit: 0.11,
    count: Math.max(5, Math.round(puffCount * 0.8 + 6)),
    life: [0.34, 0.52],
    from: { shape: 'ring', r: 0.48 * leafS, at: [0, 0] },
    dir: Math.PI * 0.5,
    spread: Math.PI * 0.92,
    speed: [2.0 * spread, 3.7 * spread],
    drag: 2.8,
    gravity: moteGrav,
    wobble: calm ? undefined : { amp: 0.13, freq: 2.6 },
    size: pix ? [0.06, 0.095] : [0.058, 0.098],
    sizeOver: keys([0, 0.5], [0.18, 1], [0.74, 0.74], [1, 0]),
    color: ['accent', 'primary', 'secondary'],
    alpha: soft ? 0.9 : 1,
    alphaOver: fade(0.05, 0.36),
    glow: soft ? 0.65 : 0.05,
  });

  // ---- Sound & camera feel
  fx.sound('whoosh', { at: 0.03, volume: 0.42, pitch: 1.12 });
  fx.sound('hit', { at: 0.04, volume: 0.24, pitch: 0.82 });
  if (uncurl > 0.4) {
    fx.sound('sparkle', { at: 0.18, volume: 0.32, pitch: 1.18 });
  }
  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.03 });
  }
}

export default defineEffect({
  id: 'nature.leaf-dust-puff',
  title: 'Leaf dust puff',
  category: 'nature',
  kind: 'vapour',
  objects: ['leaf'],
  use: 'A dry curled leaf puffs up a cloud of billowing dust, ground grains and brittle crumbs, or uncurls open into fresh colour when reviving. Play it on the ground or at a disturbed leaf.',
  find: {
    en: [
      'brown leaf dust puff',
      'leaf dust puff',
      'dry leaf puff',
      'autumn leaf dust',
      'crisp leaf crumble',
      'brown leaf uncurling green',
      'leaf uncurling',
      'leaf dust cloud',
    ],
    zh: ['枯叶尘烟', '落叶粉尘', '干叶尘团', '枯叶舒展变绿', '叶片扬尘'],
  },
  events: ['footstep', 'land', 'break.wood'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  extentMax: 3.55,
  params: {
    leafSize: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Scale of the dry leaf at the centre of the puff.',
    },
    puffCount: {
      default: 14,
      min: 5,
      max: 30,
      about: 'Number of billowing dust clouds erupting around the leaf.',
    },
    puffSize: {
      default: 1,
      min: 0.55,
      max: 1.65,
      about: 'Radius of each billowing dust puff cloud.',
    },
    dustSpread: {
      default: 1,
      min: 0.55,
      max: 1.6,
      about: 'How far the dust puffs, ground ring and crumbs burst outward.',
    },
    crumbCount: {
      default: 10,
      min: 3,
      max: 24,
      about: 'Number of dry brittle leaf flakes and crumbs tumbling away.',
    },
    gravity: {
      default: 2.2,
      min: 0.4,
      max: 5.5,
      about: 'Downward gravity pulling the dust puffs and dry crumbs back to the floor.',
    },
    uncurl: {
      default: 0,
      min: 0,
      max: 1,
      about: 'How fully the curled dry leaf unrolls open and shifts into its fresh secondary colour; 0 keeps a curled dry leaf.',
    },
  },
  variants: {
    uncurlGreen: {
      about: 'A dry curled brown leaf smoothly uncurling open into lush fresh green with bright sprouting veins and light pollen.',
      colors: ['#8c5a2b', '#2eb845', '#c8ff66'],
      params: { uncurl: 1, leafSize: 1.35, puffCount: 6, puffSize: 0.72, dustSpread: 0.92, crumbCount: 4, gravity: 1.2 },
      parts: { dustRing: { off: true } },
      speed: 0.82,
      pitch: 1.25,
    },
    autumnCrunch: {
      about: 'A crisp rust-brown autumn leaf crumbling in a thick warm ochre dust cloud with extra tumbling flakes.',
      colors: ['#a3602a', '#6b3b17', '#e6c28b'],
      params: { leafSize: 1.15, puffCount: 24, puffSize: 1.32, dustSpread: 1.28, crumbCount: 18, gravity: 2.8, uncurl: 0 },
      pitch: 0.84,
    },
    ashWither: {
      about: 'A scorched dry leaf bursting into light buoyant grey-violet ash clouds with no heavy ground ring.',
      colors: ['#8c7d99', '#4a3d59', '#e2d9f3'],
      params: { puffCount: 20, puffSize: 1.22, dustSpread: 1.15, crumbCount: 12, gravity: 0.55, uncurl: 0 },
      parts: { dustRing: { off: true } },
      pitch: 1.15,
    },
    dewRevive: {
      about: 'A parched leaf opening into cool emerald-teal with gentle glistening motes and minimal ground dust.',
      colors: ['#7a5e44', '#22c4a8', '#aef9ff'],
      params: { uncurl: 0.92, leafSize: 1.25, puffCount: 6, puffSize: 0.68, dustSpread: 0.85, crumbCount: 4, gravity: 1.1 },
      speed: 0.88,
      pitch: 1.35,
    },
    ventCrumbs: {
      about: 'A short puff of pale dust carries toasted crumbs up and out from a vent opening.',
      colors: ['#c58c50', '#7e4725', '#f3d39b'],
      params: { leafSize: 0.55, puffCount: 26, puffSize: 1.6, dustSpread: 0.7, crumbCount: 18, gravity: 1.4 },
      parts: { leaf: { off: true }, dustRing: { off: true }, crumbs: { size: 1.45 }, motes: { size: 0.65 } },
      glow: 0,
      speed: 1.12,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
