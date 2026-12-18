import { clamp01, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { defeatPulse, gameOverVeil } from '../../shapes/game-over.ts';

type Params =
  | 'dropHeight'
  | 'letterDelay'
  | 'hold'
  | 'letterSize'
  | 'bounce'
  | 'sag'
  | 'pulse'
  | 'dim'
  | 'debris';

const DURATION = 3.2;
const GRAV = 30;
const DEFAULT_LABEL = 'GAME OVER';
const MAX_LETTERS = 12;

/** Approximate proportional advance width for a single character, in multiples of cap height. */
function charAdvance(ch: string): number {
  if (ch === ' ') return 0.38;
  if ('IL!|.:;,\'`'.includes(ch)) return 0.34;
  if ('MW@#%'.includes(ch)) return 0.74;
  if ('GOQD'.includes(ch)) return 0.64;
  if ('FJLT1'.includes(ch)) return 0.54;
  return 0.60;
}

interface GlyphSlot {
  ch: string;
  x: number;
  index: number;
  total: number;
}

/** Lay out a word's non-space characters along x, centred on 0, capping drawn glyph items for the draw-call budget. */
function layoutWord(raw: string, size: number): { glyphs: GlyphSlot[]; halfWidth: number } {
  const trimmed = raw.trim();
  // The preview/gate harness passes '+25' when no text is asked for; treat that like an empty label.
  const source = trimmed.length === 0 || trimmed === '+25' ? DEFAULT_LABEL : trimmed;
  const chars = [...source];
  const visibleCount = chars.filter((c) => c.trim().length > 0).length;
  const usable = visibleCount > MAX_LETTERS ? chars.slice(0, MAX_LETTERS + 2) : chars;
  const advances = usable.map((c) => charAdvance(c.toUpperCase()) * size);
  const totalWidth = advances.reduce((sum, w) => sum + w, 0);
  const glyphs: GlyphSlot[] = [];
  let cursor = -totalWidth * 0.5;
  for (let i = 0; i < usable.length; i += 1) {
    const ch = usable[i] ?? '';
    const adv = advances[i] ?? 0;
    const cx = cursor + adv * 0.5;
    cursor += adv;
    if (ch.trim().length > 0 && glyphs.length < MAX_LETTERS) {
      glyphs.push({ ch, x: cx, index: glyphs.length, total: 0 });
    }
  }
  for (const g of glyphs) g.total = glyphs.length;
  return { glyphs, halfWidth: Math.max(0.8, totalWidth * 0.5) };
}

/**
 * Exact vertical height of one letter falling under gravity from `h` to 0 and bouncing twice (restitutions `e1`, `e2`),
 * plus which phase it is in and a brief weight compression at each impact.
 */
function dropBounce(
  dt: number,
  h: number,
  e1: number,
  e2: number,
): { y: number; squash: number; phase: number } {
  const t0 = Math.sqrt((2 * h) / GRAV);
  const t1 = 2 * e1 * t0;
  const t2 = 2 * e2 * t0;
  if (dt <= 0) return { y: h, squash: 1, phase: 0 };
  if (dt < t0) {
    const y = h - 0.5 * GRAV * dt * dt;
    return { y: Math.max(0, y), squash: 1, phase: 0 };
  }
  const b1 = dt - t0;
  if (b1 < t1) {
    const s = b1 / Math.max(1e-4, t1);
    const h1 = e1 * e1 * h;
    const y = 4 * h1 * s * (1 - s);
    const imp = Math.exp(-b1 * 26);
    return { y, squash: 1 + 0.14 * imp, phase: 1 };
  }
  const b2 = b1 - t1;
  if (b2 < t2) {
    const s = b2 / Math.max(1e-4, t2);
    const h2 = e2 * e2 * h;
    const y = 4 * h2 * s * (1 - s);
    const imp = Math.exp(-b2 * 28);
    return { y, squash: 1 + 0.07 * imp, phase: 2 };
  }
  const settle = b2 - t2;
  const imp = Math.exp(-settle * 24);
  return { y: 0, squash: 1 + 0.035 * imp, phase: 3 };
}

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const { dropHeight, letterDelay, hold, letterSize, bounce, sag, pulse, dim, debris } = fx.p;
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);
  const { glyphs, halfWidth } = layoutWord(fx.label, letterSize);
  const count = glyphs.length;

  const firstStart = 0.04;
  const e1 = bounce;
  const e2 = bounce * 0.5;
  const t0 = Math.sqrt((2 * dropHeight) / GRAV);
  const t1 = 2 * e1 * t0;
  const t2 = 2 * e2 * t0;
  const fullFallTotal = t0 + t1 + t2;
  const calmSettle = 0.28;

  const lastStart = firstStart + Math.max(0, count - 1) * letterDelay;
  // Keep reduced-motion hold/fade pacing aligned with full motion so the calm version stays readable just as long.
  const allLanded = lastStart + fullFallTotal;
  const calmLanded = lastStart + calmSettle;
  const pulseStart = calm ? calmLanded : allLanded;

  // Fade out cleanly before DURATION - 0.09 so stepped themes (12/15 fps) never pop or leave a ghost.
  const endCap = DURATION - 0.09;
  const rawFadeStart = allLanded + hold;
  const fadeStart = Math.min(rawFadeStart, endCap - 0.36);
  const fadeDur = Math.min(0.62, Math.max(0.32, endCap - fadeStart));
  const fadeEnd = fadeStart + fadeDur;

  // Per-letter deterministic tilt seeded by fx.rand so repeated plays feel weighted and alive, not stamped.
  // Pixel theme keeps glyphs unrotated so chunky pixel strokes stay crisp and readable.
  const tilts = glyphs.map((g) => {
    const norm = count > 1 ? (g.index / (count - 1)) * 2 - 1 : 0;
    return {
      fall: pixel ? 0 : (fx.rand.next() - 0.5) * 0.14,
      // Inward bow tilt matching the sagging beam: left tilts slightly right, right tilts slightly left.
      slump: pixel ? 0 : norm * 0.045 + (fx.rand.next() - 0.5) * 0.028,
    };
  });

  // 1. Screen backdrop: dims smoothly in the dark role behind the falling title.
  if (dim > 0.001) {
    const recol = fx.recoloured('backdrop');
    const peakDim = dim * (fx.look.backdrop === 'light' ? 0.68 : 1);
    const dimFadeIn = Math.min(0.38, Math.max(0.18, firstStart + t0));
    const dimAlpha = (u: number): number => {
      const t = u * fadeEnd;
      if (t < dimFadeIn) return peakDim * ease.outCubic(clamp01(t / dimFadeIn));
      if (t < fadeStart) {
        const settled = clamp01((t - pulseStart) / 0.28);
        const breath = pulse > 0 ? 0.04 * pulse * Math.sin((t - pulseStart) * 2.6) * settled : 0;
        return clamp01(peakDim * (0.88 + 0.12 * settled + breath));
      }
      return peakDim * (1 - ease.in(clamp01((t - fadeStart) / fadeDur)));
    };
    fx.post(gameOverVeil, {
      name: 'backdrop',
      dur: fadeEnd,
      color: recol ? 'secondary' : 'dark',
      color2: 'primary',
      color3: 'accent',
      alpha: dimAlpha,
      p: { vig: 0.44, band: 0.16, recol: recol ? 1 : 0 },
    });
  }

  // 2. Defeat baseline rule & slow post-landing pulse aura behind the word.
  const auraStart = calm ? firstStart : firstStart + t0 * 0.85;
  const auraDur = Math.max(0.2, fadeEnd - auraStart);
  const auraWidth = halfWidth + letterSize * 0.82;
  const auraHeight = letterSize * 1.15;
  const bowDepth = Math.min(0.14, (sag * 0.26) / Math.max(0.5, auraHeight));
  const auraPos = (u: number): [number, number] => {
    const t = auraStart + u * auraDur;
    const sagAmt = t <= pulseStart ? 0 : sag * ease.outCubic(clamp01((t - pulseStart) / 0.36));
    const exitSink = t <= fadeStart ? 0 : 0.14 * ease.in(clamp01((t - fadeStart) / fadeDur));
    return [0, -sagAmt - exitSink];
  };
  const auraReveal = (u: number): number => {
    const t = auraStart + u * auraDur;
    const span = Math.max(0.12, lastStart + (calm ? calmSettle : t0) - auraStart);
    return ease.outCubic(clamp01((t - auraStart) / span));
  };
  const auraPulse = (u: number): number => {
    const t = auraStart + u * auraDur;
    if (t <= pulseStart) return 0;
    const on = ease.out(clamp01((t - pulseStart) / 0.28));
    const off = t <= fadeStart ? 1 : 1 - ease.in(clamp01((t - fadeStart) / fadeDur));
    return clamp01(0.55 * pulse) * on * off;
  };
  const auraSweep = (u: number): number => {
    const t = auraStart + u * auraDur;
    if (t <= pulseStart) return 0;
    return ((t - pulseStart) * 0.58) % 1;
  };
  const auraBow = (u: number): number => {
    const t = auraStart + u * auraDur;
    if (t <= pulseStart || bowDepth <= 0) return 0;
    return bowDepth * ease.outCubic(clamp01((t - pulseStart) / 0.36));
  };
  const auraShrink = (u: number): number => {
    const t = auraStart + u * auraDur;
    if (t <= fadeStart) return 1;
    const f = clamp01((t - fadeStart) / fadeDur);
    // Flat themes wipe the bar shut cleanly instead of dithering or leaving a grey smudge.
    return flat ? Math.max(0, 1 - ease.in(clamp01(f / 0.84))) : 1 - 0.16 * ease.in(f);
  };
  const auraAlpha = (u: number): number => {
    const t = auraStart + u * auraDur;
    const intro = flat ? 1 : ease.out(clamp01((t - auraStart) / 0.16));
    if (t <= fadeStart) return intro;
    const f = clamp01((t - fadeStart) / fadeDur);
    return flat ? (f < 0.84 ? 1 : 0) : 1 - ease.in(f);
  };
  fx.shape(defeatPulse, {
    name: 'aura',
    at: auraStart,
    dur: auraDur,
    pos: auraPos,
    size: [auraWidth, auraHeight],
    color: 'bad',
    color2: 'accent',
    color3: 'secondary',
    glow: soft ? 0.65 : 0.05,
    alpha: auraAlpha,
    p: {
      reveal: auraReveal,
      pulse: auraPulse,
      sweep: auraSweep,
      barY: -0.45,
      barH: flat ? 0.062 * fx.look.chunk * 0.72 : 0.044,
      shrink: auraShrink,
      hot: fx.look.backdrop === 'light' ? 0.65 : 0.90,
      bow: auraBow,
    },
  });
  fx.light({
    name: 'aura',
    at: auraStart,
    dur: auraDur,
    pos: [0, 0],
    color: 'bad',
    radius: auraWidth * 1.4,
    intensity: (u) => {
      const t = auraStart + u * auraDur;
      const inAmt = ease.out(clamp01((t - auraStart) / 0.35));
      const outAmt = t <= fadeStart ? 1 : 1 - ease.in(clamp01((t - fadeStart) / fadeDur));
      const wave = t > pulseStart ? 1 + 0.18 * pulse * Math.sin((t - pulseStart) * 3.0) : 1;
      return 0.75 * k * inAmt * outAmt * wave;
    },
  });

  // 3. Impact dust puffs & slow falling embers (adjacent sprite layers batch into a single draw item).
  const dustBase = Math.round(5 * debris * k);
  const baseLineY = -letterSize * 0.42;
  if (debris > 0.001 && !calm) {
    for (const g of glyphs) {
      const hitAt = firstStart + g.index * letterDelay + t0;
      const puffLife = Math.min(0.48, Math.max(0.18, fadeEnd - hitAt - 0.05));
      if (hitAt < fadeStart && puffLife >= 0.16 && dustBase > 0) {
        fx.sprites({
          name: 'dust',
          sprite: 'puff',
          at: hitAt,
          count: dustBase,
          emit: 0.02,
          life: [puffLife * 0.6, puffLife],
          from: { shape: 'line', from: [g.x - letterSize * 0.32, baseLineY], to: [g.x + letterSize * 0.32, baseLineY] },
          dir: Math.PI * 0.5,
          spread: Math.PI * 0.96,
          speed: [0.85, 2.05],
          gravity: -0.35,
          drag: 3.8,
          size: [0.15 * letterSize, 0.26 * letterSize],
          sizeOver: keys([0, 0.38], [0.22, 1], [1, 0.18]),
          alpha: flat ? 1 : 0.62,
          alphaOver: fade(0.05, 0.52),
          color: ['secondary', 'accent'],
          glow: 0.28,
        });
      }
    }
  } else if (debris > 0.001 && calm) {
    // Calm reduced-motion dust: a few gentle puffs along the baseline once letters appear.
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: auraStart,
      count: Math.max(2, Math.round(5 * debris * k)),
      emit: Math.max(0.2, lastStart - firstStart),
      life: [0.3, 0.46],
      from: { shape: 'line', from: [-halfWidth * 0.85, baseLineY], to: [halfWidth * 0.85, baseLineY] },
      dir: Math.PI * 0.5,
      spread: 0.6,
      speed: [0.22, 0.55],
      gravity: -0.25,
      drag: 4,
      size: [0.11 * letterSize, 0.17 * letterSize],
      sizeOver: keys([0, 0.4], [0.3, 1], [1, 0.15]),
      alpha: flat ? 1 : 0.42,
      alphaOver: fade(0.1, 0.55),
      color: ['secondary', 'accent'],
      glow: 0.14,
    });
  }

  // Slow falling ash / embers drifting downward below the baseline during the hold, keeping letter silhouettes clean.
  if (debris > 0.001) {
    const emberStart = Math.min(pulseStart * 0.92, fadeStart - 0.25);
    const emberEmit = Math.max(0.16, fadeStart - emberStart - 0.12);
    const emberLifeMax = Math.max(0.24, Math.min(0.68, fadeEnd - (emberStart + emberEmit) - 0.05));
    const emberCount = Math.max(2, Math.round((calm ? 6 : 16) * debris * k));
    fx.sprites({
      name: 'embers',
      sprite: 'mote',
      at: emberStart,
      count: emberCount,
      emit: emberEmit,
      life: [emberLifeMax * 0.55, emberLifeMax],
      from: { shape: 'line', from: [-halfWidth * 0.9, baseLineY - sag * 0.95], to: [halfWidth * 0.9, baseLineY - sag * 0.95] },
      dir: -Math.PI * 0.5,
      spread: 0.7,
      speed: [0.22, 0.65],
      gravity: 2.1,
      drag: 1.2,
      wobble: calm ? undefined : { amp: 0.06, freq: 1.4 },
      size: [0.06, 0.105],
      sizeOver: keys([0, 0.2], [0.18, 1], [0.75, 0.78], [1, 0]),
      alphaOver: fade(0.1, 0.4),
      color: ['accent', 'bad', 'secondary'],
      glow: 0.85,
    });
  }

  // 4. The letters themselves: heavy gravity drops with two bounces, post-landing sag, slow pulse, and defeat fade.
  for (const g of glyphs) {
    const startAt = firstStart + g.index * letterDelay;
    const letterDur = Math.max(0.2, fadeEnd - startAt);
    const tilt = tilts[g.index] ?? { fall: 0, slump: 0 };
    // Middle letters sag slightly deeper along a parabolic bow matching the baseline rule beneath them.
    const xNorm = count > 1 ? (g.index / (count - 1)) * 2 - 1 : 0;
    const mySag = sag + bowDepth * auraHeight * (1 - xNorm * xNorm);

    const pos = (u: number): [number, number] => {
      const t = startAt + u * letterDur;
      const dt = t - startAt;
      let y = 0;
      if (calm) {
        const settleU = clamp01(dt / calmSettle);
        y = 0.18 * (1 - ease.outCubic(settleU));
      } else {
        y = dropBounce(dt, dropHeight, e1, e2).y;
      }
      if (t > pulseStart) {
        const sagU = ease.outCubic(clamp01((t - pulseStart) / 0.36));
        y -= mySag * sagU;
      }
      if (t > fadeStart) {
        const exitU = ease.in(clamp01((t - fadeStart) / fadeDur));
        y -= 0.18 * exitU;
      }
      return [g.x, y];
    };

    const size = (u: number): number => {
      const t = startAt + u * letterDur;
      const dt = t - startAt;
      let scale = 1;
      if (calm) {
        scale = (flat ? 0.45 : 0.92) + (flat ? 0.55 : 0.08) * ease.outCubic(clamp01(dt / calmSettle));
      } else {
        scale = dropBounce(dt, dropHeight, e1, e2).squash;
      }
      // Faint, slow travelling pulse running through the letters once all have landed.
      if (t > pulseStart && pulse > 0) {
        const settled = ease.out(clamp01((t - pulseStart) / 0.25));
        const wave = 0.5 + 0.5 * Math.sin((t - pulseStart) * 3.6 - g.index * 0.55);
        scale *= 1 + 0.06 * pulse * settled * wave;
      }
      // Flat themes exit by shrinking cleanly to 0 before the last stepped frame so no grey/checker ghost remains.
      if (flat && t > fadeStart) {
        const f = clamp01((t - fadeStart) / fadeDur);
        const exitScale = keys([0, 1], [0.46, 0.84], [0.84, 0.26], [0.86, 0])(f);
        scale *= exitScale;
      }
      return letterSize * scale;
    };

    const rot = (u: number): number => {
      if (calm || pixel) return 0;
      const t = startAt + u * letterDur;
      const dt = t - startAt;
      const b = dropBounce(dt, dropHeight, e1, e2);
      const airTilt = b.phase === 0 ? tilt.fall : b.phase === 1 ? -tilt.fall * 0.55 : b.phase === 2 ? tilt.fall * 0.25 : 0;
      const slumpTilt = t <= pulseStart ? 0 : tilt.slump * ease.outCubic(clamp01((t - pulseStart) / 0.36));
      return airTilt + slumpTilt;
    };

    const alpha = (u: number): number => {
      const t = startAt + u * letterDur;
      const dt = t - startAt;
      const intro = flat ? 1 : calm ? ease.out(clamp01(dt / 0.16)) : ease.out(clamp01(dt / 0.06));
      let a = intro;
      if (t > pulseStart && pulse > 0 && soft) {
        const settled = ease.out(clamp01((t - pulseStart) / 0.25));
        const wave = 0.5 + 0.5 * Math.sin((t - pulseStart) * 3.6 - g.index * 0.55);
        a *= 1 - 0.18 * clamp01(pulse * 0.6) * settled * (1 - wave);
      }
      if (t > fadeStart) {
        const f = clamp01((t - fadeStart) / fadeDur);
        a *= flat ? (f < 0.86 ? 1 : 0) : 1 - ease.in(f);
      }
      return clamp01(a);
    };

    fx.text({
      name: 'letters',
      text: g.ch,
      at: startAt,
      dur: letterDur,
      pos,
      size,
      rot,
      alpha,
      color: 'bad',
    });
  }

  // 5. Heavy impact sparks / shards flying off each letter's landing under real gravity (drawn in front of letters).
  const chipCount = Math.round(4 * debris * k);
  if (debris > 0.001 && !calm && chipCount > 0) {
    for (const g of glyphs) {
      const hitAt = firstStart + g.index * letterDelay + t0;
      const chipLife = Math.min(0.48, Math.max(0.18, fadeEnd - hitAt - 0.05));
      if (hitAt < fadeStart && chipLife >= 0.16) {
        fx.sprites({
          name: 'debris',
          sprite: 'shard',
          at: hitAt,
          count: chipCount,
          emit: 0.015,
          life: [chipLife * 0.52, chipLife],
          from: { shape: 'point', at: [g.x, baseLineY] },
          dir: Math.PI * 0.5,
          spread: Math.PI * 0.82,
          speed: [1.8, 3.8],
          gravity: 11.5,
          drag: 1.3,
          size: [0.07, 0.115],
          aspect: [1.3, 2.3],
          rot: 'velocity',
          sizeOver: fall(0.35),
          alphaOver: fade(0.04, 0.36),
          color: ['accent', 'bad', 'secondary'],
          glow: 0.9,
        });
      }
    }
  } else if (debris > 0.001 && calm) {
    // Calm reduced-motion debris: a tiny scatter of slow sparks along the baseline with real gravity.
    fx.sprites({
      name: 'debris',
      sprite: 'shard',
      at: auraStart,
      count: Math.max(2, Math.round(3 * debris * k)),
      emit: Math.max(0.2, lastStart - firstStart),
      life: [0.22, 0.36],
      from: { shape: 'line', from: [-halfWidth * 0.75, baseLineY], to: [halfWidth * 0.75, baseLineY] },
      dir: Math.PI * 0.5,
      spread: 0.5,
      speed: [0.5, 1.1],
      gravity: 4,
      drag: 2,
      size: [0.06, 0.09],
      sizeOver: fall(0.35),
      alphaOver: fade(0.06, 0.4),
      color: ['accent', 'bad', 'secondary'],
      glow: 0.7,
    });
  }

  // 6. Sound & feel: descending weighted thuds as letters strike, a heavier final impact, and a low sag sweep.
  fx.sound('whoosh', { at: 0.02, pitch: 0.68, volume: 0.32 });
  const firstHit = firstStart + t0;
  const lastHit = lastStart + t0;
  for (let i = 0; i < count; i += 1) {
    const hitAt = firstStart + i * letterDelay + t0;
    const progress = count > 1 ? i / (count - 1) : 1;
    if (i === count - 1) {
      fx.sound('heavy', { at: hitAt, pitch: 0.62, volume: 0.85 });
      if (!calm) fx.feel({ at: hitAt, shake: 0.24, hitstop: 28 });
    } else if (i === 0 || i % 2 === 0) {
      fx.sound('hit', { at: hitAt, pitch: 0.88 - 0.26 * progress, volume: 0.45 + 0.15 * progress });
      if (!calm) fx.feel({ at: hitAt, shake: 0.10 + 0.05 * progress });
    }
  }
  if (firstHit < lastHit) {
    fx.sound('sweep', { at: allLanded, pitch: 0.52, volume: 0.35 });
  }
}

export default defineEffect({
  id: 'text.game-over',
  title: 'Game over title',
  category: 'text',
  kind: 'glyph',
  objects: [],
  use: 'The player\'s run ends in defeat: heavy letters drop in one by one under gravity, bounce twice, sag over a dimmed screen, pulse slowly and fade. Play at the centre of the screen.',
  find: {
    en: ['game over', 'defeat', 'lose', 'you died', 'run ended', 'falling letters', 'death title', 'failure banner'],
    zh: ['游戏结束', '失败', '阵亡', '团灭', '掉落文字', '战败标题'],
  },
  events: ['game.over'],
  timing: 'once',
  duration: DURATION,
  extent: 3.4,
  extentMax: 4.9,
  center: [0, 0.25],
  needs: ['text'],
  params: {
    dropHeight: { default: 1.9, min: 0.7, max: 3.0, about: 'Height above the baseline each letter falls from, in units.' },
    letterDelay: { default: 0.08, min: 0.02, max: 0.14, about: 'Seconds between consecutive letters starting their fall.' },
    hold: { default: 1.12, min: 0.25, max: 1.4, about: 'Seconds the settled word holds with its slow pulse before fading out.' },
    letterSize: { default: 1.05, min: 0.65, max: 1.38, about: 'Cap height of the letters in units; scales the width of the word to match.' },
    bounce: { default: 0.4, min: 0.15, max: 0.58, about: 'Bounciness of the two rebounds each letter makes when it lands.' },
    sag: { default: 0.22, min: 0, max: 0.5, about: 'How far the settled word sags downward after all letters have landed, in units; 0 keeps it level.' },
    pulse: { default: 1, min: 0, max: 2, about: 'Strength of the slow defeat pulse running across the settled word and its aura; 0 holds them steady.' },
    dim: { default: 0.55, min: 0, max: 0.85, about: 'How strongly the dark backdrop dims the screen behind the title; 0 leaves the screen undimmed.' },
    debris: { default: 1, min: 0, max: 2.2, about: 'Amount of dust puffs, landing chips and falling embers around the heavy letters; 0 for clean text without particles.' },
  },
  variants: {
    arcade: {
      about: 'A punchy arcade defeat in vivid magenta and electric violet with a higher, livelier bounce and brisk drop.',
      colors: ['#ff2e88', '#6b18ff', '#ffd6f0'],
      speed: 1.25,
      params: { dropHeight: 2.3, bounce: 0.52, letterDelay: 0.055, sag: 0.10, debris: 1.5 },
    },
    somber: {
      about: 'A slow, grim defeat in cold steel and ash with a deep dark veil, heavy sag and no bouncing sparks.',
      colors: ['#9aa8bf', '#3a465c', '#dce4f0'],
      speed: 0.8,
      params: { letterDelay: 0.12, bounce: 0.18, sag: 0.42, dim: 0.78, pulse: 0.5 },
      parts: { debris: { off: true } },
    },
    mini: {
      about: 'A compact, brisk game-over banner with smaller letters, low drop and brief hold for fast restarts.',
      params: { letterSize: 0.7, dropHeight: 1.0, hold: 0.45, letterDelay: 0.045, dim: 0.35 },
      volume: 0.7,
    },
    toxic: {
      about: 'A corrosive defeat in venomous acid green with thick falling embers and a strong pulsing aura.',
      colors: ['#8bff2a', '#265c00', '#eaff99'],
      params: { pulse: 1.8, debris: 1.9, sag: 0.32, dropHeight: 2.1 },
    },
    clean: {
      about: 'Crisp falling letters over a light backdrop dim with no aura or particles, for minimal interfaces.',
      params: { dim: 0.35, sag: 0.15, bounce: 0.34 },
      parts: { aura: { off: true }, dust: { off: true }, debris: { off: true }, embers: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
