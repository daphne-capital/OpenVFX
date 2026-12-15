import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { cornerPair, frameLine } from '../../shapes/ambient-bracket.ts';

type Params = 'bracketLength' | 'transferTime' | 'lag' | 'inset' | 'buttonWidth' | 'buttonHeight' | 'gap' | 'thickness' | 'sparks' | 'settle';

/** One period: the frame rests on the left button, hops right, rests, and hops back. */
const PERIOD = 3;
/** When, in the period, the frame starts its hop right and its hop back. */
const HOP_RIGHT = 0.3;
const HOP_LEFT = 1.8;
/** Extra room round a bracket's quad, in units, so its glow is not cut into a square. */
const ROOM = 0.3;

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Both versions share one builder; `calm` is the reduced-motion one: the pairs travel together, nothing flies off. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const soft = fx.look.edge > 0.2;
  const T = fx.p.transferTime;
  const lag = calm ? 0 : fx.p.lag;
  const g = fx.p.gap;
  const hw = fx.p.buttonWidth / 2 + fx.p.inset;
  const hh = fx.p.buttonHeight / 2 + fx.p.inset;
  const L = Math.min(fx.p.bracketLength, hh * 1.9);
  const S = Math.max(hh, L) + ROOM;
  const thick = fx.p.thickness;
  const xA = -g / 2;
  const xB = g / 2;

  // Progress 0..1 of a pair that leaves at t0: the leading pair darts, the trailing pair closes in with a little give.
  const lead = (t: number, t0: number): number => ease.out(clamp01((t - t0) / T));
  const trail = (t: number, t0: number): number => (calm ? ease.smooth : ease.outBack)(clamp01((t - t0 - lag) / T));
  // Where each pair is, as a share of the way from the left button to the right one.
  const shareRight = (t: number): number => (t < HOP_LEFT ? lead(t, HOP_RIGHT) : 1 - trail(t, HOP_LEFT));
  const shareLeft = (t: number): number => (t < HOP_LEFT ? trail(t, HOP_RIGHT) : 1 - lead(t, HOP_LEFT));
  const xRight = (t: number): number => xA + (xB - xA) * shareRight(t) + hw;
  const xLeft = (t: number): number => xA + (xB - xA) * shareLeft(t) - hw;
  // How hot a pair runs: the leader glows white-hot while it darts and cools after; the follower warms a little.
  const heat = (t: number, first: number, leads: boolean): number => {
    const t0 = leads ? first : first + lag;
    const peak = leads ? 1 : 0.45;
    return peak * keys([t0, 0], [t0 + 0.03, 1], [t0 + T, 1], [t0 + T + 0.35, 0])(t);
  };
  const heatRight = (t: number): number => (t < HOP_LEFT ? heat(t, HOP_RIGHT, true) : heat(t, HOP_LEFT, false));
  const heatLeft = (t: number): number => (t < HOP_LEFT ? heat(t, HOP_RIGHT, false) : heat(t, HOP_LEFT, true));

  // Seconds at which each pair lands.
  const landRightLead = HOP_RIGHT + T;
  const landLeftTrail = HOP_RIGHT + lag + T;
  const landLeftLead = HOP_LEFT + T;
  const landRightTrail = HOP_LEFT + lag + T;

  const close = { size: keys([0, 1], [0.7, 0]) };

  // ---- A soft pool of light under the frame, brighter while it rests, dim while it travels.
  if (soft) {
    const centre = (u: number): [number, number] => [(xLeft(u * PERIOD) + xRight(u * PERIOD)) / 2, 0];
    const rest = (u: number): number => {
      const t = u * PERIOD;
      const spread = xRight(t) - xLeft(t) - 2 * hw;
      return 0.3 * (1 - clamp01(Math.abs(spread) / (0.5 * g + 0.2)));
    };
    fx.shape(glow, {
      name: 'plate', dur: PERIOD, pos: centre, size: (u) => Math.max(hw, hh) * (1.5 + 0.3 * rest(u)), color: 'secondary', color2: 'primary',
      glow: 0.9, alpha: rest, p: { radius: 1, power: 1.4 }, close,
    });
  }

  // ---- The frame's top and bottom edges stretch as a thin line while the two pairs are apart in mid-hop.
  for (const sign of [1, -1]) {
    fx.ribbon({
      name: 'rails', dur: PERIOD, segments: 10, head: 1, tail: 0, taper: () => 1,
      path: (s, u) => {
        const t = u * PERIOD;
        return [xLeft(t) + (xRight(t) - xLeft(t)) * s, sign * hh];
      },
      width: (u) => {
        const t = u * PERIOD;
        const extra = Math.max(0, xRight(t) - xLeft(t) - 2 * hw);
        return calm ? 0 : thick * 0.7 * ease.smooth(clamp01(extra / 0.6));
      },
      color: ['secondary', 'accent', 'primary'], glow: 0.6, close: { size: close.size, alpha: keys([0, 1], [0.7, 0]) },
    });
  }

  // ---- The four corner marks, two pairs: the pair that leads is hot and arrives first.
  const pair = (name: string, side: number, tone: Role, x: (t: number) => number, h: (t: number) => number): void => {
    fx.shape(cornerPair, {
      name, dur: PERIOD, size: S, pos: (u) => [x(u * PERIOD), 0], color: tone, color2: 'core', color3: 'accent', glow: 0.7, close,
      p: { arm: L / S, y: hh / S, width: thick / S, side, heat: (u) => h(u * PERIOD) },
    });
  };
  pair('leftCorners', -1, 'secondary', xLeft, heatLeft);
  pair('rightCorners', 1, 'primary', xRight, heatRight);

  // ---- A frame line that rings out round the button each time its last pair lands.
  const S2 = Math.max(hw, hh) * 1.4 + ROOM;
  const ringAt = (x: number, land: number): void => {
    const e = (u: number): number => clamp01((u * PERIOD - land) / 0.4);
    fx.shape(frameLine, {
      name: 'pulse', dur: PERIOD, pos: [x, 0], size: S2, color: 'secondary', color2: 'accent', glow: 0.8, close,
      alpha: (u) => (u * PERIOD >= land && u * PERIOD < land + 0.4 ? 1 : 0),
      p: {
        halfW: (u) => (hw * (1 + 0.32 * fx.p.settle * ease.outCubic(e(u)))) / S2,
        halfH: (u) => (hh * (1 + 0.32 * fx.p.settle * ease.outCubic(e(u)))) / S2,
        round: 0.1 / S2 + 0.08,
        width: (u) => (thick * 0.8 * Math.min(1, fx.p.settle * 3) * (1 - ease.in(e(u)))) / S2,
      },
    });
  };
  ringAt(xB, landLeftTrail);
  ringAt(xA, landRightTrail);

  // ---- Sparks fly off the two corners of a pair as it lands.
  if (!calm) {
    const land = (x: number, at: number, side: number, hot: boolean): void => {
      for (const sign of [1, -1]) {
        fx.sprites({
          name: 'landing', dur: PERIOD, at, sprite: 'spark', count: fx.p.sparks * (hot ? 1 : 0.7) * k, life: [0.18, 0.34],
          from: { shape: 'point', at: [x, sign * hh] }, dir: Math.atan2(sign, side), spread: 1.3, speed: [1.2, 3], drag: 5,
          size: [0.05, 0.09], aspect: [2.2, 4], sizeOver: ramp(1, 0.2), color: hot ? ['core', 'primary'] : ['core', 'secondary'],
          glow: 1, close,
        });
      }
    };
    land(xB + hw, landRightLead, 1, true);
    land(xB - hw, landLeftTrail, -1, false);
    land(xA - hw, landLeftLead, -1, true);
    land(xA + hw, landRightTrail, 1, false);
  }

  fx.sound('sweep', { at: HOP_RIGHT, volume: 0.35 });
  fx.sound('sweep', { at: HOP_LEFT, volume: 0.35, pitch: 0.9 });
  fx.sound('pop', { at: landLeftTrail, volume: 0.3, pitch: 1.6 });
  fx.sound('pop', { at: landRightTrail, volume: 0.3, pitch: 1.4 });
}

export default defineEffect({
  id: 'ambient.interaction',
  title: 'Corner relay',
  category: 'ambient',
  use: 'Four corner marks frame the selected button and hand the frame to the next one when the choice moves sideways; play it centred between the two buttons.',
  find: {
    en: ['corner relay', 'selection frame', 'focus brackets', 'menu cursor', 'button highlight', 'selected button', 'focus ring', 'ui cursor', 'corner marks'],
    zh: ['角标', '选中框', '焦点框', '菜单光标', '按钮高亮', '选择指示'],
  },
  events: ['ui.target'],
  timing: 'reactive',
  duration: PERIOD,
  release: 0.45,
  attack: 0.2,
  extent: 2.2,
  extentMax: 4.3,
  source: 'interaction/corner-relay',
  params: {
    bracketLength: { default: 0.34, min: 0.15, max: 0.7, about: 'Length of each corner mark\'s two arms, in units; 0.15 is a small tick, 0.7 nearly closes the frame.' },
    transferTime: { default: 0.42, min: 0.15, max: 0.6, about: 'Seconds the frame takes to cross from one button to the next; 0.15 snaps, 0.6 glides.' },
    lag: { default: 0.14, min: 0, max: 0.3, about: 'Seconds the trailing pair waits before it follows the leading pair; 0 moves all four corners together.' },
    inset: { default: 0.12, min: 0, max: 0.5, about: 'How far the corners stand outside the button\'s edge, in units; 0 touches the edge.' },
    buttonWidth: { default: 1.2, min: 0.6, max: 2, about: 'Width of the button being framed, in units.' },
    buttonHeight: { default: 0.6, min: 0.5, max: 1.4, about: 'Height of the button being framed, in units.' },
    gap: { default: 2.4, min: 1.2, max: 4, about: 'Distance between the centres of the two buttons the frame hops between, in units.' },
    thickness: { default: 0.1, min: 0.08, max: 0.3, about: 'Line thickness of the corner marks, in units.' },
    sparks: { default: 5, min: 0, max: 14, about: 'Sparks thrown from each corner as its pair lands; 0 for none.' },
    settle: { default: 1, min: 0, max: 2, about: 'Strength of the frame line that rings round the button when the last pair lands; 0 for none.' },
  },
  variants: {
    focus: {
      about: 'Bold golden brackets that hop fast and ring hard on landing, for a main menu where the choice must be unmistakable.',
      colors: ['#ffd54a', '#ff9a2b', '#fff6d0'], params: { bracketLength: 0.5, thickness: 0.18, transferTime: 0.22, settle: 1.6, sparks: 9 },
    },
    glide: {
      about: 'Slow, loose brackets whose trailing pair drifts far behind, for a calm menu or a settings screen.',
      colors: ['#7ad7ff', '#4a6bff', '#d8f4ff'], params: { transferTime: 0.55, lag: 0.28, sparks: 0, settle: 0.6 }, speed: 0.8,
    },
    quiet: {
      about: 'Short, sturdy corner marks that hop cleanly with no sparks, ring or rails, for a dense inventory grid that should stay calm.',
      params: { bracketLength: 0.3, thickness: 0.2, inset: 0.05, sparks: 0, settle: 0, lag: 0.04 },
      parts: { rails: { off: true } }, volume: 0.4,
    },
    toxic: {
      about: 'Acid-green brackets that fling a shower of sparks as they land, for a poison, hacking or mutation menu.',
      colors: ['#7dff3a', '#1fa84a', '#e8ffb0'], params: { sparks: 14, lag: 0.18, bracketLength: 0.42 },
    },
    wide: {
      about: 'A large frame round a wide card or tile, with long arms and a generous gap, for a level or character picker.',
      params: { buttonWidth: 2, buttonHeight: 1.3, gap: 3.6, bracketLength: 0.6, inset: 0.25, thickness: 0.16 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
