import { defineEffect, type Fx } from '../../core/index.ts';
import { stoneCorbel, stonePinions, stoneWatcher } from '../../shapes/earth-gargoyle-wing-shift.ts';

type Controls = 'span' | 'rise' | 'ribs' | 'horns' | 'spreadTime' | 'grit' | 'ledge';

function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

function pose(calm: boolean) {
  return (fx: Fx<Controls>) => {
    const { span, rise, ribs, horns, spreadTime, grit, ledge } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const lead = fx.rand.next() < 0.5 ? -1 : 1;
    const delay = fx.rand.range(0.036, 0.079);
    const weather = fx.rand.range(0.1, 28);
    const reach = fx.rand.range(0.935, 1);
    const size = (u: number) => k * smooth(u / 0.125) * smooth((0.965 - u) / 0.15);
    const wing = (side: number) => (u: number) => {
      const t = u - (side === lead ? 0 : delay);
      const stretch = smooth((t - 0.145) / spreadTime);
      const settle = smooth((t - 0.49) / 0.21);
      const shrug = smooth((t - 0.68) / 0.065) - smooth((t - 0.745) / 0.09);
      const movement = reach * (stretch - 0.78 * settle + 0.15 * shrug);
      return calm ? 0.27 + 0.24 * movement : movement;
    };
    fx.shape(stonePinions, {
      name: 'wings', size: [u => span * size(u), u => 1.78 * size(u)],
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { left: wing(-1), right: wing(1), rise, vein: ribs, weather, mineral: fx.recoloured('wings') ? 0 : 0.63 },
    });
    fx.shape(stoneCorbel, {
      name: 'ledge', size: [u => ledge * size(u), u => 0.245 * size(u)], pos: u => [0, -1.05 * size(u)],
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { mineral: fx.recoloured('ledge') ? 0 : 0.78 },
    });
    fx.shape(stoneWatcher, {
      name: 'guardian', size: u => 1.13 * size(u),
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: { horns, weather, mineral: fx.recoloured('guardian') ? 0 : 0.71,
        watch: u => (calm ? 0.35 : 1) * (smooth((u - 0.12) / 0.19) - smooth((u - 0.59) / 0.2)) },
    });
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'chips', at: 0.44 + spreadTime * 0.5 + (side === lead ? 0 : delay * 2.4), emit: 0.31,
        count: Math.round(grit * fx.intensity), sprite: 'shard', life: [0.36, 0.61],
        from: { shape: 'disc', at: [side * 0.49 * span * k, 0.09 * k], r: 0.25 * k },
        dir: side === 1 ? 0.17 : Math.PI - 0.17, spread: 0.65, speed: [0.56, 1.49], gravity: 8.6, drag: 0.7,
        size: [0.052, 0.099], sizeOver: u => 1 - smooth((u - 0.4) / 0.58),
        color: ['accent', 'secondary', 'secondary'], glow: 0,
      });
    }
    fx.sound('hit', { at: 0.41, pitch: 0.53, volume: 0.42 });
    fx.sound('hit', { at: 1.63, pitch: 0.66, volume: 0.28 });
  };
}

export default defineEffect({
  id: 'earth.gargoyle-wing-shift', title: 'Stone gargoyle shifting wings', category: 'earth',
  use: 'Place at the shoulders of a rooftop guardian as its stone wings stretch, shake loose chips and fold back.',
  find: {
    en: ['stone gargoyles shifting wings', 'gargoyle stirs on a ledge', 'winged statue awakening', 'carved bat wings unfurl'],
    zh: ['石像鬼舒展双翼', '石像鬼翅膀微动', '屋顶石兽苏醒', '石雕蝠翼展开'],
  },
  events: ['enemy.alert', 'spawn.enemy'], kind: 'figure', objects: ['guardian', 'ledge'],
  timing: 'once', duration: 2.4, extent: 2.18, extentMax: 2.65,
  params: {
    span: { default: 2.19, min: 1.75, max: 2.65, about: 'Reach of the extended wings on either side.' },
    rise: { default: 1, min: 0.53, max: 1.32, about: 'How far the wingtips lift when the joints unlock.' },
    ribs: { default: 1, min: 0.6, max: 1.8, about: 'Thickness of the carved finger bones.' },
    horns: { default: 0.91, min: 0.55, max: 1.13, about: 'Height of the horns sweeping back from the brow.' },
    spreadTime: { default: 0.24, min: 0.14, max: 0.34, about: 'Fraction of the play spent unfolding each wing.' },
    grit: { default: 7, min: 2, max: 17, about: 'Number of stone chips shaken from each hinge.' },
    ledge: { default: 1.1, min: 0.94, max: 1.53, about: 'Half-width of the stone shelf under the claws.' },
  },
  variants: {
    cathedral: { about: 'A wide limestone guardian slowly stretches over a cathedral gate.',
      colors: ['#b7afa0', '#49414b', '#e4cf9e'], params: { span: 2.6, spreadTime: 0.33, ledge: 1.48, ribs: 1.6 } },
    imp: { about: 'A small copper imp snaps its short wings open on a narrow perch.',
      scale: 0.72, speed: 1.32, colors: ['#cf784c', '#572f43', '#ffcd77'], params: { horns: 1.12, span: 1.8, spreadTime: 0.14 } },
    obsidian: { about: 'A dark glass sentinel lifts high violet wings without shedding stone.',
      colors: ['#615c86', '#251d42', '#bb8aff'], parts: { chips: { off: true } }, params: { rise: 1.32, ribs: 0.68 } },
  },
  build: pose(false), reduced: pose(true),
});
