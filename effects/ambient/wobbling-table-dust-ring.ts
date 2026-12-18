import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { rockingTable } from '../../shapes/rocking-table.ts';

type Controls = 'tilt' | 'beat' | 'radius' | 'depth' | 'thickness' | 'puffs' | 'grit' | 'lift';

function motion(calm: boolean) {
  return function build(fx: Fx<Controls>) {
    const { tilt, beat, radius, depth, thickness, puffs, grit, lift } = fx.p as Record<Controls, number>;
    const k = Math.sqrt(fx.intensity);
    const hand = fx.rand.sign();
    const phase = fx.rand.angle();
    const reach = (calm ? 0.78 : 1) * (radius - 0.73);
    const size = k * thickness * (1 + 0.52 * fx.look.edge - 0.17 * fx.look.solid) / Math.sqrt(fx.look.chunk);
    const duration = fx.duration;
    const scale = keys([0, 0.84], [0.08, 1], [0.66, 1], [0.73, 0.94], [0.82, 0.61], [0.89, 0], [1, 0]);
    const angle = (u: number) => {
      const t = Math.min(4, u * duration / beat);
      return hand * tilt * (calm ? 0.16 : 1) * Math.sin(Math.PI * t) * (1 - t / 4) ** 1.4;
    };

    // Split the projected footprint in two so the rear crescent passes behind the legs.
    for (const side of [1, -1]) {
      if (side < 0) {
        fx.shape(rockingTable, {
          name: 'table', dur: duration, color: 'primary', color2: 'secondary', color3: 'accent',
          size: u => k * scale(u), rot: angle, glow: 0,
          pos: u => {
            const a = angle(u);
            const pivot = 0.68 * Math.sign(a);
            return [k * scale(u) * (pivot * (Math.cos(a) - 1) - 0.59 * Math.sin(a)),
              k * scale(u) * (0.59 * Math.cos(a) + pivot * Math.sin(a))];
          },
          p: { knot: fx.rand.range(-0.48, 0.48) },
        });
      }
      for (let wave = 0; wave < 2; wave++) {
        const at = (wave + 1) * beat;
        const travel = reach * (wave ? 0.67 : 1);
        const life = wave ? 0.62 : 0.77;
        const weight = wave ? 0.66 : 1;
        for (let i = 0; i < 4; i++) {
          const start = i * Math.PI / 4 + fx.rand.range(0.003, 0.022);
          const span = Math.PI / 4 - fx.rand.range(0.012, 0.05);
          const ripples = fx.rand.range(5, 9);
          const strength = fx.rand.range(1.1, 1.46) * (1 + 0.34 * fx.look.edge);
          const swell = fade(0.12, 0.74);
          fx.ribbon({
            name: 'dustRing', at, dur: life, segments: 20,
            path: (s, u) => {
              const a = start + s * span;
              const roll = Math.sin(a * 13 + phase + side * u * 2.5);
              const r = k * (0.73 + travel * ease.outCubic(u) + thickness * 0.24 * roll);
              return [r * Math.cos(a), side * depth * r * Math.sin(a) + 0.05 * k];
            },
            width: u => k * weight * thickness * strength * swell(u),
            taper: s => Math.sin(Math.PI * s) ** 0.45 * (0.82 + 0.24 * Math.cos(s * ripples + phase)),
            color: wave ? ['secondary', 'primary', 'secondary'] : ['primary', 'accent', 'primary'],
            glow: 0.04,
          });
        }
      }
      const clusters = Math.round(puffs / 2);
      for (let i = 0; i < clusters; i++) {
        const a = Math.PI * (i + fx.rand.range(0.1, 0.9)) / clusters;
        const x = Math.cos(a);
        const y = side * depth * Math.sin(a);
        const r = k * fx.rand.range(0.76, 0.88);
        const speed = k * reach * Math.hypot(x, y) * 3.25;
        fx.sprites({
          name: 'powder', at: beat + fx.rand.range(0, 0.075), sprite: 'puff',
          from: { shape: 'point', at: [r * x, r * y + k * 0.06] },
          count: 2 * fx.intensity, emit: 0.06, life: [0.47, 0.81],
          dir: Math.atan2(y, x), spread: 0.16, speed: [speed * 0.77, speed * 1.13], drag: 3.2,
          gravity: -0.38 * k * lift, rot: [0, 6.28], spin: calm ? 0 : [-1.4, 1.4],
          size: [0.6 * size, 1.23 * size], sizeOver: keys([0, 0.18], [0.3, 1], [0.55, 0.84], [1, 0]),
          alphaOver: fade(0.1, 0.54), color: ['accent', 'primary', 'secondary'], glow: 0.03,
        });
      }
    }

    // Each returning foot flicks up less grit as the rocking loses energy.
    for (let step = 1; step <= 3; step++) {
      const side = step % 2 ? hand : -hand;
      const energy = 1.15 - 0.19 * step;
      const velocity = k * energy * lift * (calm ? 0.55 : 1);
      const grain = k * (1 + 0.8 * fx.look.edge);
      fx.sprites({
        name: 'grit', at: beat * step, sprite: 'mote', count: grit * energy * fx.intensity,
        from: { shape: 'point', at: [side * 0.68 * k, 0.035 * k] },
        emit: 0.045, life: [0.21, 0.37], dir: Math.PI / 2 - side * 0.55, spread: 1.15,
        speed: [1.45 * velocity, 2.65 * velocity], gravity: 6.4 * velocity, drag: 1.7,
        size: [0.038 * grain, 0.083 * grain], sizeOver: fade(0.05, 0.6),
        color: ['core', 'accent', 'secondary'], glow: 0.12,
      });
      fx.sound('hit', { at: beat * step, volume: 0.36 * energy, pitch: 0.78 + step * 0.12 });
    }
  };
}

export default defineEffect({
  id: 'ambient.wobbling-table-dust-ring',
  title: 'Wobbling table dust ring',
  category: 'ambient', kind: 'rings', objects: ['table'],
  use: 'Place at floor level between the legs of a bumped table to kick out rings of dust as it rocks back to rest.',
  find: {
    en: ['wobbling table dust ring', 'rocking table', 'shaky furniture', 'table legs rattling', 'dust kicked up by table feet'],
    zh: ['桌子摇晃扬起尘环', '桌腿震动', '摇晃的木桌', '家具晃动', '桌脚扬尘'],
  },
  events: ['hit.light', 'hit.heavy'], timing: 'once', duration: 1.42,
  extent: 2, extentMax: 2.55, center: [0, 0.38], elemental: true,
  params: {
    tilt: { default: 0.24, min: 0.09, max: 0.39, about: 'Initial rocking angle in radians before damping.' },
    beat: { default: 0.18, min: 0.13, max: 0.23, about: 'Seconds between successive foot strikes.' },
    radius: { default: 1.63, min: 1.18, max: 2.12, about: 'Outer reach of the leading dust ring.' },
    depth: { default: 0.32, min: 0.19, max: 0.45, about: 'Front to back depth of the footprint relative to its width.' },
    thickness: { default: 0.14, min: 0.08, max: 0.22, about: 'Breadth of the dust ridges and size of their loose powder.' },
    puffs: { default: 24, min: 12, max: 38, about: 'Number of powder clusters rolling along the leading edge.' },
    grit: { default: 16, min: 6, max: 32, about: 'Grains shaken loose on the first knock.' },
    lift: { default: 1, min: 0.55, max: 1.6, about: 'Height of the grit spray and buoyancy of the powder.' },
  },
  variants: {
    looseLeg: { about: 'A short, quick rattle with just a trace of dust on a clean floor.',
      params: { tilt: 0.13, beat: 0.13, radius: 1.23, puffs: 12, thickness: 0.09 }, speed: 1.2 },
    attic: { about: 'A heavy old table shakes broad rolls of ochre powder from a dusty floor.',
      colors: ['#d69858', '#704133', '#ffdc99', '#fff5da'], params: { tilt: 0.36, beat: 0.22, radius: 2.05, puffs: 36, thickness: 0.2, grit: 28 } },
    floorOnly: { about: 'Low, pale rings spread around furniture already drawn in the scene.',
      parts: { table: { off: true } }, colors: ['#c2c9ca', '#786d72', '#f1e0c2'], params: { depth: 0.23, lift: 0.6, radius: 1.89 } },
    floorboardLift: { about: 'A warm ring of dust rises from the floorboards and breaks into soft drifting puffs.',
      parts: { table: { off: true }, grit: { off: true }, powder: { size: 1.65 }, dustRing: { opacity: 0.55 } },
      colors: ['#bd936c', '#88664b', '#e6c69b', '#fff1d2'], gravity: 10,
      params: { beat: 0.14, radius: 1.52, depth: 0.26, lift: 1.6, puffs: 36, thickness: 0.17 }, speed: 0.82 },
  },
  build: motion(false), reduced: motion(true),
});
