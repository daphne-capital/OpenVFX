import { defineEffect } from '../../core/index.ts';

const clamp = (v: number) => Math.min(1, Math.max(0, v));
function smooth(v: number) {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'tech.needle-carving-curl',
  title: 'Needle carving a metal curl',
  category: 'tech',
  use: 'Place at the middle of an engraving pass to show a needle skimming a bright spiral shaving off a metal edge.',
  find: {
    en: ['needle carving spiral metal curl', 'engraving needle', 'spiral metal shaving', 'curling swarf', 'scribe cutting a groove', 'machining chips'],
    zh: ['刻针切削螺旋金属屑', '雕刻针', '金属卷屑', '车削铁屑', '刻划凹槽'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 1.65,
  extent: 1.9,
  extentMax: 2.35,
  kind: 'cord',
  objects: ['stock', 'needle'],
  params: {
    radius: { default: 0.8, min: 0.54, max: 0.98, about: 'Outer radius of the rolled shaving.' },
    turns: { default: 1.85, min: 1.25, max: 2.35, about: 'Number of coils wound into the shaving.' },
    thickness: { default: 0.17, min: 0.105, max: 0.215, about: 'Thickness of the cutting and the groove it leaves.' },
    travel: { default: 1.64, min: 1.1, max: 2, about: 'Distance the point cuts across the metal.' },
    reach: { default: 1.93, min: 1.35, max: 2.2, about: 'Length of the exposed engraving needle.' },
    cutTime: { default: 0.94, min: 0.72, max: 1.06, about: 'Seconds from the first bite to release of the shaving.' },
    chips: { default: 5, min: 2, max: 10, about: 'Number of loose flecks kicked out at each bite.' },
  },
  variants: {
    copper: { about: 'A broad copper shaving comes off in one loose turn.', colors: ['#ef8747', '#843331', '#ffc279', '#fff4cf'], params: { thickness: 0.21, turns: 1.28, radius: 0.94 } },
    watchmaker: { about: 'A fine silver needle raises a tight coil for delicate engraving.', colors: ['#99c6db', '#455376', '#d6e8f4', '#ffffff'], params: { radius: 0.57, reach: 1.5, travel: 1.18, chips: 2, thickness: 0.108, turns: 2.2 }, speed: 0.82 },
    roughCut: { about: 'A fast long gouge flings a shower of hot chips.', params: { travel: 2, cutTime: 0.72, chips: 10, reach: 2.15, thickness: 0.2 }, speed: 1.25, hue: 105 },
  },
  build(fx) {
    const { radius, turns, thickness, travel, reach, cutTime, chips } = fx.p as Record<
      'radius' | 'turns' | 'thickness' | 'travel' | 'reach' | 'cutTime' | 'chips', number>;
    const dur = 1.65;
    const y = -0.72;
    const start = 0.17;
    const finish = start + cutTime;
    const gauge = Math.sqrt(fx.intensity);
    const feed = (u: number) => clamp((dur * u - start) / cutTime);
    const pos = (u: number) => travel * (feed(u) - 0.5);
    const exit = (u: number) => smooth((dur * u - finish) / 0.34);
    const bed = (u: number) => smooth(u / 0.09) * (1 - smooth((u - 0.76) / 0.2));
    const alpha = (u: number) => 1 - smooth((u - 0.85) / 0.1);
    const span = 0.86 + travel / 2;

    // A sheared end on the stock and two narrow polished facets along its lip.
    for (const [level, width, color] of [[0.22, 0.44, 'secondary'], [0.29, 0.13, 'accent'], [0.1, 0.2, 'primary'], [0.035, 0.046, 'core']] as const) {
      fx.ribbon({ alpha, name: 'stock', dur, color, width: u => width * bed(u),
        taper: s => 0.74 + 0.26 * Math.min(1, s * 20, (1 - s) * 20),
        path: (s, u) => [((2 * s - 1) * span - level * 0.24) * bed(u), y - level * bed(u)] });
    }
    for (const [level, width, color] of [[0.42, 0.76, 'secondary'], [0.77, 0.2, 'accent']] as const) {
      fx.ribbon({ alpha, name: 'groove', dur, color, taper: s => Math.min(1, 0.25 + s * 5),
        width: u => width * thickness * smooth(feed(u) * 10) * bed(u),
        path: (s, u) => [travel * (s * feed(u) - 0.5) * bed(u), y - level * thickness * bed(u)] });
    }

    // The strip begins tangent to the cut. Its free end winds inward while the root follows the point.
    const angle = Math.PI * 2 * turns;
    const strip = thickness * gauge * Math.min(1, 2.1 * radius / turns);
    const roll = (u: number) => smooth(feed(u) * 3.4) * (1 - exit(u));
    function coil(s: number, u: number): [number, number] {
      const t = s * feed(u);
      const a = t * angle;
      const r = radius * (1 - t * 0.83);
      const neck = 1 - Math.exp(-a * 1.4);
      const x = -r * Math.sin(a) - radius * 0.67 * neck;
      const h = radius - r * Math.cos(a) + radius * 0.07 * neck;
      const release = exit(u);
      return [pos(u) + x * (1 - release) - release * (radius * 0.67 + 0.27),
        y + h * (1 - release) + release * (radius + 0.42)];
    }
    fx.ribbon({ alpha, name: 'shaving', dur, path: coil, segments: 88, width: u => strip * 1.24 * roll(u),
      color: 'secondary', taper: s => 1 - 0.48 * s ** 5 });
    fx.ribbon({ alpha, name: 'shaving', dur, path: coil, segments: 88, width: u => strip * 0.89 * roll(u),
      color: ['accent', 'primary', 'core', 'accent', 'secondary', 'primary', 'core', 'accent', 'primary', 'core', 'accent'],
      taper: s => 1 - 0.48 * s ** 5 });

    // A faceted point, followed by a pair of ferrule bands. The point lifts off before the curl clears.
    const tool = (u: number) => smooth(u / 0.075) * (1 - smooth((dur * u - finish) / 0.25));
    const lean = (u: number) => 0.39 + 0.09 * (1 - feed(u));
    function shaft(s: number, u: number, offset: number): [number, number] {
      const len = reach * s * tool(u);
      const lift = 0.26 * (1 - tool(u));
      const a = lean(u);
      return [pos(u) + len * Math.sin(a) + offset * tool(u), y + lift + len * Math.cos(a)];
    }
    const point = (s: number) => Math.min(1, 0.04 + s * 1.48);
    fx.ribbon({ alpha, name: 'needle', dur, path: (s, u) => shaft(s, u, 0), taper: point,
      width: u => 0.24 * tool(u), color: 'secondary' });
    fx.ribbon({ alpha, name: 'needle', dur, path: (s, u) => shaft(s, u, -0.034 * point(s)), taper: point,
      width: u => 0.145 * tool(u), color: ['core', 'primary', 'core', 'primary'] });
    for (const band of [0.73, 0.91]) {
      fx.ribbon({ alpha, name: 'needle', dur, path: (s, u) => shaft(band + 0.068 * s, u, 0),
        width: u => 0.32 * tool(u), color: ['secondary', 'accent', 'core', 'accent'] });
    }
    const bite = (u: number) => smooth(feed(u) * 12) * (1 - smooth((dur * u - finish) / 0.12));
    for (const a of [0.2, 1.77]) {
      fx.ribbon({ alpha, name: 'glint', dur, color: 'core', glow: 0.65,
        width: u => 0.093 * gauge * bite(u), taper: s => (1 - Math.abs(2 * s - 1)) ** 2,
        path: (s, u) => {
          const d = (s - 0.5) * (0.54 + 0.15 * Math.sin(feed(u) * Math.PI * 6)) * bite(u);
          return [pos(u) + d * Math.cos(a), y + d * Math.sin(a)];
        } });
    }
    for (const f of [0.02, 0.32, 0.64, 0.96]) {
      fx.sprites({ name: 'chips', at: start + f * cutTime, count: chips * fx.intensity,
        from: { shape: 'point', at: [(f - 0.5) * travel, y] }, sprite: 'shard',
        dir: 0.88, spread: 0.72, gravity: 15, speed: [1.7, 3.7], drag: 2.2, life: [0.15, 0.34],
        size: [0.046, 0.075], aspect: [1.3, 2.6], sizeOver: u => 1 - u * u,
        color: ['core', 'accent', 'primary'], glow: 0.32 });
    }
    fx.sound('hit', { at: start, volume: 0.36, pitch: 1.6 });
    fx.sound('hit', { at: finish, volume: 0.22, pitch: 1.9 });
  },
});
