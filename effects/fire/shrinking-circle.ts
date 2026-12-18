import { defineEffect } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { flameCollar } from '../../shapes/flame-collar.ts';

const duration = 1.6;

function burn(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, count, height, width, curl, flicker, tension } = fx.p as Record<'radius' | 'count' | 'height' | 'width' | 'curl' | 'flicker' | 'tension', number>;
  const strength = Math.sqrt(fx.intensity);
  const span = radius * strength / 0.56;
  const shrink = (u: number) => span * Math.max(0, 1 - Math.pow(u, tension)) * (1 - u * 0.18);
  const phase = (u: number) => u * flicker * (calm ? 0.18 : 1);
  const turn = (u: number) => (calm ? 0 : -0.46 * curl * u);
  const crown = {
    count: Math.round(count), height, width, curl: calm ? curl * 0.5 : curl, phase,
  };
  const coloured = fx.recoloured('flames');
  fx.shape(flameCollar, {
    name: 'flames', space: 'ground', dur: duration, size: shrink, rot: turn,
    color: coloured ? 'primary' : 'gold', color2: coloured ? 'secondary' : 'gold',
    color3: coloured ? 'accent' : 'core', glow: 0.32, p: crown,
  });
  fx.shape(ring, {
    name: 'rim', space: 'ground', dur: duration, size: shrink,
    color: fx.recoloured('rim', true) ? 'primary' : fx.recoloured() ? 'accent' : 'gold', color2: 'core', glow: 0.68,
    p: { radius: 0.56 - width * 0.5, width: width * 0.46 },
  });
  fx.shape(flameCollar, {
    name: 'embers', space: 'ground', dur: duration, size: shrink, rot: turn,
    color: fx.recoloured('embers') ? 'primary' : 'gold', color2: fx.recoloured('embers') ? 'secondary' : 'core', glow: 0.8,
    p: { ...crown, flecks: 1 },
  });
  fx.sound('whoosh');
}

export default defineEffect({
  id: 'fire.shrinking-circle',
  title: 'Shrinking yellow flame circle',
  category: 'fire',
  use: 'Place at the centre of a closing trap to show the safe patch of ground shrinking to a point.',
  find: {
    en: ['shrinking yellow flame circle', 'contracting ring of fire', 'flames closing in', 'burning safe zone', 'inward fire circle'],
    zh: ['收缩的黄色火圈', '向内收拢的火环', '烈焰缩圈', '火焰包围'],
  },
  events: ['spell.cast'],
  timing: 'once', duration, extent: 3.3, extentMax: 4.9,
  kind: 'rings', objects: [],
  params: {
    radius: { default: 2, min: 1.1, max: 2.8, about: 'Starting radius of the burning boundary in world units.' },
    count: { default: 19, min: 10, max: 30, about: 'Number of tongues around the circumference.' },
    height: { default: 0.2, min: 0.09, max: 0.25, about: 'Reach of the tips beyond the burning band.' },
    width: { default: 0.094, min: 0.058, max: 0.14, about: 'Thickness of the band and its hot inner rim.' },
    curl: { default: 0.73, min: 0.12, max: 1.1, about: 'Sideways sweep of each flame as it tapers.' },
    flicker: { default: 15, min: 6, max: 24, about: 'How quickly the tongues twist and release embers.' },
    tension: { default: 1.42, min: 0.8, max: 2.2, about: 'How long the ring stays wide before tightening.' },
  },
  variants: {
    wildfire: { about: 'Tall red flames twist into a fast closing trap.', colors: ['#ff9226', '#dd2310', '#fff370'], speed: 1.4, params: { count: 13, height: 0.25, curl: 1.08 } },
    frost: { about: 'A thin icy blue boundary closes slowly with sharp, still tips.', colors: ['#58d7ff', '#2664e6', '#cfffff'], speed: 0.72, params: { count: 29, curl: 0.14, flicker: 6, width: 0.063 } },
    cinders: { about: 'A tight purple ring burns down without shedding loose embers.', colors: ['#db6eff', '#842cbf', '#ffccfb'], parts: { embers: { off: true } }, params: { radius: 1.4, height: 0.11, width: 0.13, tension: 0.9 } },
  },
  build(fx) { burn(fx, false); },
  reduced(fx) { burn(fx, true); },
});
