import { clamp01, defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { albedoGlare, albedoSheet, membraneRoll } from '../../shapes/light-white-roof-albedo-sheets.ts';

type Param = 'rollSpeed' | 'sheetWidth' | 'dragFriction' | 'sheetLength' | 'glareStrength' | 'rayCount' | 'gravelCount' | 'glintCount';

/**
 * A reflective white membrane unspools from a heavy roll across a flat roof, snaps flat with a ripple settle,
 * and lifts its first glare and sunlight rays off the surface.
 * `calm` is the reduced-motion version: smooth gentle unroll, steady soft sheen, fewer slow rays, no shake.
 */
function albedoRollOut(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const speed = fx.p.rollSpeed;
  const sheetW = fx.p.sheetWidth * k;
  const sheetL = fx.p.sheetLength * k;
  const drag = fx.p.dragFriction;
  const glareS = fx.p.glareStrength * k;

  // How long the unroll takes before the membrane lands flat with a soft snap.
  const rollDur = Math.max(0.28, Math.min(0.84, 0.54 / speed));
  const snapAt = rollDur;
  const sheetDur = 1.38;

  // Scale large dust puffs back slightly in flat themes whose `chunk` enlarges marks.
  const P = (0.85 + 0.35 * drag) * k / Math.sqrt(fx.look.chunk);

  // 1. The unrolling membrane sheet lying on the roof (`space: 'ground'`), extending from x = 0 along +x.
  const sheetBoxW = sheetL / 1.6;
  const sheetBoxH = Math.max(0.75, sheetW * 0.92);
  fx.shape(albedoSheet, {
    name: 'sheet',
    space: 'ground',
    at: 0,
    dur: sheetDur,
    pos: [sheetL * 0.5, 0],
    size: [sheetBoxW, sheetBoxH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0.72], [0.06, 1], [0.76, 0.92], [0.94, 0.16], [1, 0]),
    glow: 0.4,
    p: {
      unroll: (u) => {
        const t = u * sheetDur;
        if (t < rollDur) return 0.06 + 0.94 * ease.outCubic(clamp01(t / rollDur));
        return 1;
      },
      width: (u) => {
        const w = 0.76 * (sheetW / Math.max(0.75, sheetW * 0.92));
        // Hold full width until exit so flat themes shrink the panel smoothly without collapsing into a sliver.
        if (u > 0.84) return w * Math.max(0, 1 - (u - 0.84) / 0.16);
        return w;
      },
      ripple: (u) => {
        const t = u * sheetDur;
        if (calm) return 0.12 * drag * Math.max(0, 1 - t / (rollDur + 0.12));
        if (t < rollDur) return (0.45 + 0.55 * ease.out(t / rollDur)) * drag * 0.78;
        return drag * 0.78 * Math.max(0, 1 - (t - rollDur) / 0.15);
      },
      snap: (u) => {
        const t = u * sheetDur;
        if (t < snapAt - 0.03) return 0;
        const dt = (t - (snapAt - 0.03)) / 0.44;
        if (dt <= 0 || dt >= 1) return 0;
        return dt < 0.16 ? ease.out(dt / 0.16) : ease.out(1 - (dt - 0.16) / 0.84);
      },
      sweep: (u) => {
        const t = u * sheetDur;
        const st = clamp01((t - snapAt * 0.72) / 0.64);
        return -0.2 + 1.55 * ease.outCubic(st);
      },
    },
  });

  // 2. Heavy supply roll on the same roof plane (`space: 'ground'`) at x = 0, locked flush to the sheet in top-down and side-view.
  const rollDurVis = Math.min(1.28, rollDur + 0.54);
  fx.shape(membraneRoll, {
    name: 'rollCore',
    space: 'ground',
    at: 0,
    dur: rollDurVis,
    pos: [0, 0],
    size: [0.58 * (0.75 + 0.25 * sheetW), Math.max(0.8, sheetW * 0.88)],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: keys([0, 0.8], [0.08, 1], [0.72, 0.9], [0.92, 0.18], [1, 0]),
    glow: 0.26,
    p: {
      thick: (u) => {
        const t = u * rollDurVis;
        const unspooled = clamp01(t / rollDur);
        const core = 0.44 - 0.24 * ease.outCubic(unspooled);
        if (u > 0.74) return core * Math.max(0, 1 - (u - 0.74) / 0.24);
        return core;
      },
      len: (u) => {
        const base = 0.74 * (sheetW / Math.max(0.8, sheetW * 0.88));
        if (u > 0.78) return base * Math.max(0, 1 - (u - 0.78) / 0.2);
        return base;
      },
      spin: (u) => {
        const t = u * rollDurVis;
        return (calm ? 1.2 : 3.4) * ease.outCubic(clamp01(t / rollDur));
      },
      sheen: keys([0, 0.75], [0.45, 1], [0.85, 0.5], [1, 0]),
    },
  });

  // 3. First albedo glare lifting diagonally UP off the newly snapped sheet surface into the rooftop air.
  const glareAt = Math.max(0.08, snapAt - 0.03);
  const glareDur = Math.min(0.72, 1.42 - glareAt);
  fx.shape(albedoGlare, {
    name: 'glareSweep',
    at: glareAt,
    dur: glareDur,
    pos: (u) => [sheetL * 0.5, (calm ? 0.28 : 0.62) * ease.outCubic(u)],
    size: [sheetL * 0.56 * (0.72 + 0.28 * glareS), (0.82 + 0.36 * sheetW) * (0.72 + 0.28 * glareS)],
    color: 'core',
    color2: 'accent',
    color3: 'secondary',
    alpha: keys([0, 0], [0.16, 0.96], [0.68, 0.78], [0.92, 0.18], [1, 0]),
    glow: 0.92,
    p: {
      sweep: ramp(0.04, 0.96, ease.outCubic),
      width: keys([0, 0.12], [0.22, 0.24 * (0.68 + 0.32 * glareS)], [0.72, 0.15], [0.96, 0.01], [1, 0]),
      height: keys([0, 0.44], [0.25, 0.7], [0.8, 0.5], [1, 0.02]),
      intensity: keys([0, 0.2], [0.2, Math.min(0.88, 0.62 + 0.24 * glareS)], [0.76, 0.6], [1, 0]),
    },
  });

  // Brief reflective roof light timed to the snap glare, sharing the `glareSweep` part name.
  fx.light({
    name: 'glareSweep',
    at: snapAt,
    dur: Math.min(0.55, 1.42 - snapAt),
    color: 'core',
    intensity: keys([0, 0.2], [0.2, 1.8 * glareS], [1, 0]),
    radius: 3.5 * (0.7 + 0.3 * sheetL / 2.8),
    pos: [sheetL * 0.5, 0.35],
  });

  // 4. Lifted albedo sunlight rays: crisp slanted shafts rising cleanly off the flattened membrane under buoyant negative gravity.
  if (fx.p.rayCount >= 1) {
    const rayAt = snapAt;
    const rayLifeMax = Math.max(0.34, Math.min(0.58, 1.42 - rayAt - 0.1));
    const rayLifeMin = Math.max(0.24, rayLifeMax * 0.62);
    fx.sprites({
      name: 'albedoRays',
      sprite: 'spark',
      at: rayAt,
      count: fx.p.rayCount * n,
      emit: calm ? 0.16 : 0.1,
      life: [rayLifeMin, rayLifeMax],
      from: { shape: 'line', from: [0.22, 0.06], to: [sheetL * 0.92, 0.06] },
      dir: Math.PI * 0.42,
      spread: calm ? 0.2 : 0.34,
      speed: calm ? [1.1 * glareS, 1.9 * glareS] : [1.75 * glareS, 3.25 * glareS],
      drag: 1.9,
      // Buoyant upward lift so reflected light shafts genuinely rise off the sheet and respond to gravity: 0.
      gravity: calm ? -1.8 : -3.2,
      size: [0.062 * (0.76 + 0.24 * glareS), 0.105 * (0.76 + 0.24 * glareS)],
      aspect: calm ? [2.8, 4.4] : [4.2, 6.8],
      rot: 'velocity',
      sizeOver: keys([0, 0.25], [0.22, 1], [0.72, 0.8], [1, 0]),
      alphaOver: keys([0, 0.12], [0.18, 0.96], [0.72, 0.78], [1, 0]),
      color: ['core', 'accent', 'primary'],
      glow: 0.94,
    });
  }

  // 5. Roof gravel dust & chips kicked out along the outer membrane hems and ahead of the leading edge as it drags across gravel.
  if (fx.p.gravelCount >= 1) {
    const hemDust = Math.max(2, fx.p.gravelCount * 0.32 * (0.55 + 0.45 * drag) * n);
    const chipCount = Math.max(2, fx.p.gravelCount * 0.65 * (0.55 + 0.45 * drag) * n);
    const dragEmit = Math.max(0.18, Math.min(0.65, rollDur * 0.88));
    // Dust curling out from along the lower hem and leading edge, settling back down under gravity.
    fx.sprites({
      name: 'gravelDust',
      sprite: 'puff',
      at: 0.05,
      count: hemDust,
      emit: dragEmit,
      life: [0.34, 0.52],
      from: { shape: 'line', from: [0.25, -sheetW * 0.42], to: [sheetL * 0.94, -sheetW * 0.42] },
      dir: -Math.PI * 0.25,
      spread: 1.35,
      speed: [0.45 * (0.6 + 0.4 * drag), 1.15 * (0.6 + 0.4 * drag)],
      drag: 2.6,
      gravity: 2.8,
      size: [0.16 * P, 0.27 * P],
      sizeOver: keys([0, 0.32], [0.22, 1], [0.68, 1.04], [0.92, 0.32], [1, 0.02]),
      rot: [0, 6.28],
      spin: [-0.9, 0.9],
      color: ['secondary', 'primary', 'accent'],
      alpha: 0.78,
      alphaOver: keys([0, 0.05], [0.18, 0.9], [0.62, 0.65], [0.9, 0.16], [1, 0]),
      glow: 0.14,
    });
    // Dust curling out from along the upper hem.
    fx.sprites({
      name: 'gravelDust',
      sprite: 'puff',
      at: 0.06,
      count: hemDust,
      emit: dragEmit,
      life: [0.34, 0.52],
      from: { shape: 'line', from: [0.25, sheetW * 0.42], to: [sheetL * 0.94, sheetW * 0.42] },
      dir: Math.PI * 0.3,
      spread: 1.35,
      speed: [0.45 * (0.6 + 0.4 * drag), 1.15 * (0.6 + 0.4 * drag)],
      drag: 2.6,
      gravity: 2.8,
      size: [0.16 * P, 0.27 * P],
      sizeOver: keys([0, 0.32], [0.22, 1], [0.68, 1.04], [0.92, 0.32], [1, 0.02]),
      rot: [0, 6.28],
      spin: [-0.9, 0.9],
      color: ['secondary', 'primary', 'accent'],
      alpha: 0.78,
      alphaOver: keys([0, 0.05], [0.18, 0.9], [0.62, 0.65], [0.9, 0.16], [1, 0]),
      glow: 0.14,
    });

    // Crisp roof gravel chips hopping out ahead of the leading edge as the sheet snaps flat.
    fx.sprites({
      name: 'gravelDust',
      sprite: 'shard',
      at: Math.max(0.08, snapAt - 0.07),
      count: chipCount,
      emit: 0.09,
      life: [0.26, 0.46],
      from: { shape: 'box', w: 0.22, h: sheetW * 0.88, at: [sheetL * 0.95, 0] },
      dir: Math.PI * 0.28,
      spread: 1.5,
      speed: [1.35 * (0.6 + 0.4 * drag), 2.95 * (0.6 + 0.4 * drag)],
      drag: 1.6,
      gravity: 9.2,
      size: [0.058, 0.095],
      aspect: [1.1, 1.75],
      rot: [0, 6.28],
      spin: calm ? [-2, 2] : [-6, 6],
      sizeOver: keys([0, 0.6], [0.18, 1], [0.76, 0.8], [1, 0]),
      alphaOver: keys([0, 1], [0.74, 0.88], [1, 0]),
      color: ['secondary', 'primary', 'accent'],
      glow: 0.24,
    });
  }

  // 6. Crisp solar specular glints twinkling across the freshly laid membrane after the snap.
  if (fx.p.glintCount >= 1) {
    const glintAt = snapAt + 0.02;
    const glintLifeMax = Math.max(0.28, Math.min(0.48, 1.4 - glintAt - 0.12));
    fx.sprites({
      name: 'snapGlints',
      sprite: 'flare',
      at: glintAt,
      count: fx.p.glintCount * n,
      emit: 0.12,
      life: [glintLifeMax * 0.58, glintLifeMax],
      from: { shape: 'box', w: sheetL * 0.86, h: sheetW * 0.82, at: [sheetL * 0.5, 0] },
      dir: Math.PI / 2,
      spread: 0.6,
      speed: [0.22, 0.65],
      drag: 2.2,
      gravity: -1.1,
      size: [0.12 * (0.75 + 0.25 * glareS), 0.21 * (0.75 + 0.25 * glareS)],
      rot: [0, 1.57],
      spin: calm ? [-0.3, 0.3] : [-1.2, 1.2],
      sizeOver: keys([0, 0.15], [0.28, 1], [0.68, 0.82], [1, 0]),
      alphaOver: keys([0, 0], [0.22, 1], [0.7, 0.78], [1, 0]),
      color: ['core', 'accent', 'primary'],
      glow: 0.95,
    });
  }

  if (!calm) {
    fx.feel({ at: snapAt, shake: 0.07 });
  }
  fx.sound('whoosh', { at: 0.04, pitch: 0.88, volume: 0.55 });
  fx.sound('sweep', { at: snapAt, pitch: 1.15, volume: 0.68 });
  fx.sound('sparkle', { at: snapAt + 0.05, pitch: 1.22, volume: 0.42 });
}

export default defineEffect({
  id: 'light.white-roof-albedo-sheets',
  title: 'Albedo sheet roll out',
  category: 'light',
  kind: 'peel',
  objects: ['sheet', 'rollCore'],
  use: 'A reflective white roof membrane unspools along +x, snaps flat over gravel and lifts its first glare. Place it at the roll edge facing the direction it unrolls.',
  find: {
    en: ['albedo sheet', 'white roof', 'membrane roll out', 'reflective sheet', 'solarpunk roof', 'roof glare', 'sheet unroll'],
    zh: ['反照率屋顶膜', '白膜展开', '屋顶反光膜', '隔热膜铺展', '阳光反射膜'],
  },
  events: ['spawn', 'checkpoint'],
  timing: 'once',
  duration: 1.45,
  // Origin is the supply roll edge; the membrane unrolls along +x to sheetLength (default 2.8) and lifts glare above it.
  extent: 2.45,
  // At max sheetLength 4.2, sheetWidth 1.75 and glareStrength 1.85 together, furthest rays and sheet edge stay inside 4.8 units from centre.
  extentMax: 4.8,
  center: [1.4, 0.25],
  elemental: true,
  source: 'white-roof-albedo-sheets/albedo-sheet-roll-out',
  params: {
    rollSpeed: { default: 1, min: 0.55, max: 1.85, about: 'How quickly the membrane unspools across the roof before snapping flat.' },
    sheetWidth: { default: 1, min: 0.5, max: 1.75, about: 'Width of the unrolled membrane panel and its heavy supply roll.' },
    dragFriction: { default: 1, min: 0.2, max: 1.85, about: 'How strongly roof gravel drags the sheet: deeper drag ripples and denser kicked dust.' },
    sheetLength: { default: 2.8, min: 1.5, max: 4.2, about: 'Distance in units that the membrane unspools across the roof along +x.' },
    glareStrength: { default: 1, min: 0.35, max: 1.85, about: 'Size and intensity of the diagonal glare wave and sunlight rays lifting after the snap.' },
    rayCount: { default: 14, min: 0, max: 32, about: 'How many slanted reflected sunlight rays lift off the flattened sheet; 0 for none.' },
    gravelCount: { default: 14, min: 0, max: 32, about: 'How many gravel dust puffs and chips kick up along the dragged edge; 0 for none.' },
    glintCount: { default: 10, min: 0, max: 24, about: 'How many bright specular glints twinkle across the sheet after it lands; 0 for none.' },
  },
  variants: {
    noonGlare: {
      about: 'Blinding midday glare: a wide, fast-snapping white-gold membrane throwing dense sunlight rays and bright glints.',
      colors: ['#e8f2ff', '#628fb8', '#ffdf6b', '#ffffff'],
      params: { rollSpeed: 1.45, glareStrength: 1.55, rayCount: 24, glintCount: 18, sheetWidth: 1.3 },
      glow: 1.15,
    },
    coolMint: {
      about: 'A cool cyan-mint reflective film unrolled calmly over smooth roof concrete with light drag and crisp sheen.',
      colors: ['#52e0cf', '#1d7a88', '#b8fff3', '#ffffff'],
      params: { rollSpeed: 0.72, dragFriction: 0.35, sheetLength: 3.4, gravelCount: 4 },
    },
    heavyGravel: {
      about: 'A wide industrial membrane dragged slowly across rough ballast gravel, kicking heavy dust and deep ripples.',
      colors: ['#d4c7b4', '#7a6855', '#68c8ff', '#fff8e8'],
      params: { rollSpeed: 0.62, sheetWidth: 1.5, dragFriction: 1.75, gravelCount: 28, rayCount: 8 },
      shake: 1.8,
    },
    darkSilicon: {
      about: 'A dark silicon sheet slides out to the right with a cool reflection across its face.',
      colors: ['#344260', '#0b1221', '#91b8df', '#c6e5ff'],
      params: { rollSpeed: 0.68, sheetWidth: 1.55, sheetLength: 3.15, dragFriction: 0.2, gravelCount: 0, rayCount: 0, glintCount: 0 },
      speed: 0.82,
      parts: { rollCore: { off: true }, glareSweep: { off: true } },
      glow: 0,
      shake: 0,
    },
    faintSurfaceGlow: {
      about: 'A faint silver-blue glow sweeps across a flat reflective surface.',
      colors: ['#728da0', '#536c80', '#91b6c9', '#d9f4ff'],
      params: { rollSpeed: 1.85, sheetWidth: 1.1, sheetLength: 3.2, dragFriction: 0.2, gravelCount: 0, rayCount: 0, glintCount: 0 },
      parts: { rollCore: { off: true }, glareSweep: { off: true } },
      glow: 0.7,
      shake: 0,
    },
    narrowStrip: {
      about: 'A quick narrow parapet trim strip snapped down cleanly with sparkling glints and no gravel dust or rays.',
      scale: 0.82,
      colors: ['#8cbcff', '#3560ab', '#ffd866', '#ffffff'],
      params: { rollSpeed: 1.72, sheetWidth: 0.55, sheetLength: 2.0, gravelCount: 0, rayCount: 0, glintCount: 16 },
    },
  },
  build(fx) {
    albedoRollOut(fx, false);
  },
  reduced(fx) {
    albedoRollOut(fx, true);
  },
});
