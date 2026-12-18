import { defineEffect, keys } from '../../core/index.ts';

export default defineEffect({
  id: 'earth.gravel-wall-collapse',
  title: 'Gravel dust wall collapse',
  category: 'earth',
  use: 'Place at the foot of a crumbling bank as a dense curtain of gravel falls and rolls dust out along the ground.',
  find: {
    en: ['dense gravel dust wall collapsing', 'rockslide dust curtain', 'crumbling scree bank', 'falling rubble cloud', 'gravel cave in'],
    zh: ['碎石尘墙坍塌', '砂砾崩落', '山体滑坡扬尘', '碎石雨', '土壁垮塌'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 1.65,
  center: [0, 1.06],
  extent: 3.05,
  extentMax: 4.1,
  kind: 'vapour',
  objects: [],
  params: {
    width: { default: 3.65, min: 2.5, max: 4.7, about: 'Width of the failing bank at its base.' },
    height: { default: 2.55, min: 1.65, max: 3.15, about: 'Height of the ragged crest above the ground.' },
    count: { default: 5, min: 2, max: 8, about: 'Stones shed by each pocket of loose gravel.' },
    stoneSize: { default: 0.078, min: 0.05, max: 0.115, about: 'Half-width of the larger falling stones.' },
    fallForce: { default: 17, min: 13, max: 25, about: 'Downward acceleration of the collapsing bank.' },
    dustSize: { default: 0.44, min: 0.31, max: 0.58, about: 'Radius of the billows that fold down with the scree.' },
    runout: { default: 1.55, min: 0.75, max: 2.3, about: 'How fast the ground surge pushes dust to either side.' },
    stagger: { default: 0.16, min: 0.05, max: 0.26, about: 'Seconds between the central break and the last outer pockets giving way.' },
  },
  variants: {
    sandstone: {
      about: 'A broad ochre bank slumps into thick rolling dust in a dry canyon.',
      colors: ['#d69a58', '#8c5033', '#ffdc9d'], params: { width: 4.6, height: 1.75, dustSize: 0.56, runout: 2.15 },
    },
    quarry: {
      about: 'A tall slate face breaks sharply into a shower of coarse stones.',
      colors: ['#8895a2', '#404957', '#d5e4ee'], params: { width: 2.7, height: 3.1, count: 7, stoneSize: 0.11, fallForce: 24, dustSize: 0.33 },
    },
    ashSlide: {
      about: 'A slow wave of fine volcanic ash settles close to the foot of the slope.',
      colors: ['#9f8e99', '#51434f', '#e3cfc2'], speed: 0.8, params: { count: 2, stoneSize: 0.055, stagger: 0.25, runout: 0.8, fallForce: 13 },
    },
  },
  build(fx) {
    const { width, height, count, stoneSize, fallForce, dustSize, runout, stagger } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const flat = fx.look.solid > 0;
    const cloud = dustSize * k * (flat ? 0.72 : 1);
    const fall = fallForce * k;
    const crestTime = Math.sqrt(2 * height / fallForce);
    const tumble = keys([0, 0.45], [0.14, 1], [0.8, 1], [1, 0]);
    const roll = keys([0, 0.12], [0.26, 0.97], [0.45, 1.12], [0.72, 0.79], [1, 0]);

    // The middle gives way first. Each shelf starts at a different height, so
    // its stones reach the toe in a separate wave before the crest comes down.
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 13; i++) {
        const s = (i - 6) / 6;
        const ripple = Math.sin(4.3 * i + 2.7 * row);
        const x = (s * 0.5 + ripple * 0.018) * width * k;
        const y = (0.26 + 0.31 * row + 0.065 * ripple + 0.05 * Math.sin(i * 1.3)) * height * k;
        const at = stagger * (0.72 * Math.abs(s) + 0.14 * (1 + ripple)) + row * 0.022;
        const drop = Math.sqrt(2 * y / fall);
        fx.sprites({
          name: 'curtain', at, from: { shape: 'point', at: [x, y] }, sprite: 'puff', count: 2 * fx.intensity,
          life: [drop, drop + 0.045], speed: [0.05 * k, 0.4 * k], gravity: fall,
          size: [cloud * 0.78, cloud * 1.18], sizeOver: keys([0, 0.52], [0.26, 1], [0.76, 1.08], [1, 0.13]),
          rot: [-3, 3], alpha: flat ? 1 : 0.66, alphaOver: tumble, glow: 0,
          color: (i + row) % 3 === 0 ? 'primary' : 'secondary',
        });
      }
    }
    fx.sprites({
      name: 'impactBillow', sprite: 'puff', at: crestTime * 0.56,
      from: { shape: 'box', w: 0.55 * width * k, h: 0.16 * k, at: [0, 0.22 * k] },
      count: count * 3 * fx.intensity, emit: 0.18,
      life: [0.48, 0.83], dir: Math.PI / 2, spread: 1.35,
      speed: [0.75 * k, 2.25 * k], gravity: -2.8 * k, drag: 1.8,
      size: [cloud * 0.7, cloud * 1.58], sizeOver: roll,
      rot: [-3, 3], color: ['primary', 'secondary', 'accent'], alpha: flat ? 1 : 0.66, glow: 0,
    });
    for (let i = 0; i < 13; i++) {
      const s = (i - 6) / 6;
      const x = s * 0.5 * width * k;
      const dir = s < 0 ? Math.PI : 0;
      const at = stagger * Math.abs(s) * 0.8;
      const push = runout * k * (0.38 + 0.62 * Math.abs(s));
      fx.sprites({
        name: 'groundRoll', sprite: 'puff', at: at + crestTime * 0.4, from: { shape: 'point', at: [x, 0.14 * k] },
        count: 4 * fx.intensity, emit: crestTime * 0.54, life: [0.48, 0.72],
        dir, speed: [0.26 * push, push], spread: 0.42, drag: 1.8, gravity: -1.6 * k,
        size: [cloud * 0.77, cloud * 1.35], rot: [-3, 3], sizeOver: roll,
        color: ['secondary', 'primary', 'primary'], alpha: flat ? 1 : 0.72, glow: 0,
      });
      fx.sprites({
        name: 'powder', sprite: 'puff', at: at + crestTime * 0.74, from: { shape: 'point', at: [x, 0.09 * k] },
        count: 3 * fx.intensity, emit: 0.15, life: [0.34, 0.68],
        dir, speed: [0.6 * push, 1.4 * push], spread: 0.32, drag: 1.6, gravity: -1.15 * k,
        size: [0.37 * cloud, 0.83 * cloud], sizeOver: roll, rot: [-3, 3],
        color: ['accent', 'accent', 'primary'], alpha: flat ? 1 : 0.53, glow: 0,
      });
      for (let row = 0; row < 3; row++) {
        const ripple = Math.sin(4.3 * i + 2.7 * row);
        const y = (0.26 + 0.31 * row + 0.065 * ripple + 0.05 * Math.sin(i * 1.3)) * height * k;
        const drop = Math.sqrt(2 * y / fall);
        fx.sprites({
          name: 'gravel', sprite: 'shard', from: { shape: 'box', w: width * k / 13, h: height * k * 0.12, at: [x + ripple * 0.018 * width * k, y] },
          at: stagger * (0.72 * Math.abs(s) + 0.14 * (1 + ripple)) + row * 0.022,
          count: count * fx.intensity, emit: 0.075, life: [drop * 0.91, drop + 0.045],
          speed: [0.12 * k, 0.94 * k], gravity: fall, size: [stoneSize * k * 0.46, stoneSize * k * 1.32],
          aspect: [0.82, 1.46], sizeOver: tumble, rot: [-3, 3], spin: [-9, 9],
          color: (row + i) % 2 ? 'accent' : 'primary', glow: 0,
        });
      }
      fx.sprites({
        name: 'skitter', at: at + crestTime * 0.85, from: { shape: 'point', at: [x, 0.04 * k] }, sprite: 'shard',
        count: count * fx.intensity, emit: 0.13, life: [0.22, 0.41],
        dir: s < 0 ? 2.32 : 0.82, spread: 0.44, speed: [1.25 * k, (1.95 + runout * 0.65) * k],
        gravity: 12 * k, size: [stoneSize * k * 0.38, stoneSize * k], sizeOver: tumble,
        rot: [-3, 3], spin: [-12, 12], color: ['accent', 'primary', 'secondary'], glow: 0,
      });
    }
    fx.sound('hit', { at: crestTime * 0.45, pitch: 0.7 });
    fx.feel({ at: crestTime * 0.87, shake: 0.18 });
  },
});
