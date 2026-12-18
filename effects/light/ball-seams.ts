import { defineEffect, keys } from '../../core/index.ts';
import { ballSeams } from '../../shapes/ball-seams.ts';

function spinBall(fx: Parameters<Parameters<typeof defineEffect>[0]['build']>[0], calm: boolean) {
  const { radius, turns, tilt, width, length, bow, laps } = fx.p as Record<'radius' | 'turns' | 'tilt' | 'width' | 'length' | 'bow' | 'laps', number>;
  const envelope = keys([0, 0], [0.06, 0.68], [0.15, 1], [0.78, 1], [0.85, 0.84], [0.95, 0], [1, 0]);
  const scale = radius * Math.sqrt(fx.intensity) / 0.78;
  const size = (u: number) => scale * envelope(u);
  const spin = (u: number) => 0.43 + (calm ? 0.14 : turns * Math.PI * 2) * u * (1.36 - 0.36 * u);
  const phase = (u: number) => (calm ? 0.32 : laps * Math.PI) * u;
  const p = { spin, phase, tilt, width, length, bow };
  fx.shape(ballSeams, {
    name: 'rim', dur: 1.6, size, color: 'secondary', color2: 'accent', glow: 0.8, p: { ...p, layer: 0 },
  });
  fx.shape(ballSeams, {
    name: 'ball', dur: 1.6, size, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { ...p, layer: 1 },
  });
  fx.shape(ballSeams, {
    name: 'seams', dur: 1.6, size, color: 'accent', color2: 'secondary', glow: 0.12, p: { ...p, layer: 2 },
  });
  fx.shape(ballSeams, {
    name: 'tracers', dur: 1.6, size, color: 'primary', color2: 'core', color3: 'primary',
    glow: 0, p: { ...p, layer: 3 },
  });
  fx.sound('whoosh');
}

export default defineEffect({
  id: 'light.ball-seams',
  title: 'Spinning ball seam lights',
  category: 'light',
  use: 'Place at the centre of a charged shot to send light along the seams of a spinning ball.',
  find: {
    en: ['light traces spinning ball seams', 'glowing basketball channels', 'spin shot', 'luminous curved seams', 'charged sports ball'],
    zh: ['旋转球体光轨', '篮球接缝发光', '沿球缝流动的光', '蓄力投球'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.6,
  extent: 1.48,
  extentMax: 1.98,
  kind: 'glow',
  objects: ['ball'],
  elemental: true,
  params: {
    radius: { default: 1.12, min: 0.7, max: 1.5, about: 'Radius of the ball before stretching.' },
    turns: { default: 1.15, min: 0.35, max: 2.2, about: 'Full turns of the ball before it disappears.' },
    tilt: { default: -0.52, min: -1.4, max: 1.4, about: 'Inclination of the equator in radians.' },
    width: { default: 0.055, min: 0.032, max: 0.085, about: 'Thickness of the lit channels relative to the radius.' },
    length: { default: 0.44, min: 0.18, max: 0.78, about: 'Fraction of a half circuit lit behind each running point.' },
    bow: { default: 0.48, min: 0.31, max: 0.69, about: 'Distance of the curved side seams from the centre.' },
    laps: { default: 4.5, min: 1.5, max: 7, about: 'Half circuits travelled by the lights during the spin.' },
  },
  variants: {
    stretched: {
      about: 'Long golden seams glow on a stretched ball for a fast throw.',
      stretch: [1.48, 0.76], colors: ['#ff8335', '#812060', '#ffdf56', '#fffbd7'],
      params: { tilt: -0.18, length: 0.73, width: 0.068, turns: 1.7 },
    },
    slowRoll: {
      about: 'A slow icy roll with broad panel gaps for a frozen possession cue.',
      colors: ['#5cdcff', '#263191', '#8bffea'], params: { tilt: 0.84, turns: 0.42, laps: 1.8, bow: 0.65 },
      speed: 0.75,
    },
    liveWire: {
      about: 'Close red channels with short fast sparks for a charged trick shot.',
      colors: ['#e32d60', '#53208d', '#ff9540'], params: { turns: 2, laps: 6.7, length: 0.23, bow: 0.34, width: 0.078 },
      parts: { rim: { off: true } },
    },
  },
  build(fx) { spinBall(fx, false); },
  reduced(fx) { spinBall(fx, true); },
});
