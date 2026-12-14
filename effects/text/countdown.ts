import { defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { countdownRing } from '../../shapes/countdown.ts';

type Params = 'start' | 'step' | 'numberSize' | 'goScale' | 'ringSize' | 'ticks' | 'streaks' | 'streakSpeed';

const DURATION = 3.6;
// Extra room around the pulsing stopwatch rings so the outer cardinal ticks and soft glow never clip the quad.
const ROOM = 1.26;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Both versions share one builder; `calm` is the reduced-motion one: steady fade-in without zoom slams or shake. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(fx.intensity);
  const count = Math.max(1, Math.round(fx.p.start));
  const rawStep = fx.p.step;
  // Reserve ~0.5 s for the final GO! beat (at default 3 x 1.0 s -> GO! at 3.0 s, gone by 3.52 s < 3.6 s).
  const maxGoAt = count === 3 && rawStep > 1 ? Math.min(3.12, count * rawStep) : 3.0;
  const dt = count * rawStep <= maxGoAt ? rawStep : maxGoAt / count;
  const goAt = count * dt;
  const goDur = Math.min(0.52, Math.max(0.4, DURATION - 0.06 - goAt));

  const numH = fx.p.numberSize;
  const goH = numH * fx.p.goScale;
  const ringR = fx.p.ringSize;
  const ticks = Math.round(fx.p.ticks);
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const hotPrimary: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.primary) ? 'core' : 'primary';
  const hotGood: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.good) ? 'core' : 'good';
  const goLabel = fx.label || 'GO!';

  // ---- 1. Counted number beats: start, start - 1, ..., 1 (default: 3, 2, 1 at 0 s, 1 s, 2 s).
  for (let i = 0; i < count; i += 1) {
    const beatAt = i * dt;
    // Let each number hold and fade out smoothly right up to the arrival of the next beat (no dead black gaps).
    const beatDur = Math.max(0.32, dt * (flat ? 0.99 : 1.02));
    const enterU = Math.min(0.32, 0.15 / beatDur);
    const exitStart = Math.max(enterU + 0.32, 0.74);
    const digit = String(count - i);

    // Pulsing countdown gauge ring behind this number.
    const ringDur = Math.min(0.76, beatDur * 0.84);
    fx.shape(countdownRing, {
      name: 'rings',
      at: beatAt,
      dur: ringDur,
      size: (u) => (u >= 0.96 ? 0 : ringR * ROOM * (0.94 + 0.08 * (i / Math.max(1, count))) * k),
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: soft ? 0.85 : 0.12,
      alpha: flat ? 1 : keys([0, 0.25], [0.1, 0.95], [0.58, 0.75], [1, 0]),
      p: {
        radius: calm ? ramp(0.54 / ROOM, 0.76 / ROOM, ease.out) : ramp(0.42 / ROOM, 0.82 / ROOM, ease.outCubic),
        width: flat
          ? keys([0, (0.14 * Math.sqrt(chunk)) / ROOM], [0.62, (0.1 * Math.sqrt(chunk)) / ROOM], [0.9, 0])
          : ramp(0.115 / ROOM, 0.032 / ROOM, ease.out),
        ticks,
        tickLen: 0.15 / ROOM,
        finale: 0,
        solid: flat ? 1 : 0,
      },
    });

    // Subtle rhythmic sparks popping off the ring on each beat.
    fx.sprites({
      name: 'sparks',
      at: beatAt + 0.02,
      sprite: 'mote',
      count: Math.round(9 * k),
      emit: 0.05,
      life: [Math.min(0.3, beatDur * 0.4), Math.min(0.52, beatDur * 0.62)],
      from: { shape: 'ring', r: ringR * 0.56 },
      speed: calm ? [0.5, 1.1] : [1.4, 3.2],
      drag: 4.2,
      gravity: 1.4,
      size: [0.065, 0.11],
      sizeOver: keys([0, 0.3], [0.2, 1], [1, 0]),
      alphaOver: fade(0.08, 0.4),
      color: [hotPrimary, 'accent', 'secondary'],
      glow: soft ? 1 : 0.25,
    });

    // The counted number: zooms in from large & faint over 0.15 s, holds crisp, then grows & fades out as the next arrives.
    const numSizeCurve = (u: number): number => {
      if (calm) {
        if (flat) return u < 0.86 ? numH : numH * Math.max(0, 1 - (u - 0.86) / 0.12);
        return numH;
      }
      if (u < enterU) return numH * (1.52 - 0.52 * ease.outCubic(u / enterU));
      if (u < exitStart) {
        const settle = Math.min(1, (u - enterU) / 0.12);
        return numH * (1 - 0.05 * Math.sin(settle * Math.PI));
      }
      const x = Math.min(1, (u - exitStart) / Math.max(0.05, 0.97 - exitStart));
      if (flat) {
        // Flat themes swell briefly then snap-shrink to 0 so pixel/toon never leave a dithered or grey ghost.
        if (x < 0.35) return numH * (1 + 0.18 * ease.out(x / 0.35));
        return numH * 1.18 * Math.max(0, 1 - ease.in((x - 0.35) / 0.65));
      }
      return numH * (1 + 0.38 * ease.in(x));
    };

    const numAlphaCurve = flat
      ? keys([0, 1], [0.96, 1], [0.98, 0])
      : keys([0, 0.24], [enterU, 1], [exitStart, 1], [0.98, 0]);

    fx.text({
      name: 'numbers',
      text: digit,
      at: beatAt,
      dur: beatDur,
      pos: [0, 0],
      size: numSizeCurve,
      color: 'primary',
      alpha: numAlphaCurve,
    });

    fx.light({
      name: 'light',
      at: beatAt,
      dur: Math.min(0.55, beatDur * 0.72),
      color: 'primary',
      intensity: keys([0, 0.3], [0.18, 1.4], [1, 0]),
      radius: ringR * 2.4,
    });

    if (!calm) fx.feel({ at: beatAt + 0.05, shake: 0.05 + i * 0.015 });
    fx.sound('pop', { at: beatAt, pitch: 0.92 + i * 0.14, volume: 0.65 });
  }

  // ---- 2. Final GO! beat: signal 'go', huge slam in 'good' role, double ring, flash starburst & burst of streaks.
  fx.signal('go', goAt);

  // Big celebratory double-ring pulse in 'good' behind GO!.
  fx.shape(countdownRing, {
    name: 'rings',
    at: goAt,
    dur: goDur,
    size: (u) => (u >= 0.96 ? 0 : ringR * 1.18 * ROOM * k),
    color: 'good',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.95 : 0.14,
    alpha: flat ? 1 : keys([0, 0.45], [0.12, 1], [0.58, 0.85], [1, 0]),
    p: {
      radius: calm ? ramp(0.54 / ROOM, 0.8 / ROOM, ease.out) : ramp(0.34 / ROOM, 0.84 / ROOM, ease.outCubic),
      width: flat
        ? keys([0, (0.15 * Math.sqrt(chunk)) / ROOM], [0.65, (0.11 * Math.sqrt(chunk)) / ROOM], [0.92, 0])
        : ramp(0.15 / ROOM, 0.035 / ROOM, ease.out),
      ticks,
      tickLen: 0.16 / ROOM,
      finale: 1,
      solid: flat ? 1 : 0,
    },
  });

  // Crisp celebratory starburst flash behind the GO! slam (omitted in calm reduced motion).
  if (!calm) {
    if (soft) {
      fx.shape(glow, {
        name: 'flash',
        at: goAt,
        dur: goDur * 0.72,
        size: ramp(ringR * 0.65 * k, ringR * 1.25 * k, ease.outExpo),
        color: 'good',
        color2: hotGood,
        alpha: ramp(0.72, 0, ease.out),
        glow: 1,
        p: { power: 1.8 },
      });
    }
    fx.shape(burst, {
      name: 'flash',
      at: goAt,
      dur: goDur * 0.7,
      size: flat
        ? keys([0, ringR * 0.45 * k], [0.28, ringR * 1.15 * k], [0.95, 0])
        : ramp(ringR * 0.48 * k, ringR * 1.2 * k, ease.outExpo),
      rot: fx.rand.angle(),
      color: 'good',
      color2: hotGood,
      alpha: flat ? 1 : fall(0.32, ease.out),
      glow: soft ? 0.85 : 0.12,
      p: { spikes: 10, sharp: 2.3, inner: ramp(0.32, 0.1), jitter: 0.45 },
    });
  }

  // Burst of bold celebratory radial streaks flying out when GO! slams in.
  const sSpd = fx.p.streakSpeed * (calm ? 0.45 : 1);
  fx.sprites({
    name: 'streaks',
    at: goAt,
    sprite: 'spark',
    count: fx.p.streaks * n,
    emit: 0.05,
    life: [goDur * 0.72, goDur * 0.94],
    from: { shape: 'ring', r: ringR * 0.35 },
    speed: [4.8 * sSpd, 9.6 * sSpd],
    drag: 3.6,
    gravity: 2.2,
    size: [0.09, 0.145],
    aspect: [3, 5.4],
    sizeOver: fall(0.42),
    alphaOver: fall(0.55),
    color: [hotGood, 'good', 'secondary'],
    glow: soft ? 1 : 0.25,
  });
  fx.sprites({
    name: 'streaks',
    at: goAt + 0.02,
    sprite: 'flare',
    count: Math.max(6, Math.round(fx.p.streaks * 0.4)) * k,
    emit: 0.08,
    life: [goDur * 0.65, goDur * 0.92],
    from: { shape: 'ring', r: ringR * 0.62 },
    speed: [1.8 * sSpd, 4.4 * sSpd],
    drag: 3.2,
    gravity: 1.5,
    size: [0.13, 0.22],
    sizeOver: keys([0, 0.25], [0.22, 1], [1, 0]),
    alphaOver: fade(0.1, 0.42),
    spin: calm ? 0 : [-4, 4],
    color: [hotGood, 'accent'],
    glow: soft ? 1 : 0.25,
  });

  // The final GO! word slamming in bigger in the 'good' role and fading cleanly over 0.5 s.
  const goSizeCurve = (u: number): number => {
    if (calm) {
      if (flat) return u < 0.72 ? goH : goH * Math.max(0, 1 - (u - 0.72) / 0.24);
      return goH;
    }
    if (u < 0.18) return goH * (1.38 - 0.38 * ease.outCubic(u / 0.18));
    if (u < 0.48) {
      const b = (u - 0.18) / 0.3;
      return goH * (1 + 0.08 * Math.sin(b * Math.PI));
    }
    const x = Math.min(1, (u - 0.48) / 0.48);
    if (flat) {
      if (x < 0.25) return goH * (1 + 0.12 * ease.out(x / 0.25));
      return goH * 1.12 * Math.max(0, 1 - ease.in((x - 0.25) / 0.75));
    }
    return goH * (1 + 0.22 * ease.in(x));
  };

  const goAlphaCurve = flat
    ? keys([0, 1], [0.95, 1], [0.97, 0])
    : keys([0, 0.28], [0.12, 1], [0.52, 1], [0.98, 0]);

  fx.text({
    name: 'goWord',
    text: goLabel,
    at: goAt,
    dur: goDur,
    pos: [0, 0],
    size: goSizeCurve,
    color: 'good',
    alpha: goAlphaCurve,
  });

  fx.light({
    name: 'light',
    at: goAt,
    dur: goDur,
    color: 'good',
    intensity: keys([0, 0.65], [0.15, calm ? 1.5 : 2.6], [1, 0]),
    radius: ringR * 3,
  });

  if (!calm) fx.feel({ at: goAt, shake: 0.24, zoom: 0.04, hitstop: 35 });
  fx.sound('coin', { at: goAt, pitch: 1.35, volume: 0.85 });
  fx.sound('sparkle', { at: goAt + 0.02, pitch: 1.25, volume: 0.6 });
  fx.sound('whoosh', { at: goAt, pitch: 1.15, volume: 0.48 });
}

export default defineEffect({
  id: 'text.countdown',
  title: 'Countdown',
  category: 'text',
  use: 'A 3, 2, 1, GO! countdown at the start of a race, match or round; pass text to customise the final word and listen for the "go" signal.',
  find: {
    en: ['countdown', '3 2 1 go', 'race start', 'round start', 'match start', 'ready go', 'timer', 'start countdown'],
    zh: ['倒计时', '三二一开始', '开局倒计时', '比赛开始', '回合开始', '准备开始'],
  },
  events: ['level.start'],
  timing: 'once',
  duration: DURATION,
  extent: 2.9,
  // Combined extremes (numberSize 2.6, goScale 1.75, ringSize 3.0 x ROOM, streakSpeed 1.5): reaches ~5.7 units.
  extentMax: 6.1,
  needs: ['text'],
  params: {
    start: { default: 3, min: 1, max: 5, about: 'Starting number to count down from (3 draws 3, 2, 1, GO!); rounded to a whole number.' },
    step: { default: 1, min: 0.45, max: 1.05, about: 'Seconds between each counted number; capped automatically so all beats fit inside 3.6 s.' },
    numberSize: { default: 2.0, min: 1.0, max: 2.6, about: 'Cap height of the counted numbers in units; 2.0 fills the pulsing ring boldly.' },
    goScale: { default: 1.25, min: 1, max: 1.75, about: 'Size of the final GO! word relative to the counted numbers.' },
    ringSize: { default: 2.0, min: 1.1, max: 3.0, about: 'Radius of the pulsing stopwatch ring behind each counted beat, in units.' },
    ticks: { default: 12, min: 0, max: 24, about: 'Stopwatch tick marks round the pulsing ring; 0 is a plain ring. Rounded to a whole number.' },
    streaks: { default: 26, min: 6, max: 48, about: 'How many bright streaks burst outward when the final GO! word slams in.' },
    streakSpeed: { default: 1, min: 0.5, max: 1.5, about: 'How fast and far the celebratory GO! streaks fly outward.' },
  },
  variants: {
    race: {
      about: 'A high-octane motorsport start: crisp amber-gold countdown with a 16-tick tachometer ring and wide celebratory streaks.',
      colors: ['#ffb82e', '#ff5a1f', '#fff3c4'],
      params: { start: 3, step: 0.9, ticks: 16, ringSize: 2.4, streaks: 36, streakSpeed: 1.35 },
      shake: 1.5,
      zoom: 1.4,
    },
    rapid: {
      about: 'A brisk arcade round start: half-second beats, oversized GO! slam and a lively spray of streaks.',
      params: { start: 3, step: 0.5, goScale: 1.55, streaks: 32 },
      pitch: 1.2,
    },
    five: {
      about: 'A five-count launch sequence (5, 4, 3, 2, 1, GO!) with tight beats and dense stopwatch ticks.',
      colors: ['#3fd8ff', '#5e4bff', '#e8fbff'],
      params: { start: 5, step: 0.6, ticks: 24, ringSize: 2.3, streaks: 32 },
    },
    minimal: {
      about: 'A clean, distraction-free countdown: crisp numbers and a plain ring with no flash or beat sparks.',
      params: { ticks: 0, streaks: 10, numberSize: 1.7 },
      parts: { flash: { off: true }, sparks: { off: true } },
      shake: 0,
      zoom: 0,
      volume: 0.65,
    },
    fight: {
      about: 'A dramatic crimson fighting-game round start: huge heavy numbers, bold shock rings and a thunderous final slam.',
      colors: ['#ff3b5c', '#990f2b', '#ffd1dc'],
      params: { numberSize: 2.35, goScale: 1.45, ringSize: 2.6, streaks: 40, streakSpeed: 1.35 },
      shake: 1.8,
      hitstop: 1.4,
      pitch: 0.82,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
