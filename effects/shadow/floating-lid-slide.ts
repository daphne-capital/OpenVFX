import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { floatingLid, lidPull, lidShadow } from '../../shapes/floating-lid-slide.ts';

export default defineEffect({
  id: 'shadow.floating-lid-slide',
  title: 'Floating lid slide',
  category: 'shadow',
  kind: 'shadow',
  objects: ['lid', 'handle'],
  use: 'Place midway along the slide when a pot lid glides sideways above its shadow without tipping or touching down.',
  find: {
    en: ['floating lid sliding with shadow', 'hovering pot lid', 'levitating cover moves sideways', 'sliding lid with moving cast shadow'],
    zh: ['悬浮锅盖滑动带阴影', '锅盖横向平移', '悬空的盖子', '跟随移动的投影'],
  },
  events: ['checkpoint'],
  timing: 'once',
  duration: 1.8,
  extent: 2.35,
  extentMax: 3.3,
  params: {
    radius: { default: 1.1, min: 0.75, max: 1.42, about: 'Half width of the lid and its cast shadow.' },
    travel: { default: 2.1, min: 1, max: 3.2, about: 'Horizontal distance between the two hover positions.' },
    gap: { default: 0.49, min: 0.22, max: 0.92, about: 'Clearance from the rolled lip to the shadow in lid radii.' },
    crown: { default: 0.46, min: 0.28, max: 0.62, about: 'Height of the dome above the rim in lid radii.' },
    lip: { default: 0.13, min: 0.07, max: 0.23, about: 'Thickness of the rolled lip in lid radii.' },
    grip: { default: 0.31, min: 0.22, max: 0.43, about: 'Width of the arch handle relative to the lid.' },
    pace: { default: 0.66, min: 0.4, max: 0.78, about: 'Fraction of the play spent moving across the gap.' },
    cast: { default: 0.12, min: -0.23, max: 0.23, about: 'Signed horizontal shadow displacement in lid radii.' },
  },
  variants: {
    skillet: { about: 'A low copper cover skims a wide pan.', colors: ['#ed9257', '#79322d', '#ffdc97'],
      params: { radius: 1.36, gap: 0.25, crown: 0.29, grip: 0.42, lip: 0.08 }, speed: 1.22 },
    porcelain: { about: 'A small blue porcelain lid floats high and slow.', colors: ['#e9f6ff', '#3254b1', '#51c9d0'],
      params: { radius: 0.84, gap: 0.87, travel: 1.55, crown: 0.59, grip: 0.24 }, speed: 0.8 },
    vault: { about: 'A thick steel hatch moves quickly across a long opening.', colors: ['#86909f', '#2c344c', '#ffb530'],
      params: { travel: 3.1, lip: 0.23, crown: 0.31, pace: 0.44, cast: -0.19 }, parts: { handle: { off: true } } },
  },
  build(fx) {
    const { radius, travel, gap, crown, lip, grip, pace, cast } = fx.p as Record<
      'radius' | 'travel' | 'gap' | 'crown' | 'lip' | 'grip' | 'pace' | 'cast', number>;
    const weight = Math.sqrt(fx.intensity);
    const phase = fx.rand.angle();
    const calm = fx.reduced;
    const span = calm ? 0.72 : pace;
    const start = 0.085 - Math.max(0, span - 0.7);
    const slide = (u: number) => ease.smooth(clamp01((u - start) / span));
    const x = (u: number) => travel * weight * (slide(u) - 0.5) * (calm ? 0.24 : 1);
    const reveal = (u: number) => ease.outCubic(clamp01(u / 0.13)) * ease.smooth(clamp01((0.97 - u) / 0.17));
    // Keep the shadow wide enough to feather while it fades. Flat styles close by size alone.
    const flat = fx.look.solid > 0;
    const alpha = flat ? 1 : reveal;
    const r = (u: number) => radius * weight * (flat ? reveal(u) : 0.78 + 0.22 * reveal(u));
    const lift = (u: number) => gap + (calm ? 0.01 : 0.055) * Math.sin(4 * Math.PI * u + phase);
    const y = (u: number) => r(u) * (0.23 + lip + lift(u) * 0.5);
    const shine = (u: number) => -0.34 + 0.13 * Math.cos(phase) + 0.46 * (slide(u) - 0.5);
    fx.shape(lidShadow, {
      name: 'shadow', dur: fx.duration, alpha, glow: 0,
      pos: u => [x(u) + cast * r(u), -r(u) * (0.22 + gap * 0.5)],
      size: [u => 1.2 * r(u) * (1.13 - 0.16 * lift(u)), u => r(u) * 0.318],
      color: 'primary', color2: 'secondary', color3: 'accent',
      p: { blur: u => 0.08 + lift(u) * 0.28, tone: fx.recoloured('shadow', true) ? 0.82 : 0.32 },
    });
    fx.shape(floatingLid, {
      name: 'lid', dur: fx.duration, alpha, pos: u => [x(u), y(u)], size: r,
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { crown, lip, shine },
    });
    fx.shape(lidPull, {
      name: 'handle', dur: fx.duration, alpha, size: u => r(u) * grip,
      pos: u => [x(u), y(u) + r(u) * (crown * 0.89 + grip * 0.345)],
      color: 'accent', color2: 'secondary', color3: 'core', glow: 0, p: { shine },
    });
    fx.sound('whoosh', { at: fx.duration * (0.1 + pace * 0.28), volume: 0.17, pitch: 0.78 });
  },
});
