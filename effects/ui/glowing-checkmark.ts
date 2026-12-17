import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { luminousTick, tickRays } from '../../shapes/glowing-checkmark.ts';

type Param = 'radius' | 'weight' | 'depth' | 'count' | 'bloom' | 'drawTime' | 'pulse';

function stamp(fx: Fx<Param>, calm: boolean) {
  const { radius, weight, depth, count, bloom, drawTime, pulse } = fx.p;
  const dur = fx.duration;
  const k = radius * Math.sqrt(fx.intensity);
  const end = drawTime / dur;
  const bright = (u: number) => 1 - (calm ? 0 : pulse * Math.sin(3.2 * Math.PI * Math.max(0, u - end)) ** 2);
  const settle = (u: number) => Math.sin(Math.PI * clamp01((u - end) / .18));
  const size = (u: number) => k * (1 + (calm ? 0 : .09 * settle(u)))
    * (1 - ease.outCubic(clamp01((u - .74) / .23)));
  const p = {
    depth,
    trace: (u: number) => calm ? 1 : clamp01(u / end),
    weight: (u: number) => weight * ease.outCubic(clamp01(u / .09)) * bright(u),
    sweep: (u: number) => calm ? 1 : -1 + 2 * clamp01((u - end) / .43),
  };
  fx.shape(luminousTick, {
    name: 'aura', dur, size, color: 'good', color2: 'primary', glow: .9,
    p: { ...p, bloom, strength: u => (.55 + .35 * settle(u)) * bright(u) * clamp01(u / .1) },
  });
  fx.shape(luminousTick, {
    name: 'check', dur, size, color: 'good',
    color2: fx.recoloured('check') ? 'secondary' : 'primary',
    color3: fx.recoloured('check') ? 'accent' : 'core', glow: .1, p,
  });
  fx.shape(tickRays, {
    name: 'rays', at: drawTime, dur: .42, pos: [.58 * k, .47 * k],
    size: k * (calm ? .38 : .49), rot: .19 * Math.sin(fx.rand.angle()),
    color: fx.recoloured('rays') ? 'accent' : 'good', color2: 'primary', glow: .65,
    p: {
      count: Math.round(count),
      growth: u => calm ? .21 : .5 * ease.outCubic(u),
      strength: u => Math.sin(Math.PI * Math.sqrt(u)),
    },
  });
  fx.signal('checked', drawTime);
  fx.sound('pop', { pitch: 1.3, volume: .22 });
  fx.sound('sparkle', { at: drawTime, pitch: 1.4, volume: .33 });
}

export default defineEffect({
  id: 'ui.glowing-checkmark',
  title: 'Glowing checkmark',
  category: 'ui',
  use: 'Play over a completed task or an accepted choice to confirm it with a luminous tick.',
  find: {
    en: ['mint teal glowing checkmark', 'success tick', 'confirmation check mark', 'task completed'],
    zh: ['薄荷绿发光对勾', '确认打勾', '任务完成', '成功标记'],
  },
  events: ['ui.confirm', 'ui.ready'],
  timing: 'once',
  duration: 1.25,
  extent: 1.6,
  extentMax: 2.12,
  kind: 'hud',
  objects: [],
  params: {
    radius: { default: 1.55, min: 1, max: 2, about: 'Scales the pen and the fan of rays together.' },
    weight: { default: .11, min: .065, max: .15, about: 'Sets the radius of the rounded pen tip.' },
    depth: { default: .41, min: .26, max: .55, about: 'Moves the bend lower for a steeper check.' },
    count: { default: 5, min: 3, max: 8, about: 'How many rays spring from the final stroke.' },
    bloom: { default: .14, min: .06, max: .21, about: 'Sets the reach of light around the pen.' },
    drawTime: { default: .29, min: .15, max: .53, about: 'Seconds to finish both pen strokes.' },
    pulse: { default: .13, min: 0, max: .68, about: 'Depth of each blink, with 0 for steady light.' },
  },
  variants: {
    flashing: {
      about: 'Two bright pulses call attention to a newly completed item.',
      colors: ['#46ffd8', '#05969e', '#fff99f'], params: { pulse: .68, drawTime: .15, weight: .14 },
    },
    fine: {
      about: 'A fine steady blue tick fits compact checklists.',
      colors: '#33b9ff', scale: .8, params: { weight: .068, pulse: 0, bloom: .065 }, parts: { rays: { off: true } },
    },
    gilded: {
      about: 'A deep golden check with extra rays marks a special achievement.',
      colors: ['#ffe681', '#e78316', '#ffecba'], speed: .85, params: { depth: .52, count: 8, drawTime: .43 },
    },
  },
  build(fx) { stamp(fx, false); },
  reduced(fx) { stamp(fx, true); },
});
