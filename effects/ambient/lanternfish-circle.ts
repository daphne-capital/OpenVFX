import { defineEffect } from '../../core/index.ts';
type Build = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];
import { lanternfish, fishBloom, fishLights } from '../../shapes/lanternfish-circle.ts';

const period = 6;
const turn = 2 * Math.PI;

function school(fx: Build, calm: boolean) {
  const { count, radius, tilt, length, depth, flashes, bloom, wag } = fx.p as Record<'count' | 'radius' | 'tilt' | 'length' | 'depth' | 'flashes' | 'bloom' | 'wag', number>;
  const n = Math.max(3, Math.round(count * Math.sqrt(fx.intensity)));
  const start = fx.rand.range(0, 1) * turn;
  const close = { size: (u: number) => Math.max(0, 1 - u * 1.45) ** 2 };
  for (let i = 0; i < n; i++) {
    const lane = radius * (0.87 + 0.19 * fx.rand.range(0, 1));
    const phase = start + turn * (i + 0.25 * fx.rand.range(0, 1)) / n;
    const stride = fx.rand.range(0, 1) * turn;
    const scale = length * (0.84 + 0.24 * fx.rand.range(0, 1));
    const angle = (u: number) => phase + (calm ? 0.045 * Math.sin(turn * u) : turn * u);
    const light = (u: number) => {
      const wave = 0.5 + 0.5 * Math.cos(turn * (u * (calm ? 1 : Math.round(flashes)) - i / n) + 0.25 * stride);
      return calm ? 0.18 + 0.2 * wave : wave ** 6;
    };
    const beat = (u: number) => wag * (calm ? 0.2 : 1) * Math.sin(stride + turn * u * (calm ? 2 : 13));
    const path = {
      dur: period, close,
      pos: (u: number): [number, number] => [lane * Math.cos(angle(u)), lane * tilt * Math.sin(angle(u))],
      rot: (u: number) => Math.atan2(tilt * Math.cos(angle(u)), -Math.sin(angle(u))),
    };
    const size = (u: number) => scale * (1 - 0.13 * Math.sin(angle(u)));
    fx.shape(fishBloom, {
      ...path, name: 'bloom', size: (u) => size(u) * bloom,
      color: 'secondary', color2: 'primary', glow: 0.84, p: { light },
    });
    fx.shape(lanternfish, {
      ...path, name: 'fish', size, color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0.12, p: { light, beat, depth },
    });
    fx.shape(fishLights, {
      ...path, name: 'flashes', size, color: 'accent', color2: 'core', glow: 0.95,
      p: { light, beat, depth },
    });
  }
  fx.sound('chime' as Parameters<typeof fx.sound>[0], {});
}

export default defineEffect({
  id: 'ambient.lanternfish-circle',
  title: 'Circling bioluminescent fish',
  category: 'ambient',
  use: 'Place at the centre of an underwater shoal to send ripples of light around a ring of swimming lanternfish.',
  find: {
    en: ['circling bioluminescent fish flashes', 'glowing fish school', 'lanternfish swimming in a circle', 'underwater shoal pulses'],
    zh: ['环游的发光鱼群', '灯笼鱼闪光', '深海生物荧光', '绕圈游泳的鱼群'],
  },
  events: [],
  timing: 'loop', duration: period, release: 0.55,
  extent: 3.5, extentMax: 6.4,
  kind: 'glow', objects: ['fish'], elemental: true,
  params: {
    count: { default: 5, min: 3, max: 5, about: 'Number of fish in the school.' },
    radius: { default: 2.15, min: 1.75, max: 3.1, about: 'Radius of the swimming lanes.' },
    tilt: { default: 0.76, min: 0.5, max: 1, about: 'Height of the orbit relative to its width.' },
    length: { default: 0.84, min: 0.58, max: 1, about: 'Half length of each fish including its tail.' },
    depth: { default: 1, min: 0.7, max: 1.35, about: 'Depth of the body and spread of the fins.' },
    flashes: { default: 4, min: 2, max: 7, about: 'Light pulses per fish over a full circuit.' },
    bloom: { default: 1.7, min: 1.15, max: 2.15, about: 'Spread of light cast into the water.' },
    wag: { default: 0.14, min: 0.04, max: 0.26, about: 'Sideways bend of the swimming tails.' },
  },
  variants: {
    abyss: { about: 'A few large, slow blue lanternfish patrol the deep.', colors: ['#31dfef', '#233585', '#42ffc9'], speed: 0.7, params: { count: 3, length: 1, flashes: 2 } },
    reef: { about: 'A tight school of small coral fish flickers over the reef.', colors: ['#ff905a', '#b52868', '#ffe790'], params: { count: 5, radius: 1.75, length: 0.58, tilt: 0.94, flashes: 6 } },
    shallows: { about: 'A low, wide oval of slender fish swims just under the surface.', params: { tilt: 0.5, depth: 0.75, radius: 2.95, count: 4, wag: 0.23 }, speed: 1.3 },
  },
  build(fx) { school(fx, false); },
  reduced(fx) { school(fx, true); },
});
