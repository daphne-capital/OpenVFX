import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { doorProjection } from '../../shapes/door-projection.ts';

const duration = 2.4;
type Control = 'span' | 'depth' | 'rake' | 'swing' | 'travel' | 'glazing' | 'boards' | 'softness';
const smooth = (x: number) => ease.smooth(clamp01(x));

export default defineEffect({
  id: 'shadow.door-sweep',
  title: 'Sweeping door shadow on floor',
  category: 'shadow', kind: 'shadow', objects: ['threshold'],
  use: 'Place at the hinge of a doorway to sweep a four-pane door shadow across a shaft of floor light as the door opens.',
  find: {
    en: ['sweeping door shadow on floor', 'door swings open', 'moving doorway shadow', 'door knob silhouette', 'hallway light on floorboards'],
    zh: ['门影扫过地板', '开门时移动的影子', '门窗投影', '门把手剪影', '走廊透光'],
  },
  events: ['level.start'], timing: 'once', duration,
  extent: 1.92, extentMax: 2.37, center: [0.18, -1.39],
  params: {
    span: { default: 1.7, min: 1.25, max: 2.04, about: 'Width of the door from hinge to latch.' },
    depth: { default: 2.45, min: 1.85, max: 2.9, about: 'How far the top of the door projects down the floor.' },
    rake: { default: 0.46, min: 0.24, max: 0.55, about: 'Sideways drift per unit of projection.' },
    swing: { default: 1.32, min: 0.66, max: 1.54, about: 'Opening angle in radians at the end of the swing.' },
    travel: { default: 0.64, min: 0.38, max: 0.78, about: 'Fraction of the play spent opening the door.' },
    glazing: { default: 0.9, min: 0.48, max: 1.16, about: 'Size of the four lights in the upper door.' },
    boards: { default: 7, min: 4, max: 12, about: 'Number of floorboards crossed by the light.' },
    softness: { default: 0.045, min: 0.01, max: 0.12, about: 'Softening of the far edge of the shadow in diffuse light.' },
  },
  variants: {
    midnight: {
      about: 'A narrow bedroom door creeps open in a strip of cold moonlight.',
      speed: 0.63, colors: ['#97cfff', '#36488f', '#cedfff'], params: { span: 1.28, swing: 0.75, travel: 0.77, glazing: 0.56 },
    },
    sundown: {
      about: 'A low amber sun stretches an open cottage door across wide floorboards.',
      colors: ['#ffce73', '#a45040', '#fff1b9'], params: { boards: 4, depth: 2.89, rake: 0.54, glazing: 1.13 },
    },
    thrownOpen: {
      about: 'A broad door flies wide and settles over a short, sharply defined pool of light.',
      speed: 1.55, params: { span: 2, depth: 1.92, travel: 0.38, swing: 1.53, softness: 0.012 },
    },
  },
  build: doorPlay(false),
  reduced: doorPlay(true),
});

function doorPlay(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { span, depth, rake, swing, travel, glazing, boards, softness } = fx.p as Record<Control, number>;
    const offset = fx.rand.next();
    const tilt = fx.rand.range(0.012, 0.067);
    const reach = Math.max(1.92, span + 0.04, depth * rake * 1.13 + span * 0.09 + 0.24, (span+depth)*0.74-1.31);
    const k = Math.sqrt(fx.intensity);
    const angle = (u: number) => calm ? swing * (0.44 + 0.16 * smooth(u / 0.84)) + tilt
      : tilt + (swing - tilt) * smooth((u - 0.065) / travel);
    const size = (u: number) => reach * k * smooth(u / 0.12) * smooth((0.95-u) / 0.18);
    for (const [layer, name] of (['lightSpill', 'shadow', 'doorEdge', 'threshold'] as const).entries()) {
      fx.shape(doorProjection, {
        name, space: 'ground', dur: duration, size, pos: [0.18*k, -1.39*k], glow: 0,
        color: layer === 1 ? 'dark' : layer === 2 ? 'core' : 'primary',
        color2: 'secondary', color3: 'accent',
        p: { layer, span, depth, rake, angle, glazing, softness, boards, offset, reach },
      });
    }
    fx.sound('sweep', { at: 0.15, volume: 0.24, pitch: 0.62 });
  };
}
