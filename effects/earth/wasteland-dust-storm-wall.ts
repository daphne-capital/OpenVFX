import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { dimmingSun, dustWall } from '../../shapes/earth-wasteland-dust-storm-wall.ts';

type Params =
  | 'wallHeight'
  | 'wallWidth'
  | 'leadingEdgeCurl'
  | 'gritDensity'
  | 'rollSpeed'
  | 'billows'
  | 'sunDim'
  | 'staticFlashes';

const DURATION = 1.35;

/** Shared builder for full and reduced-motion versions (`calm` reduces turbulent roll speed and grit spray). */
function make(fx: Fx<Params>, calm: boolean): void {
  const H = fx.p.wallHeight;
  const W = fx.p.wallWidth;
  const curl = fx.p.leadingEdgeCurl;
  const speed = fx.p.rollSpeed;
  const sunK = fx.p.sunDim;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // Motion pace scaled by rollSpeed while keeping every layer finished cleanly before DURATION.
  const travelDur = Math.max(0.84, Math.min(1.22, 1.18 / Math.sqrt(speed)));
  const startX = -0.82 * (W / 2.2);
  const endX = 0.88 * (W / 2.2) * Math.min(1.18, 0.8 + 0.22 * speed);
  const baseY = -0.62;

  // ---- 1. Dimming desert sun disc behind the rising wall (`sunDisc`)
  // Stands bright over the far mesa at t=0, then goes out like a lamp turned down as the storm rolls across it.
  const sunDur = Math.min(0.96, travelDur * 0.8);
  const sunSize = (0.48 + 0.36 * sunK) * (flat ? 0.94 : 1.08);
  fx.shape(dimmingSun, {
    name: 'sunDisc',
    at: 0,
    dur: sunDur,
    pos: [0.12 * (W / 2.2), baseY + H * 1.12],
    size: sunSize,
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    glow: soft ? 1 : 0,
    alpha: flat ? 1 : keys([0, 0.96], [0.22, 1], [0.6, 0.42], [0.92, 0], [1, 0]),
    p: {
      radius: 0.46,
      dim: flat
        ? keys([0, 1], [0.24, 0.98], [0.62, 0.46], [0.86, 0], [1, 0])
        : keys([0, 1], [0.2, 1], [0.64, 0.32], [1, 0]),
    },
  });

  // ---- 2. Towering rolling haboob dust storm wall with curling leading edge (`stormWall`)
  const wallHalfW = W * 0.88;
  const wallHalfH = H * 0.96;
  const wallCenterY = baseY + wallHalfH * 0.78;

  fx.shape(dustWall, {
    name: 'stormWall',
    at: 0.02,
    dur: travelDur,
    pos: (u) => {
      const e = ease.outCubic(u);
      return [startX + (endX - startX) * e, wallCenterY];
    },
    size: [wallHalfW, wallHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.4 : 0,
    alpha: flat ? 1 : keys([0, 0], [0.1, 0.98], [0.7, 0.92], [0.96, 0], [1, 0]),
    p: {
      height: keys([0, 0.42], [0.16, 0.88], [0.56, 0.95], [0.8, 0.72], [0.92, 0], [1, 0]),
      curl: (u) => curl * (0.45 + 0.65 * ease.out(Math.min(1, u * 1.4))),
      roll: calm ? ramp(0, 0.6) : ramp(0, 2.2 * speed, ease.linear),
      density: 0.95,
      fade: flat ? keys([0, 0.68], [0.14, 1], [0.72, 0.94], [0.9, 0], [1, 0]) : keys([0, 0.65], [0.14, 1], [0.74, 0.9], [1, 0.08]),
    },
  });

  // ---- 3. Leading-edge ground gust shelf skimming the cracked mesa floor (`groundFront`)
  const groundCount = 2;
  for (let i = 0; i < groundCount; i += 1) {
    const at = 0.04 + i * 0.11;
    const dur = Math.max(0.42, travelDur - 0.1 - i * 0.11);
    const bandW = (0.18 + 0.07 * curl) * (flat ? Math.min(chunk, 1.28) : 1);
    const yOff = baseY + 0.05 + i * 0.12;
    fx.ribbon({
      name: 'groundFront',
      at,
      dur,
      segments: 18,
      path: (s, u) => {
        const e = ease.outCubic(u);
        const front = startX + (endX - startX) * e + wallHalfW * (0.5 + 0.24 * curl);
        const x = front - (1 - s) * W * 0.98;
        const lift = Math.sin(s * Math.PI) * (0.14 + 0.2 * curl) * (0.55 + 0.45 * s);
        const ripple = calm ? 0 : Math.sin(s * TAU * 2 - u * TAU * 2.5 + i) * 0.04;
        return [x, yOff + lift + ripple];
      },
      head: ramp(0.22, 1, ease.outCubic),
      tail: keys([0, 0], [0.32, 0.06], [0.8, 0.68], [1, 1]),
      width: keys([0, 0], [0.14, bandW], [0.66, bandW * 0.74], [0.88, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI) * (0.55 + 0.45 * s),
      color: i === 0 ? ['secondary', 'primary', 'accent'] : ['primary', 'accent', 'core'],
      alpha: flat ? 1 : keys([0, 0.88], [0.68, 0.9], [1, 0]),
      glow: soft ? 0.52 : 0,
    });
  }

  // ---- 4. Curling leading-edge wind shear ribbons whipping over the top crest (`curlRibbons`)
  const ribbonCount = 3;
  const ribbonColors: readonly (readonly Role[])[] = [
    ['secondary', 'primary', 'accent'],
    ['primary', 'accent', 'core'],
    ['accent', 'primary', 'secondary'],
  ];
  for (let i = 0; i < ribbonCount; i += 1) {
    const at = 0.06 + i * 0.13;
    const dur = Math.max(0.36, travelDur * 0.72 - i * 0.07);
    const arcW = (0.12 + 0.055 * curl) * (flat ? Math.min(chunk, 1.25) : 1);
    const hFrac = 0.74 + i * 0.13;

    fx.ribbon({
      name: 'curlRibbons',
      at,
      dur,
      segments: 18,
      path: (s, u) => {
        const e = ease.outCubic(u);
        const front = startX + (endX - startX) * e + wallHalfW * 0.34;
        // Sweeps up the top crest, curls forward over the overhanging haboob lip, then hooks downward
        const x = front - (1 - s) * W * 0.62 + Math.sin(Math.max(0, s - 0.3) * Math.PI) * (0.4 + 0.58 * curl);
        const crestY = baseY + H * hFrac * (0.72 + 0.34 * Math.sin(s * Math.PI * 0.85));
        const hookDown = s > 0.62 ? (s - 0.62) * (s - 0.62) * (1.0 + 1.15 * curl) * H * 0.62 : 0;
        const flutter = calm ? 0 : Math.sin(s * TAU * 1.5 - u * TAU * 2 + i * 1.4) * 0.04 * (1 - u);
        return [x, crestY - hookDown + flutter];
      },
      head: ramp(0.16, 1, ease.outCubic),
      tail: keys([0, 0], [0.34, 0.05], [0.82, 0.66], [1, 1]),
      width: keys([0, 0], [0.16, arcW], [0.62, arcW * 0.72], [0.88, 0], [1, 0]),
      taper: (s) => Math.sin(s * Math.PI),
      color: ribbonColors[i % ribbonColors.length] ?? ['primary', 'accent', 'core'],
      alpha: flat ? 1 : keys([0, 0.88], [0.68, 0.92], [1, 0]),
      glow: soft ? 0.68 : 0,
    });
  }

  // ---- 5. Wind-driven heavy grit streaks blasting out of the leading lip (`gritSpray`)
  const gritCount = Math.round(fx.p.gritDensity * fx.intensity);
  const gritSizeOver = pix
    ? keys([0, 0.45], [0.15, 1], [0.7, 0.85], [1, 0])
    : keys([0, 0.3], [0.15, 1], [0.74, 0.8], [1, 0.15]);
  const gritAlphaOver = pix ? undefined : fade(0.08, 0.3);

  if (gritCount >= 1) {
    const speedScale = (calm ? 0.58 : 1) * (0.68 + 0.42 * speed);
    fx.sprites({
      name: 'gritSpray',
      at: 0.04,
      sprite: 'spark',
      count: gritCount,
      emit: Math.min(0.56, travelDur * 0.5),
      life: [0.32, Math.min(0.62, travelDur * 0.5)],
      from: { shape: 'box', w: W * 0.68, h: H * 0.88, at: [startX + W * 0.36, baseY + H * 0.55] },
      dir: -0.1,
      spread: 0.52 + 0.24 * curl,
      speed: [2.6 * speedScale, 5.2 * speedScale],
      gravity: 4.2,
      drag: 2.35,
      rot: 'velocity',
      size: [0.058, 0.098],
      aspect: [2.2, 4.4],
      sizeOver: gritSizeOver,
      alphaOver: gritAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.72 : 0,
    });
  }

  // ---- 6. Tumbling billowing dust puffs churning off the curling lip and mesa floor (`dustBillows`)
  const billowCount = Math.round(fx.p.billows * fx.intensity);
  const puffSizeOver = pix
    ? keys([0, 0.42], [0.2, 1], [0.68, 0.85], [1, 0])
    : keys([0, 0.35], [0.22, 1], [0.72, 0.9], [1, 0.1]);
  const puffAlphaOver = pix ? undefined : fade(0.12, 0.38);

  if (billowCount >= 1) {
    const puffScale = (calm ? 0.55 : 1) * (0.72 + 0.34 * speed);
    fx.sprites({
      name: 'dustBillows',
      at: 0.05,
      sprite: 'puff',
      count: billowCount,
      emit: Math.min(0.54, travelDur * 0.46),
      life: [0.38, Math.min(0.68, travelDur * 0.54)],
      from: { shape: 'box', w: W * 0.76, h: H * 0.84, at: [startX + W * 0.42, baseY + H * 0.5] },
      dir: 0.08,
      spread: 0.75,
      speed: [1.5 * puffScale, 3.2 * puffScale],
      gravity: 1.8,
      drag: 1.85,
      spin: calm ? 0 : [-2.4, -0.8],
      size: [0.2 + 0.05 * curl, 0.36 + 0.08 * curl],
      sizeOver: puffSizeOver,
      alphaOver: puffAlphaOver,
      color: ['primary', 'secondary'],
      glow: soft ? 0.22 : 0,
    });
  }

  // ---- 7. Dry static flickers crackling inside the dense grit wall (`staticSparks`)
  const flashCount = Math.round(fx.p.staticFlashes * fx.intensity);
  if (flashCount >= 1) {
    fx.sprites({
      name: 'staticSparks',
      at: 0.1,
      sprite: 'flare',
      count: flashCount,
      emit: Math.min(0.56, travelDur * 0.48),
      life: [0.16, 0.34],
      from: { shape: 'box', w: W * 0.82, h: H * 0.76, at: [startX + W * 0.48, baseY + H * 0.56] },
      dir: 0,
      spread: 0.9,
      speed: [0.7, 1.6],
      gravity: 1.6,
      drag: 2.5,
      rot: [0, TAU],
      size: [0.095, 0.17],
      sizeOver: pix ? keys([0, 0.5], [0.22, 1], [0.68, 0.8], [1, 0]) : bump(0.28),
      alphaOver: pix ? undefined : fade(0.1, 0.35),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 1 : 0,
    });
  }

  // ---- 8. Dimming storm light, rumble feel, and rushing grit sound
  fx.light({
    name: 'light',
    at: 0,
    dur: travelDur,
    pos: [0.15, baseY + H * 0.75],
    color: 'primary',
    intensity: (u) => (0.55 + 0.55 * sunK) * (1 - ease.out(u)),
    radius: W * 1.4 + 1.5,
  });

  fx.feel({
    at: 0.08,
    shake: Math.min(0.32, 0.13 * (0.7 + 0.3 * curl) * k),
    zoom: Math.min(0.035, 0.015 * (0.7 + 0.3 * speed)),
  });

  fx.sound('whoosh', { at: 0, pitch: 0.58, volume: 0.72 });
  fx.sound('heavy', { at: 0.12, pitch: 0.52, volume: 0.56 });
  fx.sound('sweep', { at: 0.32, pitch: 0.72, volume: 0.48 });
}

export default defineEffect({
  id: 'earth.wasteland-dust-storm-wall',
  title: 'Wasteland Dust Storm Wall',
  category: 'earth',
  kind: 'fog',
  objects: ['sunDisc'],
  source: 'wasteland-dust-storm-wall/ochre-wall-cracked-mesa',
  use: 'A towering rolling wall of wasteland dust and grit rises over a dry mesa, curling forward in a heavy lip while dimming the sun behind it.',
  find: {
    en: [
      'dust storm',
      'sandstorm',
      'haboob',
      'dust wall',
      'wasteland storm',
      'grit gust',
      'ochre wall',
      'desert squall',
      'sand wave',
    ],
    zh: ['沙尘暴', '沙墙', '尘暴墙', '废土风暴', '沙浪', '风沙'],
  },
  events: ['spell.cast', 'charge.release'],
  timing: 'once',
  duration: DURATION,
  extent: 2.35,
  extentMax: 3.6,
  center: [0.15, 0.32],
  elemental: true,
  params: {
    wallHeight: { default: 1.45, min: 0.75, max: 2.25, about: 'Height of the towering rolling dust storm wall in units.' },
    wallWidth: { default: 2.2, min: 1.2, max: 3.1, about: 'Horizontal breadth of the advancing dust wall in units.' },
    leadingEdgeCurl: { default: 0.55, min: 0.1, max: 1.1, about: 'How strongly the upper leading edge curls forward into an overhanging lip of heavy grit.' },
    gritDensity: { default: 28, min: 6, max: 56, about: 'Number of wind-driven grit streaks blasting forward from the storm front.' },
    rollSpeed: { default: 1, min: 0.45, max: 1.75, about: 'How rapidly the dust wall surges forward and churns its billowing crest.' },
    billows: { default: 18, min: 0, max: 40, about: 'Tumbling dust puffs rolling off the wall crest and ground lip; 0 for none.' },
    sunDim: { default: 0.85, min: 0.25, max: 1.4, about: 'Size and initial brightness of the sun disc standing behind the storm before it dims out.' },
    staticFlashes: { default: 8, min: 0, max: 22, about: 'Dry static flickers crackling inside the dense grit wall; 0 for none.' },
  },
  variants: {
    ochreHaboob: {
      about: 'A towering desert haboob: burnt ochre and terracotta dust billowing high with a deep overhanging curl.',
      colors: ['#d97b2b', '#7d3414', '#f7c46c', '#fff0c8'],
      params: { wallHeight: 1.95, wallWidth: 2.75, leadingEdgeCurl: 0.95, gritDensity: 44, billows: 32 },
    },
    ashSquall: {
      about: 'A choking volcanic ash wall: pale cinder grey and ember-lit static sparks rolling fast with a dim sun.',
      colors: ['#9aa0ad', '#3f4452', '#ff6e30', '#ffe4b5'],
      speed: 1.18,
      params: { rollSpeed: 1.5, gritDensity: 40, staticFlashes: 18, sunDim: 0.45 },
    },
    saltFlatGust: {
      about: 'A low, blistering salt-flat gust front: wide pale sand streaks racing over hardpan with no static flashes.',
      colors: ['#e8d8b0', '#a68d60', '#ffffff'],
      params: { wallHeight: 0.95, wallWidth: 2.9, leadingEdgeCurl: 0.35, gritDensity: 48, billows: 14, staticFlashes: 0 },
      parts: { staticSparks: { off: true } },
    },
    bloodSandstorm: {
      about: 'An apocalyptic crimson dust wall: slow, massive red-rust billows swallowing a blazing pale sun.',
      colors: ['#c93b2b', '#631418', '#ff9b54', '#fff5d9'],
      speed: 0.78,
      shake: 1.7,
      params: { wallHeight: 2.1, leadingEdgeCurl: 1, rollSpeed: 0.7, billows: 36, sunDim: 1.25, staticFlashes: 14 },
    },
    snowstormWall: {
      about: 'An advancing dense blizzard wall: towering icy white and glacier-blue snow billows surging forward with wind-driven snow streaks.',
      colors: ['#e2f2ff', '#6a98c4', '#9ce0ff', '#ffffff'],
      glow: 0.82,
      density: 1.35,
      params: {
        wallHeight: 2.08,
        wallWidth: 2.95,
        leadingEdgeCurl: 0.9,
        gritDensity: 56,
        rollSpeed: 0.85,
        billows: 40,
        sunDim: 0.65,
        staticFlashes: 0,
      },
      parts: {
        sunDisc: { off: true },
        staticSparks: { off: true },
        gritSpray: { size: 0.8 },
        dustBillows: { size: 1.2 },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
