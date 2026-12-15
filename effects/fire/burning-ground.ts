import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';
import { scorchedGround } from '../../shapes/burning-ground.ts';

type Params = 'radius' | 'patches' | 'flameHeight' | 'flameSize' | 'crawl' | 'embers' | 'smoke' | 'glowFloor';

const UP = Math.PI / 2;
/** Two-second crawl cycle: 30 frames at 15 fps (toon) and 24 frames at 12 fps (pixel), so stepped loops match cleanly. */
const PERIOD = 2;
/** Release over 0.65 s: scattered patches die out one by one over ~0.6 s, leaving lingering embers. */
const RELEASE = 0.65;
/** Flat-theme intro (> attack 0.14 s) so the scorched bed grows in cleanly without a frame-0 alpha ghost. */
const OPEN = 0.16;
const GROUPS = 4;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Ground quad stays full-size while patches extinguish one by one via p_alive (1..0.22), then drops to 0 once empty. */
const bedQuadClose = keys([0, 1], [0.78, 1], [0.8, 0]);

/** Staggered patch-group shutdown curve so groups 0..3 extinguish one by one across 0..0.48 s of the release. */
function groupClose(group: number): (e: number) => number {
  const start = group * 0.16;
  const end = start + 0.24;
  return (e) => 1 - ease.in(clamp01((e - start) / (end - start)));
}

/** Shared builder for normal and reduced-motion (`calm`) versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const patchCount = Math.round(fx.p.patches);
  const fH = fx.p.flameHeight;
  const fS = fx.p.flameSize;
  const crawl = fx.p.crawl;
  const smokeStr = fx.p.smoke;
  const floorStr = fx.p.glowFloor;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const isPixel = fx.look.theme.pixel > 0;

  // Pick 'core' for the hot centre when it is lighter than 'primary'; on light backdrops where neon turns core deep blue,
  // keep the flame heart in 'primary' so flames stay fiery instead of getting a dark blue core.
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';

  // Generate well-spaced scattered patch positions across the wide ground footprint using golden-angle spacing + jitter.
  // Vertical spread (0.48 * R) sits squarely inside both top-down ground views and side-view (squash 0.45) ground beds.
  const baseAngle = fx.rand.next() * TAU;
  const groupPatches: Array<Array<readonly [number, number]>> = [[], [], [], []];
  for (let i = 0; i < patchCount; i += 1) {
    const frac = (i + 0.5) / patchCount;
    const dist = R * 0.78 * Math.sqrt(frac);
    const angle = baseAngle + i * 2.3999632 + (fx.rand.next() - 0.5) * 0.45;
    const px = Math.cos(angle) * dist;
    const py = Math.sin(angle) * dist * 0.48;
    const bucket = groupPatches[i % GROUPS];
    if (bucket) bucket.push([px, py]);
  }

  // ---- 1. Scorched, glowing floor with crawling patch beds (space: 'ground')

  const groundSize = R * 1.24;
  const groundParams = {
    radius: 0.82,
    patches: Math.min(8, patchCount),
    floor: floorStr,
    crawl: calm ? 0.25 : crawl,
    grow: 1,
    alive: 1,
    motion: calm ? 0 : 1,
  };
  const groundClose = {
    size: bedQuadClose,
    p: { alive: ramp(1, 0) },
  };

  if (flat) {
    fx.shape(scorchedGround, {
      name: 'ground',
      loop: false,
      dur: OPEN,
      space: 'ground',
      pos: [0, 0],
      size: groundSize,
      color: 'primary',
      color2: 'secondary',
      color3: fx.recoloured('ground') ? 'accent' : hot,
      glow: 0.1,
      alpha: (u) => u >= 1 - 1e-8 ? 0 : 1,
      p: { ...groundParams, grow: ramp(0.28, 1, ease.outCubic) },
      close: groundClose,
    });
  }

  fx.shape(scorchedGround, {
    name: 'ground',
    at: flat ? OPEN : 0,
    space: 'ground',
    pos: [0, 0],
    size: groundSize,
    color: 'primary',
    color2: 'secondary',
    color3: fx.recoloured('ground') ? 'accent' : hot,
    glow: soft ? 0.55 : 0.1,
    alpha: 1,
    p: groundParams,
    close: groundClose,
  });

  // ---- 2. Low dancing flames in scattered patches, flaring on staggered rhythms & dying out one by one on stop

  // Shorter emit windows at higher `crawl` make patches flare up and die back more dramatically across the 2 s cycle.
  const emitSpan = calm ? 1.85 : clamp01(1.0 - (crawl - 0.2) * 0.34) * 1.15 + 0.72;
  // Flame tongues point upward with plump base on the floor and tapered tip rising: 'drop' has belly at +x and tip at -x,
  // so adding PI to velocity rotation seats the fat base downward and points the sharp flame tip upward!
  const pointTipUp = (p: Particle): void => { p.rot += Math.PI; };
  // The bright foot of a flame lasts through its growth before it
  // cools from the middle colour to the smoky tip.
  const tongue: readonly Role[] = fx.recoloured('flames')
    ? ['accent', 'accent', 'primary', 'secondary']
    : [hot, 'primary', 'secondary'];

  const tonguesPerPatch = 5.5 + 1.5 * Math.min(fH, 1.5);
  const aspectMin = 1.05 + 0.24 * fH;
  const aspectMax = 1.42 + 0.36 * fH;

  for (let g = 0; g < GROUPS; g += 1) {
    const coords = groupPatches[g];
    for (const [x, y] of coords ?? []) {
      const closeGroup = { size: groupClose(g) };
      fx.sprites({
        name: 'flames',
        sprite: 'drop',
        at: g * 0.26,
        dur: PERIOD,
        count: tonguesPerPatch * n,
        emit: emitSpan,
        life: [0.3, 0.5],
        from: { shape: 'box', w: 0.3, h: 0.1, at: [x, y + 0.08] },
        dir: UP,
        spread: 0.34,
        speed: [0.42 * fH, 0.92 * fH],
        gravity: -2.2 * fH,
        drag: 1.55,
        size: [0.165 * fS, 0.275 * fS],
        aspect: [aspectMin, aspectMax],
        rot: 'velocity',
        sizeOver: keys([0, 0.42], [0.22, 1.08], [0.76, 0.85], [1, 0]),
        alpha: soft ? 0.94 : 1,
        alphaOver: fade(0.08, 0.28),
        wobble: calm ? undefined : { amp: 0.07, freq: 4.5 },
        color: tongue,
        glow: soft ? 0.9 : 0.16,
        each: pointTipUp,
        close: closeGroup,
      });
    }
  }

  // ---- 3. Opening flicker (loop: false): immediate scattered low tongues so frame 0 reads clearly in every theme

  const allPatches = groupPatches.flat();
  for (const [x, y] of allPatches) {
    fx.sprites({
      name: 'flames',
      loop: false,
      sprite: 'drop',
      count: Math.max(6 / patchCount, 1.8) * n,
      emit: 0.06,
      life: [0.28, 0.44],
      from: { shape: 'box', w: 0.3, h: 0.1, at: [x, y + 0.08] },
      dir: UP,
      spread: 0.36,
      speed: [0.42 * fH, 0.88 * fH],
      gravity: -2.0 * fH,
      drag: 1.6,
      size: [0.16 * fS, 0.25 * fS],
      aspect: [aspectMin, aspectMax],
      rot: 'velocity',
      sizeOver: keys([0, 0.6], [0.2, 1], [0.78, 0.84], [1, 0]),
      alphaOver: fade(0.04, 0.28),
      color: tongue,
      glow: soft ? 0.9 : 0.16,
      each: pointTipUp,
    });
  }

  // ---- 4. Embers drifting up across the area (and lingering embers left behind when stopped)

  const emberRate = fx.p.embers * n;
  const emberRise = 0.68 + 0.35 * fH;
  if (emberRate > 0) {
    fx.sprites({
      name: 'embers',
      sprite: 'spark',
      rate: emberRate,
      life: [0.65, 1.0],
      from: { shape: 'box', w: 1.65 * R, h: 0.82 * R, at: [0, 0.1] },
      dir: UP,
      spread: 0.52,
      speed: [0.4 * emberRise, 0.92 * emberRise],
      gravity: -1.05 * emberRise,
      drag: 0.72,
      size: [0.052, 0.084],
      aspect: [1.15, 1.9],
      sizeOver: keys([0, 0.35], [0.16, 1], [0.75, 0.85], [1, 0]),
      alphaOver: fade(0.1, 0.28),
      wobble: calm ? undefined : { amp: 0.12, freq: 2.4 },
      color: [hot, 'primary', 'accent'],
      glow: soft ? 0.95 : 0.22,
      // Embers linger longer than the dying patches before shrinking cleanly away before RELEASE ends.
      close: { size: keys([0, 1], [0.62, 0.85], [0.88, 0]) },
    });

    // Extra embers lifting off the extinguishing patches on stop, finished cleanly by 0.54 s < RELEASE (0.65 s).
    fx.sprites({
      name: 'embers',
      when: 'stop',
      sprite: 'mote',
      count: Math.max(8, Math.round(fx.p.embers * 0.65)) * n,
      emit: 0.3,
      life: [0.18, 0.24],
      from: { shape: 'box', w: 1.55 * R, h: 0.78 * R, at: [0, 0.12] },
      dir: UP,
      spread: 0.5,
      speed: [0.8 * emberRise, 1.5 * emberRise],
      gravity: -1.35 * emberRise,
      drag: 0.78,
      size: [0.055, 0.085],
      sizeOver: keys([0, 0.55], [0.22, 1], [0.75, 0.88], [1, 0]),
      alphaOver: fade(0.05, 0),
      wobble: calm ? undefined : { amp: 0.08, freq: 2.2 },
      color: [hot, 'primary', 'secondary'],
      glow: soft ? 0.92 : 0.22,
    });
  }

  // ---- 5. Thin smoke rising and drifting above the burning patches

  if (smokeStr > 0) {
    // Pixel themes turn alpha 0.2..0.6 into a coarse checkerboard; keep pixel smoke solid (>= 0.85) and smaller,
    // leaving cleanly by size instead of alpha so there is zero dithering over the flames.
    fx.sprites({
      name: 'smoke',
      sprite: 'puff',
      rate: (isPixel ? 2.5 + 3 * smokeStr : 4 + 5.5 * smokeStr) * n,
      life: [0.75, 1.0],
      from: { shape: 'box', w: 1.58 * R, h: 0.76 * R, at: [0, 0.22] },
      dir: UP,
      spread: 0.55,
      speed: [0.35 * emberRise, 0.7 * emberRise],
      gravity: -0.82 * emberRise,
      drag: 1.12,
      size: isPixel
        ? [0.095 * (0.75 + 0.16 * smokeStr), 0.15 * (0.75 + 0.16 * smokeStr)]
        : [0.14 * (0.75 + 0.18 * smokeStr), 0.24 * (0.75 + 0.18 * smokeStr)],
      sizeOver: keys([0, 0.3], [0.24, 0.95], [0.78, 1.08], [1, 0]),
      alpha: isPixel ? 0.88 : soft ? clamp01(0.18 + 0.1 * smokeStr) : clamp01(0.68 + 0.14 * smokeStr),
      alphaOver: isPixel ? fade(0.08, 0.12) : fade(0.18, 0.4),
      rot: [0, TAU],
      spin: calm ? 0 : [-0.8, 0.8],
      wobble: calm ? undefined : { amp: 0.12, freq: 1.4 },
      color: fx.recoloured('smoke') ? ['secondary', 'primary', 'secondary'] : ['secondary', 'dark', 'dark'],
      glow: 0,
      close: { size: keys([0, 1], [0.46, 0]) },
    });
  }

  // ---- 6. Warm flickering ground light

  fx.light({
    name: 'light',
    pos: [0, 0.35],
    color: 'primary',
    intensity: (u) => 0.7 + 0.2 * (calm ? 0 : Math.sin(u * TAU * 3) * 0.5 + 0.5 * Math.cos(u * TAU * 2)) * Math.min(crawl, 1.5),
    radius: R * 2.4 + 1.2,
    close: { alpha: fall(0.1, ease.out) },
  });

  // ---- Sound & camera feel

  fx.sound('whoosh', { volume: 0.55, pitch: 0.72 });
  fx.sound('rain', { loop: true, volume: 0.34, pitch: 0.75 });
  fx.sound('pop', { at: 0.35, volume: 0.26, pitch: 1.25 });
  fx.sound('whoosh', { when: 'stop', volume: 0.42, pitch: 0.88 });
  if (!calm) {
    fx.feel({ shake: 0.03 });
  }
}

export default defineEffect({
  id: 'fire.burning-ground',
  title: 'Burning ground',
  category: 'fire',
  use: 'An area of ground is ablaze with crawling patches of low fire, glowing scorched earth, drifting embers and thin smoke. Play it centred on the burning area and stop it when the fire dies out.',
  find: {
    en: ['burning ground', 'fire patch', 'napalm', 'firebomb', 'ground fire', 'burning field', 'scorch', 'flaming floor', 'hazard fire', 'ember bed'],
    zh: ['燃烧地面', '地面起火', '火海', '灼烧地面', '火焰区域', '凝固汽油', '焦土'],
  },
  events: ['fire.burn', 'debuff.burn'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.14,
  extent: 2.35,
  center: [0, 0.25],
  extentMax: 4.3,
  elemental: true,
  params: {
    radius: { default: 1.65, min: 0.8, max: 3.0, about: 'Radius of the burning ground area in units; 1.65 covers a wide patch several characters across.' },
    patches: { default: 8, min: 3, max: 16, about: 'Number of small scattered flame patches crawling across the ground; rounded to a whole number.' },
    flameHeight: { default: 1, min: 0.45, max: 2.0, about: 'Height of the low dancing flames: 0.45 is smouldering low tongues, 2 is lively knee-high fire.' },
    flameSize: { default: 1, min: 0.5, max: 1.8, about: 'Thickness and size of each licking flame tongue.' },
    crawl: { default: 1, min: 0.2, max: 2.0, about: 'How strongly the scattered patches flare up and die down on their own rhythms.' },
    embers: { default: 20, min: 0, max: 50, about: 'Glowing embers drifting upward across the burning area per second, 0 for none.' },
    smoke: { default: 1, min: 0, max: 2.2, about: 'Amount of thin smoke rising and drifting off the burning ground; 0 leaves clean flames.' },
    glowFloor: { default: 1, min: 0, max: 2, about: 'Brightness of the scorched glowing floor and ember fissures between the patches; 0 hides the scorched bed.' },
  },
  variants: {
    napalm: {
      about: 'Sticky scorching chemical fire: wide blazing orange patches, thicker flames, dense embers and heavy drifting smoke.',
      colors: ['#ff881a', '#b31f00', '#fff07a'],
      params: { radius: 2.3, patches: 12, flameHeight: 1.45, flameSize: 1.3, smoke: 1.8, embers: 34 },
    },
    wildfire: {
      about: 'Fast-crawling grassfire: a wide field of rapidly flaring patches driven sideways by wind with a shower of sparks.',
      colors: ['#ff6a00', '#9e1c00', '#ffd84a'],
      params: { radius: 2.6, patches: 15, flameHeight: 0.9, crawl: 1.8, embers: 42, smoke: 0.6 },
      speed: 1.35,
      wind: 2.2,
    },
    smoulder: {
      about: 'Dying coals after a blaze: very low sparse flames over a bright cracked coal bed with lazy smoke and drifting embers.',
      colors: ['#ff4d1a', '#661208', '#ffad5c'],
      params: { patches: 5, flameHeight: 0.5, flameSize: 0.75, glowFloor: 1.7, embers: 28, smoke: 1.5 },
      speed: 0.7,
    },
    hellfire: {
      about: 'Cursed violet-crimson ground: eerie supernatural flames with jagged diamond embers, glowing fissures and no smoke.',
      colors: ['#d63bff', '#5c0866', '#ff9cf0'],
      shapes: { spark: 'diamond', mote: 'diamond' },
      params: { patches: 10, flameHeight: 1.35, glowFloor: 1.5, smoke: 0 },
      parts: { smoke: { off: true } },
    },
    campfire: {
      about: 'A compact burning patch: tight radius with four lively warm patches and clean sparks for a small hazard tile.',
      params: { radius: 0.9, patches: 4, flameHeight: 1.15, embers: 14, smoke: 0.7 },
      volume: 0.7,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
