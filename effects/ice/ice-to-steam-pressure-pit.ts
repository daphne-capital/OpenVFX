import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { rimeShelfPit, steamPlumeVent } from '../../shapes/ice-ice-to-steam-pressure-pit.ts';

type Params =
  | 'crackCount'
  | 'rimGlint'
  | 'pitRadius'
  | 'pressure'
  | 'plumeHeight'
  | 'crackSpeed'
  | 'chips'
  | 'steam';

/** Two seconds: exact whole frames in 15 fps (toon: 30) and 12 fps (pixel: 24) for a seamless sustained loop. */
const PERIOD = 2;
/** Clean steam-vent dissipation & pit seal release time after stop(). */
const RELEASE = 0.55;
/** Opening grow-in duration; held layers start here at exact matching state. */
const OPEN = 0.25;

/** Clean scale-down release curve over release (0 at stop, 1 at end). */
function closeScale(e: number): number {
  if (e < 0.14) return 1 + 0.06 * ease.out(e / 0.14);
  return 1.06 * (1 - ease.in(Math.min(1, (e - 0.14) / 0.68)));
}

/**
 * Shared builder for both normal and reduced-motion plays.
 * In `calm` (reduced-motion) mode: single gentle fissure-pulse cycle per period and calmer steam wobble,
 * preserving the widening rime shelf cracks, sunlit glints, rising steam plume, and pit acoustics.
 */
function make(fx: Fx<Params>, calm: boolean): void {
  const cracks = Math.round(fx.p.crackCount);
  const glint = fx.p.rimGlint;
  const pitR = fx.p.pitRadius;
  const pressure = fx.p.pressure;
  const plumeH = fx.p.plumeHeight;
  const cycles = calm ? 1 : Math.round(fx.p.crackSpeed);
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const hot: Role = 'core';

  const closeFlat = (e: number): number => {
    const s = closeScale(e);
    return s < 0.30 ? 0 : s;
  };
  const closeWire = (e: number): number => {
    const s = Math.max(0, 1 - ease.in(Math.min(1, e / 0.42)));
    return flat && s < 0.32 ? 0 : s;
  };
  const closeSize = flat ? closeFlat : closeScale;
  const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

  const pitY = -0.34;
  const pitW = pitR * 1.24 * (flat ? Math.sqrt(chunk) : 1);
  const pitH = pitR * 0.80 * (flat ? Math.sqrt(chunk) : 1);
  const phaseAt = (u: number): number => (u * cycles) % 1;

  // ---- 1. Frost-Rimmed Pressure Pit (`rimeShelf`): pale rime collar cracking sequentially above dark meltwater.
  fx.shape(rimeShelfPit, {
    name: 'rimeShelf',
    loop: false,
    dur: OPEN,
    pos: [0, pitY],
    size: [pitW, pitH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.38 + 0.22 * glint : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.96 * ease.out(u) : 0),
    p: {
      phase: 0,
      cracks,
      glint,
      pressure,
      scale: (u) => 0.42 + 0.58 * ease.outBack(u),
    },
  });

  fx.shape(rimeShelfPit, {
    name: 'rimeShelf',
    at: OPEN,
    pos: [0, pitY],
    size: [pitW, pitH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.40 + 0.24 * glint : 0,
    alpha: flat ? 1 : 0.96,
    p: {
      phase: phaseAt,
      cracks,
      glint,
      pressure,
      scale: 1,
    },
    close: { size: closeSize },
  });

  // ---- 2. Pressurized Rising Steam Plume (`pressureVent`): billowing steam column venting upward from the meltwater core.
  const plumeW = (pitR * 0.74 + 0.18 * pressure) * (flat ? Math.sqrt(chunk) : 1);
  const plumeSizeH = plumeH * 0.98 * (flat ? Math.sqrt(chunk) : 1);
  // Bottom throat at uv.y = -0.70 sits right inside pitY!
  const plumeY = pitY + plumeSizeH * 0.62;

  fx.shape(steamPlumeVent, {
    name: 'pressureVent',
    loop: false,
    dur: OPEN,
    pos: [0, plumeY],
    size: [plumeW, plumeSizeH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.48 + 0.24 * pressure : 0,
    alpha: flat ? (u) => (u < 1 ? 1 : 0) : (u) => (u < 1 ? 0.9 * ease.out(u) : 0),
    p: {
      phase: 0,
      pressure,
      glint,
      scale: (u) => 0.35 + 0.65 * ease.out(u),
    },
  });

  fx.shape(steamPlumeVent, {
    name: 'pressureVent',
    at: OPEN,
    pos: [0, plumeY],
    size: [plumeW, plumeSizeH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.52 + 0.24 * pressure : 0,
    alpha: flat ? 1 : 0.92,
    p: {
      phase: phaseAt,
      pressure,
      glint,
      scale: 1,
    },
    close: { size: closeWire },
  });

  // Culminating steam vent burst ring when the game stops the sustained pressure pit
  const ventScale = (pitR * 1.15) * (flat ? Math.sqrt(chunk) : 1);
  fx.shape(ring, {
    name: 'pressureVent',
    when: 'stop',
    dur: RELEASE * 0.7,
    pos: [0, pitY + 0.08],
    size: [
      (u) => ventScale * (0.45 + 0.85 * ease.out(u)),
      (u) => ventScale * 0.56 * (0.45 + 0.85 * ease.out(u)),
    ],
    color: 'accent',
    color2: hot,
    glow: soft ? 0.88 : 0,
    alpha: flat ? (u) => (u < 0.82 ? 1 : 0) : keys([0, 0], [0.18, 0.92], [0.7, 0.45], [1, 0]),
    p: {
      radius: 0.6,
      width: (u) => {
        const w = (0.12 + 0.04 * pressure) * (1 - 0.85 * ease.out(u));
        return flat && u > 0.78 ? 0 : w;
      },
    },
  });

  // ---- 3. Rim Frost Fissure Glint Arcs (`fissureArcs`): orbiting specular sheen arcs racing along the cracking rime lip.
  const arcRx = pitW * 0.56;
  const arcRy = pitH * 0.56;
  const arcBaseW = (0.048 + 0.025 * glint) * k * (flat ? Math.sqrt(chunk) : 1);
  for (let i = 0; i < 2; i++) {
    const offset = i * Math.PI;
    fx.ribbon({
      name: 'fissureArcs',
      at: OPEN,
      segments: 14,
      path: (s, u) => {
        const headAng = offset + u * cycles * Math.PI * 2;
        const a = headAng - (1 - s) * 1.15;
        return [Math.cos(a) * arcRx, pitY + Math.sin(a) * arcRy];
      },
      head: 1,
      tail: 0,
      width: arcBaseW,
      taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI),
      color: i === 0 ? ['accent', hot, 'primary'] : ['primary', hot, 'accent'],
      alpha: flat ? 1 : 0.92,
      glow: soft ? 0.92 : 0,
      close: { size: closeWire, alpha: flat ? keys([0, 1], [0.42, 1], [0.54, 0]) : closeWire },
    });
  }

  // ---- 4. Crystalline Rim Glints & Thermal Glow (`rimGlints`): sharp starlight twinkles flashing on the frost lip.
  const glintSize = (0.18 + 0.09 * glint) * k * (flat ? Math.sqrt(chunk) : 1);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.45;
    const gx = Math.cos(a) * pitW * 0.62;
    const gy = pitY + Math.sin(a) * pitH * 0.62;
    const phaseOff = i / 3;
    fx.shape(burst, {
      name: 'rimGlints',
      at: OPEN,
      pos: [gx, gy],
      size: (u) => {
        const p = (u * cycles + phaseOff) % 1;
        const pulse = keys([0, 0.25], [0.18, 1], [0.45, 0.28], [1, 0.25])(p);
        return glintSize * pulse;
      },
      rot: (u) => u * Math.PI * 0.5 + i,
      color: 'accent',
      color2: hot,
      glow: soft ? 0.95 : 0,
      alpha: flat ? 1 : 0.94,
      p: {
        radius: 0.72,
        spikes: 4,
        sharp: 2.6,
        inner: 0.18,
        jitter: 0.06,
      },
      close: { size: closeWire },
    });
  }

  if (soft) {
    fx.shape(glow, {
      name: 'rimGlints',
      at: OPEN,
      pos: [0, pitY + 0.14],
      size: [pitW * 0.95, pitH * 0.95 + plumeH * 0.35],
      color: 'accent',
      color2: hot,
      glow: 0.84,
      alpha: (u) => (0.22 + 0.16 * pressure) * (0.85 + 0.15 * Math.sin(u * Math.PI * 2 * cycles)),
      p: { power: 1.75 },
      close: { alpha: closeWire },
    });
  }

  fx.light({
    name: 'rimGlints',
    at: OPEN,
    pos: [0, pitY + 0.2],
    color: 'accent',
    intensity: 0.8 + 0.28 * pressure,
    radius: pitR * 1.65 + 1.3,
    close: { alpha: closeScale },
  });

  // ---- 5. Sliding Glassy Rime Chips (`rimeChips`): frost shards breaking off the rim and dropping into the meltwater.
  const chipRate = fx.p.chips * fx.intensity;
  if (chipRate > 0) {
    fx.sprites({
      name: 'rimeChips',
      sprite: 'shard',
      rate: chipRate,
      // Max life 1.0 divides PERIOD = 2.0 exactly so the sustained loop closes seamlessly.
      life: [0.45, 1.0],
      from: { shape: 'ring', r: pitR * 0.72, at: [0, pitY + 0.08] },
      dir: Math.PI / 2,
      spread: 1.6,
      speed: calm ? [0.35, 0.75] : [0.55, 1.25],
      // Real downward gravity so loose frost chips slide and drop into the basin (forces-kept & floor-kept).
      gravity: 5.0,
      drag: 1.3,
      spin: calm ? [-2, 2] : [-6, 6],
      size: flat ? [0.036, 0.058] : [0.044, 0.074],
      aspect: [1.3, 2.0],
      sizeOver: pix ? keys([0, 0.5], [0.16, 1], [0.76, 0.82], [1, 0]) : keys([0, 0.3], [0.16, 1], [0.76, 0.78], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.08, 0.34),
      color: ['primary', 'accent', hot],
      glow: 0.86,
      close: shrinkOut,
    });
  }

  // ---- 6. Buoyant Pressurized Steam Motes (`steamPuffs`): rising mist & hot steam beads venting up from the pit.
  const steamRate = fx.p.steam * fx.intensity;
  if (steamRate > 0) {
    fx.sprites({
      name: 'steamPuffs',
      sprite: 'mote',
      rate: steamRate,
      life: [0.5, 1.0],
      from: { shape: 'disc', r: pitR * 0.42, at: [0, pitY + 0.05] },
      dir: Math.PI / 2,
      spread: 0.55,
      speed: calm ? [0.45, 0.9] : [0.65, 1.35],
      // Strong real upward thermal buoyancy so steam rises cleanly out of the pit (forces-kept).
      gravity: -2.8,
      drag: 1.4,
      wobble: calm ? undefined : { amp: 0.1, freq: 2.2 },
      size: flat ? [0.042, 0.068] : [0.058, 0.105],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.74, 0.8], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.74, 0.78], [1, 0.12]),
      alphaOver: pix ? undefined : fade(0.12, 0.36),
      color: ['accent', 'secondary', hot],
      glow: 0.82,
      close: shrinkOut,
    });
  }

  // Sustained pressurized hiss + initial frost crack + release steam-vent burst
  fx.sound('pop', { at: 0.08, volume: 0.36, pitch: 1.35 });
  fx.sound('portal', { loop: true, volume: 0.34, pitch: 0.92 });
  fx.sound('whoosh', { when: 'stop', volume: 0.54, pitch: 1.08 });
}

export default defineEffect({
  id: 'ice.ice-to-steam-pressure-pit',
  title: 'Ice to Steam Pressure Pit',
  category: 'ice',
  kind: 'branch',
  objects: ['rimeShelf', 'pressureVent'],
  use: 'A frost-rimmed pressure pit cracks sequentially along its icy lip, shedding glassy rime chips into dark meltwater while venting pressurized steam.',
  find: {
    en: [
      'ice pressure pit',
      'rime shelf cracks',
      'frost pit',
      'ice to steam',
      'steam vent',
      'meltwater pit',
      'kelmarr',
      'frozen vent',
    ],
    zh: ['冰汽压力坑', '白霜裂缝', '融水蒸汽口', '寒冰裂缘', '高压白雾', '冰渊喷汽'],
  },
  events: ['debuff.freeze', 'weather.fog', 'charge.gather'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: OPEN,
  extent: 2.8,
  center: [0, 0.18],
  // At pitRadius 1.9, plumeHeight 2.05, pressure 1.8, chips 34, steam 42: pit, plume & buoyant steam stay inside 4.2 units.
  extentMax: 4.2,
  elemental: true,
  params: {
    crackCount: {
      default: 8,
      min: 4,
      max: 14,
      about: 'Number of radial frost fissures running across the pale rime shelf around the pit; rounded to a whole number.',
    },
    rimGlint: {
      default: 1.0,
      min: 0.25,
      max: 1.8,
      about: 'Brightness of the icy specular glints flashing along the frost lip and widening crack edges.',
    },
    pitRadius: {
      default: 1.48,
      min: 0.85,
      max: 1.9,
      about: 'Horizontal radius of the frost-rimmed pressure pit basin, in units.',
    },
    pressure: {
      default: 1.0,
      min: 0.35,
      max: 1.8,
      about: 'Internal thermal pressure driving the rising steam plume height, fissure widening and vent glow.',
    },
    plumeHeight: {
      default: 1.35,
      min: 0.65,
      max: 2.05,
      about: 'Vertical height of the pressurized steam column venting upward from the meltwater core, in units.',
    },
    crackSpeed: {
      default: 2,
      min: 1,
      max: 3,
      about: 'Warming fissure-pulse revolutions around the rime shelf per 2 s period; rounded to a whole number so the loop never jumps.',
    },
    chips: {
      default: 14,
      min: 0,
      max: 34,
      about: 'Glassy rime chips sliding off the cracking frost rim into the dark meltwater per second; 0 for none.',
    },
    steam: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Buoyant pressurized steam motes rushing upward from the warming pit per second; 0 for none.',
    },
  },
  variants: {
    kelmarrThaw: {
      about: 'A pale glacial cyan pit warming under starlight with deep indigo meltwater, crisp frost glints and steady rising steam.',
      colors: ['#7ce8ff', '#1a2f54', '#e8fcff'],
      params: { crackCount: 10, rimGlint: 1.5, pressure: 1.35, steam: 32 },
    },
    geothermalVent: {
      about: 'A high-pressure amber-and-teal volcanic thaw pit with wide glowing fissures, towering steam plume and rapid triple pulse.',
      colors: ['#ff9c47', '#1e3d47', '#fff2b3'],
      params: { crackSpeed: 3, pressure: 1.75, plumeHeight: 1.95, chips: 28, steam: 38 },
    },
    cryoFreeze: {
      about: 'A quiet low-pressure cobalt-violet frost basin: slow widening cracks, crisp ice chips and restrained low steam.',
      colors: ['#6384ff', '#251a4f', '#d9f0ff'],
      speed: 0.78,
      params: { crackSpeed: 1, pressure: 0.45, plumeHeight: 0.8, crackCount: 6, chips: 26, steam: 6 },
    },
    sealedBasin: {
      about: 'A compact four-crack rime pit with tight radius, moderate thaw shimmer and no sliding ice chips or steam motes.',
      params: { pitRadius: 0.92, crackCount: 4, plumeHeight: 0.8, chips: 0, steam: 0 },
    },
    greenThaw: {
      about: 'Fine frost grains warm from ice blue to spring green above a quiet rim of melting ice.',
      colors: [
        { at: 0, color: '#9cdcff' },
        { at: 0.25, color: '#ecffff' },
        { at: 0.55, color: '#13e861' },
        { at: 1, color: '#87f225' },
      ],
      parts: {
        pressureVent: { off: true },
        rimGlints: { off: true },
        fissureArcs: { off: true },
        rimeShelf: { size: 0.72, colors: ['#99cded', '#15526e', '#e1fbff'] },
        steamPuffs: { size: 1.25 },
        rimeChips: { size: 1.55 },
      },
      speed: 0.8,
      density: 1.8,
      scale: 1.22,
      params: { crackSpeed: 1, pressure: 0.4, rimGlint: 0.4, chips: 32, steam: 42, pitRadius: 1.2 },
    },
    whiteToOrangePlumes: {
      about: 'White plumes of steam fade to orange as they rise and disperse.',
      colors: [
        { at: 0, color: '#ffffff' },
        { at: 0.46, color: '#fffdf9' },
        { at: 0.7, color: '#ff932f' },
        { at: 1, color: '#ff5b06' },
      ],
      parts: {
        rimeShelf: { off: true },
        rimGlints: { off: true },
        fissureArcs: { off: true },
        steamPuffs: { size: 0.8 },
      },
      speed: 0.8,
      scale: 1.38,
      params: { pitRadius: 1.24, pressure: 1.35, plumeHeight: 1.88, crackSpeed: 1, chips: 0, steam: 12 },
    },
    pressureSpray: {
      about: 'A fractured ice rim sprays shards and cold droplets before a pressure ring spreads out on release.',
      colors: ['#46beff', '#12337d', '#b5faff'],
      parts: {
        rimeChips: { size: 1.65 },
        steamPuffs: { size: 1.25, colors: ['#23bcff', '#84ecff', '#edffff'] },
      },
      density: 1.6,
      params: { crackCount: 12, pitRadius: 1.8, pressure: 1.7, plumeHeight: 0.65, crackSpeed: 3, chips: 34, steam: 40 },
    },
  },
  source: 'ice-to-steam-pressure-pit/kelmarr-rime-shelf-cracks',
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
