import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import { bakedParcel, brittleLeaf } from '../../shapes/burnt-leaf-wrap.ts';

type Control = 'radius' | 'breadth' | 'turn' | 'stagger' | 'flakes' | 'flakeSize' | 'scatter' | 'heat';

export default defineEffect({
  id: 'destruction.burnt-leaf-wrap', title: 'Burnt leaf wrapping flakes away', category: 'destruction',
  use: 'Play over a hot parcel when its scorched leaf wrapping curls open and crumbles into ash.',
  find: {
    en: ['burnt leaf wrapping flakes away', 'charred banana leaf peeling off', 'unwrap roasted parcel', 'brittle leaves curling into ash', 'burned husk flaking off'],
    zh: ['烧焦的叶子包皮剥落', '焦叶碎屑飘散', '烤焦的芭蕉叶卷起', '剥开粽叶', '叶片化灰'],
  },
  events: ['hit.light'], timing: 'once', duration: 1.8, extent: 2.25, extentMax: 3.15,
  kind: 'debris', objects: ['parcel'], elemental: true,
  params: {
    radius: { default: 1, min: 0.72, max: 1.24, about: 'Half length of each leaf before it curls.' },
    breadth: { default: 0.48, min: 0.34, max: 0.61, about: 'Half width of a leaf relative to its length.' },
    turn: { default: 1.38, min: 0.72, max: 1.96, about: 'Angle in radians through which the free ends peel back.' },
    stagger: { default: 0.42, min: 0.18, max: 0.61, about: 'Seconds between the first and last fold opening.' },
    flakes: { default: 44, min: 20, max: 84, about: 'Number of brittle chips released from the four edges.' },
    flakeSize: { default: 0.09, min: 0.055, max: 0.14, about: 'Half width of the largest ash chip.' },
    scatter: { default: 1, min: 0.45, max: 1.45, about: 'Speed multiplier for chips thrown from a peeling leaf.' },
    heat: { default: 0.87, min: 0.16, max: 1, about: 'Brightness of the smouldering edges and hot veins.' },
  },
  variants: {
    coalRoast: { about: 'Blackened folds snap open with a rush of orange cinders.', colors: ['#a6421d', '#26191e', '#ffb335'],
      params: { stagger: 0.21, heat: 1, scatter: 1.36, flakes: 76, turn: 1.84 }, speed: 1.22 },
    coldHusk: { about: 'A spent silvery husk sheds a few broad chips in slow succession.', colors: ['#999384', '#3e3938', '#e1d4b6'],
      params: { heat: 0.18, stagger: 0.6, flakes: 22, flakeSize: 0.135, turn: 0.86 }, speed: 0.78 },
    bananaLeaf: { about: 'Wide green folds unwrap to reveal a golden rice parcel.', colors: ['#849a39', '#2a3c23', '#ffca59'],
      params: { breadth: 0.6, turn: 1.93, scatter: 0.56, radius: 1.17, flakeSize: 0.068 }, parts: { parcel: { colors: '#f6b84a' } } },
  },
  build(fx) {
    const { radius, breadth, turn, stagger, flakes, flakeSize, scatter, heat } = fx.p as Record<Control, number>;
    const r = radius * Math.pow(fx.intensity, 0.22);
    const calm = fx.reduced ? 0.38 : 1;
    const lean = fx.rand.range(-0.13, 0.13);
    const reveal = 0.79 + stagger;
    const life = reveal + 0.34;
    fx.shape(bakedParcel, {
      name: 'parcel', dur: life, rot: lean, size: u => 0.94 * r * (1 - ease.smooth(clamp01((u * life - reveal) / 0.33))),
      color: fx.recoloured('parcel') ? 'primary' : 'gold', color2: 'secondary', color3: fx.recoloured('parcel') ? 'accent' : 'core',
      glow: 0, p: { toast: heat },
    });
    // The two long folds cross the end flaps. Peel the uppermost blade first.
    for (let i = 3; i >= 0; --i) {
      const side = i % 2 ? -1 : 1;
      const row = i < 2 ? -1 : 1;
      const hingeX = -side * 0.79 * r, hingeY = row * 0.4 * r;
      const x = hingeX * Math.cos(lean) - hingeY * Math.sin(lean);
      const y = hingeY * Math.cos(lean) + hingeX * Math.sin(lean);
      const angle = lean + (side < 0 ? Math.PI : 0) - row * side * fx.rand.range(0.34, 0.51);
      const snap = 0.105 + stagger * i / 3;
      const dur = snap + 0.68;
      const open = (s: number) => ease.smooth(clamp01((s - snap) / 0.46));
      const loss = (s: number) => 0.08 + 0.96 * clamp01((s - snap) / 0.66) ** 1.48;
      const rotation = (s: number) => angle + row * side * turn * calm * open(s);
      const reach = (s: number) => r * (1 - 0.28 * open(s));
      const bend = side * row * fx.rand.range(0.09, 0.19);
      const name = i < 2 ? 'outerLeaves' : 'innerLeaves';
      const tinted = fx.recoloured(name);
      fx.shape(brittleLeaf, {
        name, dur, rot: u => rotation(u * dur), size: u => reach(u * dur), glow: 0,
        pos: u => {
          const t = u * dur, a = rotation(t), len = reach(t) * 0.89;
          return [x + Math.cos(a) * len, y + Math.sin(a) * len];
        },
        color: tinted ? 'primary' : 'gold', color2: 'secondary', color3: tinted ? 'accent' : 'bad',
        p: { breadth, grain: fx.rand.range(0, 9), bend, tint: tinted ? 1 : 0,
          curl: u => side * row * 0.72 * calm * open(u * dur),
          loss: u => loss(u * dur),
          heat: u => heat * (0.4 + 0.6 * Math.sin(Math.PI * clamp01((u * dur - snap + 0.13) / 0.78))) },
      });
      // Sample the retreating lip twice so the last fragments leave close to the hinge.
      for (const phase of [0.265, 0.46]) {
        const at = snap + phase, a = rotation(at), len = reach(at);
        const along = 0.91 * (1.45 - 2.98 * loss(at));
        const across = bend * (1 - along * along) + row * side * 0.14 * open(at) * (along + 1) ** 2;
        const px = x + len * ((0.89 + along) * Math.cos(a) - across * Math.sin(a));
        const py = y + len * ((0.89 + along) * Math.sin(a) + across * Math.cos(a));
        const v = scatter * calm;
        const chip = flakeSize * (fx.look.theme.pixel > 0 ? 0.92 : fx.look.solid > 0 ? 1.52 : 1.78);
        fx.sprites({
          name: 'flakes', sprite: phase < 0.4 ? 'petal' : 'shard', at, emit: 0.07, count: flakes * fx.intensity / 8,
          from: { shape: 'disc', r: breadth * len * 0.48, at: [px, py] },
          dir: a + side * row * 1.32, spread: 1.86, speed: [0.54 * v, 2.35 * v], gravity: 3.15 * calm, drag: 2.1,
          spin: [-8 * calm, 8 * calm], life: [0.31, 0.52], size: [0.5 * chip, chip], aspect: [1.15, 1.72],
          sizeOver: keys([0, 0.5], [0.15, 1], [0.59, 0.78], [1, 0]),
          color: fx.recoloured('flakes') ? ['accent', 'primary', 'secondary'] : ['core', 'gold', 'bad', 'secondary'],
          glow: 0.16 * heat,
        });
      }
      fx.sound('hit', { at: snap + 0.15, pitch: 1.8 - 0.19 * i, volume: 0.11 });
    }
  },
});
