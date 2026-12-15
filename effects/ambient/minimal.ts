import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { pillFill, pillLine } from '../../shapes/ambient-minimal-pill.ts';

/** Seconds the button pops in, and then the press (a small dip) before its ends pull in. */
const POP = 0.2;
const PRESS = 0.1;
/** Seconds the circle takes to settle after it has formed (a few small wobbles). */
const SETTLE = 0.3;
/** Seconds the button takes to shrink away at the end, and the seconds before the end that it is already gone. */
const OUT = 0.3;
const CLEAR = 0.12;

export default defineEffect({
  id: 'ambient.minimal',
  title: 'Pill into circle',
  category: 'ambient',
  use: 'A flat button or badge is tapped: play it on the button and it dips, its rounded ends pull in and it becomes a circle with a thin outline closing round it, then settles.',
  find: {
    en: ['pill to circle', 'button morph', 'shape morph', 'flat design', 'minimal animation', 'tap button', 'toggle', 'ui morph', 'rounded button'],
    zh: ['按钮变形', '胶囊变圆', '扁平动画', '极简动效', '点击按钮', '形状渐变'],
  },
  events: ['ui.confirm', 'ui.select', 'ui.ready'],
  timing: 'once',
  duration: 2.1,
  extent: 2.6,
  extentMax: 5.5,
  source: 'minimal/pill-into-circle',
  params: {
    radius: { default: 0.7, min: 0.4, max: 1.2, about: 'Radius of the finished circle, which is also half the button\'s height, in units.' },
    length: { default: 3.2, min: 2, max: 4.5, about: 'How long the pill starts out, as a multiple of its height: 2 a stubby button, 4.5 a long bar.' },
    corner: { default: 0.85, min: 0.2, max: 1, about: 'How round the pill\'s ends start: 1 fully round, 0.2 a nearly square-cornered bar.' },
    morphTime: { default: 0.55, min: 0.3, max: 0.7, about: 'Seconds the ends take to pull in and close the circle.' },
    holdTime: { default: 0.4, min: 0, max: 0.5, about: 'Seconds the finished circle holds before it shrinks away; 0 leaves it going straight on.' },
    outline: { default: 1, min: 0.5, max: 2, about: 'Thickness of the thin outline round the fill: 0.5 a hairline, 2 a firm line.' },
    bounce: { default: 1, min: 0, max: 1.6, about: 'How much the circle wobbles as it settles; 0 for none.' },
    ripple: { default: 1, min: 0.5, max: 1.5, about: 'How far the tap ripple spreads across the button, as a share of the pill.' },
    dots: { default: 10, min: 0, max: 24, about: 'Small dots that pop off the circle as it settles; 0 for none.' },
  },
  variants: {
    toggle: {
      about: 'A short toggle: a stubby, squarer pill that snaps shut quickly and shrinks away fast.',
      params: { length: 2, corner: 0.35, morphTime: 0.3, holdTime: 0.1, dots: 4 },
    },
    bar: {
      about: 'A long progress bar that gathers into a dot with a firm outline and a wide ripple.',
      params: { length: 4.5, radius: 0.5, outline: 1.6, ripple: 1.5 },
    },
    jelly: {
      about: 'A bouncy jelly button: a big circle that wobbles hard with a shower of dots.',
      params: { radius: 1, bounce: 1.6, dots: 22, holdTime: 0.5 },
    },
    mint: {
      about: 'A cool mint button: fresh green with a thin line and no ripple.',
      colors: ['#2fd6a1', '#0d7a5f', '#b6ffe6', '#f4fffb'], params: { outline: 0.6 }, parts: { ripple: { off: true } },
    },
    calm: {
      about: 'A calm slow morph: no dots, no echo ring and no wobble.',
      params: { morphTime: 0.7, bounce: 0, dots: 0 }, parts: { echo: { off: true } },
    },
  },
  build(fx) {
    const b = fx.p.radius;
    const a0 = fx.p.length * b;
    const r0 = fx.p.corner * b;
    const { morphTime, holdTime, bounce } = fx.p;
    const soft = fx.look.edge > 0.2;
    const chunk = fx.look.chunk;
    const n = fx.intensity;

    // ---- the timeline in seconds; every layer of the button shares one life, so a time is a share of it.
    const morphStart = POP + PRESS;
    const morphEnd = morphStart + morphTime;
    const settleEnd = morphEnd + SETTLE;
    const holdEnd = settleEnd + holdTime;
    const life = holdEnd + OUT;
    // The longest play is 0.3 + 0.7 + 0.3 + 0.5 + 0.3 = 2.1 s, the effect's duration.
    const u = (t: number): number => t / life;
    const seconds = (x: number): number => x * life;
    const share = (t: number, from: number, to: number): number => Math.min(1, Math.max(0, (t - from) / (to - from)));

    // The whole button's scale: pops in, dips under the tap, wobbles as the circle settles, then shrinks away.
    const k = (x: number): number => {
      const t = seconds(x);
      if (t < POP) return ease.outBack(t / POP);
      if (t < morphStart) return 1 - 0.07 * Math.sin((Math.PI * (t - POP)) / PRESS);
      if (t < morphEnd) return 1;
      if (t < settleEnd) {
        const s = (t - morphEnd) / SETTLE;
        return 1 + 0.09 * bounce * Math.sin(s * Math.PI * 3) * (1 - s);
      }
      if (t < holdEnd) return 1;
      return Math.max(0, 1 - ease.smooth(share(t, holdEnd, life - CLEAR)));
    };
    // The fill pulls its ends in on the morph; the outline follows a beat behind, closing round it.
    const closeFill = (x: number): number => ease.inOut(share(seconds(x), morphStart, morphEnd));
    const closeLine = (x: number): number => ease.inOut(share(seconds(x), morphStart + 0.08, morphEnd + 0.08));
    const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;

    // The quad holds the long pill and its outline.
    const quadX = 1.15 * (a0 + 0.3 * b + 0.1) + 0.1;
    const quadY = 1.15 * (1.3 * b + 0.12) + 0.1;
    const lineHalf = Math.max(0.045 * fx.p.outline * Math.sqrt(chunk), 0.03);

    // ---- the thin outline echo: one ring that leaves the circle as it settles.
    const echoRoom = 2.1 * b;
    if (soft) {
      fx.shape(ring, {
        name: 'echo', at: morphEnd - 0.05, dur: 0.5, size: echoRoom, color: 'secondary', color2: 'accent', glow: 0.6,
        alpha: keys([0, 0], [0.15, 0.7], [1, 0]), p: { radius: ramp(1.1 * b / echoRoom, 1.75 * b / echoRoom, ease.outCubic), width: ramp(0.06, 0.02), bloom: 0.5 },
      });
    } else {
      fx.shape(solidRing, {
        name: 'echo', at: morphEnd - 0.05, dur: 0.45, size: echoRoom, color: 'secondary', color2: 'accent', glow: 0,
        p: { radius: ramp(1.1 * b / echoRoom, 1.75 * b / echoRoom, ease.outCubic), width: keys([0, 0.08 * chunk], [0.8, 0.025], [1, 0]) },
      });
    }

    // ---- the outline round the fill.
    fx.shape(pillLine, {
      name: 'outline', dur: life, size: [quadX, quadY], color: 'accent', glow: 0.7,
      p: {
        a: (x) => lerp(a0, b, closeLine(x)), b, r: (x) => lerp(r0, b, closeLine(x)), k,
        gap: (x) => lerp(0.24 * b, 0.13 * b, closeLine(x)), lw: lineHalf,
      },
    });

    // ---- the fill: holds its colour while its ends pull in and it becomes a circle.
    fx.shape(pillFill, {
      name: 'fill', dur: life, size: [quadX, quadY], color: 'primary', color2: 'secondary', glow: 0.3,
      p: { a: (x) => lerp(a0, b, closeFill(x)), b, r: (x) => lerp(r0, b, closeFill(x)), k },
    });

    // ---- the mark: a dot in the middle that grows as the button closes.
    fx.shape(disc, {
      name: 'mark', dur: life, size: (x) => 1.2 * b * k(x), color: 'core', color2: 'core', glow: 0.5,
      p: { radius: (x) => lerp(0.15, 0.3, ease.outBack(share(seconds(x), morphStart, morphEnd))), bloom: 0.5 },
    });

    // ---- the tap ripple: an oval ring that spreads over the button from its centre, solid and thinning in flat themes.
    const reach = fx.p.ripple;
    const rippleSize: [number, number] = [a0 + 0.3, 1.3 * b];
    const rippleR = (x: number): number => 0.15 + 0.7 * reach * ease.outCubic(x);
    if (soft) {
      fx.shape(ring, {
        name: 'ripple', at: POP - 0.02, dur: 0.5, size: rippleSize, color: 'core', color2: 'secondary', glow: 0.6,
        alpha: keys([0, 0], [0.15, 0.7], [1, 0]), p: { radius: (x) => Math.min(0.9, rippleR(x)), width: ramp(0.1, 0.03), bloom: 0.4 },
      });
    } else {
      fx.shape(solidRing, {
        name: 'ripple', at: POP - 0.02, dur: 0.45, size: rippleSize, color: 'core', color2: 'secondary', glow: 0,
        p: { radius: (x) => Math.min(0.9, rippleR(x)), width: keys([0, 0.1 * chunk], [0.8, 0.03], [1, 0]) },
      });
    }

    // ---- dots: small flat dots pop off the circle as it settles.
    fx.sprites({
      name: 'dots', sprite: 'mote', at: morphEnd - 0.05, count: fx.p.dots * n, emit: 0.1, life: [0.4, 0.7],
      from: { shape: 'ring', r: 1.0 * b }, speed: [1.2, 2.8], drag: 3,
      size: [0.07, 0.13], sizeOver: keys([0, 0.5], [0.2, 1], [0.7, 0.9], [1, 0]),
      color: ['accent', 'core', 'secondary'], glow: 0.7,
    });

    fx.light({ name: 'light', dur: life, color: 'primary', radius: 3 * b + 1.5, intensity: (x) => 0.3 + 0.5 * k(x) });
    fx.sound('pop', { volume: 0.5 });
    fx.sound('sparkle', { at: morphEnd - 0.05, volume: 0.5 });
  },
});
