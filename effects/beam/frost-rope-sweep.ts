import { defineEffect, keys } from '../../core/index.ts';
import { rimeFlakes, rimeHawser, rimeSearchlight } from '../../shapes/frost-rope-sweep.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function illuminate(fx: Builder, calm: boolean) {
  const p = fx.p;
  const turns = Math.round(p.turns!);
  const pitch = (0.69 - 0.15) / turns;
  const size = p.radius! * Math.sqrt(fx.intensity);
  const power = keys([0, 0], [0.13, 1], [0.69, 1], [0.82, 0]);
  const footprint = keys([0, 0], [0.09, size], [0.76, size], [0.84, size * 0.84], [0.94, 0]);
  const reveal = keys([0, 0.55], [0.1, 1], [0.74, 1], [0.94, 0.56]);
  const scan = (u: number) => {
    const t = Math.min(1, Math.max(0, (u - 0.08) / p.travel!));
    return (calm ? 0.21 : 0.67) * (2 * (t * 0.68 + 0.32 * t * t * (3 - 2 * t)) - 1) - 0.055;
  };
  const dur = 1.6;
  fx.shape(rimeHawser, {
    name: 'rope', dur, size: footprint, color: 'primary', color2: 'secondary', color3: 'accent',
    p: {
      turns, pitch, flatten: p.flatten!, twist: p.twist!, rime: p.rime!, scan, spread: p.spread!,
      gauge: u => pitch * p.thickness! * reveal(u),
    },
  });
  fx.shape(rimeSearchlight, {
    name: 'beam', dur, size: footprint, color: 'accent', color2: 'primary', color3: 'core', glow: 0.65,
    p: { scan, spread: p.spread!, power },
  });
  fx.shape(rimeFlakes, {
    name: 'crystals', dur, size: footprint, color: 'accent', color2: 'core', glow: 0.45,
    p: { scan, pitch, spread: p.spread!, flatten: p.flatten!, scale: u => reveal(u) * p.crystalSize! },
  });
  fx.sound('hit', { pitch: 1.6, volume: 0.35 });
}

export default defineEffect({
  id: 'beam.frost-rope-sweep',
  title: 'Beam sweeping a frosty rope coil',
  category: 'beam',
  use: 'Place at the centre of a coiled hawser when a searchlight picks out ice crystals in the twisted strands.',
  find: {
    en: ['beam sweeping frosty rope coil', 'searchlight over frozen rope', 'light scanning an icy coiled hawser', 'frosted cable glints'],
    zh: ['光束扫过结霜的绳圈', '探照灯照亮冰冻缆绳', '盘绳上的冰晶闪光'],
  },
  events: ['spell.cast'],
  timing: 'once', duration: 1.6, elemental: true,
  extent: 2.3, extentMax: 3,
  kind: 'sweep', objects: ['rope'],
  params: {
    radius: { default: 2.3, min: 1.65, max: 3, about: 'Half-width of the area lit by the beam.' },
    turns: { default: 3, min: 2, max: 4, about: 'Number of full turns wound into the coil.' },
    thickness: { default: 0.41, min: 0.32, max: 0.47, about: 'Thickness of the rope relative to the gap between turns.' },
    twist: { default: 6, min: 3, max: 9, about: 'Number of strand ridges along a unit of the coil.' },
    flatten: { default: 0.67, min: 0.48, max: 0.77, about: 'Tilt of the coil from a low ellipse to a rounder view.' },
    rime: { default: 0.85, min: 0.25, max: 1.3, about: 'Amount of granular frost coating the raised strands.' },
    spread: { default: 0.16, min: 0.08, max: 0.24, about: 'Width of the fan of light at the centre of the coil.' },
    travel: { default: 0.64, min: 0.43, max: 0.73, about: 'Fraction of the play spent crossing from left to right.' },
    crystalSize: { default: 1, min: 0.65, max: 1.45, about: 'Length of the arms of the ice crystals.' },
  },
  variants: {
    polar: { about: 'A wide blue light brings out heavy rime on a thick mooring line.', colors: ['#72dafa', '#205493', '#68ffe9', '#efffff'], params: { turns: 2, spread: 0.24, rime: 1.3, crystalSize: 1.4 } },
    inspection: { about: 'A narrow amber inspection light travels slowly across tightly wound cable.', colors: ['#e8ac65', '#804459', '#ff7b31', '#fff6c4'], params: { turns: 4, spread: 0.09, travel: 0.72, twist: 8 }, speed: 0.78 },
    skim: { about: 'A quick low pass picks out a small flat coil with sparse frost.', scale: 0.74, speed: 1.3, params: { flatten: 0.48, travel: 0.46, thickness: 0.35, rime: 0.32, crystalSize: 0.7 } },
  },
  build(fx) { illuminate(fx, false); },
  reduced(fx) { illuminate(fx, true); },
});
