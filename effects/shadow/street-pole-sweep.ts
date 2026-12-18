import { clamp01, defineEffect, ease, type Fx } from '../../core/index.ts';
import { streetPole } from '../../shapes/street-pole-sweep.ts';

type Controls = 'length' | 'swing' | 'travel' | 'height' | 'arm' | 'width' | 'slabs';

function projection(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { length, swing, travel, height, arm, width, slabs } = fx.p as Record<Controls, number>;
    const tilt = fx.rand.range(-0.065, 0.065);
    const offset = fx.rand.next();
    const radius = 2.65 * Math.sqrt(fx.intensity);
    const size = (u: number) => radius * ease.smooth(clamp01(u / 0.14)) * ease.smooth(clamp01((0.94 - u) / 0.14));
    const roadSize = (u: number) => size(u) * ease.smooth(clamp01((0.93 - u) / 0.09));
    const angle = (u: number) => tilt + swing * (calm ? -0.33 : 2 * ease.smooth(clamp01((u - 0.075) / travel)) - 1);
    for (const [layer, name] of (['street', 'shadow', 'lamp'] as const).entries()) {
      fx.shape(streetPole, {
        name, size: layer === 2 ? size : roadSize, space: layer === 2 ? undefined : 'ground', glow: 0,
        color: 'primary', color2: 'secondary', color3: 'accent',
        p: { layer, angle, offset, reach: length, height, arm, shaft: width, slabs: Math.round(slabs) },
      });
    }
    fx.sound('sweep', { at: fx.duration * 0.12, volume: 0.18, pitch: 0.72 });
  };
}

export default defineEffect({
  id: 'shadow.street-pole-sweep',
  title: 'Sweeping street pole shadow',
  category: 'shadow', kind: 'shadow', objects: ['lamp', 'street'],
  use: 'Place at the foot of a streetlamp to cast its long hooked shadow across a lane as a light passes.',
  find: {
    en: ['sweeping street pole shadow', 'streetlamp shadow moving across asphalt', 'passing headlights cast a lamppost shadow', 'street light shadow on road'],
    zh: ['街道路灯杆影子扫过', '路灯长影掠过路面', '车灯照过灯柱的投影', '街灯影子移动'],
  },
  events: ['level.start'], timing: 'once', duration: 2.6, extent: 2.65,
  params: {
    length: { default: 0.66, min: 0.39, max: 0.73, about: 'Length of the shadow down the road at midpass.' },
    swing: { default: 0.94, min: 0.34, max: 1.08, about: 'Angle in radians on each side of the centre line.' },
    travel: { default: 0.8, min: 0.42, max: 0.88, about: 'Fraction of the play spent sweeping across the street.' },
    height: { default: 0.81, min: 0.56, max: 0.89, about: 'Height of the lamp above its mounting plate.' },
    arm: { default: 0.26, min: 0.15, max: 0.36, about: 'Overhang of the curved arm and its cast silhouette.' },
    width: { default: 0.036, min: 0.023, max: 0.053, about: 'Half width of the shaft before it tapers.' },
    slabs: { default: 7, min: 4, max: 11, about: 'Number of paving slabs across the curb.' },
  },
  variants: {
    headlights: {
      about: 'Fast, low headlights throw a wide shadow across blue asphalt.',
      colors: ['#87bde7', '#383f78', '#ffe797'], speed: 1.55, params: { swing: 1.08, travel: 0.59, length: 0.73 },
    },
    noon: {
      about: 'A short shadow drifts under a squat lamp on a sunlit street.',
      colors: ['#efbe82', '#876087', '#ffe7ba'], params: { length: 0.4, height: 0.62, arm: 0.16, slabs: 5, swing: 0.54 },
    },
    promenade: {
      about: 'A tall long-armed lamp casts a slow shadow across fine seaside paving.',
      colors: ['#5dcdbb', '#2c5577', '#e3f69e'], speed: 0.68, params: { arm: 0.36, width: 0.027, height: 0.89, slabs: 11 },
    },
  },
  build: projection(false),
  reduced: projection(true),
});
