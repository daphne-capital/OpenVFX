import { defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Rgb, Role } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { comicBalloon, comicLines } from '../../shapes/comic-pow.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'size' | 'tilt' | 'spikes' | 'jagged' | 'wordSize' | 'wobble' | 'lines' | 'sparks';

const DUR = 0.78;
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * Shared builder for Comic impact word. `calm` is the reduced-motion version: no double-wobble jiggle, no shake or
 * zoom punch, gentler overshoot and softer sparks while keeping the jagged balloon, bold word, and sounds.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const { size, tilt, spikes, jagged, wordSize, wobble, lines, sparks } = fx.p;
  const S = size * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const phase = fx.rand.next();
  const P = 1 / Math.sqrt(chunk);

  // Use the play's `text` option when provided; fall back to 'POW!' when played bare.
  const word = fx.label !== '' ? fx.label : 'POW!';
  // Keep the balloon's bright highlight inside the gold family when `core` turns dark on light backdrops (neon light).
  const hot: Role = lum(fx.look.rgb.core) > lum(fx.look.rgb.gold) ? 'core' : 'gold';
  // Paint the bold comic lettering in `accent` so a 3-colour list sets balloon (1st), spikes (2nd) and word (3rd).
  const wordColor: Role = 'accent';

  // ---- Slam -> double-wobble -> hold (~0.4 s) -> anticipation -> shrink & pop (0..0.64 s).
  const BALLOON_DUR = 0.64;
  const wob = calm ? 0 : wobble;

  const balloonScale = (u: number): number => {
    const t = u * BALLOON_DUR;
    if (t < 0.09) {
      const e = t / 0.09;
      return calm ? 0.3 + 0.7 * ease.outCubic(e) : 0.25 + 0.75 * ease.outBack(e);
    }
    if (t < 0.34) {
      // Two crisp comic wobbles right after slamming up.
      const w = (t - 0.09) / 0.25;
      return 1 + 0.1 * wob * Math.sin(w * 2 * TAU) * (1 - w) ** 1.15;
    }
    if (t < 0.51) return 1;
    // Slight anticipation swell, then rapid shrink & pop to 0.
    const c = (t - 0.51) / (BALLOON_DUR - 0.51);
    if (c < 0.22) return 1 + 0.09 * ease.out(c / 0.22);
    const s = Math.min(1, (c - 0.22) / 0.72);
    return Math.max(0, 1.09 * (1 - ease.inCubic(s)));
  };

  const balloonRot = (u: number): number => {
    const t = u * BALLOON_DUR;
    if (t < 0.09 || t >= 0.36) return tilt;
    const w = (t - 0.09) / 0.27;
    return tilt + 0.095 * wob * Math.sin(w * 2 * TAU) * (1 - w);
  };

  // Word slams in a beat after the balloon, tilted the OPPOSITE way, wobbling twice out of phase.
  const WORD_AT = 0.02;
  const WORD_DUR = 0.6;
  const wordScale = (u: number): number => {
    const t = u * WORD_DUR;
    if (t < 0.08) {
      const e = t / 0.08;
      return calm ? 0.3 + 0.7 * ease.outCubic(e) : 0.22 + 0.78 * ease.outBack(e);
    }
    if (t < 0.32) {
      const w = (t - 0.08) / 0.24;
      return 1 + 0.11 * wob * Math.sin(w * 2 * TAU + 0.7) * (1 - w) ** 1.1;
    }
    if (t < 0.48) return 1;
    const c = (t - 0.48) / (WORD_DUR - 0.48);
    if (c < 0.2) return 1 + 0.09 * ease.out(c / 0.2);
    const s = Math.min(1, (c - 0.2) / 0.72);
    const v = 1.09 * (1 - ease.inCubic(s));
    // In flat/pixel themes cut to 0 while letters still read cleanly instead of shrinking into a speck of outline.
    return flat && v < 0.3 ? 0 : Math.max(0, v);
  };

  const wordRot = (u: number): number => {
    const t = u * WORD_DUR;
    const opp = -tilt * 0.85;
    if (t < 0.08 || t >= 0.34) return opp;
    const w = (t - 0.08) / 0.26;
    return opp - 0.11 * wob * Math.sin(w * 2 * TAU + 0.7) * (1 - w);
  };

  // ---- 1. Radial comic action lines bursting outward from behind the balloon (0.01..0.47 s).
  if (lines > 0.02) {
    const lineWeight = Math.min(1.4, 0.65 + 0.4 * lines);
    fx.shape(comicLines, {
      name: 'lines', at: 0.01, dur: 0.46, size: (1.72 + 0.48 * lines) * S, rot: tilt * 0.4,
      color: 'accent', color2: 'secondary', glow: 0.7,
      p: {
        inner: ramp(0.24, 0.52, ease.outCubic),
        outer: ramp(0.45, 0.94, ease.outExpo),
        thick: keys([0, 0.8 * lineWeight], [0.45, 0.68 * lineWeight], [0.9, 0], [1, 0]),
        count: Math.round(12 + 4 * lines),
        phase,
      },
      alpha: flat ? keys([0, 1], [0.9, 1], [1, 0]) : fall(0.5, ease.out),
    });
  }

  // Soft impact flash bloom behind the balloon on soft-light themes.
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'balloon', dur: 0.22, size: ramp(1.1 * S, 1.95 * S, ease.outExpo),
      color: 'gold', color2: hot, glow: 0.9, alpha: keys([0, 0.85], [0.25, 0.55], [1, 0]), p: { power: 1.7 },
    });
  }

  // ---- 2. Jagged starburst comic balloon (0..0.64 s): slams up with overshoot, wobbles twice, holds, shrinks & pops.
  // Keep alpha 1 and drop the quad size to 0 once shrunk so pixel themes never dither into a checkerboard.
  fx.shape(comicBalloon, {
    name: 'balloon', dur: BALLOON_DUR, size: (u) => (balloonScale(u) > 0.03 ? 1.65 * S : 0), rot: balloonRot,
    color: 'gold', color2: 'secondary', color3: hot, glow: 0.35,
    p: {
      scale: (u) => 0.72 * balloonScale(u),
      spikes: Math.round(spikes),
      jagged,
      wide: 1.26,
      phase,
    },
    alpha: 1,
  });

  // ---- 3. Bold comic word tilted the opposite way: themes with thin font outlines also get a crisp ink drop-shadow.
  const baseTextSize = 0.8 * wordSize * S;
  if (fx.look.theme.font.outline < 0.15) {
    const shadowOff = 0.045 * S;
    fx.text({
      name: 'word', at: WORD_AT, dur: WORD_DUR, text: word,
      pos: [shadowOff, -shadowOff],
      size: (u) => baseTextSize * wordScale(u),
      rot: wordRot,
      color: 'ink',
      alpha: keys([0, 1], [0.85, 1], [1, 0]),
    });
  }
  fx.text({
    name: 'word', at: WORD_AT, dur: WORD_DUR, text: word,
    pos: [0, 0],
    size: (u) => baseTextSize * wordScale(u),
    rot: wordRot,
    color: wordColor,
    alpha: flat ? 1 : keys([0, 1], [0.85, 1], [1, 0]),
  });

  // ---- 4. Comic impact stars & streaks flung outward from behind the balloon (real gravity).
  if (sparks >= 1) {
    fx.sprites({
      name: 'sparks', at: 0.01, sprite: 'flare', count: Math.max(3, Math.round(sparks * 0.55)) * n, emit: 0.03,
      life: [0.36, 0.6], from: { shape: 'ring', r: 0.75 * S },
      speed: calm ? [1.1 * S, 2.2 * S] : [2.2 * S, 4.4 * S], drag: 3.4, gravity: 3.2 * S,
      size: [0.145 * S * P, 0.245 * S * P], sizeOver: keys([0, 0.4], [0.18, 1.05], [0.78, 0.82], [1, 0]),
      rot: [0, TAU], spin: calm ? 0 : [-5, 5], alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : fade(0.05, 0.25),
      color: ['accent', 'accent', 'gold'], glow: 0.85,
    });
    fx.sprites({
      name: 'sparks', at: 0.01, sprite: 'spark', count: Math.max(3, Math.round(sparks * 0.55)) * n, emit: 0.03,
      life: [0.26, 0.46], from: { shape: 'ring', r: 0.82 * S },
      speed: calm ? [1.6 * S, 3.0 * S] : [3.2 * S, 6.2 * S], drag: 4.5, gravity: 4.2 * S,
      size: [0.075 * S * P, 0.12 * S * P], aspect: [2.0, 3.6], sizeOver: fall(0.35),
      alphaOver: flat ? keys([0, 1], [0.85, 1], [1, 0]) : fall(0.4),
      color: ['accent', 'accent', 'secondary'], glow: 0.9,
    });
  }

  // ---- 5. The closing pop (0.61..0.75 s): crisp pop ring + tiny burst of comic dots right as the balloon snaps shut.
  if (flat) {
    fx.shape(solidRing, {
      name: 'pop', at: 0.61, dur: 0.14, size: 1.05 * S, color: 'accent', color2: 'gold', glow: 0.3,
      p: {
        radius: ramp(0.22, 0.88, ease.outCubic),
        width: (u) => {
          const w = 0.22 * (1 - ease.out(u));
          return w > 0.05 ? w : 0;
        },
      },
    });
  } else {
    fx.shape(ring, {
      name: 'pop', at: 0.61, dur: 0.14, size: 1.08 * S, color: 'accent', color2: 'gold', glow: 0.95,
      alpha: keys([0, 0.95], [0.3, 0.8], [1, 0]),
      p: { radius: ramp(0.18, 0.88, ease.outCubic), width: ramp(0.2, 0.04, ease.out), bloom: 0.75 },
    });
  }
  fx.sprites({
    name: 'pop', at: 0.62, sprite: 'mote', count: Math.max(5, Math.round(8 * n)), emit: 0,
    life: [0.09, 0.14], from: { shape: 'ring', r: 0.24 * S },
    speed: [1.8 * S, 3.6 * S], drag: 5, gravity: 2.5 * S,
    size: [0.065 * S * P, 0.11 * S * P], sizeOver: keys([0, 0.9], [0.65, 0.85], [1, 0]),
    alphaOver: fade(0.05, 0.2), color: ['accent', 'accent', 'gold'], glow: 0.9,
  });

  // ---- 6. Light, camera feel, and sounds.
  fx.light({
    name: 'light', dur: 0.68, color: 'gold', radius: 2.8 * S,
    intensity: keys([0, 1.8], [0.15, 1.2], [0.8, 0.85], [1, 0]),
  });
  fx.sound('heavy', { at: 0, volume: 0.9, pitch: 1.05 });
  fx.sound('pop', { at: 0.6, volume: 0.55, pitch: 1.25 });
  fx.feel(calm ? { at: 0, hitstop: 50 } : { at: 0, shake: 0.28, hitstop: 55, zoom: 0.03 });
}

export default defineEffect({
  id: 'text.comic-pow',
  title: 'Comic impact word',
  category: 'text',
  kind: 'glyph',
  objects: ['balloon'],
  use: 'A comic-book sound word bursts out of a heavy hit: place at the contact point and pass text such as "POW!", "BAM!" or "WHAM!".',
  find: {
    en: ['comic pow', 'pow', 'bam', 'wham', 'comic hit', 'onomatopoeia', 'impact word', 'cartoon hit', 'starburst text'],
    zh: ['漫画拟声词', '漫画打击字', '砰', '撞击文字', '卡通重击'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: DUR,
  extent: 2.6,
  // Combined max params (size 1.8, lines 1.8, sparks 28) reach ~4.6 units.
  extentMax: 4.9,
  needs: ['text'],
  params: {
    size: { default: 1, min: 0.5, max: 1.75, about: 'Overall size of the starburst balloon, lettering and impact sparks.' },
    tilt: { default: 0.2, min: -0.55, max: 0.55, about: 'Tilt of the jagged balloon in radians; the word tilts the opposite way.' },
    spikes: { default: 12, min: 7, max: 18, about: 'Number of jagged points around the starburst balloon; rounded to a whole number.' },
    jagged: { default: 1, min: 0.3, max: 1.7, about: 'How sharp and deep the balloon spikes are: 0.3 is scalloped, 1.7 is razor-sharp.' },
    wordSize: { default: 1, min: 0.55, max: 1.6, about: 'Size of the bold comic lettering inside the balloon, as a share of the usual size.' },
    wobble: { default: 1, min: 0, max: 2.2, about: 'Strength of the double comic wobble after the slam; 0 holds steady.' },
    lines: { default: 1, min: 0, max: 1.8, about: 'Length and weight of the radial action lines behind the balloon; 0 leaves them out.' },
    sparks: { default: 12, min: 0, max: 28, about: 'Comic stars and streaks flung outward on impact; 0 leaves them out.' },
  },
  variants: {
    crit: {
      about: 'A huge critical smash: blazing crimson-and-gold double burst with razor spikes, big lettering and extra stars.',
      colors: ['#ff3b30', '#ffd60a', '#ffffff'],
      params: { size: 1.38, spikes: 16, jagged: 1.5, wordSize: 1.25, sparks: 24 },
      shake: 1.6,
    },
    zap: {
      about: 'An electric comic shock: bright yellow-cyan starburst with tight razor spikes and wild double wobble.',
      colors: ['#ffe838', '#00c8ff', '#ffffff'],
      params: { spikes: 17, jagged: 1.65, wobble: 2, tilt: -0.36, lines: 1.6 },
    },
    bonk: {
      about: 'A goofy cartoon bonk: soft scalloped pink-violet puff tilted steep with bouncy wobble and no action lines.',
      colors: ['#ff66cc', '#7b2cbf', '#fff0fa'],
      speed: 0.85,
      params: { spikes: 9, jagged: 0.35, tilt: 0.45, wobble: 1.6, lines: 0 },
      parts: { lines: { off: true } },
    },
    heavy: {
      about: 'A slow, earth-shaking boss slam: massive blazing orange burst with oversized lettering and heavy shake.',
      colors: ['#ff8800', '#a61c00', '#fff4cc'],
      speed: 0.75,
      params: { size: 1.5, wordSize: 1.3, sparks: 26, lines: 1.5 },
      shake: 1.8,
      pitch: 0.75,
    },
    jab: {
      about: 'A quick light punch pop: compact, fast starburst with few sparks and no radial action lines.',
      speed: 1.35,
      params: { size: 0.62, spikes: 10, sparks: 5, lines: 0 },
      parts: { lines: { off: true } },
      shake: 0.4,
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
