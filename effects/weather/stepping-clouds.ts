import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { steppingCloud } from '../../shapes/stepping-clouds.ts';

// Only the last fraction of each beat is in flight. The landing is held exactly,
// even on a host with smooth drawing rather than a stepped animation clock.
function stride(time: number, flight: number) {
  return ease.smooth(clamp01((time - Math.floor(time) - 1 + flight) / flight));
}

type Param = 'steps' | 'flight' | 'hop' | 'span' | 'width' | 'height' | 'lanes' | 'rim';

export default defineEffect({
  id: 'weather.stepping-clouds',
  title: 'Stepping clouds',
  category: 'weather',
  use: 'Place over an open sky for a stop-motion procession of clouds that hop forward and pause on each beat.',
  find: {
    en: ['clouds stepping across sky', 'stop motion clouds', 'clouds moving in jumps', 'marching cumulus', 'sky clouds advancing in steps'],
    zh: ['云朵在天空中一步步移动', '定格动画云朵', '跳跃的云彩', '云层间歇前进'],
  },
  events: ['level.start'],
  timing: 'loop', duration: 6, release: 0.8,
  extent: 4.25, extentMax: 5.2,
  kind: 'vapour', objects: [],
  params: {
    steps: { default: 8, min: 5, max: 12, about: 'Number of distinct beats in one crossing.' },
    flight: { default: 0.32, min: 0.18, max: 0.56, about: 'Fraction of a beat spent moving rather than waiting.' },
    hop: { default: 0.24, min: 0.06, max: 0.48, about: 'Height of the arc between two resting places.' },
    span: { default: 3.8, min: 3, max: 4.5, about: 'Distance from the centre to either end of a cloud lane.' },
    width: { default: 1.46, min: 1.05, max: 1.8, about: 'Half-width of the nearest cloud before it tapers at the edges.' },
    height: { default: 1, min: 0.65, max: 1.32, about: 'Vertical stretch of the cloud crowns.' },
    lanes: { default: 1.62, min: 1.24, max: 2.05, about: 'Vertical spacing between the three banks.' },
    rim: { default: 0.115, min: 0.045, max: 0.19, about: 'Depth of the sunlit scallops along each crest.' },
  },
  variants: {
    fairWeather: { about: 'Small pale clouds take slow, short steps high above the scene.', speed: 0.72, colors: ['#dbf1fa', '#789eca', '#fffcec'], params: { width: 1.12, steps: 11, lanes: 1.95, hop: 0.12 } },
    sunset: { about: 'Tall peach clouds bounce in long strides through the evening sky.', colors: ['#ffab80', '#895485', '#ffecbd'], params: { height: 1.28, hop: 0.42, rim: 0.18, steps: 6 } },
    squall: { about: 'A low bank of broad steel clouds rushes forward in short bursts.', colors: ['#7791b4', '#384360', '#c0d9ea'], speed: 1.3, params: { height: 0.72, width: 1.78, lanes: 1.28, flight: 0.22 } },
  },
  build(fx) {
    const { steps, flight, hop, span, width, height, lanes, rim } = fx.p as Record<Param, number>;
    const beats = Math.round(steps);
    const calm = fx.reduced;
    const close = { size: keys([0, 1], [0.18, 0.84], [0.68, 0]) };
    for (const [name, row, depth, count, offset, lag] of [
      ['highClouds', 1, 0.63, 3, 0.08, 0.15],
      ['middleClouds', 0, 0.85, 2, 0.31, 0.32],
      ['lowClouds', -1, 1, 2, 0.13, 0],
    ] as const) {
      for (let i = 0; i < count; i++) {
        const start = offset + i / count + 0.045 * (fx.rand.next() - 0.5);
        const base = row * lanes + (fx.rand.next() - 0.5) * 0.36;
        const radius = width * depth * (0.89 + 0.2 * fx.rand.next()) * Math.sqrt(fx.intensity);
        const clock = (u: number) => u * beats + lag;
        const progress = (u: number) => calm ? start : (start + (Math.floor(clock(u)) + stride(clock(u), flight)) / beats) % 1;
        const arc = (u: number) => calm ? 0 : Math.sin(Math.PI * stride(clock(u), flight));
        // Evaporate at both ends of the lane so a wrapped cloud never teleports in view.
        const size = (u: number) => radius * ease.out(clamp01((0.465 - Math.abs(progress(u) - 0.5)) / 0.13));
        const thickness = 0.84 + 0.26 * depth + 0.16 * (fx.rand.next() - 0.5);
        fx.shape(steppingCloud, {
          name, close, color: 'primary', color2: 'secondary', color3: 'accent',
          pos: u => [(2 * progress(u) - 1) * span, base + arc(u) * hop * depth],
          size: [u => size(u) * (1 + 0.08 * arc(u)), u => size(u) * height * thickness * 0.58 * (1 - 0.12 * arc(u))],
          p: { lean: (fx.rand.next() - 0.5) * 0.38, crest: 0.78 + fx.rand.next() * 0.41, fringe: rim },
        });
      }
    }
    fx.sound('wind', { loop: true, volume: 0.18, pitch: 0.85 });
  },
});
