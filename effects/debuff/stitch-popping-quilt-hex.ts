import { bump, clamp01, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { quiltHem, stitchSnapFlares } from '../../shapes/debuff-stitch-popping-quilt-hex.ts';

type Params =
  | 'popInterval'
  | 'springCurl'
  | 'threadThickness'
  | 'stitchCount'
  | 'hemHeight'
  | 'seamGap'
  | 'snapSparks'
  | 'lintPuffs';

const UP = Math.PI / 2;
const DUR = 1.6;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const interval = fx.p.popInterval;
  const curl = fx.p.springCurl;
  const thick = fx.p.threadThickness;
  const count = Math.round(fx.p.stitchCount);
  const H = fx.p.hemHeight;
  const gap = fx.p.seamGap;
  const sparkCount = fx.p.snapSparks;
  const lintCount = fx.p.lintPuffs;

  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const halfH = H * 0.5;
  const startT = 0.06;
  const lastPop = startT + (count - 1) * interval;
  const popSpan = Math.max(0.18, lastPop - startT + 0.08);

  // ---- 1. Puckering patchwork quilt hem panels parting up the seam as stitches pop ----
  const hemQuadX = Math.max(1.38, (0.68 + gap * 0.65) * 1.44);
  const hemQuadY = halfH / 0.72;
  const panelScale = (u: number): number => {
    const enter = flat ? 0.55 + 0.45 * ease.out(clamp01(u / 0.06)) : 0.78 + 0.22 * ease.out(clamp01(u / 0.08));
    const exit = 1 - ease.in(clamp01((u - 0.8) / 0.11));
    return flat && exit < 0.22 ? 0 : enter * exit;
  };
  fx.shape(quiltHem, {
    name: 'quiltHem',
    pos: [0, 0],
    size: [(u) => hemQuadX * panelScale(u), (u) => hemQuadY * panelScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: (u) => (flat ? (u > 0.91 ? 0 : 1) : 1 - ease.in(clamp01((u - 0.78) / 0.14))),
    glow: soft ? 0.52 : 0.05,
    p: {
      stitches: count,
      start: startT / DUR,
      step: interval / DUR,
      gap: clamp01((gap * 0.44) / hemQuadX),
      thread: thick * Math.sqrt(chunk),
      pucker: calm ? 0.3 : 1.0,
    },
  });

  // ---- 2. Popping blanket-stitch ladder rungs springing free, curling & hanging in the air ----
  const ribW = 0.088 * thick * Math.sqrt(chunk);
  const effCurl = calm ? curl * 0.48 : curl;
  // Every rung pops at its turn and hangs poised until the collective settle near the end of DUR,
  // building a complete glowing curled-thread ladder right across the parted quilt seam.
  const ladderEnd = DUR - 0.16;
  for (let i = 0; i < count; i += 1) {
    const yBase = -halfH + ((i + 0.5) / count) * H;
    const tPop = startT + i * interval;
    const rungDur = Math.max(0.34, ladderEnd - tPop);
    const rungSpan = 0.36 + gap * 0.58;
    const voiceEven = i % 2 === 0;

    fx.ribbon({
      name: 'popLadder',
      at: tPop,
      dur: rungDur,
      path: (s, u) => {
        const t = s * 2 - 1; // -1 (left tip) .. +1 (right tip)
        const absT = Math.abs(t);
        const signT = t < 0 ? -1 : 1;
        // Quick snappy spring launch over the first 0.22 s, then hover poised as a ladder rung.
        const launchU = clamp01((u * rungDur) / 0.22);
        const k = ease.out(launchU);
        const bounce = calm
          ? 0
          : Math.sin(launchU * Math.PI * 3.0) * Math.exp(-launchU * 3.6) * 0.11 * effCurl;
        const lift = (0.1 + 0.12 * effCurl) * k + bounce;
        // Synchronise gentle settle-shrink with the quilt hem exit so rungs stay anchored to the seam.
        const globalU = (tPop + u * rungDur) / DUR;
        const endTighten = 1 - 0.34 * ease.in(clamp01((globalU - 0.78) / 0.14));

        // Straight ladder-rung centre spanning the parted seam, transitioning smoothly into
        // coiled spring-pigtail thread curls at both ends driven by springCurl.
        const halfSpan = rungSpan * (0.34 + 0.66 * k);
        const bodyFrac = Math.min(absT, 0.54) / 0.54;
        const c = clamp01((absT - 0.54) / 0.46);
        const ang = c * (1.45 + 1.85 * effCurl) * k;
        const rCoil = (0.085 + 0.055 * effCurl) * (1 - 0.36 * c) * k;

        const x0 = signT * bodyFrac * halfSpan + signT * Math.sin(ang) * rCoil;
        const arch = Math.cos(bodyFrac * Math.PI * 0.5) * (0.045 * k + bounce * 0.5);
        const curlY = (1 - Math.cos(ang)) * rCoil;
        const y0 = yBase + lift + arch + curlY;
        return [x0 * endTighten, y0 * endTighten];
      },
      width: (u) => {
        const popIn = 0.5 + 0.5 * ease.out(clamp01((u * rungDur) / 0.08));
        const globalU = (tPop + u * rungDur) / DUR;
        const shrink = 1 - ease.in(clamp01((globalU - 0.78) / 0.12));
        return flat && shrink < 0.22 ? 0 : ribW * popIn * shrink;
      },
      taper: (s) => 0.52 + 0.48 * Math.pow(Math.sin(s * Math.PI), 0.38),
      color: voiceEven ? ['primary', 'core', 'accent'] : ['accent', 'core', 'secondary'],
      alpha: (u) => {
        const globalU = (tPop + u * rungDur) / DUR;
        return flat ? (globalU > 0.89 ? 0 : 1) : 1 - ease.in(clamp01((globalU - 0.77) / 0.13));
      },
      glow: soft ? 0.95 : 0.14,
      segments: 28,
    });
  }

  // ---- 3. Sequential snap stars & micro pop-rings climbing the seam on each pop ----
  const flareQuadX = Math.max(1.3, gap * 2.0);
  const flareLen = calm ? 0.28 : 0.24;
  const flareEndU = Math.min(0.93, (lastPop + flareLen + 0.04) / DUR);
  fx.shape(stitchSnapFlares, {
    name: 'snapFlares',
    pos: [0, 0],
    size: [flareQuadX, hemQuadY],
    color: 'core',
    color2: 'accent',
    color3: 'primary',
    alpha: (u) => 1 - ease.in(clamp01((u - Math.max(0.5, flareEndU - 0.1)) / 0.1)),
    glow: soft ? 1.0 : 0.18,
    p: {
      stitches: count,
      start: startT / DUR,
      step: interval / DUR,
      flashLen: flareLen / DUR,
      scale: (0.82 + 0.34 * thick) * Math.sqrt(chunk),
    },
  });

  // ---- 4. Sharp snap sparks bursting out of each popping stitch under real gravity ----
  if (sparkCount > 0) {
    fx.sprites({
      name: 'snapSparks',
      sprite: 'spark',
      at: startT,
      dur: popSpan,
      rate: (sparkCount / popSpan) * n,
      life: [0.24, 0.42],
      from: { shape: 'box', w: 0.24 + gap * 0.35, h: H * 0.86, at: [0, 0] },
      dir: UP,
      spread: Math.PI * 1.85,
      speed: [1.3, 2.75],
      gravity: 3.4,
      drag: 1.75,
      size: [0.068 * Math.sqrt(thick), 0.125 * Math.sqrt(thick)],
      aspect: [2.0, 3.4],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.76, 0.72], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fade(0.06, 0.42),
      color: ['core', 'accent', 'primary'],
      glow: 1,
    });
  }

  // ---- 5. Buoyant quilt batting tufts & mischief motes floating out of the parting seam ----
  if (lintCount > 0) {
    fx.sprites({
      name: 'lintPuffs',
      sprite: 'mote',
      at: startT + 0.02,
      dur: popSpan,
      rate: (lintCount / popSpan) * n,
      life: [0.28, 0.45],
      from: { shape: 'box', w: 0.36 + gap * 0.85, h: H * 0.84, at: [0, 0] },
      dir: UP,
      spread: 1.6,
      speed: [0.45, 1.15],
      gravity: -1.45,
      drag: 1.45,
      wobble: { amp: calm ? 0.04 : 0.2, freq: 3.2 },
      size: [0.095 * Math.sqrt(thick), 0.165 * Math.sqrt(thick)],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.76, 0.72], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.12, 0.42),
      color: ['secondary', 'primary', 'accent'],
      glow: soft ? 0.82 : 0.08,
    });
  }

  // ---- 6. Hexed stitch-pop light pulsing bright along the climbing ladder ----
  fx.light({
    name: 'light',
    pos: [0, 0],
    color: 'accent',
    intensity: (u) => {
      const env = smoothWindow(u, 0.03, 0.12, 0.72, 0.88);
      const flick = calm ? 0.9 : 0.78 + 0.22 * Math.sin(u * count * Math.PI * 2);
      return 0.88 * env * flick;
    },
    radius: H * 1.15,
  });

  // ---- Rhythmic stitch-pop snaps & cursed shimmer audio ----
  for (let i = 0; i < count; i += 1) {
    fx.sound('pop', { at: startT + i * interval, pitch: 0.92 + i * 0.13, volume: 0.36 });
  }
  fx.sound('sparkle', { at: startT + 0.04, pitch: 1.25, volume: 0.3 });
  fx.sound('sweep', { at: Math.min(lastPop + 0.04, DUR * 0.72), pitch: 1.05, volume: 0.28 });

  if (!calm) {
    fx.feel({ at: startT, shake: 0.07 });
  }
}

/** Smooth trapezoid window from 0 -> 1 -> 0 over normalised time u. */
function smoothWindow(u: number, a0: number, a1: number, b0: number, b1: number): number {
  const up = ease.out(clamp01((u - a0) / Math.max(a1 - a0, 1e-4)));
  const dn = 1 - ease.in(clamp01((u - b0) / Math.max(b1 - b0, 1e-4)));
  return up * dn;
}

export default defineEffect({
  id: 'debuff.stitch-popping-quilt-hex',
  title: 'Stitch-Popping Quilt Hex',
  category: 'debuff',
  kind: 'cord',
  objects: ['quiltHem'],
  source: 'stitch-popping-quilt-hex/blanket-stitch-pop-ladder',
  use: 'A mischievous patchwork hex snaps a row of blanket stitches loose one by one, curling each freed thread upward into a hovering ladder rung as the hem puckers apart.',
  find: {
    en: ['quilt hex', 'stitch pop', 'unravel', 'patchwork curse', 'blanket stitch', 'thread ladder', 'sewing curse', 'seam snap'],
    zh: ['拆线咒', '拼布诅咒', '线头崩开', '毛毯针脚', '脱线诅咒'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DUR,
  extent: 1.95,
  center: [0, 0.08],
  extentMax: 3.15,
  elemental: true,
  params: {
    popInterval: { default: 0.11, min: 0.05, max: 0.16, about: 'Seconds between each blanket stitch snapping loose up the hem ladder.' },
    springCurl: { default: 1.0, min: 0.25, max: 1.85, about: 'How tightly each freed stitch springs upward and curls at both ends like a coiled ladder rung.' },
    threadThickness: { default: 1.0, min: 0.45, max: 2.0, about: 'Width and boldness of the blanket-stitch threads, curled rungs and snap glints.' },
    stitchCount: { default: 5, min: 3, max: 7, about: 'Number of blanket stitches climbing the patchwork hem ladder; rounded to a whole number.' },
    hemHeight: { default: 2.3, min: 1.4, max: 3.1, about: 'Height of the stitched patchwork hem panels and popping stitch ladder, in units.' },
    seamGap: { default: 0.55, min: 0.22, max: 0.95, about: 'How wide the puckered patchwork halves pull apart as the stitches give way, in units.' },
    snapSparks: { default: 20, min: 0, max: 42, about: 'Bright snap sparks bursting out of each popping stitch and falling under gravity; 0 for none.' },
    lintPuffs: { default: 14, min: 0, max: 32, about: 'Loose quilt batting tufts and mischief motes lifting out of the parting seam; 0 for none.' },
  },
  variants: {
    witchQuilt: {
      about: 'A classic mischievous patchwork hex in plum, magenta and chartreuse popping six springy ladder rungs.',
      colors: ['#c248ff', '#5e236b', '#d9ff52'],
      params: { stitchCount: 6, springCurl: 1.35, popInterval: 0.1 },
    },
    rapidUnzip: {
      about: 'A frantic high-speed unravelling tearing seven tight stitches open in rapid-fire snaps with heavy sparks.',
      colors: ['#ff5a36', '#6b1d2e', '#ffe066'],
      params: { stitchCount: 7, popInterval: 0.055, springCurl: 1.5, snapSparks: 38 },
      speed: 1.25,
    },
    hearthBlanket: {
      about: 'A warm amber-and-indigo cabin quilt unpicking four thick yarn stitches slowly with heavy drifting lint puffs.',
      colors: ['#f0a848', '#2a4d7d', '#fff0b8'],
      params: { stitchCount: 4, threadThickness: 1.8, popInterval: 0.145, lintPuffs: 28 },
      speed: 0.85,
    },
    frostLace: {
      about: 'Tall icy-cyan embroidery snapping loose into wide coiled curls with crisp sparks and zero loose lint.',
      colors: ['#5ce1ff', '#1b4a78', '#e6ffff'],
      params: { hemHeight: 2.95, seamGap: 0.78, threadThickness: 0.68, springCurl: 1.65, lintPuffs: 0 },
      parts: { lintPuffs: { off: true } },
    },
    bareRungs: {
      about: 'Curled stitch rungs popping cleanly in mid-air with the patchwork quilt panels switched off.',
      params: { stitchCount: 6, threadThickness: 1.65, springCurl: 1.45, seamGap: 0.72 },
      parts: { quiltHem: { off: true } },
    },
    indigoSpeckStitch: {
      about: 'A vertical shower of deep indigo specks scattering away to leave a crisp column of white stitches behind.',
      colors: ['#ffffff', '#2937b8', '#5c6eff'],
      density: 1.8,
      params: {
        stitchCount: 7,
        popInterval: 0.075,
        springCurl: 0.25,
        threadThickness: 0.62,
        seamGap: 0.22,
        hemHeight: 2.55,
        snapSparks: 42,
        lintPuffs: 32,
      },
      parts: {
        quiltHem: { off: true },
        snapFlares: { off: true },
        popLadder: { colors: ['#ffffff', '#f0f4ff', '#ffffff'], delay: 0.13, stretch: [0.64, 1.0] },
        snapSparks: { colors: ['#5266ff', '#2a38c4', '#8596ff'], size: 0.92, speed: 0.85 },
        lintPuffs: { colors: ['#3e4fe6', '#202ca8', '#7082ff'], size: 0.72, speed: 0.85 },
      },
    },
    twitchingBatting: {
      about: 'Creamy puffs of quilt batting twitch and lift out of a parting patchwork seam.',
      colors: ['#ba6562', '#345264', '#e2ac7d'],
      speed: 1.25,
      density: 1.4,
      glow: 0,
      params: { stitchCount: 7, popInterval: 0.16, seamGap: 0.65, threadThickness: 1.3, snapSparks: 0, lintPuffs: 32 },
      parts: {
        quiltHem: { blend: 'normal' },
        popLadder: { off: true },
        snapFlares: { off: true },
        light: { off: true },
        lintPuffs: { colors: ['#fffdf4', '#fff1d9', '#eed9c1'], blend: 'normal', size: 3, delay: 0.05 },
      },
    },
    glowingClothStitch: {
      about: 'Warm golden glowing stitches lighting up one by one along a woven canvas cloth patch.',
      colors: ['#ffea80', '#5e4f3e', '#fff6c4'],
      glow: 1.45,
      params: {
        stitchCount: 6,
        popInterval: 0.11,
        springCurl: 0.25,
        threadThickness: 1.15,
        seamGap: 0.22,
        hemHeight: 2.35,
        snapSparks: 0,
        lintPuffs: 0,
      },
      parts: {
        quiltHem: { colors: ['#665745', '#473c2f', '#7d6c57'], blend: 'normal', stretch: [1.18, 1.06] },
        popLadder: { colors: ['#ffe670', '#ffba33', '#ffffff'], blend: 'add', stretch: [0.76, 0.92], offset: [0, -0.09] },
        snapFlares: { colors: ['#fff3ab', '#ffc94d', '#ffffff'], blend: 'add', size: 0.85, stretch: [0.85, 0.92], offset: [0, -0.04] },
        snapSparks: { off: true },
        lintPuffs: { off: true },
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
