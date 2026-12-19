import { defineEffect, keys } from '../../core/index.ts';
import { chocolateChute, floodPool, outcrop } from '../../shapes/chocolate-flood.ts';

export default defineEffect({
  id: 'liquid.chocolate-flood',
  title: 'Chocolate flood over rocks',
  category: 'liquid',
  use: 'Centre on a rocky slope when a rush of molten chocolate pours over its ledges and spreads at the foot.',
  find: {
    en: ['chocolate flood rushes down rocks', 'chocolate waterfall', 'molten fudge cascading over boulders', 'thick syrup torrent', 'cocoa river spilling down stone steps'],
    zh: ['巧克力洪流冲下岩石', '巧克力瀑布', '浓稠糖浆倾泻而下', '热巧克力流过石阶'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 2.6,
  extent: 2.65, extentMax: 3.6,
  kind: 'liquid', objects: ['rocks'],
  params: {
    radius: { default: 2.55, min: 1.65, max: 3.4, about: 'Half-size of the slope and its cascade in world units.' },
    spread: { default: 1, min: 0.63, max: 1.18, about: 'Width of the flood relative to the terraces.' },
    speed: { default: 1, min: 0.65, max: 1.6, about: 'Speed of the advance and the waves rolling over the lips.' },
    folds: { default: 5, min: 3, max: 8, about: 'Number of glossy folds running along the sheet.' },
    shine: { default: 0.87, min: 0.25, max: 1.3, about: 'Strength of reflections on the chocolate and pool.' },
    rocks: { default: 1, min: 0.79, max: 1.11, about: 'Size of the individual boulders beside the flow.' },
    pool: { default: 0.89, min: 0.63, max: 0.99, about: 'Final radius of the puddle as a fraction of the slope size.' },
    count: { default: 24, min: 8, max: 49, about: 'Droplets thrown from both sides of the landing.' },
  },
  variants: {
    darkFudge: { about: 'A slow, heavy ribbon of dark fudge rolls between large stones.', colors: ['#60281b','#240e11','#e19762'], params: { folds: 3, spread: 0.74, speed: 0.7, rocks: 1.1, count: 10 }, parts: { rocks: { colors: ['#80716c','#332a36','#c3b29f'] } } },
    caramel: { about: 'A wide, bright caramel spill races over low shelves.', colors: ['#d67a25','#793410','#fff0a9'], params: { rocks: 0.82, spread: 1.16, speed: 1.55, folds: 7, pool: 0.98 } },
    whiteChocolate: { about: 'A creamy white chocolate fountain splashes into a compact pool.', colors: ['#ffe2a6','#ae7452','#fffbea'], params: { pool: 0.66, count: 46, shine: 1.25, spread: 0.81 }, parts: { rocks: { colors: ['#685b79','#352f4b','#968099'] } } },
  },
  build(fx) {
    const { radius, spread, speed, folds, shine, rocks, pool, count } = fx.p as Record<
      'radius' | 'spread' | 'speed' | 'folds' | 'shine' | 'rocks' | 'pool' | 'count', number>;
    const r = radius * Math.sqrt(fx.intensity);
    const seed = fx.rand.range(0, 6.28);
    const flip = fx.look.gravity < 0 ? -1 : 1;
    const pull = Math.sqrt(Math.min(1.6, Math.abs(fx.look.gravity)));
    const tilt = Math.tanh(fx.look.wind / 30) * 0.1;
    const calm = fx.reduced;
    const pace = speed * pull;
    const flow = (u: number) => u * pace * (calm ? 3 : 33);
    const scale = keys([0, 0.84], [0.065, 1], [0.79, 1], [0.88, 0.8], [0.96, 0]);
    const size = (u: number) => r * scale(u);
    const ledges = [
      [0.05, 0.45, 0.56, 0.4], [-0.38, 0.32, 0.26, 0.39], [0.42, 0.23, 0.3, 0.27],
      [-0.06, -0.07, 0.67, 0.36], [-0.56, -0.13, 0.31, 0.35], [0.54, -0.05, 0.31, 0.43],
      [0.03, -0.43, 0.73, 0.46], [0.63, -0.45, 0.32, 0.29], [-0.63, -0.49, 0.28, 0.32],
      [-0.37, 0.38, 0.18, 0.19], [0.34, 0.02, 0.24, 0.16], [-0.53, -0.34, 0.2, 0.17],
    ];
    const drawRock = (x: number, y: number, w: number, h: number) => {
      fx.shape(outcrop, {
        name: 'rocks', pos: u => [x*size(u), flip*y*size(u)],
        size: [u => w*rocks*size(u), u => h*rocks*size(u)],
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
        rot: flip * fx.rand.range(-0.29, 0.29),
        p: { flip, chip: fx.rand.range(0, 12), grain: fx.rand.range(0.7, 1.4), natural: fx.recoloured('rocks') ? 0 : 1 },
      });
    };
    for (const stone of ledges.slice(0, 9)) drawRock(...stone as [number, number, number, number]);
    const custom = fx.recoloured('cascade');
    const arrival = 0.24 / Math.max(0.5, pace);
    const front = (u: number) => Math.min(1.05, 0.09 + (calm ? 0.96 : 4.2*u) * (calm ? Math.min(1,pull) : pace));
    fx.shape(chocolateChute, {
      name: 'cascade', size, glow: 0, color: custom ? 'primary' : 'gold', color2: custom ? 'secondary' : 'bad', color3: custom ? 'accent' : 'core',
      p: { seed, flip, tilt, flow, front, drain: keys([0.65,0],[0.86,1.22]), spread, folds, shine, natural: custom ? 0 : 1 },
    });
    for (const stone of ledges.slice(9)) drawRock(...stone as [number, number, number, number]);
    const wet = fx.recoloured('pool');
    const flood = (u: number) => size(u) * Math.min(1, Math.max(0, (front(u)-0.83)*7.2)) * (calm ? 1 : Math.min(1,0.72+Math.max(0,u-arrival)*1.55));
    fx.shape(floodPool, {
      name: 'pool', pos: u => [tilt*size(u)*0.5, Math.max(-0.744, 0.86-1.56*front(u))*flip*size(u)],
      size: [u => flood(u)*pool, u => flood(u)*0.205],
      color: wet ? 'primary' : 'gold', color2: wet ? 'secondary' : 'bad', color3: wet ? 'accent' : 'core', glow: 0,
      p: { seed, flip, flow, shine, natural: wet ? 0 : 1 },
    });
    const impact = pace > 0 && !calm ? Math.min(1, pace*2) : 0;
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'splash', at: arrival*fx.duration, emit: 0.61, count: Math.ceil(count*fx.intensity*impact/2),
        from: { shape: 'disc', r: 0.05*r, at: [r*(side*0.43*spread+tilt), -0.68*r*flip] },
        dir: flip*(side === 1 ? 1.04 : 2.10), spread: 0.66, speed: [0.94*r*pull,1.56*r*pull], gravity: 5.8*r,
        life: [0.27,0.47], size: [0.015*r,0.032*r], sizeOver: keys([0,0.6],[0.22,1],[0.67,0.76],[1,0]),
        sprite: 'mote', velocityStretch: 0.14, color: fx.recoloured('splash') ? ['primary','accent','secondary'] : ['gold','gold','bad'], glow: 0,
      });
    }
    fx.sound('hit', { at: arrival*fx.duration, volume: 0.27, pitch: 0.74 });
    fx.sound('pop', { at: arrival*fx.duration+0.17, volume: 0.18, pitch: 0.84 });
  },
});
