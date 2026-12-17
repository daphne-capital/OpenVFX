import {
  defineEffect,
  ease,
  fade,
  fall,
  keys,
  ramp,
  type Role,
} from '../../core/index.ts';
import {
  gildedOakRung,
  giltFloorGlow,
  giltHexRing,
} from '../../shapes/debuff-gilding-creep-hex.ts';

const PERIOD = 2;
const OPEN = 0.34;
const RELEASE = 0.52;

const closeFlat = keys([0, 1], [0.74, 0]);
const closeFloor = keys([0, 1], [0.56, 0]);
const closePart = keys([0, 1], [0.26, 0]);

export default defineEffect({
  id: 'debuff.gilding-creep-hex',
  title: 'Gilding Creep Hex',
  category: 'debuff',
  kind: 'creep',
  objects: ['rung'],
  source: 'gilding-creep-hex/oak-rung-gilt-creep',
  use: 'Sustained gilding-curse hex where metallic gold wicks along the grain of a turned oak rung, pooling at wood knots and shedding gold leaf; place on the hexed target or prop.',
  find: {
    en: ['gilding', 'gold curse', 'midas hex', 'oak rung', 'wood grain', 'metallic creep', 'petrify gold', 'debuff'],
    zh: ['镀金诅咒', '点金术', '蔓延金纹', '木纹镀金', '金属石化', '诅咒减益'],
  },
  events: ['debuff.petrify', 'debuff.curse'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  extent: 2.05,
  extentMax: 3.35,
  params: {
    creepRate: {
      default: 2,
      min: 1,
      max: 5,
      about: 'Cycles of creeping gilt waves advancing through the oak wood grain per 2 s loop.',
    },
    sheenGain: {
      default: 1.0,
      min: 0.35,
      max: 1.85,
      about: 'Intensity and breadth of the sweeping metallic specular gleam across the gilt.',
    },
    rungLength: {
      default: 1.0,
      min: 0.62,
      max: 1.42,
      about: 'Length of the turned oak chair rung and floor reflection strip.',
    },
    rungWidth: {
      default: 1.0,
      min: 0.6,
      max: 1.45,
      about: 'Thickness of the oak spindle shaft and turned lathe collars.',
    },
    giltReach: {
      default: 0.72,
      min: 0.32,
      max: 0.96,
      about: 'Share of the oak rung coated in creeping metal before each fresh wicking pulse.',
    },
    hexRing: {
      default: 1.0,
      min: 0.55,
      max: 1.48,
      about: 'Radius of the cursed filigree halo rings pulsing around the wood knots.',
    },
    giltDust: {
      default: 16,
      min: 0,
      max: 36,
      about: 'Metallic gold-leaf flakes shedding off the stiffening rung per second; 0 for none.',
    },
    sheenSparks: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Bright metallic glint sparks lifting off the wicking grain edge per second; 0 for none.',
    },
  },
  variants: {
    midasOak: {
      about: 'Classic cursed workshop oak turning rich bullion gold with warm bronze shadows and gleaming knot rings.',
      colors: ['#ffd452', '#6e4526', '#fff4a8'],
      params: { sheenGain: 1.35, giltReach: 0.8, sheenSparks: 22 },
    },
    tarnishedBrass: {
      about: 'Slow antique verdigris-and-brass hex creeping reluctantly across thick aged timber.',
      colors: ['#d6b05c', '#3c4f44', '#a8f0c6'],
      params: { creepRate: 1, sheenGain: 0.65, rungWidth: 1.28, giltReach: 0.56, giltDust: 10 },
    },
    silverFoil: {
      about: 'Rapid alchemical mercury-silver gilding racing through slender pale ash with crisp icy glints.',
      colors: ['#d8eeff', '#4b5b78', '#8ce8ff'],
      params: { creepRate: 4, sheenGain: 1.65, rungWidth: 0.76, rungLength: 1.25, sheenSparks: 28 },
    },
    quietVarnish: {
      about: 'Subtle hushed gilding curse creeping along a compact oak spindle with no flaking dust or sparks.',
      scale: 0.84,
      params: { creepRate: 1, sheenGain: 0.55, giltReach: 0.52, giltDust: 0, sheenSparks: 0 },
    },
    mossWarmth: {
      about: 'A slow amber glow warms the grain of a moss-green oak rung.',
      colors: ['#bd6a2d', '#608332', '#ffbb58'],
      parts: { hexAura: { off: true }, floorGlow: { off: true } },
      params: {
        creepRate: 1,
        sheenGain: 0.4,
        rungLength: 1.18,
        rungWidth: 1.23,
        giltReach: 0.47,
        giltDust: 0,
        sheenSparks: 0,
      },
    },
    royalHoard: {
      about: 'Intense fast-creeping treasury curse blanketing a wide spindle with heavy flaking gold leaf and bright halos.',
      intensity: 1.2,
      params: {
        creepRate: 5,
        sheenGain: 1.8,
        rungLength: 1.32,
        giltReach: 0.92,
        hexRing: 1.35,
        giltDust: 32,
        sheenSparks: 26,
      },
    },
  },
  build(fx) {
    const cycles = Math.max(1, Math.round(fx.p.creepRate));
    const sheen = fx.p.sheenGain;
    const rungL = fx.p.rungLength;
    const rungW = fx.p.rungWidth;
    const reach = fx.p.giltReach;
    const hexR = fx.p.hexRing;
    const dustRate = fx.p.giltDust * fx.intensity;
    const sparkRate = fx.p.sheenSparks * fx.intensity;

    const own = (part: string) => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    const tilt = -0.05;
    const rungPos: [number, number] = [0, 0.14];
    const rungHalfW = 1.6 * rungL;
    const rungHalfH = 0.68 * rungW;
    const floorPos: [number, number] = [0, -0.78 * rungW];
    const floorHalfW = 1.46 * rungL;
    const floorHalfH = 0.4 * rungW;
    const haloHalf = 1.08 * hexR;

    const closeSpec = { size: closeFlat, alpha: fall(0.06, ease.in) };
    const closeGround = { size: closeFloor, alpha: fall(0.05, ease.in) };
    const closeStream = { size: closePart, alpha: closePart };

    // 1. Ground-plane reflected gilded sheen cast onto the surface below the oak rung.
    fx.shape(giltFloorGlow, {
      name: 'floorGlow',
      space: 'ground',
      loop: false,
      dur: OPEN,
      pos: floorPos,
      size: [floorHalfW, floorHalfH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 0.88,
      glow: 0.34,
      p: { cycles, reach, open: ramp(0.08, 1, ease.outCubic) },
    });
    fx.shape(giltFloorGlow, {
      name: 'floorGlow',
      space: 'ground',
      at: OPEN,
      dur: PERIOD,
      pos: floorPos,
      size: [floorHalfW, floorHalfH],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 0.88,
      glow: 0.34,
      close: closeGround,
      p: { cycles, reach, open: 1 },
    });

    // 2. Cursed alchemical gilt filigree halo framing the wood knots.
    fx.shape(giltHexRing, {
      name: 'hexAura',
      loop: false,
      dur: OPEN,
      pos: rungPos,
      size: [haloHalf, haloHalf],
      color: 'primary',
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.9,
      glow: 0.62,
      p: { cycles, sheen, open: ramp(0.08, 1, ease.outCubic) },
    });
    fx.shape(giltHexRing, {
      name: 'hexAura',
      at: OPEN,
      dur: PERIOD,
      pos: rungPos,
      size: [haloHalf, haloHalf],
      color: 'primary',
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.9,
      glow: 0.62,
      close: closeSpec,
      p: { cycles, sheen, open: 1 },
    });

    // 3. Turned oak chair rung with knots, flowing grain, and creeping metallic gold.
    fx.shape(gildedOakRung, {
      name: 'rung',
      loop: false,
      dur: OPEN,
      pos: rungPos,
      size: [
        (u) => rungHalfW * (0.72 + 0.28 * ease.outBack(u)),
        (u) => rungHalfH * (0.72 + 0.28 * ease.outBack(u)),
      ],
      rot: tilt,
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 1,
      glow: 0.44 * Math.min(1.4, 0.7 + 0.35 * sheen),
      p: {
        cycles,
        sheen,
        reach,
        open: ramp(0.12, 1, ease.outCubic),
      },
    });
    fx.shape(gildedOakRung, {
      name: 'rung',
      at: OPEN,
      dur: PERIOD,
      pos: rungPos,
      size: [rungHalfW, rungHalfH],
      rot: tilt,
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 1,
      glow: 0.44 * Math.min(1.4, 0.7 + 0.35 * sheen),
      close: closeSpec,
      p: { cycles, sheen, reach, open: 1 },
    });

    // 4. Metallic gold-leaf flakes shedding off the stiffening rung under real downward gravity.
    const spanX = 1.12 * rungL;
    if (dustRate > 0) {
      fx.sprites({
        name: 'giltDust',
        loop: false,
        dur: OPEN,
        sprite: 'shard',
        count: Math.max(3, Math.round(dustRate * 0.32)),
        emit: OPEN * 0.75,
        life: [0.35, 0.6],
        from: { shape: 'line', from: [-spanX, 0.08], to: [spanX * (2 * reach - 1), 0] },
        dir: -Math.PI * 0.5,
        spread: 1.1,
        speed: [0.22, 0.62],
        gravity: 6.2,
        drag: 1.35,
        size: [0.045, 0.088],
        sizeOver: fade(0.1, 0.35),
        rot: [0, Math.PI * 2],
        spin: [-5, 5],
        color: ['primary', 'accent', 'secondary'],
        alpha: 0.94,
        alphaOver: fade(0.1, 0.35),
        glow: 0.55,
        close: closeStream,
      });

      fx.sprites({
        name: 'giltDust',
        at: OPEN,
        dur: PERIOD,
        sprite: 'shard',
        rate: dustRate,
        life: [0.55, 1.0],
        from: { shape: 'line', from: [-spanX, 0.08], to: [spanX * (2 * reach - 1), 0] },
        dir: -Math.PI * 0.5,
        spread: 1.15,
        speed: [0.22, 0.65],
        gravity: 6.2,
        drag: 1.35,
        size: [0.045, 0.092],
        sizeOver: fade(0.1, 0.35),
        rot: [0, Math.PI * 2],
        spin: [-5, 5],
        color: ['primary', 'accent', 'secondary'],
        alpha: 0.94,
        alphaOver: fade(0.1, 0.35),
        glow: 0.55,
        close: closeStream,
      });

      fx.sprites({
        name: 'giltDust',
        when: 'stop',
        dur: RELEASE * 0.8,
        sprite: 'shard',
        count: Math.max(3, Math.round(dustRate * 0.28)),
        emit: 0.08,
        life: [0.22, 0.34],
        from: { shape: 'line', from: [-spanX * 0.8, 0.06], to: [spanX * 0.8, 0] },
        dir: -Math.PI * 0.5,
        spread: 1.2,
        speed: [0.35, 0.85],
        gravity: 7.4,
        drag: 1.3,
        size: [0.042, 0.08],
        sizeOver: fall(0.18),
        rot: [0, Math.PI * 2],
        spin: [-4, 4],
        color: ['primary', 'secondary'],
        alpha: 0.85,
        alphaOver: fall(0.18),
        glow: 0.4,
      });
    }

    // 5. Crisp metallic sheen glint sparks lifting off the wicking grain edge & knots.
    if (sparkRate > 0) {
      fx.sprites({
        name: 'sheenSparks',
        loop: false,
        dur: OPEN,
        sprite: 'spark',
        count: Math.max(3, Math.round(sparkRate * 0.3)),
        emit: OPEN * 0.75,
        life: [0.35, 0.65],
        from: { shape: 'line', from: [-spanX * 0.9, 0.14], to: [spanX * (2 * reach - 1), 0.04] },
        dir: Math.PI * 0.5,
        spread: 0.95,
        speed: [0.28, 0.72],
        gravity: -1.1,
        drag: 1.65,
        size: [0.028, 0.054],
        sizeOver: fade(0.12, 0.4),
        rot: 'velocity',
        aspect: [1.3, 2.0],
        color: [hot('sheenSparks'), 'accent', 'primary'],
        alpha: 0.86,
        alphaOver: fade(0.12, 0.4),
        glow: 0.88,
        close: closeStream,
      });

      fx.sprites({
        name: 'sheenSparks',
        at: OPEN,
        dur: PERIOD,
        sprite: 'spark',
        rate: sparkRate,
        life: [0.45, 1.0],
        from: { shape: 'line', from: [-spanX * 0.9, 0.14], to: [spanX * (2 * reach - 1), 0.04] },
        dir: Math.PI * 0.5,
        spread: 1.0,
        speed: [0.28, 0.76],
        gravity: -1.1,
        drag: 1.65,
        size: [0.028, 0.056],
        sizeOver: fade(0.12, 0.4),
        rot: 'velocity',
        aspect: [1.3, 2.0],
        color: [hot('sheenSparks'), 'accent', 'primary'],
        alpha: 0.86,
        alphaOver: fade(0.12, 0.4),
        glow: 0.88,
        close: closeStream,
      });
    }

    // 6. Pulsing warm metallic lamp-sheen glow synced to the creep cycles.
    fx.light({
      name: 'light',
      loop: false,
      dur: OPEN,
      pos: rungPos,
      radius: 1.45 * Math.max(rungL, hexR),
      color: 'accent',
      intensity: (u) => 0.34 * ease.outCubic(u) * sheen * fx.intensity,
    });
    fx.light({
      name: 'light',
      at: OPEN,
      dur: PERIOD,
      pos: rungPos,
      radius: 1.45 * Math.max(rungL, hexR),
      color: 'accent',
      intensity: (u) => (0.32 + 0.18 * Math.sin(u * Math.PI * 2 * cycles)) * Math.min(1.4, sheen) * fx.intensity,
      close: { alpha: fall(0.05) },
    });

    // Audio & subtle cursed stiffening feel.
    fx.sound('charge', { loop: false, volume: 0.34, pitch: 0.84 + 0.06 * cycles });
    fx.sound('sparkle', { at: OPEN, loop: true, volume: 0.26, pitch: 0.88 + 0.05 * cycles });
    fx.sound('pop', { when: 'stop', volume: 0.3, pitch: 0.72 });
    fx.feel({ shake: 0.08 * fx.intensity });
  },
  reduced(fx) {
    const cycles = Math.max(1, Math.round(fx.p.creepRate));
    const sheen = fx.p.sheenGain;
    const rungL = fx.p.rungLength;
    const rungW = fx.p.rungWidth;
    const reach = fx.p.giltReach;
    const hexR = fx.p.hexRing;

    const own = (part: string) => fx.recoloured(part, true);
    const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

    const rungPos: [number, number] = [0, 0.14];
    const rungHalfW = 1.6 * rungL;
    const rungHalfH = 0.68 * rungW;
    const floorPos: [number, number] = [0, -0.78 * rungW];
    const haloHalf = 1.08 * hexR;
    const spanX = 1.12 * rungL;

    const closeSpec = { size: closeFlat, alpha: fall(0.06, ease.in) };
    const closeGround = { size: closeFloor, alpha: fall(0.05, ease.in) };
    const closeStream = { size: closePart, alpha: closePart };

    fx.shape(giltFloorGlow, {
      name: 'floorGlow',
      space: 'ground',
      dur: PERIOD,
      pos: floorPos,
      size: [1.46 * rungL, 0.4 * rungW],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 0.85,
      glow: 0.26,
      close: closeGround,
      p: { cycles: 1, reach, open: 1 },
    });

    fx.shape(giltHexRing, {
      name: 'hexAura',
      dur: PERIOD,
      pos: rungPos,
      size: [haloHalf, haloHalf],
      color: 'primary',
      color2: 'accent',
      color3: 'secondary',
      alpha: 0.85,
      glow: 0.45,
      close: closeSpec,
      p: { cycles: 1, sheen, open: 1 },
    });

    fx.shape(gildedOakRung, {
      name: 'rung',
      dur: PERIOD,
      pos: rungPos,
      size: [rungHalfW, rungHalfH],
      rot: -0.05,
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      alpha: 1,
      glow: 0.34,
      close: closeSpec,
      p: { cycles: 1, sheen, reach, open: 1 },
    });

    if (fx.p.giltDust > 0) {
      fx.sprites({
        name: 'giltDust',
        dur: PERIOD,
        sprite: 'shard',
        rate: Math.max(2, fx.p.giltDust * 0.35 * fx.intensity),
        life: [0.6, 1.0],
        from: { shape: 'line', from: [-spanX, 0.08], to: [spanX * (2 * reach - 1), 0] },
        dir: -Math.PI * 0.5,
        spread: 0.85,
        speed: [0.18, 0.45],
        gravity: 5.2,
        drag: 1.5,
        size: [0.042, 0.078],
        sizeOver: fade(0.12, 0.38),
        color: ['primary', 'accent', 'secondary'],
        alpha: 0.88,
        alphaOver: fade(0.12, 0.38),
        glow: 0.4,
        close: closeStream,
      });
    }

    if (fx.p.sheenSparks > 0) {
      fx.sprites({
        name: 'sheenSparks',
        dur: PERIOD,
        sprite: 'spark',
        rate: Math.max(2, fx.p.sheenSparks * 0.35 * fx.intensity),
        life: [0.55, 1.0],
        from: { shape: 'line', from: [-spanX * 0.9, 0.14], to: [spanX * (2 * reach - 1), 0.04] },
        dir: Math.PI * 0.5,
        spread: 0.7,
        speed: [0.2, 0.48],
        gravity: -0.9,
        drag: 1.8,
        size: [0.028, 0.052],
        sizeOver: fade(0.14, 0.42),
        color: [hot('sheenSparks'), 'accent', 'primary'],
        alpha: 0.8,
        alphaOver: fade(0.14, 0.42),
        glow: 0.65,
        close: closeStream,
      });
    }

    fx.light({
      name: 'light',
      dur: PERIOD,
      pos: rungPos,
      radius: 1.35 * Math.max(rungL, hexR),
      color: 'accent',
      intensity: (u) => (0.28 + 0.1 * Math.sin(u * Math.PI * 2)) * fx.intensity,
      close: { alpha: fall(0.05) },
    });

    fx.sound('charge', { loop: false, volume: 0.24, pitch: 0.84 + 0.06 * cycles });
    fx.sound('sparkle', { loop: true, volume: 0.2, pitch: 0.88 + 0.05 * cycles });
    fx.sound('pop', { when: 'stop', volume: 0.24, pitch: 0.72 });
  },
});
