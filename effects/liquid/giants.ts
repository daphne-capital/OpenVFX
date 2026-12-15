import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { heightRecord } from '../../shapes/liquid-gauge.ts';

type Params = 'heightRate' | 'markSpacing' | 'dropLag' | 'markLength' | 'headSize' | 'shavings' | 'frameWidth' | 'glowSpread';

/** One trip down the doorframe. 6 s is a whole number of drawings in toon (15) and pixel (12). */
const PERIOD = 6;
const RELEASE = 0.8;
/** The level starts sinking at this share of the period and has finished at START + SPAN. */
const START = 0.12;
const SPAN = 0.68;
/** The share of each step the level spends moving; it holds still for the rest. */
const MOVE = 0.4;

function make(fx: Fx<Params>, calm: boolean): void {
  const notches = Math.max(3, Math.min(8, Math.round(fx.p.heightRate)));
  const steps = notches - 1;
  const sp = fx.p.markSpacing;
  const fw = 0.28 * fx.p.frameWidth;
  const ml = fx.p.markLength;
  const hs = 0.3 * fx.p.headSize;
  const soft = fx.look.edge > 0.2;
  const chunk = fx.look.chunk;
  const lagU = fx.p.dropLag / PERIOD;
  const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'gold');
  const hot: Role = fx.look.backdrop === 'light' ? 'gold' : 'core';

  // The record's frame, in units: the post stands near the left, the marks run to its right.
  const span = steps * sp;
  const qy = span / 2 + 0.55;
  const left = hs + 0.5;
  const qx = left + 2 * fw + ml + 0.4;
  const px = -qx + left + fw;
  const yt = span / 2 + 0.2 - 0.2;
  const f = (v: number): number => v / qy;

  // How many notches the level has sunk through at layer time u: a held step, then a quick drop, repeated.
  const index = (u: number): number => {
    const s = clamp01((u - START) / SPAN) * steps;
    const k = Math.min(steps - 1, Math.floor(s));
    return s >= steps ? steps : k + ease.inOut(clamp01((s - k) / MOVE));
  };
  const levelAt = (u: number): number => yt - index(u) * sp;
  // The pencil keeps up with the level, a little late.
  const seen = (u: number): number => index(Math.max(0, u - lagU)) + (u > START ? 0.5 : 0);
  // The whole record forms and leaves, so the loop joins without a jump.
  const env = (u: number): number => ease.smooth(clamp01(u / 0.07)) * ease.smooth(clamp01((1 - u) / 0.1));

  const base = {
    px: f(px), fw: f(fw), yt: f(yt), sp: f(sp), notches, ml: f(ml), hs: f(hs), line: f(0.028 * chunk),
  };
  const common = { size: [qx, qy] as const, pos: [0, 0] as const };
  const shut = { size: keys([0, 1], [0.7, 0.85], [1, 0]) };

  if (soft) {
    fx.shape(glow, {
      name: 'glow', pos: (u) => [px + 0.3, levelAt(u)], size: [0.5 + 0.45 * fx.p.glowSpread, 0.3 + 0.25 * fx.p.glowSpread], color: own('glow', 'accent'), color2: own('glow', 'primary'), glow: 1,
      alpha: (u) => 0.32 * env(u), p: { radius: 1, power: 1.6 }, close: { size: 1, alpha: (e) => 1 - ease.smooth(e) },
    });
  }
  fx.shape(heightRecord, {
    ...common, name: 'frame', color: own('frame', 'secondary'), color2: own('frame', 'accent'), color3: hot, glow: 0.3, alpha: env,
    p: { ...base, body: 1, marks: 0, level: 0, seen: 0, tone: fx.look.solid > 0 ? 0.95 : 0.65 }, close: shut,
  });
  fx.shape(heightRecord, {
    ...common, name: 'marks', color: own('marks', 'primary'), color2: own('marks', 'accent'), color3: hot, glow: 0.8, alpha: env,
    p: { ...base, body: 0, marks: 1, level: 0, seen: (u) => seen(u) }, close: shut,
  });
  fx.shape(heightRecord, {
    ...common, name: 'level', color: own('level', 'primary'), color2: own('level', 'secondary'), color3: hot, glow: 1, alpha: env,
    p: { ...base, body: 0, marks: 0, level: (u) => f(levelAt(u)), seen: 0 }, close: shut,
  });

  // Fine pencil shavings fall off the post each time the level settles on a new notch.
  for (let k = 0; k < steps; k += 1) {
    const arrive = START + (SPAN * (k + MOVE)) / steps;
    fx.sprites({
      name: 'shavings', sprite: 'mote', at: arrive * PERIOD, dur: PERIOD, count: (calm ? 0 : fx.p.shavings) * fx.intensity, emit: 0.08, life: [0.5, 0.9],
      from: { shape: 'box', w: 0.5 * ml + fw, h: 0.04, at: [px + fw + 0.5 * ml, yt - (k + 1) * sp] }, speed: [0.15, 0.5], spread: 3.14, dir: -Math.PI / 2, gravity: 1.4, drag: 0.8,
      size: [0.04, 0.07], sizeOver: keys([0, 1], [0.7, 1], [1, 0]), color: own('shavings', 'accent'), glow: 0.5, close: { size: keys([0, 1], [0.4, 0]) },
    });
    fx.sound('pop', { at: arrive * PERIOD, volume: 0.15, pitch: 0.55 });
  }
}

export default defineEffect({
  id: 'liquid.giants',
  title: 'Height record',
  category: 'liquid',
  use: 'A character is shrinking or being drained down in size. Play it beside them as a doorframe height record whose level sinks past its pencil marks, and stop it when the change ends.',
  find: {
    en: ['shrinking', 'height marks', 'growth chart', 'doorframe', 'scale change', 'giant', 'shrink ray', 'size record'],
    zh: ['缩小', '身高刻度', '门框', '体型变化', '巨人'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2,
  extentMax: 4,
  source: 'giants/doorframe-record',
  params: {
    heightRate: { default: 5, min: 3, max: 8, about: 'Marks on the doorframe, and so how many notches the level sinks through each period; a whole number.' },
    markSpacing: { default: 0.5, min: 0.3, max: 0.9, about: 'Gap between pencil marks, in units.' },
    dropLag: { default: 0.25, min: 0, max: 0.8, about: 'Seconds a new pencil mark takes to appear after the level reaches it; 0 for none.' },
    markLength: { default: 0.5, min: 0.25, max: 1.1, about: 'Length of each pencil mark.' },
    headSize: { default: 1, min: 0.6, max: 2, about: 'Size of the level marker, the figure\'s head.' },
    shavings: { default: 6, min: 0, max: 16, about: 'Flecks of pencil that fall at each notch; 0 for none.' },
    frameWidth: { default: 1, min: 0.6, max: 2, about: 'Width of the wooden doorframe.' },
    glowSpread: { default: 1, min: 0.4, max: 2, about: 'How far the glow round the level spreads.' },
  },
  variants: {
    chalk: {
      about: 'A school-wall chart: pale blue marks and plenty of chalk dust at each notch.',
      colors: ['#9fd8ff', '#3a6ea5', '#e8f6ff', '#ffffff'], params: { shavings: 14, markLength: 0.9 },
    },
    mini: {
      about: 'A short, tight record: few marks close together, small marker and no flecks, for crowds.',
      scale: 0.8, params: { heightRate: 4, markSpacing: 0.4, headSize: 0.8, shavings: 0, glowSpread: 1.5 },
    },
    towering: {
      about: 'A tall doorframe with many marks and a slow drop, for a giant coming down in size.',
      params: { heightRate: 8, markSpacing: 0.7, frameWidth: 1.5, glowSpread: 1.6 }, speed: 0.8,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
