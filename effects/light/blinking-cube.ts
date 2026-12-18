import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { lampCube, lampEdges, lampFlare } from '../../shapes/blinking-cube.ts';

type Control = 'radius' | 'pitch' | 'bevel' | 'blinks' | 'depth' | 'drain' | 'glintSize';

function illuminate(fx: Fx<Control>, calm: boolean) {
  const p = fx.p;
  const radius = p.radius * Math.sqrt(fx.intensity);
  const beats = Math.round(p.blinks);
  const first = fx.rand.next() < 0.5 ? -1 : 1;
  const tilt = fx.rand.range(-0.26, 0.26);
  const size = (u: number) => radius * ease.outCubic(clamp01(u / 0.095)) * ease.smooth(clamp01((0.955 - u) / 0.16));
  const charge = (u: number) => 1 - p.drain * ease.smooth(clamp01((u - 0.08) / 0.8));
  const phase = (u: number) => Math.min(beats - 0.5, (u - 0.095) * beats / 0.84);
  const pulse = (u: number) => ease.smooth(clamp01(1.2 - 2.8 * Math.abs(phase(u) - Math.round(phase(u)))));
  const power = (u: number) => charge(u) * (1 - p.depth * (calm ? 0.12 : 1) * (1 - pulse(u)));
  const surface = { pitch: p.pitch, bevel: p.bevel, power };
  fx.shape(lampCube, {
    name: 'cube', size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: surface,
  });
  fx.shape(lampEdges, {
    name: 'edgeLights', size, color: 'primary', color2: fx.recoloured('edgeLights', true) ? 'accent' : 'core',
    glow: 0.62, p: surface,
  });

  // Each reflection catches a different corner just after the light comes back on.
  const corners: Vec2[] = [[first * 0.76, 0.43], [0, 0.43 + p.pitch], [-first * 0.76, 0.43], [0, 0.43 - p.pitch]];
  for (const [i, [x, y]] of corners.slice(0, beats).entries()) {
    const peak = 0.105 + i * 0.84 / beats;
    const width = (calm ? 0.69 : 0.42) / beats;
    const shine = (u: number) => ease.smooth(clamp01(1 - Math.abs(u - peak) / width));
    fx.shape(lampFlare, {
      name: 'glints', color: 'accent', color2: fx.recoloured('glints', true) ? 'primary' : 'core',
      pos: u => [x * size(u), y * size(u)], rot: u => tilt + (calm ? 0 : (u - peak) * 2.7),
      size: u => size(u) * p.glintSize * shine(u) * (calm ? 0.52 : 1) * Math.sqrt(charge(u)), glow: 0.72,
    });
    fx.sound('sparkle', { at: peak * fx.duration, volume: 0.17 * charge(peak), pitch: 1.18 - i * 0.14 });
  }
}

export default defineEffect({
  id: 'light.blinking-cube',
  title: 'Blinking cube dimming out',
  category: 'light',
  kind: 'glow',
  objects: ['cube'],
  use: 'Place at the centre of a power cell or puzzle block to show it blinking as its charge runs out.',
  find: {
    en: ['dimming cube blinking', 'blinking cube', 'fading light block', 'power cube losing charge', 'flashing glass cube'],
    zh: ['逐渐变暗的闪烁方块', '发光立方体', '能量方块熄灭', '闪烁的玻璃方块'],
  },
  events: ['teleport.out'],
  timing: 'once', duration: 2.4, extent: 1.42, extentMax: 2.12,
  params: {
    radius: { default: 1.18, min: 0.74, max: 1.44, about: 'Half-size of the cube and its reflections.' },
    pitch: { default: 0.39, min: 0.26, max: 0.46, about: 'Depth of the diamond visible on the top face.' },
    bevel: { default: 0.075, min: 0.038, max: 0.15, about: 'Width of the polished rim around each face.' },
    blinks: { default: 3, min: 2, max: 4, about: 'Number of light pulses before the cube disappears.' },
    depth: { default: 0.87, min: 0.12, max: 1, about: 'Fraction of the light lost between blinks.' },
    drain: { default: 0.85, min: 0.08, max: 1, about: 'How much weaker the last blink is than the first.' },
    glintSize: { default: 0.32, min: 0.16, max: 0.54, about: 'Reach of the star reflections at the corners.' },
  },
  variants: {
    sunGlints: {
      about: 'Sunlight winks off successive corners of a bright amber glass cube.',
      colors: ['#ffc14d', '#ce581a', '#fff392', '#fffef1'],
      parts: { glints: { colors: { primary: '#fffde1', core: '#fffde1', accent: '#ff9c16' }, blend: 'normal' } },
      params: { depth: 0.14, drain: 0.1, glintSize: 0.54, blinks: 4, bevel: 0.045 },
    },
    lowBattery: {
      about: 'A small red warning block blinks twice before going completely dark.',
      colors: ['#ff4635', '#8c1831', '#ffac4d'], params: { blinks: 2, depth: 1, drain: 1, radius: 0.82, bevel: 0.14 },
    },
    frost: {
      about: 'A broad blue ice block slowly loses its cold light without sharp reflections.',
      colors: ['#86e8ff', '#346acf', '#ccfff8'], speed: 0.76, parts: { glints: { off: true } },
      params: { pitch: 0.27, depth: 0.52, radius: 1.32, bevel: 0.12 },
    },
  },
  build(fx) { illuminate(fx, false); },
  reduced(fx) { illuminate(fx, true); },
});
