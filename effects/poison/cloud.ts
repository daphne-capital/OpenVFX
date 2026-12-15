import { bump, clamp01, defineEffect, ease, fade, keys, pulse, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Rgb, Role } from '../../core/index.ts';
import { toxicCloud, toxicGround } from '../../shapes/poison-cloud.ts';

type Params = 'radius' | 'height' | 'density' | 'churn' | 'spill' | 'bubbles' | 'motes' | 'puffSize';

const UP = Math.PI / 2;
/** Three seconds: a whole number of drawings in toon (45 at 15 fps) and pixel (36 at 12 fps), so loops never stutter. */
const PERIOD = 3;
/** Seconds the toxic gas bank takes to billow open from the floor (grows by size so flat themes have no alpha ghost). */
const OPEN = 0.3;
/** Seconds after stop() for the cloud to thin outward and lift away cleanly. */
const RELEASE = 1.0;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Shared builder for full and reduced-motion poison cloud. */
function make(fx: Fx<Params>, calm: boolean): void {
  const R = fx.p.radius;
  const H = fx.p.height;
  const dens = fx.p.density;
  const churn = calm ? fx.p.churn * 0.35 : fx.p.churn;
  const spill = fx.p.spill;
  const pSz = fx.p.puffSize;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const coarse = fx.look.solid > 0;
  const solid = fx.look.solid;

  // Keep highlight near-white on dark/mid backdrops, or main `good` green on light backdrops where core shifts hue.
  const coreRgb = fx.look.rgb.core;
  const hot: Role = lum(coreRgb) > lum(fx.look.rgb.good) && Math.min(coreRgb[0], coreRgb[1], coreRgb[2]) > 0.55 ? 'core' : 'good';

  // On light palettes the bright role falls back to the gas hue. Shade the suspended
  // droplets in that case, so their rims survive even on a solid bank of the same paint.
  const shade = (p: Particle): void => {
    p.rgb[0] *= 0.47;
    p.rgb[1] *= 0.47;
    p.rgb[2] *= 0.47;
  };
  const shadeBubbles = hot === 'good' && !fx.recoloured('bubbles', true) ? shade : undefined;
  const shadeMotes = hot === 'good' && !fx.recoloured('motes', true) ? shade : undefined;

  // Particle budget cap so combined high density and intensity 3 stay comfortably inside budgets.
  const puffBase = (calm ? 12 : 24) * dens * (R / 2);
  const spillBase = (calm ? 5 : 14) * dens * spill * (R / 2);
  const bubbleBase = (calm ? 0.5 : 1) * fx.p.bubbles;
  const moteBase = (calm ? 0.6 : 1) * fx.p.motes * dens;
  const est = (puffBase * 1.5 + spillBase * 1.5 + bubbleBase * 1.3 + moteBase * 1.5) * n;
  const cap = 750 * Math.min(2, Math.max(1, n));
  const k = n * Math.min(1, cap / Math.max(1e-6, est));

  // On stop(): the cloud thins outward and lifts away cleanly before release ends (no ghosts in toon or pixel).
  const puffPaint: Role | readonly Role[] = fx.recoloured('puffs') ? ['primary', 'secondary', 'accent', 'core'] : 'good';
  const cloudClose = {
    size: keys([0, 1], [0.45, 1.12], [0.84, 0]),
    alpha: soft ? keys([0, 1], [0.18, 0.9], [0.85, 0]) : keys([0, 1], [0.80, 1], [0.86, 0]),
    p: {
      keep: keys([0, 1], [0.78, 0.05], [0.84, 0]),
      spread: ramp(1, 1.32, ease.outCubic),
      lift: ramp(1, 2, ease.outCubic),
    },
  };
  const groundClose = {
    size: keys([0, 1], [0.35, 1.14], [0.82, 0]),
    alpha: soft ? keys([0, 1], [0.15, 0.85], [0.84, 0]) : keys([0, 1], [0.78, 1], [0.84, 0]),
    p: { keep: keys([0, 1], [0.80, 0]) },
  };
  const puffClose = solid > 0
    ? { size: keys([0, 1], [0.35, 0.85], [0.76, 0]) }
    : { alpha: keys([0, 1], [0.2, 0.88], [0.82, 0]), size: keys([0, 1], [0.45, 1.15], [0.84, 0]) };
  const shrinkOut = { size: keys([0, 1], [0.38, 0]) };

  // Keep rolling puffs safely inside the declared radius even under wobble and spill.
  const boundX = R * 1.24;
  const clipPuff = (p: Particle): void => {
    const sideF = ease.smooth(clamp01((boundX - Math.abs(p.x)) / 0.55));
    const botF = ease.smooth(clamp01((p.y + 0.45) / 0.4));
    const clip = sideF * botF;
    if (solid > 0) {
      if (clip <= 0.1) p.alpha = 0;
      else p.size *= clip ** 0.55;
    } else {
      p.alpha *= clip;
    }
  };

  // ---- 1. Subtle creeping toxic ground mist tucked right beneath the churning puffs.
  const groundWave = calm ? 0.02 : 0.06 * Math.min(1.6, churn);
  fx.shape(toxicGround, {
    name: 'ground',
    space: 'ground',
    dur: PERIOD,
    pos: [0, 0.12],
    size: [R * 1.12, R * 0.54],
    color: fx.recoloured('ground') ? 'secondary' : 'good',
    color2: 'primary',
    glow: soft ? 0.48 : 0.08,
    alpha: soft ? (u) => 0.7 + 0.14 * pulse(1)(u) : 1,
    p: { radius: 0.78, wave: groundWave, keep: 1, opening: OPEN, solid: coarse ? 1 : 0 },
    close: groundClose,
  });

  // ---- 2. Heavy churning toxic gas bank with a deeper inner shade.
  const cloudW = R * 1.16;
  const cloudH = H * 0.74;
  const cloudBillow = Math.min(1.5, 0.78 + 0.22 * dens);
  const cloudBaseAlpha = Math.min(0.92, 0.68 + 0.18 * Math.min(1.5, dens));
  fx.shape(toxicCloud, {
    name: 'cloud',
    dur: PERIOD,
    pos: [0, H * 0.36],
    size: [cloudW, cloudH],
    color: fx.recoloured('cloud') ? 'primary' : 'good',
    color2: 'secondary',
    color3: fx.recoloured('cloud') ? 'accent' : hot,
    glow: soft ? 0.48 : 0.06,
    alpha: soft ? (u) => cloudBaseAlpha * (0.9 + 0.1 * pulse(1)(u)) : 1,
    p: { churn, billow: cloudBillow, keep: 1, spread: 1, lift: 1, opening: OPEN, solid: coarse ? 1 : 0 },
    close: cloudClose,
  });

  // ---- 3. Heavy rolling puffs churning over each other and spilling slowly at the edges.
  // Lives divide PERIOD = 3 s (1.5 s max -> 2 cycles per period) so the loop closes seamlessly.
  // Soft themes use plush 'disc' + 'puff' cloud volume (avoiding tiny spiky pinwheels); flat themes use themed 'puff'.
  // A low, crowded bank needs smaller lobes to preserve the crest and the bubbles.
  const lobeSize = pSz / (1 + 0.33 * Math.max(0, pSz * Math.sqrt(dens / H) - 1));
  const puffSprite = soft ? 'disc' : 'puff';
  fx.sprites({
    name: 'puffs',
    sprite: puffSprite,
    rate: puffBase * k,
    life: [1.1, 1.5],
    from: { shape: 'box', w: R * 1.62, h: H * 0.56, at: [0, H * 0.36] },
    dir: UP,
    spread: Math.PI * 1.25,
    speed: [0.3 * churn, 0.72 * churn],
    gravity: -0.42 * Math.max(0.5, H / 1.6),
    drag: 1.35,
    wobble: calm ? undefined : { amp: 0.28 * Math.min(1.6, churn), freq: 0.9 },
    size: [0.42 * lobeSize * (soft ? 1.25 : 0.92), 0.72 * lobeSize * (soft ? 1.25 : 0.92)],
    sizeOver: keys([0, 0.3], [0.22, 1], [0.72, 1.08], [1, 0.16]),
    rot: [0, TAU],
    spin: calm ? [-0.35, 0.35] : [-1.3 * churn, 1.3 * churn],
    color: puffPaint,
    alpha: coarse ? 1 : soft ? 0.34 : 0.9,
    alphaOver: fade(0.2, 0.4),
    glow: soft ? 0.22 : 0.04,
    each: clipPuff,
    close: puffClose,
  });

  // Heavy gas spilling slowly outward along the low cloud perimeter (ground-hugging box so wide, low fog never forms a high ring).
  if (spillBase > 0) {
    // Emit from the two sides so the edge flow starts outward while the
    // particle engine retains the final say over forces and floor contact.
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'puffs',
        sprite: puffSprite,
        rate: spillBase * k * 0.5,
        life: [1.0, 1.5],
        from: { shape: 'box', w: R * 0.92, h: H * 0.32, at: [side * R * 0.49, H * 0.16] },
        dir: side < 0 ? Math.PI : 0,
        spread: 0.95,
        speed: [0.3 * spill, 0.85 * spill],
        gravity: 0.36,
        drag: 1.75,
        wobble: calm ? undefined : { amp: 0.16 * churn, freq: 0.8 },
        size: [0.34 * lobeSize * (soft ? 1.2 : 0.86), 0.58 * lobeSize * (soft ? 1.2 : 0.86)],
        sizeOver: keys([0, 0.28], [0.2, 1], [0.75, 0.96], [1, 0.12]),
        rot: [0, TAU],
        spin: calm ? [-0.3, 0.3] : [-1.0, 1.0],
        color: puffPaint,
        alpha: coarse ? 1 : soft ? 0.28 : 0.84,
        alphaOver: fade(0.18, 0.44),
        glow: soft ? 0.18 : 0.04,
        each: clipPuff,
        close: puffClose,
      });
    }
  }

  // On stop(): dispersing wisps thin outward and lift away as the toxic bank breaks up.
  fx.sprites({
    name: 'puffs',
    when: 'stop',
    sprite: puffSprite,
    count: Math.max(8, Math.round(18 * Math.sqrt(dens) * Math.sqrt(n))),
    emit: 0.22,
    life: [0.46, 0.68],
    from: { shape: 'box', w: R * 1.5, h: H * 0.45, at: [0, H * 0.42] },
    dir: UP,
    spread: 1.15,
    speed: [0.85, 1.65],
    gravity: -1.75,
    drag: 1.15,
    size: [0.3 * lobeSize * (soft ? 1.2 : 0.84), 0.52 * lobeSize * (soft ? 1.2 : 0.84)],
    sizeOver: keys([0, 0.85], [0.45, 1.12], [0.85, 0.45], [1, 0]),
    rot: [0, TAU],
    spin: [-1.1, 1.1],
    color: puffPaint,
    alpha: coarse ? 1 : soft ? 0.34 : 0.86,
    alphaOver: fade(0.08, 0.52),
    glow: soft ? 0.24 : 0.04,
    each: clipPuff,
  });

  // ---- 4. Small toxic bubbles rising from the floor beneath and popping.
  if (bubbleBase > 0) {
    // Heavy-outline toon themes turn thin 'ring' marks black; 'disc' keeps shiny bright toxic bubbles there.
    const bubbleSprite = fx.look.outline > 0.08 ? 'disc' : 'ring';
    const bSize = pSz * (fx.look.outline > 0.08 ? 0.82 : 1.12);
    fx.sprites({
      name: 'bubbles',
      sprite: bubbleSprite,
      rate: bubbleBase * k,
      life: [0.72, 1.0],
      from: { shape: 'box', w: R * 1.5, h: 0.24, at: [0, 0.12] },
      dir: UP,
      spread: 0.25,
      speed: [0.36, 0.76],
      gravity: -1.7 * Math.max(0.6, H / 1.6),
      drag: 0.85,
      wobble: calm ? undefined : { amp: 0.1, freq: 2.2 },
      size: [0.105 * bSize, 0.18 * bSize],
      // Swell up smoothly, puff right before popping, then snap cleanly to 0.
      sizeOver: keys([0, 0.25], [0.18, 0.82], [0.82, 1.08], [0.94, 1.28], [1, 0]),
      color: fx.look.outline > 0.08 ? [hot, hot, 'good'] : [hot, 'good', 'good'],
      each: shadeBubbles,
      alpha: coarse ? 1 : 0.94,
      alphaOver: fade(0.1, 0.08),
      glow: soft ? 0.84 : 0.12,
      close: shrinkOut,
    });

    // Tiny droplets spraying where bubbles pop mid-cloud (skipped in reduced motion).
    if (!calm) {
      fx.sprites({
        name: 'bubbles',
        sprite: 'mote',
        rate: bubbleBase * 0.9 * k,
        life: [0.22, 0.3],
        from: { shape: 'box', w: R * 1.45, h: H * 0.45, at: [0, H * 0.62] },
        dir: UP,
        spread: Math.PI * 1.6,
        speed: [0.65, 1.4],
        gravity: 3.6,
        drag: 1.5,
        size: [0.05 * pSz, 0.08 * pSz],
        sizeOver: keys([0, 1], [0.65, 0.7], [1, 0]),
        color: [hot, 'good'],
        each: shadeBubbles,
        alpha: coarse ? 1 : 0.9,
        alphaOver: fade(0.05, 0.4),
        glow: soft ? 0.86 : 0.12,
        close: shrinkOut,
      });
    }
  }

  // ---- 5. Faintly glowing toxic motes drifting inside the gas.
  if (moteBase > 0) {
    fx.sprites({
      name: 'motes',
      sprite: 'mote',
      rate: moteBase * k,
      life: [1.0, 1.5],
      from: { shape: 'box', w: R * 1.75, h: H * 0.85, at: [0, H * 0.48] },
      dir: UP,
      spread: 0.85,
      speed: [0.16, 0.44],
      gravity: -0.45,
      drag: 0.9,
      wobble: calm ? undefined : { amp: 0.18 * Math.min(1.5, churn), freq: 1.15 },
      size: [0.07 * (soft ? 1.4 : 1.0), 0.12 * (soft ? 1.4 : 1.0)],
      sizeOver: bump(0.45),
      color: [hot, 'good', 'good'],
      each: shadeMotes,
      alpha: coarse ? 1 : 0.9,
      alphaOver: fade(0.22, 0.35),
      glow: soft ? 0.95 : 0.18,
      close: shrinkOut,
    });
  }

  // ---- 6. Eerie low toxic glow lighting the ground beneath the cloud.
  fx.light({
    name: 'light',
    pos: [0, H * 0.35],
    color: 'good',
    intensity: (u) => 0.65 + 0.25 * pulse(1)(u),
    radius: R * 2.3,
    close: { alpha: keys([0, 1], [0.8, 0]) },
  });

  // ---- Audio: heavy gas roll-in, low simmering loop while active, subtle bubble pop and dispersal sigh on stop.
  fx.sound('whoosh', { at: 0, volume: 0.45, pitch: 0.62 });
  fx.sound('portal', { loop: true, volume: Math.min(0.55, 0.22 + 0.12 * dens), pitch: 0.68 });
  if (bubbleBase > 0) fx.sound('pop', { volume: 0.3, pitch: 1.35 });
  fx.sound('whoosh', { when: 'stop', volume: 0.4, pitch: 0.95 });
}

export default defineEffect({
  id: 'poison.cloud',
  title: 'Poison cloud',
  category: 'poison',
  use: 'A lingering cloud of toxic gas churns low over a ground area: play it at the ground centre of the zone and stop it when the hazard clears.',
  find: {
    en: ['poison cloud', 'toxic cloud', 'gas cloud', 'miasma', 'venom fog', 'acid cloud', 'noxious gas', 'plague cloud', 'poison zone'],
    zh: ['毒云', '毒雾', '毒气云', '剧毒迷雾', '瘴气', '酸雾', '毒气区域'],
  },
  events: ['debuff.poison'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0,
  extent: 2.9,
  // Centred slightly above the floor to frame the low ground mist, churning bank and rising dispersal wisps.
  center: [0, 0.7],
  // At radius 4, height 3 and puffSize 1.6, the churning cloud and edge spill reach ~5.5 units from (0, 0.7).
  extentMax: 5.8,
  params: {
    radius: { default: 2, min: 1, max: 4, about: 'Radius of the ground area the toxic cloud covers, in units.' },
    height: { default: 1.6, min: 0.8, max: 3, about: 'How high the heavy gas bank billows above the floor, in units.' },
    density: { default: 1, min: 0.3, max: 2.2, about: 'Thickness of the churning gas puffs and toxic motes: 0.3 is a thin haze, 2.2 a choking fog.' },
    churn: { default: 1, min: 0.2, max: 2.2, about: 'How vigorously the puffs roll, swirl and billow over one another.' },
    spill: { default: 1, min: 0, max: 2, about: 'How much heavy gas spills slowly outward around the cloud edge; 0 keeps a tight perimeter.' },
    bubbles: { default: 12, min: 0, max: 32, about: 'Small toxic bubbles rising from the floor and popping per second; 0 for none.' },
    motes: { default: 14, min: 0, max: 36, about: 'Faintly glowing spores and motes drifting inside the gas per second; 0 for none.' },
    puffSize: { default: 1, min: 0.55, max: 1.6, about: 'Size of the rolling heavy gas puffs and rising bubbles.' },
  },
  variants: {
    miasma: {
      about: 'A brooding violet curse miasma: tall, slow dark-purple fumes with glowing lavender spores and no bubbles.',
      colors: ['#8f4dff', '#35116e', '#d6b3ff', '#f4ebff'],
      speed: 0.75,
      params: { height: 2.2, density: 1.4, churn: 0.65, bubbles: 0, motes: 28 },
    },
    acidMist: {
      about: 'A fierce lime-yellow caustic vapour boiling briskly with thick rising bubbles and heavy edge spill.',
      colors: ['#a8f528', '#3e6e0a', '#f0ff7a', '#fbffe6'],
      glow: 1.25,
      params: { density: 1.5, churn: 1.8, spill: 1.7, bubbles: 28 },
    },
    plagueFog: {
      about: 'A wide, low-creeping mustard-amber blight clinging close to the ground across a broad zone.',
      colors: ['#c8b532', '#5c4e0d', '#f5e88a', '#fffbe0'],
      params: { radius: 3.5, height: 1, density: 1.35, spill: 1.8, bubbles: 6 },
    },
    sporeCloud: {
      about: 'A tall, airy cloud of glowing teal fungal spores floating lazily with light wisps and bright motes.',
      colors: ['#32d9b8', '#115954', '#9effeb', '#ebfffb'],
      params: { height: 2.6, density: 0.55, motes: 34, bubbles: 4, puffSize: 0.75 },
      parts: { ground: { opacity: 0.5 } },
    },
    seep: {
      about: 'A small, quiet toxic vent creeping from a crack: tight radius, slow churn and sparse rising bubbles.',
      params: { radius: 1.1, height: 0.95, density: 0.6, churn: 0.5, spill: 0.4, bubbles: 6, motes: 6 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
