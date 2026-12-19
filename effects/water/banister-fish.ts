import { clamp01, defineEffect, ease, keys, TAU } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { banisterFish } from '../../shapes/water-banister-fish.ts';

const duration = 3.8;
const smooth = (n: number) => ease.smooth(clamp01(n));

export default defineEffect({
  id: 'water.banister-fish', title: 'Fish swirl up a staircase railing', category: 'water',
  use: 'Place at the midpoint of a rising handrail to guide the player upstairs with a school of swimming fish.',
  find: {
    en: ['fish swirl up staircase railing', 'school of fish spiraling around a banister', 'fish swim up the stairs', 'koi winding up a handrail'],
    zh: ['鱼群绕楼梯扶手盘旋而上', '沿栏杆游动的鱼群', '锦鲤螺旋上楼', '绕着扶手游的鱼'],
  },
  events: ['footstep', 'dash'], timing: 'once', duration, extent: 3.15, extentMax: 3.95,
  kind: 'figure', objects: ['stairs', 'rail'], elemental: true,
  params: {
    count: { default: 7, min: 4, max: 10, about: 'Number of fish following one another upstairs.' },
    length: { default: 0.64, min: 0.4, max: 0.74, about: 'Half length of the leading fish.' },
    radius: { default: 0.59, min: 0.42, max: 0.82, about: 'Radius of the school around the handrail.' },
    turns: { default: 1.86, min: 1.2, max: 2.45, about: 'Turns each fish swims from end to end.' },
    travel: { default: 2.1, min: 1.65, max: 2.48, about: 'Seconds for a fish to reach the upper newel.' },
    run: { default: 4.65, min: 3.72, max: 5.55, about: 'Horizontal distance between the two end posts.' },
    rise: { default: 2.9, min: 2.15, max: 3.7, about: 'Height gained from the first step to the landing.' },
    bubbles: { default: 5, min: 2, max: 10, about: 'Air bubbles shed on each pass above the rail.' },
    fan: { default: 1, min: 0.68, max: 1.23, about: 'Spread of the two lobes of the tail fin.' },
  },
  variants: {
    goldfish: { about: 'A few large orange fish fan their broad tails in a slow procession.', colors: ['#ff8e30', '#81323c', '#ffe7a1'], params: { count: 4, length: 0.68, fan: 1.23, travel: 2.43, turns: 1.38 } },
    minnows: { about: 'Small silver fish dart through a tight helix with a frothy wake.', colors: ['#6ee7e4', '#245295', '#fcf8cd'], params: { count: 10, length: 0.4, turns: 2.34, travel: 1.73, bubbles: 9 }, speed: 1.18 },
    lanterns: { about: 'Violet and rose fish circle high above a steep night stair.', colors: ['#dc5cfb', '#55349c', '#ffb5ac'], params: { rise: 3.65, run: 3.9, radius: 0.81, turns: 1.51 }, parts: { stairs: { off: true } } },
  },
  build(fx) {
    const { count, length, radius, turns, travel, run, rise, bubbles, fan } = fx.p as Record<
      'count' | 'length' | 'radius' | 'turns' | 'travel' | 'run' | 'rise' | 'bubbles' | 'fan', number>;
    const calm = fx.reduced;
    const k = Math.sqrt(fx.intensity);
    const n = Math.min(13, Math.max(3, Math.round(count * k)));
    const angle = Math.atan2(rise, run);
    const distance = Math.hypot(run, rise);
    const phase = fx.rand.next() * TAU;
    const railDuration = 3.63;
    const railLife = (u: number) => smooth(u * 14) * smooth((1 - u) * 8);
    const steps = 7;
    const height = 1.02;
    const rail = (s: number, drop = 0): [number, number] => [run * (s - 0.5), rise * (s - 0.5) - drop];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const [x, y] = rail(t, height);
      fx.ribbon({ name: 'stairs', dur: railDuration, segments: 2, path: s => [x + (s - 0.5) * run * 1.08 / steps, y],
        width: u => 0.12 * railLife(u), taper: () => 1, color: 'secondary', glow: 0 });
      if (j !== steps) fx.ribbon({ name: 'stairs', dur: railDuration, segments: 2,
        path: s => [x + run / (2 * steps), y + s * rise / steps], width: u => 0.082 * railLife(u),
        taper: () => 1, color: 'secondary', glow: 0 });
      const end = j === 0 || j === steps;
      fx.ribbon({ name: 'rail', dur: railDuration, segments: 2, path: s => rail(t, height * (1 - s)),
        width: u => (end ? 0.15 : 0.063) * railLife(u), taper: s => end ? 1 : 0.85 + 0.27 * Math.cos(s * TAU),
        color: ['secondary', 'primary', 'secondary'], glow: 0 });
    }

    // Make room for individual tails when the whole school spends longer on the rail.
    const spacing = Math.min(1, Math.sqrt(7 / n) * (2.1 / travel) * Math.sqrt(distance / 5.48));
    const school = Array.from({ length: n }, (_, i) => {
      const order = i / (n - 1);
      const delay = 0.05 + order * (3.59 - travel);
      const size = Math.max(0.36, length * spacing) * (i === 0 ? 1.1 : 0.7 + 0.28 * fx.rand.next()) * Math.min(1.22, k);
      const beat = fx.rand.next() * TAU;
      const orbit = radius * (0.86 + 0.22 * fx.rand.next());
      const start = phase + 0.16 * fx.rand.next();
      const along = (u: number) => calm ? 0.83 - 0.76 * order + u * 0.12 : u - 0.018 * Math.sin(TAU * u);
      const a = (t: number) => TAU * turns * t + start;
      const point = (t: number): [number, number] => {
        const offset = orbit * Math.sin(a(t));
        return [run * (t - 0.5) - Math.sin(angle) * offset, rise * (t - 0.5) + Math.cos(angle) * offset];
      };
      const grow = (u: number) => smooth(u * 8) * smooth((1 - u) * 6.4);
      const at = calm ? 0 : delay;
      const dur = calm ? duration * 0.94 : travel;
      fx.ribbon({ name: 'wake', at, dur, segments: 18,
        path: (s, u) => point(Math.max(0, along(u) - (1 - s) * (calm ? 0.09 : 0.19))),
        width: u => 0.19 * size * grow(u), taper: s => Math.sin(s * Math.PI),
        color: ['secondary', 'primary', 'core'], glow: 0.26 });
      return (front: boolean) => {
        // Swap depth at the outside of the turn, where the fish is clear of the handrail.
        fx.shape(banisterFish, { name: 'fish', at, dur, pos: u => point(along(u)),
          size: u => {
            const z = Math.cos(a(along(u)));
            return (z >= 0) === front ? 1.24 * size * grow(u) * (0.91 + 0.15 * z) : 0;
          },
          rot: u => angle + Math.atan2(orbit * TAU * turns * Math.cos(a(along(u))), distance),
          color: i % 3 === 1 ? 'primary' : 'accent', color2: 'secondary', color3: i % 3 === 1 ? 'accent' : 'core',
          glow: 0, p: { fan, beat: u => Math.sin(beat + u * TAU * (calm ? 2 : 6)) * (calm ? 0.3 : 1) },
        });
      };
    });
    for (const draw of school) draw(false);
    fx.ribbon({ name: 'rail', dur: railDuration, segments: 2, path: s => rail(s), width: u => 0.17 * railLife(u),
      taper: () => 1, color: 'secondary', glow: 0 });
    fx.ribbon({ name: 'rail', dur: railDuration, segments: 2, path: s => rail(s, -0.047), width: u => 0.058 * railLife(u),
      taper: () => 1, color: ['primary', 'accent', 'primary'], glow: 0.09 });
    for (const s of [0, 1]) fx.shape(disc, { name: 'rail', dur: railDuration, pos: rail(s, -0.095),
      size: u => 0.19 * railLife(u), color: 'primary', color2: 'accent', glow: 0, p: { hole: -0.1, bloom: 0 } });
    for (const draw of school) draw(true);
    for (let j = 0; j < 4; j++) {
      const t = 0.12 + j * 0.25;
      fx.sprites({ name: 'bubbles', at: 0.12 + t * travel, emit: 0.65, count: bubbles * fx.intensity,
        from: { shape: 'disc', r: radius * 0.59, at: rail(t, -0.12) }, sprite: 'ring', life: [0.38, 0.7],
        gravity: calm ? -0.42 : -2.3, speed: [0.04, 0.38], drag: 1.3, size: [0.047, 0.106],
        sizeOver: keys([0, 0.15], [0.32, 1], [0.73, 0.75], [1, 0]), color: ['primary', 'core', 'accent'], glow: 0.28 });
    }
    fx.sound('whoosh', { at: 0.15, volume: 0.23, pitch: 1.18 });
    fx.sound('pop', { at: travel * 0.89, volume: 0.19, pitch: 1.38 });
  },
});
