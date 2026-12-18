import { defineEffect, ease, fall, ramp } from '../../core/index.ts';

export default defineEffect({
  id: 'impact.metal-scale-flecks',
  title: 'Metal scale flecks',
  category: 'impact',
  use: 'Place at the blow on forged metal to knock thin plates of oxide and a scatter of cold filings off the surface.',
  find: {
    en: ['metal impact scale flecks', 'mill scale flaking off', 'hammer knocks oxide off steel', 'iron flake debris', 'metal spall', 'forge scale chips'],
    zh: ['金属撞击碎屑', '锤击氧化铁皮脱落', '锻造氧化皮飞溅', '铁屑崩落', '钢铁表面剥落'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 0.76,
  extent: 1.55,
  extentMax: 2.1,
  kind: 'spray',
  objects: [],
  params: {
    count: { default: 14, min: 7, max: 24, about: 'Number of broad scales peeled off by the blow.' },
    radius: { default: 0.145, min: 0.09, max: 0.2, about: 'Half size of the broken plates before they turn edge on.' },
    speed: { default: 3.7, min: 2.5, max: 5, about: 'Outward speed of the loose scale and its smaller chips.' },
    lift: { default: 3.2, min: 2.3, max: 4.2, about: 'Initial upward kick of the large flakes.' },
    tumble: { default: 10, min: 4, max: 17, about: 'Speed at which the torn faces turn over in flight.' },
    filings: { default: 23, min: 9, max: 40, about: 'Fine splinters released from the torn edges.' },
    scrape: { default: 0.45, min: 0.25, max: 0.7, about: 'Half length of the exposed scrape under the scales.' },
  },
  variants: {
    forgeBlow: { about: 'A heavy hammer lifts a thick shower of blue-black scale from hot iron.', colors: ['#8194ae', '#29374c', '#f19555', '#fff4dc'], params: { count: 23, radius: 0.18, lift: 4, filings: 36 }, speed: 0.86 },
    rustCrust: { about: 'A brittle rust crust crumbles into a dense ochre shower close to the strike.', colors: ['#d78346', '#883e22', '#edb761'], params: { radius: 0.145, count: 20, speed: 2.8, tumble: 16, filings: 40 } },
    cleanSteel: { about: 'A glancing hit shears a few bright plates from clean steel without fine filings.', colors: ['#b8d8ed', '#4c6884', '#ecfaff'], parts: { filings: { off: true } }, params: { count: 8, speed: 4.8, lift: 2.4, scrape: 0.68 }, speed: 1.2 },
  },
  build(fx) {
    const { count, radius, speed, lift, tumble, filings, scrape } = fx.p as Record<'count' | 'radius' | 'speed' | 'lift' | 'tumble' | 'filings' | 'scrape', number>;
    const power = fx.intensity;
    const weight = Math.sqrt(power);

    fx.mesh({
      name: 'scales', geometry: 'shards', count: Math.round(count * power), dur: 0.64,
      size: u => radius * weight * (1 - u ** 4), variation: 0.48,
      speed, lift, gravity: 10, drag: 2.85, spin: tumble,
      color: 'primary', color2: 'secondary', color3: 'core', rim: 0.52, emissive: 0,
      fallback: 'none',
    });
    // Short torn chips rotate independently of their direction of travel.
    const chipSize = radius * (1 - 0.26 * fx.look.solid);
    for (const side of [-1, 1]) {
      fx.sprites({
        name: 'chips', at: 0.018, emit: 0.085, count: count * 0.52 * power,
        from: { shape: 'disc', at: [side * scrape * 0.36, side * scrape * 0.06], r: scrape * 0.32 }, sprite: 'shard',
        dir: side === 1 ? 0.73 : Math.PI - 0.73, spread: 1.56,
        life: [0.38, 0.62], speed: [speed * 0.58, speed * 1.12], drag: 3, gravity: 8.4,
        size: [chipSize * 0.4, chipSize * 0.75], aspect: [1.28, 1.85], rot: [-3, 3], spin: side * tumble,
        color: ['core', 'accent', 'secondary', 'secondary'], glow: 0, sizeOver: fall(0.55),
      });
    }
    fx.sprites({
      name: 'filings', at: 0.04, emit: 0.07, count: filings * power, sprite: 'shard',
      from: { shape: 'disc', r: scrape * 0.28 }, dir: Math.PI / 2, spread: 3.65,
      life: [0.18, 0.41], speed: [speed * 0.75, speed * 1.65], gravity: 9.5, drag: 4.3,
      size: [radius * 0.23, radius * 0.42], aspect: [1, 1.6], rot: [-3, 3], spin: [-tumble, tumble],
      sizeOver: fall(0.32), color: ['accent', 'secondary', 'primary'], glow: 0,
    });
    // A fresh cut catches light between two ragged lips as the scales come free.
    for (const side of [-1, 1]) {
      fx.ribbon({
        name: 'scrape', dur: 0.23, color: ['secondary', 'primary', 'core'],
        path: s => [scrape * (2 * s - 1), scrape * (0.22 * (2 * s - 1) + side * 0.09 * Math.sin(s * Math.PI))],
        head: ramp(0.64, 1, ease.outExpo), tail: u => 0.48 * u * u,
        width: u => scrape * (side > 0 ? 0.22 : 0.13) * weight * (1 - u * u),
        taper: s => Math.sin(Math.PI * s),
      });
    }
    fx.feel({ shake: 0.1, hitstop: 24 });
    fx.sound('hit');
  },
});
