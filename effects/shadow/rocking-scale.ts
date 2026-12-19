import { defineEffect, ease, TAU, type Fx } from '../../core/index.ts';
import { scaleProjection } from '../../shapes/rocking-scale.ts';

type Control = 'radius' | 'span' | 'drop' | 'pan' | 'rock' | 'sway' | 'softness' | 'slant';

function projection(still: boolean) {
  return function build(fx: Fx<Control>) {
    const { radius, span, drop, pan, rock, sway, softness, slant } = fx.p as Record<Control, number>;
    const phase = fx.rand.angle();
    const grain = fx.rand.range(1, 25);
    const cycle = (u: number) => phase + (still ? 0 : TAU * u);
    const angle = (u: number) => rock * Math.sin(cycle(u)) * (still ? 0.25 : 1);
    // The cords lag the beam; their ends move in an arc, not on a vertical track.
    const lag = (u: number) => still ? 0 : sway * Math.sin(2 * cycle(u) - 0.83);
    const size = radius * Math.sqrt(fx.intensity);
    const close = { size: (u: number) => 1 - ease.smooth(Math.min(1, u * 1.45)) };
    for (const [layer, name] of (['lamplight', 'penumbra', 'silhouette'] as const).entries()) {
      fx.shape(scaleProjection, {
        name, size, close, glow: 0, color: 'primary', color2: 'secondary', color3: 'accent',
        p: { layer, span, drop, pan, slant, angle, lag, softness, grain },
      });
    }
    fx.sound('sweep', { volume: 0.08, pitch: 0.65 });
  };
}

export default defineEffect({
  id: 'shadow.rocking-scale', title: 'Gently rocking scale shadow', category: 'shadow',
  use: 'Centre on a lit wall to cast the swaying shadow of a two-pan balance in a shop or courtroom.',
  find: {
    en: ['gentle rocking scale shadow', 'swaying scales of justice silhouette', 'balance scale shadow on wall', 'weighing pans tipping in lamplight'],
    zh: ['轻轻摇摆的天平影子', '天平在墙上的投影', '灯光下晃动的秤盘', '正义天平剪影'],
  },
  kind: 'shadow', objects: [], events: ['level.start'],
  timing: 'loop', duration: 4, release: 0.7, extent: 2.7, extentMax: 4,
  params: {
    radius: { default: 2.7, min: 1.6, max: 4, about: 'Half size of the wall projection in scene units.' },
    span: { default: 0.46, min: 0.38, max: 0.53, about: 'Distance from the pivot to each hook in projection radii.' },
    drop: { default: 0.43, min: 0.31, max: 0.51, about: 'Distance from the hook to the pan rim in projection radii.' },
    pan: { default: 0.187, min: 0.125, max: 0.22, about: 'Radius of each hanging bowl relative to the projection.' },
    rock: { default: 0.167, min: 0.05, max: 0.29, about: 'Peak beam tilt in radians on either side of level.' },
    sway: { default: 0.065, min: 0.01, max: 0.14, about: 'Swing of the hanging pans behind the beam in radians.' },
    softness: { default: 0.047, min: 0.018, max: 0.082, about: 'Width of the soft shadow beyond the silhouette.' },
    slant: { default: 0.095, min: -0.2, max: 0.24, about: 'Sideways projection per unit of height from an off-axis lamp.' },
  },
  variants: {
    apothecary: {
      about: 'A small, fine balance with short cords sways in a warm shop window.',
      colors: ['#e8a453', '#73364c', '#fff2b6'], params: { span: 0.39, pan: 0.13, drop: 0.33, radius: 2, rock: 0.11 }, speed: 1.25,
    },
    judgement: {
      about: 'Long arms and heavy pans tip slowly in a broad pool of cold blue light.',
      colors: ['#779bdd', '#312654', '#caebff'], params: { span: 0.52, pan: 0.218, drop: 0.49, rock: 0.275, slant: -0.16 }, speed: 0.69,
    },
    bareWall: {
      about: 'A soft oblique shadow without the lamp patch for a wall already lit by the scene.',
      parts: { lamplight: { off: true } }, params: { slant: 0.23, softness: 0.078, sway: 0.125 },
    },
  },
  build: projection(false), reduced: projection(true),
});
