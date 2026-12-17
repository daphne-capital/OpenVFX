import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { spotPointer, spotRing, spotVeil } from '../../shapes/ambient-onboarding.ts';
import { solidRing } from '../../shapes/solid.ts';

// Timeline, seconds: the veil sweeps in (0 to 0.45), the hole opens round the control (0.3 to 0.85), the pointer
// travels in and clicks (0.5 to 1.4), the ring that stood off the hole tightens onto it (1.4 to 1.7), the highlight
// holds, then veil, ring and pointer all let go (2.0 to 2.55).
const DURATION = 2.6;
const OPEN_AT = 0.3;
const OPEN = 0.55;
const POINT_AT = 0.5;
const CLICK = 1.4;
const TIGHTEN = 0.3;
const LEAVE_AT = 2.0;

export default defineEffect({
  id: 'ambient.onboarding',
  title: 'Tutorial spotlight',
  category: 'ambient',
  objects: ['pointer'],
  use: 'A tutorial or first-run hint: play it on the button or object the player should use next. A dark veil slides over the rest of the screen, a rounded spotlight opens round the target and a pointer clicks it.',
  find: {
    en: ['tutorial', 'onboarding', 'spotlight', 'highlight button', 'coach mark', 'first run hint', 'dim screen', 'focus ring', 'iris menu'],
    zh: ['新手引导', '教程', '聚光灯', '高亮按钮', '遮罩', '引导提示'],
  },
  events: ['level.start', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 3.2,
  extentMax: 5.2,
  source: 'onboarding/iris-over-the-menu',
  params: {
    irisRadius: { default: 0.9, min: 0.5, max: 1.3, about: 'Half-height of the spotlight hole in units; it is as wide as this times stretch.' },
    stretch: { default: 1.7, min: 1, max: 2.2, about: 'How wide the hole is compared with its height: 1 is a circle, 2.2 a long button-shaped pill.' },
    dimLevel: { default: 0.6, min: 0.25, max: 0.9, about: 'How dark the veil over the rest of the screen is; 0.9 is nearly black.' },
    ringWidth: { default: 0.1, min: 0.04, max: 0.18, about: 'Width of the ring round the hole, in units.' },
    standoff: { default: 0.5, min: 0, max: 0.8, about: 'How far the ring stands off the hole before the click tightens it onto the hole, in units; 0 keeps it snug all along.' },
    softness: { default: 0.2, min: 0.02, max: 0.6, about: 'How soft the edge of the hole is in styles with soft edges; flat styles keep it hard.' },
    slideAngle: { default: 180, min: 0, max: 360, about: 'The direction the veil slides in from, in degrees: 180 slides in from the left, 270 from the top.' },
    pointerSize: { default: 0.9, min: 0.5, max: 1.6, about: 'Size of the pointer that clicks the target.' },
    sparks: { default: 8, min: 0, max: 20, about: 'How many sparks pop off the ring when the click lands; 0 for none.' },
  },
  variants: {
    night: {
      about: 'A near-black veil with a cold blue ring and a tight spotlight, for dark games and stealth hints.',
      colors: ['#4aa0ff', '#02040f', '#8fd0ff'], params: { dimLevel: 0.85, irisRadius: 0.7, softness: 0.1 },
    },
    gold: {
      about: 'A warm golden highlight with a long, button-shaped spotlight and a loose ring, for reward and shop prompts.',
      colors: ['#ffc83d', '#2a1700', '#fff2b0'], params: { stretch: 2.1, standoff: 0.8, ringWidth: 0.14, sparks: 14 },
    },
    soft: {
      about: 'A gentle, feathered spotlight with a light veil and no pointer click burst, for calm and cozy games.',
      params: { softness: 0.55, dimLevel: 0.35, ringWidth: 0.05, sparks: 0, standoff: 0.25, stretch: 1.2 }, speed: 0.85,
    },
    bold: {
      about: 'A heavy comic-book highlight: a thick ring, a big pointer and a veil that sweeps in from above.',
      params: { ringWidth: 0.18, pointerSize: 1.5, slideAngle: 270, dimLevel: 0.75, standoff: 0.8 },
    },
    pointer: {
      about: 'A standalone UI arrow cursor that glides in and clicks with a crisp ripple, without the dark veil or spotlight ring.',
      params: { irisRadius: 0.5, stretch: 1, pointerSize: 1.5, sparks: 0 },
      parts: {
        veil: { off: true },
        ring: { off: true },
        sparks: { off: true },
        pointer: { offset: [-0.16, 0.14] },
        ripple: { size: 0.85 },
      },
      speed: 1.4,
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const pixel = fx.look.theme.pixel;
    const R = fx.p.irisRadius;
    const wide = fx.p.stretch;
    const bx = R * wide;
    const by = R;
    const dir = (fx.p.slideAngle * Math.PI) / 180;
    const width = fx.p.ringWidth * fx.look.chunk * Math.sqrt(fx.intensity);

    // How far the hole has opened (a share of its full size) at the whole play's time u.
    const holeAt = (age: number): number => ease.outBack(Math.min(1, Math.max(0, (age - OPEN_AT) / OPEN)));
    const slideAt = (age: number): number => ease.out(Math.min(1, Math.max(0, age / 0.45)));
    // The veil lifts and the hole widens a little as it goes.
    const lift = (age: number): number => 1 - ease.inOut(Math.min(1, Math.max(0, (age - LEAVE_AT) / (DURATION - LEAVE_AT - 0.05))));
    const veilU = (u: number): number => u * DURATION;

    fx.post(spotVeil, {
      name: 'veil', color: 'secondary', color2: 'accent', anchored: true,
      alpha: (u) => lift(veilU(u)),
      p: {
        radius: (u) => R * Math.max(0, holeAt(veilU(u))) * (1 + 0.02 * ease.smooth(Math.min(1, Math.max(0, (veilU(u) - LEAVE_AT) / 0.5)))),
        wide, soft: fx.p.softness, slide: (u) => slideAt(veilU(u)), dir, dim: fx.p.dimLevel, px: pixel, lit: 0.55,
      },
    });

    // The ring: it appears standing off the hole and breathing, then the click pulls it tight with a hot flash.
    const stand = fx.p.standoff;
    const gapAt = (age: number): number => {
      const k = ease.outBack(Math.min(1, Math.max(0, (age - CLICK) / TIGHTEN)));
      const loose = stand * (1 + 0.12 * Math.sin((age - 0.6) * 7));
      return loose * (1 - k);
    };
    const room = (bx + stand * 1.2 + width + 0.35);
    const ringAlpha = flat ? 1 : keys([0, 0], [0.04, 1], [0.84, 1], [1, 0]);
    // Flat themes cannot fade: the ring appears as the hole does, and leaves by shrinking.
    const ringScale = flat
      ? (u: number): number => {
        const age = u * (DURATION - 0.55);
        return Math.min(1, Math.max(0, (age - 0.02) / 0.12)) * (age > LEAVE_AT - 0.55 ? Math.max(0, 1 - (age - (LEAVE_AT - 0.55)) / 0.45) : 1);
      }
      : (): number => 1;
    fx.shape(spotRing, {
      name: 'ring', at: 0.55, dur: DURATION - 0.55, size: (u) => room * Math.max(0.001, ringScale(u)), color: 'primary', color2: 'core', color3: 'accent',
      alpha: ringAlpha, glow: 0.8,
      p: {
        hx: (u) => (bx + gapAt(u * (DURATION - 0.55) + 0.55) + width * 0.5) / room,
        hy: (u) => (by + gapAt(u * (DURATION - 0.55) + 0.55) + width * 0.5) / room,
        w: (u) => {
          const age = u * (DURATION - 0.55) + 0.55;
          const flash = Math.max(0, 1 - Math.abs(age - (CLICK + 0.1)) / 0.2);
          return (width * (1 + 0.5 * flash)) / room;
        },
        hot: (u) => Math.max(0, 1 - Math.abs(u * (DURATION - 0.55) + 0.55 - (CLICK + 0.08)) / 0.3),
        bloom: 1,
      },
    });

    // The pointer travels in from below right, presses, and lets go with the veil.
    const ps = fx.p.pointerSize;
    const start: [number, number] = [0.4 * bx + 0.7, -(0.6 * by + 0.8)];
    const tipAt = (age: number): [number, number] => {
      const k = ease.inOut(Math.min(1, Math.max(0, (age - POINT_AT) / (CLICK - POINT_AT))));
      return [start[0] * (1 - k) + 0.1 * k, start[1] * (1 - k) - 0.05 * k];
    };
    const pointerLife = DURATION - POINT_AT;
    const press = (age: number): number => 1 - 0.18 * bump(0.5)(Math.min(1, Math.max(0, (age - CLICK) / 0.25)));
    const pointerScale = (u: number): number => {
      const age = u * pointerLife + POINT_AT;
      const enter = Math.min(1, Math.max(0, (age - POINT_AT) / 0.15));
      const leave = age > LEAVE_AT - 0.1 ? Math.max(0, 1 - (age - (LEAVE_AT - 0.1)) / 0.4) : 1;
      return (flat ? enter * leave : 1) * press(age);
    };
    fx.shape(spotPointer, {
      name: 'pointer', at: POINT_AT, dur: pointerLife, size: (u) => 0.9 * ps * Math.max(0.001, pointerScale(u)),
      color: 'core', glow: 0.6, alpha: flat ? 1 : keys([0, 0], [0.06, 1], [0.78, 1], [1, 0]),
      pos: (u) => {
        const age = u * pointerLife + POINT_AT;
        const [x, y] = tipAt(age);
        // The tip of the arrow is at (-0.4, 0.5) of its quad: shift so the tip lands on the target.
        return [x + 0.4 * 0.9 * ps, y - 0.5 * 0.9 * ps];
      },
    });

    // The click: a ripple off the target and a few sparks off the ring.
    const ripSize = (bx + 0.6) * 1.15;
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', at: CLICK, dur: 0.3, size: ripSize, color: 'accent', color2: 'core', glow: 0,
        p: { radius: ramp(0.1, 0.9, ease.outCubic), width: ramp(0.1, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', at: CLICK, dur: 0.4, size: ripSize, color: 'accent', color2: 'core', alpha: fall(0.3), glow: 0.9,
        p: { radius: ramp(0.1, 0.9, ease.outCubic), width: ramp(0.1, 0.02) },
      });
    }
    const colours: Role[] = ['core', 'accent', 'primary'];
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: CLICK + 0.04, count: fx.p.sparks * fx.intensity, life: [0.25, 0.5],
      from: { shape: 'ring', r: (bx + by) * 0.5 + 0.05 }, speed: [1.5, 3.5], drag: 4, size: [0.05, 0.1], aspect: [2, 3.5],
      sizeOver: flat ? keys([0, 1], [0.7, 0.6], [0.71, 0]) : fall(0.3), color: colours, glow: 1, alphaOver: flat ? fade(0, 0) : fade(0.05, 0.4),
    });

    fx.sound('sweep', { at: 0.05, volume: 0.4 });
    fx.sound('pop', { at: CLICK, volume: 0.6 });
  },
});
