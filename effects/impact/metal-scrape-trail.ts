import { defineEffect, fall, keys } from '../../core/index.ts';
import { burst } from '../../shapes/basic.ts';

// Travel fast over smooth metal, then bite into the surface just before stopping.
const travel = keys([0, 0], [0.46, 0.55], [0.78, 0.88], [1, 1]);

export default defineEffect({
  id: 'impact.metal-scrape-trail',
  title: 'Metal scrape trail with a grit puff',
  category: 'impact',
  use: 'Place at the stopping point of a blade or metal skid dragging along the ground toward +x.',
  find: {
    en: ['metal scrape trail grit puff', 'steel dragging sparks', 'blade gouging pavement', 'skid grinding dust', 'friction streak and filings'],
    zh: ['金属刮擦拖痕', '刀刃拖地火花', '钢铁摩擦扬尘', '滑行碎屑', '刮地火星'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.04,
  extent: 2.65,
  extentMax: 3.7,
  center: [-1.6, 0.46],
  kind: 'spray',
  objects: [],
  params: {
    length: { default: 3.15, min: 2, max: 4.05, about: 'Distance scored into the surface before the skid stops.' },
    width: { default: 0.15, min: 0.09, max: 0.24, about: 'Width of the central groove and spacing of the fine parallel scratches.' },
    scrapeTime: { default: 0.4, min: 0.26, max: 0.5, about: 'Seconds the contact takes to reach the end of the gouge.' },
    count: { default: 5, min: 2, max: 9, about: 'Sparks thrown back each time the edge catches.' },
    speed: { default: 6.4, min: 3.8, max: 8.4, about: 'Launch speed of the hot filings in units per second.' },
    spread: { default: 0.79, min: 0.24, max: 0.94, about: 'Angle of the spark fan above the scored line.' },
    puff: { default: 0.34, min: 0.18, max: 0.5, about: 'Radius of the dust lobes that roll back from the stop.' },
    grit: { default: 13, min: 5, max: 23, about: 'Number of angular chips ejected in the last puff.' },
  },
  variants: {
    bladeTip: {
      about: 'A quick, long blue cut for a blade tip skimming stone.',
      colors: ['#2796fa', '#4d51b8', '#71e7ff'], params: { length: 3.85, width: 0.16, scrapeTime: 0.31, puff: 0.34, grit: 9, count: 8, spread: 0.46 },
    },
    rustySkid: {
      about: 'A heavy rusty skid ploughs up a short broad groove and a mass of grit.',
      colors: ['#f29949', '#824437', '#ffcf78'], params: { length: 2.25, width: 0.23, count: 3, puff: 0.49, grit: 22, scrapeTime: 0.5 },
    },
    grinder: {
      about: 'A long hot grind sends a high fan of filings into the air.',
      colors: ['#ffae20', '#b84128', '#fff493'], params: { length: 3.9, count: 9, speed: 8, spread: 0.91, puff: 0.24 },
    },
  },
  build(fx) {
    const { length, width, scrapeTime, count, speed, spread, puff, grit } = fx.p as Record<
      'length' | 'width' | 'scrapeTime' | 'count' | 'speed' | 'spread' | 'puff' | 'grit', number>;
    const power = Math.sqrt(fx.intensity);
    const cut = width * power;
    const life = scrapeTime + 0.42;
    const head = (u: number) => travel(Math.min(1, u * life / scrapeTime));
    const tail = (u: number) => Math.max(0, (u * life - scrapeTime + 0.04) / 0.46) ** 1.7;
    const wear = keys([0, 0.8], [0.12, 1], [0.62, 1], [0.86, 0.6], [1, 0]);
    const tooth = (s: number) => 0.78 + 0.14 * Math.sin(37 * s) + 0.08 * Math.sin(83 * s);

    // The furrow cools from its starting end; the hot lip only follows the tool.
    fx.ribbon({
      name: 'groove', space: 'ground', dur: life, head, tail, segments: 44,
      path: s => [(s - 1) * length, 0], width: u => cut * 1.35 * wear(u),
      taper: tooth, color: ['secondary', 'secondary', 'accent'],
    });
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'groove', space: 'ground', dur: life, head, tail, segments: 40,
        path: s => [(s - 1) * length, side * cut * (0.89 + 0.12 * Math.sin(11 * s + side))],
        width: u => cut * 0.32 * wear(u), taper: s => tooth(s) * Math.abs(Math.sin(8 * s + side)),
        color: side > 0 ? 'accent' : 'primary',
      });
    }
    fx.ribbon({
      name: 'hotEdge', dur: scrapeTime + 0.12, segments: 20,
      path: (s, u) => {
        const t = u * (scrapeTime + 0.12) / scrapeTime;
        const x = travel(Math.min(1, t));
        return [(x - 1 - (1 - s) * Math.min(x, 0.36) * fall(0.7)(u)) * length, cut * 0.17];
      },
      width: u => cut * 0.84 * fall(0.74)(u), taper: s => s ** 0.65,
      color: ['accent', 'primary', 'core'], glow: 0.85,
    });
    fx.shape(burst, {
      name: 'hotEdge', dur: scrapeTime, pos: u => [(travel(u) - 1) * length, 0],
      size: u => (0.26 + cut) * (0.88 + 0.12 * Math.sin(29 * u)) * fall(0.9)(u),
      color: 'core', color2: 'primary', rot: -0.18, glow: 0.85,
      p: { spikes: 6, inner: 0.23, sharp: 2.2 },
    });

    // Each tooth catches at a different place. Early sparks have less room to fly.
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const s = travel(t);
      const x = (s - 1) * length;
      const kick = speed * (0.42 + 0.58 * s);
      fx.sprites({
        name: 'sparks', sprite: 'spark', at: t * scrapeTime, from: { shape: 'point', at: [x, 0.03] },
        count: count * fx.intensity * (i === 6 ? 1.6 : 1), emit: 0.022, life: [0.16, 0.31],
        dir: Math.PI - spread * (i % 2 ? 1.2 : 0.78), spread: spread * 0.7,
        speed: [kick * 0.69, kick * 1.2], gravity: 7, drag: 1.6,
        size: [0.05, 0.086], aspect: [2, 4.2], sizeOver: fall(0.36),
        color: ['core', 'accent', 'primary'], glow: 0.92,
      });
    }
    fx.sprites({
      name: 'dust', at: scrapeTime - 0.035, sprite: 'puff', count: 9 * fx.intensity, emit: 0.08,
      from: { shape: 'box', w: puff * 1.4, h: puff * 0.35, at: [-puff * 0.52, 0] }, life: [0.31, 0.48],
      dir: 2.64, spread: 1.18, speed: [1.2, 4.1], gravity: -0.65, drag: 2.45,
      size: [puff * 0.57, puff], spin: [-3, 3],
      sizeOver: keys([0, 0.24], [0.28, 1], [0.64, 1.16], [1, 0]),
      color: ['accent', 'primary', 'secondary'], alpha: fx.look.solid > 0 ? 0.73 : 0.94, alphaOver: fall(0.42), glow: 0.1,
    });
    fx.sprites({
      name: 'grit', at: scrapeTime, sprite: 'shard', count: grit * fx.intensity, emit: 0.045,
      life: [0.29, 0.46], dir: 1.86, spread: 1.86, speed: [4.3, 6.6], gravity: 20, drag: 1.15,
      size: [0.067, 0.11], aspect: [1, 1.65], spin: [-13, 13], sizeOver: fall(0.58),
      color: ['accent', 'primary', 'secondary'], glow: 0.12,
    });
    fx.feel({ shake: 0.08 });
    fx.sound('hit', { volume: 0.36, pitch: 1.4 });
    fx.sound('hit', { at: scrapeTime, volume: 0.46, pitch: 0.82 });
  },
  reduced(fx) {
    const { length, width, scrapeTime, puff, grit } = fx.p as Record<'length' | 'width' | 'scrapeTime' | 'puff' | 'grit', number>;
    const settle = keys([0, 0.4], [0.26, 1], [0.64, 1], [1, 0]);
    fx.ribbon({
      name: 'groove', space: 'ground', dur: scrapeTime + 0.38, path: s => [(s - 1) * length, 0],
      width: u => width * 1.6 * settle(u), taper: s => 0.55 + 0.45 * Math.sqrt(s),
      color: ['secondary', 'primary', 'accent'],
    });
    fx.ribbon({
      name: 'hotEdge', space: 'ground', dur: scrapeTime + 0.29,
      path: s => [(s - 1) * length, width * 1.14], width: u => width * 0.54 * settle(u),
      taper: s => Math.sin(Math.PI * s), color: ['primary', 'core', 'accent'], glow: 0.55,
    });
    fx.sprites({
      name: 'dust', sprite: 'puff', at: scrapeTime * 0.7, count: grit * fx.intensity, life: [0.32, 0.49],
      from: { shape: 'disc', r: puff }, dir: 2.2, spread: 0.8, speed: [0.4, 1.25], gravity: -0.45,
      size: [0.5 * puff, puff], sizeOver: keys([0, 0.25], [0.4, 1], [1, 0]), color: ['accent', 'secondary'],
    });
    fx.sound('hit', { volume: 0.36, pitch: 1.4 });
    fx.sound('hit', { at: scrapeTime, volume: 0.46, pitch: 0.82 });
  },
});
