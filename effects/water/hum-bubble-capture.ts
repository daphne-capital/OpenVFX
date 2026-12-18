import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import {
  humWaveRings,
  iridescentHumBubble,
  reedBubbleWand,
  soapFilmDish,
} from '../../shapes/water-hum-bubble-capture.ts';

type Params =
  | 'filmThickness'
  | 'blowStrength'
  | 'bubbleSize'
  | 'wobble'
  | 'iridescence'
  | 'humRings'
  | 'soapDrops'
  | 'miniBubbles';

// Complete physical beat: dip & lift (0..0.34 s) -> blow & pinch-off (0.16..0.76 s) -> hum hover & crisp pop (0.76..1.55 s).
const DUR = 1.55;

function make(fx: Fx<Params>, calm: boolean): void {
  const thick = fx.p.filmThickness;
  const blow = fx.p.blowStrength;
  const bSize = fx.p.bubbleSize;
  const wob = calm ? fx.p.wobble * 0.28 : fx.p.wobble;
  const iri = fx.p.iridescence;
  const ringStr = fx.p.humRings;
  const dropCount = Math.round(fx.p.soapDrops * fx.intensity);
  const miniCount = Math.round(fx.p.miniBubbles * fx.intensity);
  const phase = fx.rand.next();

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Generous hero framing: soap dish & reed wand on the left; hummed breath pushes the swelling bubble outward along +x.
  const wandX = -0.94;
  const wandY = -0.18;
  const eyeletX = wandX + 0.22;
  const eyeletY = wandY + 0.2;
  const dishX = wandX + 0.12;
  const dishY = wandY - 0.44;

  // Target center where the detached capture bubble hovers and seals.
  const bubbleEndX = eyeletX + 0.34 + blow * 0.72;
  const bubbleEndY = eyeletY + 0.16;

  // Bubble trajectory: emerges right out of the reed eyelet, stretches into the breath stream, pinches free & settles.
  const bubbleX = (u: number): number => {
    const t = ease.outCubic(Math.min(1, u / 0.7));
    return eyeletX + 0.14 + (bubbleEndX - (eyeletX + 0.14)) * t;
  };
  const bubbleY = (u: number): number => {
    const lift = ease.outCubic(Math.min(1, u / 0.7));
    const sway = calm ? 0 : Math.sin(u * Math.PI * 3.2 + phase * 6.283) * 0.06 * Math.sin(u * Math.PI);
    return eyeletY + (bubbleEndY - eyeletY) * lift + sway;
  };

  // Bubble quad size & inflation curve (swells slightly at seal and snaps cleanly to 0 right as the pop droplet ring bursts).
  const bubbleQuad = bSize * 1.54;
  const bubbleSwell = keys(
    [0, 0.2],
    [0.18, 0.62],
    [0.4, 1.03],
    [0.52, 0.96],
    [0.72, 1.0],
    [0.78, 1.07],
    [0.82, 0],
    [1, 0],
  );
  // Teardrop neck stays attached to the reed wand during initial blow, then snaps cleanly to 0 at pinch-off.
  const bubbleTether = keys([0, 1], [0.24, 0.85], [0.36, 0], [1, 0]);
  const bubbleAlpha = flat ? 1 : fade(0.08, 0.12);

  // ---- 1. Shallow soap dish & meniscus ripples (`soapDish`) ----
  fx.shape(soapFilmDish, {
    name: 'soapDish',
    at: 0,
    dur: 0.78,
    pos: [dishX, dishY],
    size: [0.92, 0.82],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.34 : 0,
    alpha: flat ? 1 : fade(0.06, 0.22),
    p: {
      thickness: thick,
      open: keys([0, 0.38], [0.14, 1], [0.74, 0.95], [0.95, 0], [1, 0]),
      phase,
    },
  });

  // ---- 2. Tapered reed bubble wand & stretched eyelet film (`reedWand`) ----
  const wandLiftPos = (u: number): Vec2 => [
    wandX + 0.05 * ease.outCubic(Math.min(1, u / 0.28)),
    wandY - 0.22 * (1 - ease.outCubic(Math.min(1, u / 0.28))),
  ];
  const wandTilt = (u: number): number =>
    -0.25 * (1 - ease.outCubic(Math.min(1, u / 0.28))) + 0.08 * Math.sin(u * Math.PI);

  fx.shape(reedBubbleWand, {
    name: 'reedWand',
    at: 0,
    dur: 1.04,
    pos: wandLiftPos,
    rot: wandTilt,
    size: 1.12,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.36 : 0,
    alpha: flat ? 1 : fade(0.06, 0.16),
    p: {
      thickness: thick,
      film: keys([0, 1], [0.44, 0.95], [0.56, 0], [1, 0]),
      open: keys([0, 0.42], [0.12, 1], [0.78, 1], [0.95, 0], [1, 0]),
      phase,
    },
  });

  // ---- 3. Luminous hummed breath currents cradling the swelling film (`breathFlow`) ----
  const ribbonW = (0.052 + 0.02 * thick) * (flat ? 1.06 : 1);
  const flowOffsets = [-0.16, 0.16] as const;

  for (let i = 0; i < flowOffsets.length; i += 1) {
    const oy = flowOffsets[i] ?? 0;
    const ribColors: readonly ('secondary' | 'primary' | 'accent' | 'core')[] =
      i === 0 ? ['accent', 'primary', 'core'] : ['secondary', 'primary', 'core'];

    fx.ribbon({
      name: 'breathFlow',
      at: 0.12,
      dur: 0.76,
      path: (s, u): Vec2 => {
        const reach = (0.34 + blow * 0.74) * ease.outCubic(Math.min(1, u / 0.64));
        const x = eyeletX + 0.06 + reach * s;
        const cradle = oy * (0.28 + 1.15 * Math.sin(s * Math.PI * 0.85));
        const wave = calm ? 0 : 0.05 * Math.sin(s * Math.PI * 2.2 - u * 7.5 + i * 2.1) * s;
        const y = eyeletY + 0.14 * s + cradle + wave;
        return [x, y];
      },
      width: (u) => ribbonW * keys([0, 0], [0.18, 1], [0.7, 0.85], [0.94, 0], [1, 0])(u),
      taper: (s) => Math.sin(s * Math.PI) ** 0.7,
      color: ribColors,
      alpha: keys([0, 1], [0.94, 1], [0.98, 0], [1, 0]),
      glow: soft ? 0.82 : 0.16,
      segments: 18,
    });
  }

  // ---- 4. Swelling, wobbling iridescent capture bubble (`humBubble`) ----
  fx.shape(iridescentHumBubble, {
    name: 'humBubble',
    at: 0.14,
    dur: 1.28,
    pos: (u): Vec2 => [bubbleX(u), bubbleY(u)],
    size: bubbleQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.58 : 0.08,
    alpha: bubbleAlpha,
    p: {
      thickness: thick,
      wobble: wob,
      iridescence: iri,
      tether: bubbleTether,
      swell: bubbleSwell,
      phase,
    },
  });

  // ---- 5. Concentric acoustic hum-resonance rings (`humRings`) ----
  if (ringStr > 0) {
    const ringQuad = bSize * (1.36 + 0.36 * ringStr);
    fx.shape(humWaveRings, {
      name: 'humRings',
      at: 0.42,
      dur: 0.98,
      pos: (u): Vec2 => [bubbleX(0.22 + u * 0.74), bubbleY(0.22 + u * 0.74)],
      size: ringQuad,
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.76 : 0.15,
      alpha: flat ? 1 : fade(0.14, 0.22),
      p: {
        strength: ringStr,
        open: keys([0, 0.1], [0.18, 1], [0.74, 0.92], [0.88, 0], [1, 0]),
        phase,
      },
    });
    fx.light({
      name: 'humRings',
      at: 0.2,
      dur: 1.2,
      pos: [bubbleEndX, bubbleEndY],
      color: 'accent',
      intensity: keys([0, 0], [0.25, 1.0], [0.75, 0.78], [1, 0]),
      radius: bSize * 2.8,
    });
  }

  // ---- 6. Glistening soap droplets dripping & bursting on pop under real gravity (`soapDrops`) ----
  const dropSizeOver = pix
    ? keys([0, 0.55], [0.18, 1], [0.74, 0.85], [1, 0])
    : keys([0, 0.38], [0.18, 1], [0.76, 0.72], [1, 0]);
  const dropAlphaOver = pix ? undefined : fade(0.08, 0.26);

  if (dropCount > 0) {
    // Wand lift droplets dripping downward from the wet reed eyelet under real gravity.
    fx.sprites({
      name: 'soapDrops',
      at: 0.1,
      sprite: 'drop',
      count: Math.max(3, Math.round(dropCount * 0.4)),
      emit: 0.36,
      life: [0.34, 0.54],
      from: { shape: 'disc', r: 0.14, at: [eyeletX, eyeletY - 0.1] },
      dir: -Math.PI / 2,
      spread: 1.05,
      speed: [0.32, 0.88],
      gravity: 1.95,
      drag: 0.85,
      size: [0.068 * Math.sqrt(chunk), 0.12 * Math.sqrt(chunk)],
      sizeOver: dropSizeOver,
      alphaOver: dropAlphaOver,
      color: ['core', 'primary', 'secondary'],
      glow: soft ? 0.55 : 0.1,
    });
    // Crisp seal-pop spray of glistening soap droplets bursting off the sphere rim right at pop (gone by 1.48 s).
    fx.sprites({
      name: 'soapDrops',
      at: 1.12,
      sprite: 'drop',
      count: Math.max(5, Math.round(dropCount * 0.6)),
      emit: 0.05,
      life: [0.2, 0.3],
      from: { shape: 'ring', r: bSize * 0.72, at: [bubbleEndX, bubbleEndY] },
      spread: 0.6,
      speed: [0.65, 1.55],
      gravity: 1.9,
      drag: 1.15,
      rot: 'velocity',
      size: [0.068 * Math.sqrt(chunk), 0.125 * Math.sqrt(chunk)],
      sizeOver: dropSizeOver,
      alphaOver: dropAlphaOver,
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.68 : 0.14,
    });
  }

  // ---- 7. Buoyant satellite mini-bubbles & iridescent glints (`miniBubbles`) ----
  const miniSizeOver = pix
    ? keys([0, 0.48], [0.2, 1], [0.74, 0.84], [1, 0])
    : keys([0, 0.3], [0.2, 1], [0.76, 0.78], [1, 0]);
  const miniAlphaOver = pix ? undefined : fade(0.1, 0.28);

  if (miniCount > 0) {
    // Rising iridescent mini-bubbles budding off the swelling film (buoyant negative gravity).
    fx.sprites({
      name: 'miniBubbles',
      at: 0.24,
      sprite: 'ring',
      count: Math.max(3, Math.round(miniCount * 0.6)),
      emit: 0.56,
      life: [0.36, 0.6],
      from: { shape: 'disc', r: bSize * 0.6, at: [(eyeletX + bubbleEndX) * 0.52, (eyeletY + bubbleEndY) * 0.56] },
      dir: Math.PI * 0.36,
      spread: 1.65,
      speed: [0.3, 0.84],
      gravity: -1.18,
      drag: 1.45,
      wobble: { amp: calm ? 0.03 : 0.14, freq: 1.6 },
      size: [0.088 * (0.8 + 0.2 * bSize), 0.175 * (0.8 + 0.2 * bSize)],
      sizeOver: miniSizeOver,
      alphaOver: miniAlphaOver,
      color: ['accent', 'primary', 'secondary'],
      glow: soft ? 0.75 : 0.15,
    });
    // Crisp prism glints catching light around the hovering & popping capture sphere.
    fx.sprites({
      name: 'miniBubbles',
      at: 0.54,
      sprite: 'flare',
      count: Math.max(3, Math.round(miniCount * 0.4)),
      emit: 0.62,
      life: [0.2, 0.32],
      from: { shape: 'ring', r: bSize * 0.7, at: [bubbleEndX, bubbleEndY] },
      dir: Math.PI / 2,
      spread: 2.2,
      speed: [0.24, 0.72],
      gravity: -1.08,
      drag: 1.55,
      size: [0.068 * Math.sqrt(chunk), 0.12 * Math.sqrt(chunk)],
      sizeOver: miniSizeOver,
      alphaOver: miniAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- Sound & camera feel ----
  fx.feel({ shake: 0.035, zoom: 0.01 });
  fx.sound('whoosh', { at: 0.14, pitch: 1.15, volume: 0.38 });
  fx.sound('sparkle', { at: 0.5, pitch: 1.25, volume: 0.46 });
  fx.sound('pop', { at: 1.16, pitch: 1.1, volume: 0.44 });
}

export default defineEffect({
  id: 'water.hum-bubble-capture',
  title: 'Hum Bubble Capture',
  category: 'water',
  kind: 'bubbles',
  objects: ['soapDish', 'reedWand'],
  source: 'hum-bubble-capture/skein-reed-film-blow',
  use: 'A tapered reed wand dips into liquid soap and trails a trembling film that a hummed breath inflates into a wobbling iridescent capture bubble, ringing with harmonic waves before popping cleanly.',
  find: {
    en: [
      'hum bubble capture',
      'soap bubble wand',
      'reed bubble blow',
      'iridescent bubble',
      'wobbling bubble',
      'bubble trap',
      'soap film',
      'hummed bubble',
    ],
    zh: ['吟唱泡捕', '芦苇吹泡', '虹彩肥皂泡', '颤动水泡', '捕梦泡泡', '皂膜', '共鸣水球'],
  },
  events: ['spell.cast', 'water.splash', 'pickup.item'],
  timing: 'once',
  duration: DUR,
  extent: 2.35,
  extentMax: 4.1,
  elemental: true,
  params: {
    filmThickness: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Thickness and glossy Fresnel rim weight of the stretched soap membrane on the wand and bubble.',
    },
    blowStrength: {
      default: 1.15,
      min: 0.45,
      max: 2.0,
      about: 'Reach of the hummed breath pushing the swelling bubble outward from the reed wand, in units.',
    },
    bubbleSize: {
      default: 1.06,
      min: 0.55,
      max: 1.48,
      about: 'Final radius of the blown iridescent capture sphere, in units.',
    },
    wobble: {
      default: 1.0,
      min: 0.15,
      max: 1.9,
      about: 'Harmonic surface-tension wobble shaking the soap bubble outline as it detaches and settles.',
    },
    iridescence: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'Density and shimmer contrast of the drifting interference bands sweeping across the bubble skin.',
    },
    humRings: {
      default: 1.0,
      min: 0,
      max: 1.8,
      about: 'Strength and reach of the concentric acoustic hum ripples ringing the captured sphere; 0 for none.',
    },
    soapDrops: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Glistening soap droplets dripping from the wand eyelet and bursting on release; 0 for none.',
    },
    miniBubbles: {
      default: 12,
      min: 0,
      max: 28,
      about: 'Buoyant satellite mini-bubbles and prism glints drifting upward off the wobbling film; 0 for none.',
    },
  },
  variants: {
    silverViolet: {
      about: 'Dreamy skein-reed dip: silver-pearl and deep violet soap skin with thick glossy film and drifting satellite bubbles.',
      colors: ['#e2e8ff', '#5d3fd3', '#ff8ae2'],
      speed: 0.88,
      params: { filmThickness: 1.35, blowStrength: 1.05, iridescence: 1.35, miniBubbles: 22 },
    },
    prismGale: {
      about: 'Gusty wide breath launching a huge, wildly wobbling emerald-and-magenta orb far forward with heavy droplet spray.',
      colors: ['#52ffd8', '#2a46b8', '#ff47b6'],
      speed: 1.2,
      params: { blowStrength: 1.85, bubbleSize: 1.36, wobble: 1.75, iridescence: 1.65, soapDrops: 28 },
    },
    quietChime: {
      about: 'Delicate golden hum bubble blown softly with almost no wobble, bold concentric resonance rings and zero soap drips.',
      colors: ['#fff2b8', '#7d52a8', '#73f5ff'],
      params: { filmThickness: 0.58, blowStrength: 0.65, bubbleSize: 0.72, wobble: 0.22, humRings: 1.65, soapDrops: 0 },
    },
    bubbleChorus: {
      about: 'A tight cluster of aqua bubbles inflates one by one and drifts upward with small pearly glints.',
      colors: ['#50e3ec', '#3987d9', '#b8fff5'],
      speed: 0.52,
      scale: 1.55,
      params: { bubbleSize: 0.74, blowStrength: 1.05, wobble: 0.35, miniBubbles: 13, humRings: 0, soapDrops: 0 },
      parts: {
        soapDish: { off: true },
        reedWand: { off: true },
        breathFlow: { off: true },
        humBubble: { size: 0.45 },
        miniBubbles: { size: 1.95 },
      },
    },
    soapHoop: {
      about: 'A giant coral hoop lifts and leaves a trail of shimmering blue and pink soap bubbles.',
      colors: ['#39ceee', '#465ac9', '#ef6fac'],
      speed: 0.76,
      scale: 1.08,
      params: { bubbleSize: 0.85, blowStrength: 2, wobble: 0.4, miniBubbles: 22, humRings: 0, soapDrops: 0 },
      parts: {
        soapDish: { off: true },
        reedWand: { size: 2.6, colors: ['#ff9578', '#cc4860', '#ffedbe'] },
        breathFlow: { off: true },
        humBubble: { size: 0.43 },
        miniBubbles: { size: 1.65 },
      },
    },
    deepTide: {
      about: 'Heavy lagoon-blue capture sphere with a thick viscous membrane, tight reach, buoyant foam bubbles and no hum rings.',
      colors: ['#5ce1ff', '#16457d', '#c7ff8c'],
      params: { filmThickness: 1.72, blowStrength: 0.72, bubbleSize: 1.2, humRings: 0, miniBubbles: 24 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
