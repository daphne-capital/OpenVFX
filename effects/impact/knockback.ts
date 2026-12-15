import { defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Param =
  | 'skidLength'
  | 'dustAmount'
  | 'trackWidth'
  | 'trackGap'
  | 'clods'
  | 'lines'
  | 'bloomSize'
  | 'skidTime';

/** Both normal and reduced-motion versions share one builder so they stay in sync. */
function make(fx: Fx<Param>, calm: boolean): void {
  const L = fx.p.skidLength;
  const dust = fx.p.dustAmount;
  const trackW = fx.p.trackWidth;
  const halfGap = fx.p.trackGap * 0.5;
  const clodCount = Math.round(fx.p.clods);
  const lineCount = Math.round(fx.p.lines);
  const bloom = fx.p.bloomSize;
  const skidT = fx.p.skidTime;
  const n = fx.intensity;
  const k = Math.sqrt(n);

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  // Soft themes get luminous glow; flat themes stay crisp opaque ink/pixels to avoid premultiplied glow warnings.
  const softGlow = (g: number): number => (flat ? 0 : g);
  // Temper flat-theme chunkiness so large dust puffs keep proportional weight across all themes.
  const puffScale = bloom / Math.sqrt(fx.look.chunk);

  // Puffs swell briskly and shrink cleanly to 0 on flat/pixel themes (no grey ghosts or pixel checkerboards).
  const puffSizeOver = pix
    ? keys([0, 0.68], [0.16, 1.05], [0.64, 0.85], [1, 0])
    : flat
      ? keys([0, 0.65], [0.18, 1.1], [0.68, 0.85], [1, 0])
      : keys([0, 0.68], [0.18, 1.15], [0.74, 1.0], [1, 0.4]);
  const puffAlphaOver = pix ? undefined : flat ? keys([0, 1], [0.75, 1], [1, 0]) : fade(0.05, 0.45);
  const clodSizeOver = pix ? keys([0, 0.75], [0.68, 0.85], [1, 0]) : fall(0.42);
  const clodAlphaOver = pix ? undefined : flat ? keys([0, 1], [0.75, 1], [1, 0]) : fall(0.5);

  // ---- 1. Contact puff at the feet (0, 0) the instant the heavy blow lands.
  const contactCount = Math.max(3, Math.round(dust * 0.4)) * n;
  fx.sprites({
    name: 'contactPuff',
    sprite: 'puff',
    at: 0,
    emit: 0,
    count: contactCount,
    life: [0.18, 0.27],
    from: { shape: 'box', w: 0.18, h: halfGap * 1.45, at: [0.02, 0.04] },
    dir: 0.42,
    spread: 1.75,
    speed: calm ? [0.7, 1.6] : [1.3, 3.0],
    drag: 5.5,
    gravity: -0.75,
    size: [0.18 * puffScale, 0.3 * puffScale],
    sizeOver: puffSizeOver,
    rot: [0, 6.28],
    spin: calm ? [-0.6, 0.6] : [-2.4, 2.4],
    color: ['core', 'primary', 'secondary'],
    alphaOver: puffAlphaOver,
    glow: softGlow(0.5),
  });

  // Crisp directional sparks kicking off the contact point (sharpens the initial hit punch and highlights accent).
  if (!calm) {
    fx.sprites({
      name: 'contactPuff',
      sprite: 'spark',
      at: 0,
      count: Math.max(4, Math.round(dust * 0.25)) * n,
      life: [0.1, 0.19],
      from: { shape: 'box', w: 0.08, h: halfGap * 1.2, at: [0, 0.05] },
      dir: 0.3,
      spread: 1.35,
      speed: [3.4, 6.8],
      drag: 7.2,
      gravity: 6.5,
      size: [0.05, 0.08],
      aspect: [2.5, 4.4],
      sizeOver: pix ? keys([0, 0.85], [0.6, 0.7], [1, 0]) : fall(0.35),
      alphaOver: pix ? undefined : fall(0.45),
      color: ['core', 'accent', 'primary'],
      glow: softGlow(0.95),
    });
  }

  // ---- 2. Two parallel skid streaks of dust carved along the floor (+x) over skidTime.
  const streakAt = 0.01;
  const streakDur = Math.min(0.6, skidT + 0.25);
  const reachU = Math.min(0.7, skidT / streakDur);
  const headCurve = (u: number): number => ease.outCubic(Math.min(1, u / reachU));
  const tailCurve = (u: number): number => (u <= reachU * 0.85 ? 0 : 0.48 * ease.in((u - reachU * 0.85) / (1 - reachU * 0.85)));
  const baseW = 0.175 * trackW * k;
  const streakWidth = keys([0, baseW * 0.78], [reachU * 0.3, baseW], [reachU, baseW * 0.92], [0.9, 0]);
  const streakAlpha = flat ? 1 : fall(0.62, ease.out);
  const streakSeedA = fx.rand.next() * 6.28;
  const streakSeedB = fx.rand.next() * 6.28;

  for (const [side, phase] of [
    [-1, streakSeedA],
    [1, streakSeedB],
  ] as const) {
    fx.ribbon({
      name: 'skidStreaks',
      space: 'ground',
      at: streakAt,
      dur: streakDur,
      path: (s) => [
        s * L,
        side * halfGap + Math.sin(s * 7.5 + phase) * 0.008 * trackW,
      ],
      head: headCurve,
      tail: tailCurve,
      width: streakWidth,
      // Narrower at the initial heel touchdown, digging thicker toward the skidding front, tapering cleanly at the tip.
      taper: (s) => 0.38 + 0.62 * Math.sin(Math.pow(s, 0.7) * Math.PI * 0.92 + 0.08),
      color: ['secondary', 'primary', 'core'],
      alpha: streakAlpha,
      glow: softGlow(0.55),
      segments: 18,
    });
  }

  // Low dust puffs dragged out along the twin ground furrows as the feet slide.
  const trackSteps = 3;
  for (let i = 0; i < trackSteps; i += 1) {
    const f0 = i / trackSteps;
    const f1 = (i + 1) / trackSteps;
    const x0 = L * ease.outCubic(f0);
    const x1 = L * ease.outCubic(f1);
    const stepAt = streakAt + skidT * f0;
    const stepEmit = Math.max(0.02, (skidT / trackSteps) * 0.8);
    const maxLife = Math.min(0.26, Math.max(0.13, 0.59 - stepAt - stepEmit));
    const minLife = maxLife * 0.64;
    fx.sprites({
      name: 'skidStreaks',
      space: 'ground',
      sprite: 'puff',
      at: stepAt,
      emit: stepEmit,
      count: Math.max(2, Math.round((dust * 0.24) / trackSteps)) * n,
      life: [minLife, maxLife],
      from: { shape: 'box', w: Math.max(0.12, x1 - x0), h: halfGap * 2.0, at: [(x0 + x1) * 0.5, 0] },
      dir: 0.25,
      spread: 1.15,
      speed: calm ? [0.3, 0.75] : [0.5, 1.35],
      drag: 5,
      gravity: -0.45,
      size: [0.11 * puffScale * Math.sqrt(trackW), 0.19 * puffScale * Math.sqrt(trackW)],
      sizeOver: puffSizeOver,
      rot: [0, 6.28],
      spin: [-1.4, 1.4],
      color: ['primary', 'secondary', 'secondary'],
      alphaOver: puffAlphaOver,
      glow: softGlow(0.3),
    });
  }

  // ---- 3. Small clods tumbling off the advancing front edge of the skid streaks.
  if (clodCount > 0) {
    const clodStages = 4;
    for (let i = 0; i < clodStages; i += 1) {
      const f0 = i / clodStages;
      const f1 = (i + 1) / clodStages;
      const x0 = L * ease.outCubic(f0);
      const x1 = L * ease.outCubic(f1);
      const stageAt = streakAt + skidT * f0;
      const stageEmit = Math.max(0.02, (skidT / clodStages) * 0.78);
      const avail = Math.max(0.14, 0.6 - stageAt - stageEmit);
      const maxLife = Math.min(0.3, avail);
      const minLife = maxLife * 0.62;
      // Front-edge clods launch briskly upward and forward early, then shorter hops as the slide brakes.
      const pace = lerp(1.18, 0.66, f0) * Math.min(1.28, Math.max(0.75, L / 1.5));
      const stageCount = Math.max(1, Math.round((clodCount / clodStages) * n));
      fx.sprites({
        name: 'clods',
        sprite: 'shard',
        at: stageAt,
        emit: stageEmit,
        count: stageCount,
        life: [minLife, maxLife],
        from: { shape: 'box', w: Math.max(0.08, (x1 - x0) * 0.6), h: halfGap * 2.0, at: [lerp(x0, x1, 0.75), 0.08] },
        dir: 0.88,
        spread: 0.66,
        speed: calm ? [1.7 * pace, 2.8 * pace] : [2.9 * pace, 4.9 * pace],
        drag: 1.4,
        gravity: 13.5,
        size: [0.075, 0.12],
        aspect: [1.1, 1.6],
        rot: [0, 6.28],
        spin: calm ? [-3.5, 3.5] : [-12, 12],
        sizeOver: clodSizeOver,
        alphaOver: clodAlphaOver,
        color: i % 2 === 0 ? ['core', 'primary', 'secondary'] : ['accent', 'primary', 'secondary'],
        glow: softGlow(0.6),
      });
    }
  }

  // ---- 4. Dynamic speed lines along +x hanging cleanly above the skid path (staggered in x, y, length and timing).
  if (lineCount > 0) {
    // Anchor above the upper ground streak so lines never collide with the tracks even at max trackGap.
    const lineFloor = Math.max(0.36, halfGap + 0.16);
    const yOffsets = [0.02, 0.34, 0.18, 0.52, 0.1, 0.42, 0.6];
    const xStarts = [-0.14, 0.18, 0.02, 0.34, -0.06, 0.26, 0.1];
    const xLengths = [0.76, 0.92, 0.64, 0.8, 0.86, 0.68, 0.74];
    const timeOffsets = [0.01, 0.045, 0.08, 0.03, 0.065, 0.095, 0.05];

    for (let i = 0; i < lineCount; i += 1) {
      const slot = i % yOffsets.length;
      const yBase = lineFloor + (yOffsets[slot] ?? 0.25) + fx.rand.range(-0.035, 0.035);
      const xStart = (xStarts[slot] ?? 0) * (L / 1.5) + fx.rand.range(-0.08, 0.08);
      const span = L * (xLengths[slot] ?? 0.75) * fx.rand.range(0.9, 1.12);
      const xEnd = Math.min(L * 1.18, xStart + span);
      const lineAt = (timeOffsets[slot] ?? 0.04) * (skidT / 0.3) + fx.rand.range(0, 0.015);
      const lineDur = Math.min(0.38, skidT * 1.0 + 0.07);
      const lw = lerp(0.06, 0.095, fx.rand.next()) * (flat ? 1.1 : 1) * k;
      fx.ribbon({
        name: 'speedLines',
        at: lineAt,
        dur: lineDur,
        path: (s) => [lerp(xStart, xEnd, s), yBase],
        head: ramp(0, 1, calm ? ease.out : ease.outExpo),
        tail: keys([0, 0], [0.22, 0], [0.92, 1], [1, 1]),
        width: keys([0, lw * 0.75], [0.3, lw], [0.82, lw * 0.5], [0.94, 0]),
        taper: (s) => Math.sin(s * Math.PI) ** 0.75,
        color: ['accent', 'accent', 'core'],
        alpha: flat ? 1 : fall(0.55),
        glow: softGlow(0.92),
        segments: 12,
      });
    }
  }

  // ---- 5. Final braking dust bloom where the slide stops (x = skidLength).
  const bloomAt = Math.max(0.1, skidT - 0.05);
  const bloomAvail = Math.max(0.18, 0.61 - bloomAt);
  const bloomEmit = Math.min(0.05, bloomAvail * 0.2);
  const bloomMaxLife = Math.min(0.33, Math.max(0.13, bloomAvail - bloomEmit));
  const bloomMinLife = bloomMaxLife * 0.65;
  const stopCount = Math.max(3, Math.round(dust * 0.54)) * n;

  // Inner bright braking dust cloud piling up at the end of the slide.
  fx.sprites({
    name: 'stopBloom',
    sprite: 'puff',
    at: bloomAt,
    emit: bloomEmit,
    count: stopCount,
    life: [bloomMinLife, bloomMaxLife],
    from: { shape: 'box', w: 0.28, h: halfGap * 1.9, at: [L, 0.07] },
    dir: 0.58,
    spread: 1.75,
    speed: calm ? [0.65, 1.5] : [1.15, 2.75],
    drag: 4.8,
    gravity: -0.75,
    size: [0.21 * puffScale, 0.35 * puffScale],
    sizeOver: puffSizeOver,
    rot: [0, 6.28],
    spin: calm ? [-0.8, 0.8] : [-2.4, 2.4],
    color: ['core', 'primary', 'secondary'],
    alphaOver: puffAlphaOver,
    glow: softGlow(0.45),
  });

  // Outer billowing secondary dust plumes anchoring the final stop.
  fx.sprites({
    name: 'stopBloom',
    sprite: 'puff',
    at: bloomAt + 0.02,
    emit: bloomEmit,
    count: Math.max(2, Math.round(dust * 0.32)) * n,
    life: [bloomMinLife * 0.88, Math.max(0.12, bloomMaxLife - 0.02)],
    from: { shape: 'disc', r: 0.22 + halfGap * 0.45, at: [L + 0.08, 0.02] },
    dir: 0.35,
    spread: 2.1,
    speed: calm ? [0.4, 1.1] : [0.8, 1.95],
    drag: 4.3,
    gravity: -0.5,
    size: [0.18 * puffScale, 0.3 * puffScale],
    sizeOver: puffSizeOver,
    rot: [0, 6.28],
    spin: [-1.8, 1.8],
    color: ['primary', 'secondary', 'secondary'],
    alphaOver: puffAlphaOver,
    glow: softGlow(0.25),
  });

  // ---- 6. Light, camera feel, and sound.
  fx.light({
    name: 'light',
    at: 0,
    dur: Math.min(0.4, skidT + 0.1),
    pos: [L * 0.35, 0.2],
    color: 'primary',
    intensity: keys([0, 1.5], [0.18, 1.0], [1, 0]),
    radius: 2.6 + L * 0.7,
  });

  fx.feel(calm ? { hitstop: 40 } : { shake: 0.24, hitstop: 45, zoom: 0.025 });
  fx.sound('heavy', { at: 0, volume: 0.9 });
  fx.sound('whoosh', { at: 0.05, volume: 0.65, pitch: 0.85 });
}

export default defineEffect({
  id: 'impact.knockback',
  title: 'Knockback',
  category: 'impact',
  use: 'A heavy blow sends a target skidding across the floor. Play at the target\'s feet pointing along +x in the direction of the push.',
  find: {
    en: ['knockback', 'pushback', 'skid', 'slide', 'skid dust', 'heavy hit slide', 'shove', 'recoil'],
    zh: ['击退', '滑行', '拖地烟尘', '重击击退', '后退扬尘', '刹车尘土'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.7,
  extent: 1.5,
  center: [0.82, 0.25],
  // At skidLength 2.8, bloomSize 1.8, trackGap 0.85 and trackWidth 1.9 together.
  extentMax: 3.4,
  elemental: true,
  params: {
    skidLength: {
      default: 1.5,
      min: 0.7,
      max: 2.8,
      about: 'Distance the parallel skid streaks travel along +x in units; 1.5 is a brisk knockback, 2.8 a long slide.',
    },
    dustAmount: {
      default: 18,
      min: 6,
      max: 40,
      about: 'How many dust puffs make up the contact burst, track wisps and final braking bloom.',
    },
    trackWidth: {
      default: 1,
      min: 0.45,
      max: 1.9,
      about: 'Thickness of the two parallel skid streaks on the floor, as a share of the default width.',
    },
    trackGap: {
      default: 0.44,
      min: 0.16,
      max: 0.85,
      about: 'Spacing in units between the two parallel ground skid streaks.',
    },
    clods: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Small clods tumbling off the advancing front edge of the skid streaks; 0 for none.',
    },
    lines: {
      default: 4,
      min: 0,
      max: 7,
      about: 'Speed lines along +x hanging above the skid path; 0 for none. Rounded to a whole number.',
    },
    bloomSize: {
      default: 1,
      min: 0.5,
      max: 1.8,
      about: 'Size of the contact puff and final dust bloom where the slide stops.',
    },
    skidTime: {
      default: 0.3,
      min: 0.16,
      max: 0.44,
      about: 'Seconds the skid takes to reach the end of its slide before the braking dust bloom rises.',
    },
  },
  variants: {
    heavy: {
      about: 'A crushing knockback: a long wide skid with dense dust plumes, heavy tumbling clods and strong shake.',
      params: { skidLength: 2.4, dustAmount: 32, trackWidth: 1.55, clods: 26, lines: 6, bloomSize: 1.4 },
      shake: 1.7,
    },
    stagger: {
      about: 'A short recoil stagger: a brief compact skid with light dust and no speed lines.',
      params: { skidLength: 0.85, dustAmount: 10, trackWidth: 0.75, clods: 6, bloomSize: 0.7, skidTime: 0.2 },
      parts: { speedLines: { off: true } },
      volume: 0.7,
    },
    icySlide: {
      about: 'A slick slide over ice: long narrow frosty cyan tracks, diamond ice chips and thin mist.',
      colors: ['#6be8ff', '#1d78c9', '#e8fcff'],
      shapes: { shard: 'diamond' },
      params: { skidLength: 2.3, dustAmount: 10, trackWidth: 0.6, clods: 18, lines: 5, bloomSize: 0.75, skidTime: 0.36 },
    },
    scorch: {
      about: 'A blazing knockback: glowing ember-orange skid marks, hot sparks and thick fiery smoke.',
      colors: ['#ff7a1a', '#a81c0c', '#ffe45e'],
      params: { skidLength: 2.0, dustAmount: 24, trackWidth: 1.4, clods: 22, bloomSize: 1.2 },
      glow: 1.25,
    },
    muddy: {
      about: 'A heavy skid across wet ground: wide earthy ruts throwing thick clods, with no speed lines.',
      colors: ['#9c7c48', '#4f3a1e', '#d6c28b'],
      speed: 0.85,
      params: { trackWidth: 1.7, trackGap: 0.56, clods: 30, bloomSize: 1.15 },
      parts: { speedLines: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
