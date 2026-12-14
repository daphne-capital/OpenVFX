import { bump, clamp01, defineEffect, ease, fade, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Rgb, Role, Vec2 } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { titleAccent, titleCard } from '../../shapes/title-card.ts';

type Params = 'slashAngle' | 'hold' | 'cardWidth' | 'cardHeight' | 'titleSize' | 'subtitleSize' | 'ringSize' | 'sparks';

const DURATION = 2.95;
const SLASH_DUR = 0.24;
const OPEN_AT = 0.08;
const LOCK_AT = 0.36;
const EXIT_DUR = 0.42;
const ROOM = 1.24;

const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const tri = (x: number): number => Math.abs((((x % 1) + 1) % 1) - 0.5) * 4 - 1;

/** Parse `fx.label` into main title and optional subtitle (split on `|` or newline). */
function parseLabels(raw: string): { main: string; sub: string } {
  const clean = raw.trim();
  if (!clean) return { main: 'OVERLORD', sub: 'AWAKENED' };
  const sep = clean.includes('|') ? '|' : clean.includes('\n') ? '\n' : '';
  if (!sep) return { main: clean, sub: 'AWAKENED' };
  const [a = '', b = ''] = clean.split(sep);
  return { main: a.trim() || 'OVERLORD', sub: b.trim() || 'AWAKENED' };
}

/** Shared builder for normal and reduced-motion (`calm`) plays so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const angle = calm ? fx.p.slashAngle * 0.35 : fx.p.slashAngle;
  const holdDur = fx.p.hold;
  const holdEnd = Math.min(DURATION - EXIT_DUR - 0.06, LOCK_AT + holdDur);
  const exitEnd = holdEnd + EXIT_DUR;
  const cw = fx.p.cardWidth;
  const ch = fx.p.cardHeight;
  const titleCap = fx.p.titleSize;
  const subCapRaw = fx.p.subtitleSize;
  const subCap = subCapRaw < 0.01 ? 0 : Math.max(0.22, subCapRaw);
  const ringR = fx.p.ringSize;
  const sparkN = fx.p.sparks * fx.intensity;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const { main: mainText, sub: subText } = parseLabels(fx.label);
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const cardRecoloured = fx.recoloured('card');
  // Keep main title crisp and high-contrast over the dark card across every backdrop and theme.
  const titleRole: Role = lum(fx.look.rgb.core) > 0.45 ? 'core' : 'primary';

  // Quad sizing for titleCard / titleAccent: wide and tall enough that rotated & split halves stay well inside
  // uv in [-0.82, 0.82], preventing any quad-edge clipping even at max slashAngle and max cardHeight.
  const quadW = 3.2 * cw;
  const quadH = 2.05 * ch;
  const cardHalfW = 1.06;
  const cardHalfH = 0.33;
  const slashReach = 2.55 * cw;

  // ---- 1. Opening sharp jagged diagonal slash of light cutting across the screen.
  const slashPhase = fx.rand.next();
  const slashPoint = (s: number): Vec2 => {
    const along = lerp(-slashReach, slashReach, s);
    // Crisp angular lightning zigzags along the cut, tapering smoothly to zero at both ends.
    const env = Math.sin(clamp01(s) * Math.PI);
    const jag = calm ? 0 : env * (tri(s * 3.5 + slashPhase) * 0.14 + tri(s * 7.2 - 0.3) * 0.065);
    return [along * cosA - jag * sinA, along * sinA + jag * cosA];
  };
  if (!calm) {
    fx.ribbon({
      name: 'slash', at: 0, dur: SLASH_DUR, segments: 32,
      path: (s) => slashPoint(s),
      head: ramp(0, 1, ease.outExpo),
      tail: keys([0, 0], [0.28, 0], [0.95, 1]),
      width: keys([0, 0.36 * ch], [0.22, 0.46 * ch], [0.82, 0.08 * ch], [1, 0]),
      taper: (q) => Math.sin(clamp01(q) * Math.PI) ** 0.55,
      color: ['secondary', 'primary', 'accent'],
      alpha: flat ? 1 : keys([0, 1], [0.7, 0.88], [1, 0]),
      glow: flat ? 0 : 0.95,
    });
    fx.ribbon({
      name: 'slash', at: 0, dur: SLASH_DUR * 0.88, segments: 32,
      path: (s) => slashPoint(s),
      head: ramp(0, 1, ease.outExpo),
      tail: keys([0, 0], [0.34, 0], [0.95, 1]),
      width: keys([0, 0.15 * ch], [0.24, 0.18 * ch], [0.85, 0]),
      taper: (q) => Math.sin(clamp01(q) * Math.PI) ** 0.7,
      color: ['primary', 'core', 'core'],
      alpha: flat ? 1 : keys([0, 1], [0.65, 0.92], [1, 0]),
      glow: flat ? 0 : 1,
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'slash', at: 0.02, dur: 0.24, size: [2.1 * cw, 0.72 * ch], rot: angle,
      color: 'primary', color2: 'core', glow: 0.9, alpha: keys([0, 0], [0.2, 0.68], [1, 0]), p: { power: 1.8 },
    });
  }

  // ---- 2. The dark card tears open along the slash, holds cleanly for `hold`, then splits along the cut and slides away.
  const cardDur = exitEnd - OPEN_AT;
  const openCurve = (u: number): number => {
    const t = OPEN_AT + u * cardDur;
    const ou = clamp01((t - OPEN_AT) / Math.max(0.05, LOCK_AT - OPEN_AT));
    return calm ? ease.outCubic(ou) : ease.outExpo(ou);
  };
  const splitCurve = (u: number): number => {
    const t = OPEN_AT + u * cardDur;
    if (t <= holdEnd) return 0;
    const su = clamp01((t - holdEnd) / Math.max(0.05, EXIT_DUR));
    return calm ? ease.in(su) : ease.inCubic(su);
  };

  // Low glow on the card body so the dark nameplate stays genuinely dark over light backgrounds too.
  fx.shape(titleCard, {
    name: 'card', at: OPEN_AT, dur: cardDur, size: [quadW, quadH],
    color: 'primary', color2: 'core', color3: cardRecoloured ? 'secondary' : 'dark',
    alpha: 1, glow: flat ? 0 : 0.1,
    p: {
      angle, width: cardHalfW, height: cardHalfH, open: openCurve, split: splitCurve,
      jag: calm ? 0.25 : 1.0, border: 0.058, dim: cardRecoloured ? 0.72 : 1.0,
    },
  });

  // ---- 3. Flanking diagonal wing chevrons + metallic shine sweep across the letters on lock-in (and once mid-hold).
  const sweepCurve = (u: number): number => {
    const t = OPEN_AT + u * cardDur;
    const s1 = (t - LOCK_AT) / 0.36;
    if (s1 >= 0 && s1 <= 1) return lerp(-1.85, 1.85, ease.out(s1));
    if (!calm) {
      const midAt = LOCK_AT + holdDur * 0.56;
      const s2 = (t - midAt) / 0.4;
      if (s2 >= 0 && s2 <= 1) return lerp(-1.85, 1.85, ease.smooth(s2));
    }
    return -2.4;
  };
  fx.shape(titleAccent, {
    name: 'accents', at: OPEN_AT, dur: cardDur, size: [quadW, quadH],
    color: 'accent', color2: 'core', color3: 'secondary',
    alpha: 1, glow: flat ? 0 : 0.82,
    p: {
      angle, width: cardHalfW, height: cardHalfH, open: openCurve, split: splitCurve,
      jag: calm ? 0.25 : 1.0, sweep: sweepCurve, sweepWidth: 0.28, wings: 1,
    },
  });

  // ---- 4. Lock-in impact ring expanding right as the name slams together in the centre.
  const ringDur = 0.44;
  const rQuad = ringR * ROOM;
  if (flat) {
    fx.shape(solidRing, {
      name: 'ring', at: LOCK_AT - 0.01, dur: ringDur, size: rQuad,
      color: 'accent', color2: 'core', glow: 0, alpha: 1,
      p: {
        radius: ramp(0.18 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: keys([0, 0.16 / ROOM], [0.25, 0.13 / ROOM], [0.78, 0.045 / ROOM], [0.92, 0]),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'ring', at: LOCK_AT - 0.01, dur: ringDur, size: rQuad,
      color: 'accent', color2: 'core', glow: 0.92,
      alpha: keys([0, 0], [0.08, 0.92], [0.58, 0.62], [1, 0]),
      p: {
        radius: ramp(0.18 / ROOM, 0.88 / ROOM, ease.outCubic),
        width: ramp(0.16 / ROOM, 0.025 / ROOM, ease.out),
        bloom: 0.85,
      },
    });
  }

  // ---- 5. The title name: slides in from both sides at once and locks cleanly in the centre, then splits/slides out.
  const titleY = subCap > 0.01 ? 0.18 * ch : 0.02;
  const slideAt = OPEN_AT + 0.06;
  const slideDur = LOCK_AT - slideAt;
  const slideDist = 1.65 * cw;
  if (!calm) {
    fx.text({
      name: 'title', at: slideAt, dur: slideDur, text: mainText,
      pos: (u) => {
        const d = slideDist * (1 - ease.outCubic(u));
        return [-d * cosA, titleY - d * sinA];
      },
      size: (u) => titleCap * (flat ? 0.84 + 0.16 * u : 0.74 + 0.26 * u),
      color: 'secondary', alpha: flat ? 1 : ramp(0.4, 0.95, ease.out),
    });
    fx.text({
      name: 'title', at: slideAt, dur: slideDur, text: mainText,
      pos: (u) => {
        const d = slideDist * (1 - ease.outCubic(u));
        return [d * cosA, titleY + d * sinA];
      },
      size: (u) => titleCap * (flat ? 0.84 + 0.16 * u : 0.74 + 0.26 * u),
      color: 'accent', alpha: flat ? 1 : ramp(0.4, 0.95, ease.out),
    });
  }
  const mainAt = calm ? slideAt : LOCK_AT - 0.01;
  const mainDur = holdEnd + EXIT_DUR * 0.75 - mainAt;
  const mainHoldEndU = clamp01((holdEnd - mainAt) / Math.max(0.05, mainDur));
  fx.text({
    name: 'title', at: mainAt, dur: mainDur, text: mainText,
    pos: (u) => {
      if (u <= mainHoldEndU) return [0, titleY];
      const eu = clamp01((u - mainHoldEndU) / Math.max(0.05, 1 - mainHoldEndU));
      const d = (calm ? 0.35 : 0.92 * cw) * ease.in(eu);
      return [d * cosA, titleY + d * sinA * 0.5];
    },
    size: (u) => {
      const punch = !calm && u < 0.06 ? 1 + 0.15 * Math.sin((u / 0.06) * Math.PI) : 1;
      if (u <= mainHoldEndU) return titleCap * (calm ? Math.min(1, 0.68 + 0.32 * (u / 0.08)) : punch);
      const eu = clamp01((u - mainHoldEndU) / Math.max(0.05, 1 - mainHoldEndU));
      if (flat) return eu < 0.55 ? titleCap * (1 - 0.44 * (eu / 0.55)) : 0;
      return titleCap * (1 - 0.18 * eu);
    },
    color: titleRole,
    alpha: (u) => {
      if (flat) return 1;
      if (calm && u < 0.08) return u / 0.08;
      if (u <= mainHoldEndU) return 1;
      return clamp01(1 - (u - mainHoldEndU) / Math.max(0.05, 1 - mainHoldEndU));
    },
  });

  // ---- 6. Smaller subtitle line fading/popping in below the title, sliding away opposite on exit.
  if (subCap > 0.01) {
    const subAt = LOCK_AT + 0.1;
    const subDur = holdEnd + EXIT_DUR * 0.65 - subAt;
    const subHoldEndU = clamp01((holdEnd - subAt) / Math.max(0.05, subDur));
    const subY = -0.36 * ch;
    fx.text({
      name: 'subtitle', at: subAt, dur: subDur, text: subText,
      pos: (u) => {
        if (u < 0.08) return [0, subY - 0.12 * (1 - ease.outCubic(u / 0.08))];
        if (u <= subHoldEndU) return [0, subY];
        const eu = clamp01((u - subHoldEndU) / Math.max(0.05, 1 - subHoldEndU));
        const d = (calm ? 0.3 : 0.82 * cw) * ease.in(eu);
        return [-d * cosA, subY - d * sinA * 0.5];
      },
      size: (u) => {
        if (flat) {
          if (u < 0.06) return subCap * (0.65 + 0.35 * (u / 0.06));
          if (u > subHoldEndU) {
            const eu = clamp01((u - subHoldEndU) / Math.max(0.05, 1 - subHoldEndU));
            return eu < 0.5 ? subCap * (1 - 0.42 * (eu / 0.5)) : 0;
          }
        }
        return subCap;
      },
      color: 'accent',
      alpha: (u) => {
        if (flat) return 1;
        if (u < 0.09) return u / 0.09;
        if (u <= subHoldEndU) return 1;
        return clamp01(1 - (u - subHoldEndU) / Math.max(0.05, 1 - subHoldEndU));
      },
    });
  }

  // ---- 7. Slash sparks, buoyant hold embers, and split-exit sparks (real gravity so gravity: 0 & floor work!).
  if (sparkN > 0) {
    const p0: Vec2 = [-slashReach * 0.78 * cosA, -slashReach * 0.78 * sinA];
    const p1: Vec2 = [slashReach * 0.78 * cosA, slashReach * 0.78 * sinA];
    fx.sprites({
      name: 'sparks', at: 0.02, sprite: 'spark', count: Math.max(2, Math.round(sparkN * 0.5)), emit: 0.1,
      life: [0.24, 0.44], from: { shape: 'line', from: p0, to: p1 },
      speed: [1.4, 3.6], gravity: 3.4, drag: 3.0,
      size: [0.065, 0.115], aspect: [2.0, 3.6],
      sizeOver: pix ? keys([0, 0.6], [0.2, 1], [0.75, 0.7], [1, 0]) : fall(0.28),
      alphaOver: pix ? undefined : fade(0.05, 0.35),
      color: ['core', 'primary', 'accent'], glow: flat ? 0 : 1,
    });
    fx.sprites({
      name: 'sparks', at: LOCK_AT + 0.08, sprite: 'mote', count: Math.max(2, Math.round(sparkN * 0.32)),
      emit: Math.max(0.3, holdDur * 0.7), life: [0.45, 0.72],
      from: { shape: 'box', w: 3.0 * cw, h: 0.9 * ch }, dir: Math.PI / 2, spread: 1.0,
      speed: [0.4, 1.0], gravity: -1.4, drag: 1.5,
      size: [0.055, 0.1], sizeOver: pix ? keys([0, 0.55], [0.22, 1], [0.74, 0.75], [1, 0]) : bump(0.25),
      alphaOver: pix ? undefined : fade(0.12, 0.38),
      color: ['core', 'secondary', 'accent'], glow: flat ? 0 : 0.9,
    });
    fx.sprites({
      name: 'sparks', at: holdEnd, sprite: 'flare', count: Math.max(2, Math.round(sparkN * 0.36)), emit: 0.06,
      life: [0.18, 0.3], from: { shape: 'line', from: p0, to: p1 },
      speed: [1.2, 2.8], gravity: 3.0, drag: 3.4,
      size: [0.095, 0.165], sizeOver: pix ? keys([0, 0.65], [0.25, 1], [0.72, 0.65], [1, 0]) : bump(0.22),
      alphaOver: pix ? undefined : fade(0.05, 0.38),
      color: ['core', 'accent', 'secondary'], glow: flat ? 0 : 1,
    });
  }

  // ---- 8. Split flash line along the seam as the card parts ways.
  if (!calm) {
    fx.ribbon({
      name: 'slash', at: holdEnd, dur: 0.22, segments: 24,
      path: (s) => slashPoint(s),
      head: ramp(0, 1, ease.outCubic),
      tail: keys([0, 0], [0.22, 0], [0.95, 1]),
      width: keys([0, 0.18 * ch], [0.3, 0.13 * ch], [0.85, 0]),
      taper: (q) => Math.sin(clamp01(q) * Math.PI) ** 0.7,
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 1 : keys([0, 0.95], [0.7, 0.75], [1, 0]),
      glow: flat ? 0 : 0.95,
    });
  }

  // ---- 9. Lights: opening slash flash, lock-in bloom, and exit split gleam.
  fx.light({ name: 'light', at: 0, dur: 0.32, color: 'primary', intensity: ramp(1.6 * k, 0, ease.out), radius: 4.8 * cw });
  fx.light({ name: 'light', at: LOCK_AT, dur: 0.45, color: 'accent', intensity: ramp(1.3 * k, 0, ease.out), radius: 4.4 * cw });
  fx.light({ name: 'light', at: holdEnd, dur: 0.28, color: 'secondary', intensity: ramp(1.0 * k, 0, ease.out), radius: 3.8 * cw });

  // ---- 10. Dramatic sounds & camera feel.
  fx.feel({ at: 0, shake: 0.22, zoom: 0.045, hitstop: 32 });
  fx.feel({ at: LOCK_AT, shake: 0.15, zoom: 0.03 });
  fx.feel({ at: holdEnd, shake: 0.08 });
  fx.sound('slash', { at: 0, pitch: 0.92, volume: 0.9 });
  fx.sound('heavy', { at: LOCK_AT, pitch: 0.9, volume: 0.85 });
  fx.sound('sparkle', { at: LOCK_AT + 0.04, pitch: 1.25, volume: 0.7 });
  fx.sound('whoosh', { at: holdEnd, pitch: 1.1, volume: 0.75 });
}

export default defineEffect({
  id: 'text.title-reveal',
  title: 'Boss title',
  category: 'text',
  use: 'A boss or dramatic new area is introduced by name: play centred on screen (pass the title as text, optionally "TITLE | SUBTITLE") to cut a diagonal slash, tear open a dark card, slam the name together, hold, and split apart.',
  find: {
    en: ['boss title', 'title reveal', 'name card', 'boss intro', 'title slash', 'area intro', 'dramatic banner', 'boss entrance'],
    zh: ['首领登场', '标题揭示', '斩击标题', '名片展开', '区域标题', 'Boss出场'],
  },
  events: ['level.start'],
  timing: 'once',
  duration: DURATION,
  extent: 3.0,
  extentMax: 4.6,
  elemental: true,
  needs: ['text'],
  source: 'boss-fights/name-card-slash',
  params: {
    slashAngle: { default: 0.22, min: -0.4, max: 0.4, about: 'Diagonal angle of the opening slash and card cut in radians; negative slants the other way, 0 is level.' },
    hold: { default: 2.0, min: 0.9, max: 2.1, about: 'Seconds the revealed title card holds before splitting apart and sliding away.' },
    cardWidth: { default: 1.0, min: 0.65, max: 1.35, about: 'Width of the slashed title card, as a share of the usual span.' },
    cardHeight: { default: 1.0, min: 0.65, max: 1.4, about: 'Height of the slashed title card, as a share of the usual band.' },
    titleSize: { default: 0.84, min: 0.45, max: 1.15, about: 'Cap height of the main boss title letters, in units.' },
    subtitleSize: { default: 0.34, min: 0, max: 0.46, about: 'Cap height of the smaller subtitle line below the title; 0 for none.' },
    ringSize: { default: 1.35, min: 0.75, max: 2.0, about: 'Radius of the impact ring that expands when the title locks in the middle, in units.' },
    sparks: { default: 24, min: 0, max: 48, about: 'Slash and split sparks sprayed along the diagonal cut; 0 for none.' },
  },
  variants: {
    boss: {
      about: 'Crimson boss encounter: blood-red and gold slash with a steep cut, wide impact ring and dense sparks.',
      colors: ['#ff3b4e', '#8c1430', '#ffd447'], params: { slashAngle: 0.34, cardHeight: 1.15, ringSize: 1.75, sparks: 40 }, volume: 1.2,
    },
    area: {
      about: 'Atmospheric new-area reveal: shallow cyan-blue cut, sleeker card and restrained sparks.',
      colors: ['#3fd8ff', '#2b55b8', '#b8f2ff'], params: { slashAngle: 0.08, cardHeight: 0.82, titleSize: 0.68, sparks: 12 }, pitch: 1.12,
    },
    crimson: {
      about: 'Reverse brutal cleave: steep opposite-angle cut with oversized lettering and a fiery amber accent.',
      colors: ['#ff2e63', '#52154e', '#ff9f1c'], params: { slashAngle: -0.35, titleSize: 1.02, cardWidth: 1.2, sparks: 36 },
    },
    clean: {
      about: 'Minimal cut-in: title and slashed card only, with no subtitle line or sparks.',
      colors: ['#7b61ff', '#2f2475', '#4ef2d2'], params: { subtitleSize: 0, sparks: 0, ringSize: 1.1 },
    },
    quick: {
      about: 'Snappy mid-battle phase title: brisk speed, shorter hold and compact card.',
      speed: 1.35, params: { hold: 1.05, cardWidth: 0.85, cardHeight: 0.85, titleSize: 0.66 }, volume: 0.85,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
