import { defineEffect, ease, fall, keys } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { focusFrame } from '../../shapes/ambient-focus.ts';

type Params =
  | 'ringWidth' | 'haloContrast' | 'backdropDim' | 'travel' | 'slide' | 'buttonWidth' | 'buttonHeight' | 'gap'
  | 'roundness' | 'sparkles' | 'glint';

/** Seconds of one hop: the ring rests on a button, then slides to the next. Three buttons make one period. */
const HOP = 1;
const BUTTONS = 3;
/** The three buttons: where each sits (as a share of `travel`) and how wide and tall it is (shares of the size params). */
const SLOTS: readonly { x: number; y: number; w: number; h: number }[] = [
  { x: -1, y: 0.22, w: 1, h: 1 },
  { x: 0, y: -0.22, w: 1.25, h: 0.9 },
  { x: 1, y: 0.22, w: 0.8, h: 1.2 },
];

function slot(i: number): { x: number; y: number; w: number; h: number } {
  return SLOTS[((i % BUTTONS) + BUTTONS) % BUTTONS] ?? { x: 0, y: 0, w: 1, h: 1 };
}

export default defineEffect({
  id: 'ambient.accessibility',
  title: 'Focus ring',
  category: 'ambient',
  kind: 'rim',
  objects: [],
  use: 'Show which control has focus in a crowded menu: play it on the focused button, and a gold ring with a dark halo hops from control to control, staying readable over bright artwork.',
  find: {
    en: ['focus ring', 'focus outline', 'accessibility', 'selection highlight', 'menu cursor', 'keyboard focus', 'high contrast outline', 'button highlight'],
    zh: ['焦点环', '焦点框', '无障碍', '选中高亮', '菜单光标', '键盘焦点', '高对比度描边'],
  },
  events: ['ui.target'],
  timing: 'reactive',
  duration: HOP * BUTTONS,
  release: 0.4,
  attack: 0.15,
  extent: 4.6,
  extentMax: 7.2,
  params: {
    ringWidth: { default: 0.22, min: 0.06, max: 0.4, about: 'Thickness of the gold ring in units; 0.4 is a bold ring, 0.06 a hairline.' },
    haloContrast: { default: 1, min: 0.3, max: 1.8, about: 'How wide and how dark the halo behind the ring is; high keeps the ring readable on bright artwork. The game can drive it live with handle.set("halo", n).' },
    backdropDim: { default: 0.35, min: 0, max: 0.9, about: 'How much the ground round the focused button is darkened; 0 for none. The game can drive it live with handle.set("dim", n).' },
    travel: { default: 2.4, min: 0, max: 4.2, about: 'Distance in units between the three buttons the ring visits; 0 keeps the ring on one spot and only resizes it.' },
    slide: { default: 0.3, min: 0.12, max: 0.6, about: 'Seconds the ring takes to slide to the next button; the rest of each second it rests there.' },
    buttonWidth: { default: 2.2, min: 1.2, max: 3.2, about: 'Width of the focused button in units; the ring wraps round it.' },
    buttonHeight: { default: 0.9, min: 0.5, max: 1.5, about: 'Height of the focused button in units.' },
    gap: { default: 0.3, min: 0.12, max: 0.55, about: 'Space in units between the button edge and the centre of the ring.' },
    roundness: { default: 0.5, min: 0, max: 1, about: 'Corner rounding: 0 is square corners, 1 a pill with fully round ends.' },
    sparkles: { default: 10, min: 0, max: 24, about: 'Sparks thrown off the ring each time it lands on a button; 0 for none.' },
    glint: { default: 0.8, min: 0, max: 1, about: 'Strength of the bright spot that runs round the ring; 0 for none.' },
  },
  variants: {
    bold: {
      about: 'A thick ring in a wide dark halo with a deep dim round the button, for busy or very bright artwork.',
      params: { ringWidth: 0.34, haloContrast: 1.7, backdropDim: 0.75, glint: 0.4 },
    },
    toxic: {
      about: 'An acid-green ring with a fast slide and sharper corners, for a hazard or poison menu.',
      colors: ['#7dff3a', '#1f9d2a', '#eaffb0'], params: { roundness: 0.1, slide: 0.18 },
    },
    still: {
      about: 'A thin ring held on one button: no travel, no glint and no sparks, for a calm settings screen.',
      params: { travel: 0, ringWidth: 0.1, sparkles: 0, glint: 0, backdropDim: 0.15 },
    },
    pill: {
      about: 'A wide, fully rounded pill ring that glides slowly across far-apart buttons.',
      params: { roundness: 1, buttonWidth: 3, travel: 3.6, slide: 0.55, gap: 0.3 },
    },
    cool: {
      about: 'A cyan ring with no dim behind it, for a dark menu that already has plenty of contrast.',
      colors: ['#3cf0ff', '#2a6bff', '#e6fdff'], params: { backdropDim: 0 }, parts: { backdrop: { off: true } },
    },
    hoverOutline: {
      about: 'A soft, glowing oval hover outline held in place with no dark halo or sparks, for a gentle cursor hover target.',
      colors: ['#3b82f6', '#2563eb', '#93c5fd'],
      glow: 1.35,
      speed: 0.5,
      params: {
        travel: 0, roundness: 1, buttonWidth: 2.55, buttonHeight: 1.25, gap: 0.28,
        ringWidth: 0.22, slide: 0.55, backdropDim: 0, sparkles: 0, glint: 0,
      },
      parts: { backdrop: { off: true }, halo: { off: true }, inner: { off: true } },
    },
  },
  source: 'accessibility/ring-on-a-busy-scene',
  build(fx) {
    make(fx);
  },
});

function make(fx: Fx<Params>): void {
  const { ringWidth, haloContrast, backdropDim, travel, slide, buttonWidth, buttonHeight, gap, roundness, sparkles, glint } = fx.p;
  const hold = HOP - slide;
  // Every standing part thins to nothing by 45% of the release, so no flat theme holds a ghost.
  const shut = keys([0, 1], [0.45, 0]);
  const hw0 = buttonWidth / 2;
  const hh0 = buttonHeight / 2;
  const radius = (hh: number): number => hh * roundness * 1.15;

  // Where the ring is, and how big a box it wraps, at the time t of the period. It rests on button k, then slides to
  // the next one, snapping to the new size with a small overshoot.
  const at = (t: number): { x: number; y: number; hw: number; hh: number } => {
    const k = Math.floor(t / HOP);
    const f = t - k * HOP;
    const a = slot(k);
    if (f <= hold) return { x: a.x * travel, y: a.y * travel, hw: hw0 * a.w, hh: hh0 * a.h };
    const s = (f - hold) / slide;
    const b = slot(k + 1);
    const m = ease.inOut(s);
    const o = ease.outBack(s);
    const mix = (p: number, q: number, e: number): number => p + (q - p) * e;
    return {
      x: mix(a.x, b.x, m) * travel, y: mix(a.y, b.y, m) * travel,
      hw: mix(hw0 * a.w, hw0 * b.w, o), hh: mix(hh0 * a.h, hh0 * b.h, o),
    };
  };
  const D = HOP * BUTTONS;
  const pos = (u: number): Vec2 => {
    const s = at(u * D);
    return [s.x, s.y];
  };
  const bigW = hw0 * 1.25 * 1.1;
  const bigH = hh0 * 1.2 * 1.1;
  const haloW = 0.16 * haloContrast;
  const soft = 0.3 * Math.sqrt(haloContrast);
  const quad = Math.max(bigW, bigH) + gap + ringWidth / 2 + haloW + soft + 0.1;
  const plateReach = 1.0;
  const plateQuad = Math.max(bigW, bigH) + plateReach + 0.1;

  // The ground round the focused button, darkened, so artwork behind it quiets down. Never over the button itself.
  fx.shape(focusFrame, {
    name: 'backdrop', pos, size: plateQuad, color: 'secondary', glow: 0,
    alpha: () => Math.min(0.9, fx.input('dim', backdropDim)), close: { alpha: shut, p: { plate: shut } },
    p: {
      hw: (u) => at(u * D).hw, hh: (u) => at(u * D).hh, r: (u) => radius(at(u * D).hh), off: 0, width: 0, plate: plateReach, shade: 0.55,
    },
  });
  // The dark halo: a band wider than the ring, so the ring's gold edge always has dark next to it.
  fx.shape(focusFrame, {
    name: 'halo', pos, size: quad, color: 'secondary', color2: 'secondary', color3: 'secondary', glow: 0,
    alpha: () => Math.min(1, 0.45 + 0.4 * fx.input('halo', haloContrast)),
    p: {
      hw: (u) => at(u * D).hw, hh: (u) => at(u * D).hh, r: (u) => radius(at(u * D).hh), off: gap,
      width: ringWidth + haloW * 2, soft, hot: 0, glint: 0, shade: 0.55,
    },
    close: { alpha: shut, p: { width: shut } },
  });
  // The thin second line between button and ring, so the gap is read as a gap and not as empty ground.
  fx.shape(focusFrame, {
    name: 'inner', pos, size: quad, color: 'accent', color2: 'core', color3: 'accent', glow: 0.5,
    p: {
      hw: (u) => at(u * D).hw, hh: (u) => at(u * D).hh, r: (u) => radius(at(u * D).hh), off: gap * 0.35,
      width: Math.max(0.1, ringWidth * 0.9), soft: 0.12, hot: 0.4,
    },
    close: { alpha: shut, p: { width: shut } },
  });
  // The ring itself.
  fx.shape(focusFrame, {
    name: 'ring', pos, size: quad, color: 'gold', color2: 'core', color3: 'accent', glow: 0.9,
    p: {
      hw: (u) => at(u * D).hw, hh: (u) => at(u * D).hh, r: (u) => radius(at(u * D).hh), off: gap,
      width: ringWidth, soft: 0.22, hot: 0.55, glint: glint, turn: (u) => u * 2,
    },
    close: { alpha: shut, p: { width: shut } },
  });

  // Sparks thrown off the top and bottom of the ring where it lands on each button.
  if (sparkles > 0) {
    for (let k = 0; k < BUTTONS; k += 1) {
      const s = slot(k);
      const cx = s.x * travel;
      const cy = s.y * travel;
      const wide = hw0 * s.w + gap;
      const high = hh0 * s.h + gap;
      for (const side of [1, -1]) {
        fx.sprites({
          name: 'sparkles', at: k * HOP, dur: D, loop: true, sprite: 'spark', count: sparkles * 0.5 * fx.intensity, life: [0.2, 0.45],
          from: { shape: 'line', from: [cx - wide * 0.9, cy + side * high], to: [cx + wide * 0.9, cy + side * high] },
          dir: side * Math.PI / 2, spread: 1.4, speed: [1.2, 3], drag: 4, size: [0.07, 0.14], aspect: [2, 3.5], sizeOver: fall(0.3), close: { size: shut },
          color: ['core', 'accent', 'primary'], glow: 1,
        });
      }
    }
  }
  fx.sound('sparkle', { volume: 0.5 });
}
