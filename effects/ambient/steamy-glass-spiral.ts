import { defineEffect } from '../../core/index.ts';
import { fingerMist } from '../../shapes/finger-mist.ts';

const duration = 3.6;
function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'ambient.steamy-glass-spiral',
  title: 'Finger spiral in steamy glass',
  category: 'ambient',
  use: 'Play over a fogged window or mirror as a fingertip draws a spiral to reveal the view beneath.',
  find: {
    en: ['finger spiral in steamy glass', 'wipe a spiral in condensation', 'swirl drawn on a foggy window', 'fingertip doodle on misted mirror', 'wet glass spiral'],
    zh: ['手指在雾玻璃上画螺旋', '水汽玻璃', '雾窗涂鸦', '镜面水珠', '擦出漩涡'],
  },
  events: ['ui.confirm', 'checkpoint'],
  timing: 'once', duration, extent: 2, extentMax: 2.6,
  kind: 'sweep', objects: [],
  params: {
    radius: { default: 2, min: 1.3, max: 2.6, about: 'Half-size of the patch of condensation in scene units.' },
    turns: { default: 2.18, min: 1.35, max: 2.85, about: 'Number of turns from the centre out to the lifted fingertip.' },
    width: { default: 0.074, min: 0.046, max: 0.094, about: 'Half-width of the cleared track relative to the patch radius.' },
    drawTime: { default: 1.72, min: 0.9, max: 2.27, about: 'Seconds spent tracing the spiral before the finger lifts.' },
    beads: { default: 7.5, min: 5, max: 15, about: 'Number of droplet cells per radius of the fogged patch.' },
    beadSize: { default: 1, min: 0.68, max: 1.38, about: 'Size of individual beads relative to their spacing.' },
    angle: { default: 0.7, min: -2.5, max: 3, about: 'Direction of the first stroke in radians.' },
  },
  variants: {
    thumb: { about: 'A broad thumb clears one loose curl in a quick gesture.', params: { width: 0.094, turns: 1.4, drawTime: 1.1, angle: -1.6 } },
    fineCoil: { about: 'A fine, tightly wound spiral for a frosty mirror.', colors: ['#94deff', '#45719e', '#caf7fe', '#ffffff'], params: { width: 0.048, turns: 2.8, beads: 15, drawTime: 2.17 } },
    shower: { about: 'Large droplets glisten on a warm, freshly steamed shower door.', colors: ['#ffc6a2', '#976059', '#ffdcb4', '#fff6ea'], params: { beads: 6, beadSize: 1.36, angle: 2.4, turns: 1.85 } },
  },
  build(fx) {
    const { radius, turns, width, drawTime, beads, beadSize, angle } = fx.p as Record<
      'radius' | 'turns' | 'width' | 'drawTime' | 'beads' | 'beadSize' | 'angle', number>;
    const size = radius * Math.sqrt(fx.intensity);
    const grain = fx.rand.range(1, 35);
    const start = angle + fx.rand.range(-0.15, 0.15);
    // Approximate uniform travel along the length of the coil, easing off as the hand lifts.
    const head = (u: number) => {
      if (fx.reduced) return 1;
      const t = Math.min(1, Math.max(0, (u * duration - 0.24) / drawTime));
      return t * (1.7 - 0.7 * t);
    };
    const cover = (u: number) => smooth(u / 0.095) * (1 - smooth((u - 0.724) / 0.286));
    const pressure = (u: number) => smooth((u - 0.042) / 0.05) * (1 - 0.52 * smooth((u - 0.72) / 0.23));
    const alpha = (u: number) => smooth(u / 0.07) * (1 - smooth((u - 0.85) / 0.138));
    const shared = { head, turns, width, angle: start, grain, beads, sizeDrop: beadSize, cover, pressure };
    fx.shape(fingerMist, { name: 'mist', size, alpha, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent', p: { ...shared, layer: 0 } });
    fx.shape(fingerMist, { name: 'waterline', size, alpha, glow: 0, color: 'accent', color2: 'secondary', color3: 'core', p: { ...shared, layer: 1 } });
    fx.shape(fingerMist, { name: 'beads', size, alpha, glow: 0, color: 'primary', color2: 'secondary', color3: 'core', p: { ...shared, layer: 2 } });
    fx.sound('pop', { at: 0.23, volume: 0.11, pitch: 0.84 });
    fx.sound('pop', { at: 0.24 + drawTime, volume: 0.15, pitch: 1.35 });
  },
});
