import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { flypastPlane } from '../../shapes/pickup-airshow-confetti-drop.ts';

type Params =
  | 'releaseCount'
  | 'hatchGap'
  | 'flypastSpan'
  | 'curveHeight'
  | 'cloudSpread'
  | 'stripSize'
  | 'glintCount';

const DURATION = 1.8;
const RELEASE_SLICES = 4;

/** Shared builder for normal and reduced-motion plays so both stay aligned. */
function compose(fx: Fx<Params>, calm: boolean): void {
  const { releaseCount, hatchGap, flypastSpan, curveHeight, cloudSpread, stripSize, glintCount } = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const own = (part: string): boolean => fx.recoloured(part, true);
  const k = Math.sqrt(fx.intensity);

  // Low arching sky curve crossed left-to-right by the light aircraft over the first 1.22 s.
  const passDur = 1.22;
  const halfSpan = flypastSpan * 0.5;
  const baseSkyY = 0.24;
  const curvePos = (t: number): readonly [number, number] => {
    const x = lerp(-halfSpan, halfSpan, t);
    const arch = Math.sin(clamp01(t) * Math.PI);
    const y = baseSkyY + curveHeight * arch;
    return [x, y];
  };
  const curveAngle = (t: number): number => {
    const dt = 0.01;
    const [x0, y0] = curvePos(clamp01(t - dt));
    const [x1, y1] = curvePos(clamp01(t + dt));
    return Math.atan2(y1 - y0, Math.max(1e-4, x1 - x0));
  };

  // Belly hatch opens cleanly near the top of the curve (t in 0.22..0.64) and snaps shut before exit.
  const hatchCurve = (u: number): number => {
    const openIn = ease.outCubic(clamp01((u - 0.20) / 0.10));
    const closeOut = 1 - ease.in(clamp01((u - 0.58) / 0.10));
    return openIn * closeOut;
  };
  const planeOpenClose = (u: number): number => {
    if (u < 0.08) return ease.outCubic(clamp01(u / 0.08));
    if (u > 0.86) {
      const c = 1 - ease.in(clamp01((u - 0.86) / 0.12));
      return flat && c < 0.16 ? 0 : c;
    }
    return 1;
  };

  // 1. Crisp airshow slipstream trail sweeping along the low sky curve behind the aircraft.
  const trailDur = 1.28;
  const trailW = (pixel ? 0.115 : 0.105) * lerp(0.85, 1.15, clamp01((flypastSpan - 1.8) / 1.7));
  fx.ribbon({
    name: 'skyTrail',
    at: 0,
    dur: trailDur,
    path: (s) => curvePos(s),
    head: (u) => ease.linear(clamp01(u / 0.90)),
    tail: (u) => ease.in(clamp01((u - 0.14) / 0.80)),
    width: keys([0, trailW * 0.65], [0.15, trailW], [0.76, trailW * 0.78], [0.95, 0]),
    taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
    color: own('skyTrail') ? ['secondary', 'primary', 'primary'] : ['secondary', 'primary', 'core'],
    alpha: flat ? 1 : keys([0, 0.62], [0.2, 0.88], [0.78, 0.62], [0.95, 0]),
    glow: soft ? 0.68 : 0,
    segments: 36,
  });

  // 2. The cohesive sheet of paper strips sliding flush out of the open belly hatch and billowing behind the tail.
  const sheetAt = 0.24 * passDur;
  const sheetDur = 0.80;
  const sheetW = (0.18 + 0.15 * hatchGap) * (pixel ? 1.12 : 1);
  fx.ribbon({
    name: 'releaseSheet',
    at: sheetAt,
    dur: sheetDur,
    path: (s, u) => {
      // s = 1 sits flush inside the open belly hatch; s = 0 streams backward behind the tail and billows down into the cloud.
      const passU = clamp01((sheetAt + u * sheetDur) / passDur);
      const releaseTailT = lerp(0.22, 0.48, ease.outCubic(u));
      const releaseHeadT = Math.min(0.66, passU);
      const t = lerp(releaseTailT, releaseHeadT, s);
      const [px, py] = curvePos(t);
      const behind = 1 - s;
      const drop = behind * (0.42 + 0.46 * u) * (0.72 + 0.28 * cloudSpread);
      const flutter = calm ? 0 : Math.sin(s * 2.2 * TAU - u * 5.8) * 0.068 * behind;
      return [px - behind * 0.24 * cloudSpread, py - 0.08 - drop + flutter];
    },
    head: (u) => ease.outCubic(clamp01(u / 0.20)),
    tail: (u) => ease.in(clamp01((u - 0.42) / 0.50)),
    width: keys([0, sheetW * 0.4], [0.18, sheetW], [0.68, sheetW * 0.92], [0.92, 0]),
    taper: (s) => 0.45 + 0.55 * Math.sin(s * Math.PI * 0.85 + 0.15),
    color: own('releaseSheet') ? ['secondary', 'primary', 'primary'] : ['accent', 'primary', 'accent'],
    alpha: flat ? 1 : keys([0, 0.55], [0.18, 0.94], [0.70, 0.86], [0.94, 0]),
    glow: soft ? 0.58 : 0,
    segments: 36,
  });

  // 3. The light airshow propeller aircraft crossing the sky curve and opening its belly hatch.
  const planeW = 0.74 * Math.min(1.14, Math.max(0.88, k));
  const planeH = 0.44 * Math.min(1.14, Math.max(0.88, k));
  fx.shape(flypastPlane, {
    name: 'aircraft',
    at: 0,
    dur: passDur,
    pos: (u) => curvePos(u),
    size: [planeW, planeH],
    rot: (u) => curveAngle(u),
    color: own('aircraft') ? 'primary' : 'secondary',
    color2: 'accent',
    color3: own('aircraft') ? 'secondary' : 'primary',
    alpha: flat ? 1 : fade(0.06, 0.14),
    glow: soft ? 0.42 : 0,
    p: {
      hatch: hatchCurve,
      gap: hatchGap,
      prop: (u) => (calm ? 0 : u * 6),
      open: planeOpenClose,
    },
  });

  // 4. Tumbling loose cloud of multi-coloured paper strips emitted directly behind the open belly hatch
  // along four staggered arc slices so every strip fans out behind the tail with real gravity.
  const roles: readonly Role[] = own('confettiStrips')
    ? ['primary', 'secondary', 'primary']
    : ['primary', 'accent', 'secondary'];
  const totalStrips = releaseCount * fx.intensity;
  const sSize = stripSize * (pixel ? 0.72 : 1);
  const stripSizeOver = flat
    ? keys([0, 0.35], [0.14, 1], [0.74, 0.60], [0.76, 0])
    : keys([0, 0.35], [0.15, 1], [0.78, 0.86], [1, 0]);
  const stripAlphaOver = flat ? fade(0, 0) : fade(0.06, 0.28);

  for (let i = 0; i < RELEASE_SLICES; i += 1) {
    const t0 = lerp(0.22, 0.60, i / RELEASE_SLICES);
    const t1 = lerp(0.22, 0.60, (i + 1) / RELEASE_SLICES);
    const [x0, y0] = curvePos(t0);
    const [x1, y1] = curvePos(t1);
    const sliceAt = t0 * passDur;
    const sliceEmit = Math.max(0.06, (t1 - t0) * passDur);
    // Keep all strips finished cleanly before DURATION (1.8 s) so zero ghost or pop at end.
    const maxLife = Math.min(1.12, DURATION - 0.14 - sliceAt - sliceEmit);
    const minLife = Math.max(0.50, maxLife * 0.62);

    for (let c = 0; c < roles.length; c += 1) {
      const role = roles[c] ?? 'primary';
      const sliceShare = totalStrips / (RELEASE_SLICES * roles.length);
      fx.sprites({
        name: 'confettiStrips',
        sprite: 'shard',
        at: sliceAt,
        emit: sliceEmit,
        count: sliceShare,
        life: [minLife, maxLife],
        from: { shape: 'line', from: [x0, y0 - 0.16], to: [x1, y1 - 0.16] },
        // Fan backward behind the tail and spread broadly across the sky with cloudSpread + hatchGap.
        dir: Math.PI * 1.15,
        spread: Math.min(2.8, 0.95 + 0.78 * cloudSpread + 0.28 * hatchGap),
        speed: calm
          ? [0.32 * cloudSpread, 0.80 * cloudSpread]
          : [0.65 * cloudSpread, 1.95 * cloudSpread],
        drag: 1.95,
        gravity: 2.55,
        wobble: calm ? undefined : { amp: 0.16, freq: 3.4 },
        size: [0.068 * sSize, 0.108 * sSize],
        aspect: pixel ? [1, 1.35] : [1.9, 3.3],
        rot: pixel ? 0 : [0, TAU],
        spin: pixel || calm ? 0 : [-8.5, 8.5],
        sizeOver: stripSizeOver,
        color: role,
        alphaOver: stripAlphaOver,
        glow: soft ? 0.68 : 0,
      });
    }
  }

  // 5. Sunlit hatch-release flashes twinkling as the belly hatch opens and the paper sheet catches the sun.
  if (glintCount >= 1) {
    const [apexX, apexY] = curvePos(0.44);
    const gSize = (0.095 + 0.03 * hatchGap) * Math.sqrt(stripSize) * (pixel ? 0.72 : 1);
    fx.sprites({
      name: 'hatchGlint',
      sprite: 'flare',
      at: 0.26 * passDur,
      emit: 0.34,
      count: glintCount * fx.intensity,
      life: [0.30, 0.56],
      from: { shape: 'box', w: 0.55 * cloudSpread, h: 0.26, at: [apexX, apexY - 0.16] },
      dir: Math.PI * 0.5,
      spread: 2.4,
      speed: calm ? [0.12, 0.32] : [0.28, 0.85],
      drag: 2.6,
      gravity: -0.95,
      size: [gSize * 0.72, gSize * 1.32],
      sizeOver: flat ? keys([0, 0.3], [0.28, 1], [0.68, 0.52], [0.70, 0]) : bump(0.32),
      rot: pixel ? 0 : [0, 1.5],
      spin: pixel || calm ? 0 : [-2.4, 2.4],
      color: own('hatchGlint') ? ['primary', 'secondary'] : ['core', 'accent'],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.35),
      glow: soft ? 0.92 : 0,
    });

    fx.light({
      name: 'hatchGlint',
      at: 0.24 * passDur,
      dur: 0.72,
      pos: [apexX, apexY - 0.14],
      color: 'accent',
      intensity: keys([0, 0], [0.25, 0.95], [0.7, 0.45], [1, 0]),
      radius: 2.6,
    });
  }

  // Airshow flypast whoosh, belly hatch release pop & sunlit paper sparkle.
  fx.sound('whoosh', { at: 0.04, pitch: 1.05, volume: 0.42 });
  fx.sound('pop', { at: 0.25 * passDur, pitch: 1.15, volume: 0.38 });
  fx.sound('sparkle', { at: 0.36 * passDur, pitch: 1.18, volume: 0.34 });
  if (!calm) {
    fx.feel({ at: 0.25 * passDur, shake: 0.03, zoom: 0.015 });
  }
}

export default defineEffect({
  id: 'pickup.airshow-confetti-drop',
  title: 'Airshow Confetti Drop',
  category: 'pickup',
  use: 'Play on a festive reward, milestone or victory moment as a light propeller aircraft crosses a low curve and spills a tumbling sheet of paper confetti from its belly hatch.',
  find: {
    en: ['airshow confetti drop', 'plane confetti', 'flypast paper strips', 'belly hatch release', 'celebration drop', 'reward confetti'],
    zh: ['航展彩纸空投', '飞机撒彩纸', '低空通场彩带', '庆祝纸片雨'],
  },
  events: ['reward.big', 'achievement'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  extentMax: 2.85,
  source: 'airshow-confetti-drop/flypast-hatch-release-sheet',
  params: {
    releaseCount: { default: 30, min: 9, max: 66, about: 'How many tumbling paper strips spill out of the belly hatch into the loose cloud behind the tail.' },
    hatchGap: { default: 1.0, min: 0.35, max: 1.85, about: 'How wide the belly hatch swings open and how broad the emerging sheet of paper strips is.' },
    flypastSpan: { default: 2.7, min: 1.8, max: 3.5, about: 'Horizontal distance across the sky covered by the light aircraft flypast curve, in units.' },
    curveHeight: { default: 0.55, min: 0.18, max: 1.05, about: 'How high the low flypast curve crests at its apex above the confetti cloud, in units.' },
    cloudSpread: { default: 1.0, min: 0.45, max: 1.8, about: 'How widely the falling paper strips fan out and drift behind the aircraft tail.' },
    stripSize: { default: 1.0, min: 0.6, max: 1.65, about: 'Size of each fluttering paper strip in the loose confetti cloud.' },
    glintCount: { default: 6, min: 0, max: 16, about: 'Sunlit flashes twinkling as the hatch opens and paper strips catch the light; 0 for none.' },
  },
  variants: {
    festivalPass: {
      about: 'A festive coral, sky-blue and gold paper cloud spilled from a wide belly hatch with bright sunlit glints.',
      colors: ['#ff5e7e', '#3685ff', '#ffe156', '#ffffff'],
      params: { releaseCount: 54, hatchGap: 1.65, stripSize: 1.25, glintCount: 14 },
    },
    leaflets: {
      about: 'A calm cream-and-sage paper leaflet drop gliding slowly across a long flat pass with no sparkles.',
      colors: ['#e8f0d8', '#4f6d5a', '#b5d69c'],
      speed: 0.78,
      params: { curveHeight: 0.24, flypastSpan: 3.3, releaseCount: 42, glintCount: 0 },
      parts: { hatchGlint: { off: true } },
    },
    stuntLoop: {
      about: 'A high, brisk aerobatic crest dropping a wide crimson-and-gold sheet of tumbling strips with bold slipstream.',
      colors: ['#ff3b30', '#2b3445', '#ffd447'],
      speed: 1.25,
      params: { curveHeight: 0.98, hatchGap: 1.45, cloudSpread: 1.5, releaseCount: 48 },
    },
    confettiCloud: {
      about: 'Just the billowing sheet and loose tumbling confetti cloud without the aircraft pass, for instant bursts.',
      colors: ['#56e0ff', '#a855f7', '#ffde59'],
      params: { releaseCount: 56, cloudSpread: 1.55, stripSize: 1.3 },
      parts: { aircraft: { off: true }, skyTrail: { off: true } },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
