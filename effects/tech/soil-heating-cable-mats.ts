import { bump, clamp01, defineEffect, ease, fade, fall, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { loomDrum, regolithBed } from '../../shapes/tech-soil-heating-cable-mats.ts';

type Params =
  | 'rollSpeed'
  | 'cableGap'
  | 'glowWidth'
  | 'matWidth'
  | 'matDepth'
  | 'drumScale'
  | 'steamRate'
  | 'sparkCount';

const UP = Math.PI / 2;
const DUR = 1.65;

/** Shared builder for full and reduced-motion (`calm`) plays. */
function make(fx: Fx<Params>, calm: boolean): void {
  const rSpeed = fx.p.rollSpeed;
  const cGap = fx.p.cableGap;
  const gWidth = fx.p.glowWidth;
  const matW = fx.p.matWidth;
  const matD = fx.p.matDepth;
  const dScale = fx.p.drumScale;
  const steam = fx.p.steamRate;
  const sparks = fx.p.sparkCount;

  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const halfW = matW * 0.5;
  const halfD = matD * 0.5;
  // How long the drum takes to roll from left edge (-halfW) to right edge (+halfW).
  const rollDur = Math.max(0.42, Math.min(1.16, 0.86 / rSpeed));
  const startT = 0.05;
  const rollEndT = startT + rollDur;

  const rollAt = (u: number): number => {
    const t = u * DUR;
    const raw = clamp01((t - startT) / rollDur);
    return calm ? raw : ease.inOut(raw);
  };

  // ---- 1. Raked off-world regolith soil bed with serpentine heating cables lighting up ----
  const bedQuadX = halfW / 0.74;
  const bedQuadY = halfD / 0.64;
  const bedScale = (u: number): number => {
    const enter = flat ? 0.6 + 0.4 * ease.out(clamp01(u / 0.06)) : 0.86 + 0.14 * ease.out(clamp01(u / 0.07));
    const exit = 1 - ease.in(clamp01((u - 0.78) / 0.1));
    return flat && exit < 0.24 ? 0 : enter * exit;
  };
  const bedAlpha = (u: number): number => {
    const inA = flat ? (u < 0.005 ? 0 : 1) : ease.out(clamp01(u / 0.05));
    const outA = flat ? (u > 0.87 ? 0 : 1) : 1 - ease.in(clamp01((u - 0.77) / 0.13));
    return inA * outA;
  };
  fx.shape(regolithBed, {
    name: 'regolithBed',
    space: 'ground',
    pos: [0, 0],
    size: [(u) => bedQuadX * bedScale(u), (u) => bedQuadY * bedScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: bedAlpha,
    glow: soft ? 0.68 : 0.08,
    p: {
      roll: rollAt,
      gap: cGap,
      glowW: gWidth * Math.sqrt(chunk),
      fade: bedAlpha,
    },
  });

  // ---- 2. Live twin energizing bus-bar feed cables unspooling smoothly behind the drum ----
  const railW = 0.062 * (0.65 + 0.45 * gWidth) * Math.sqrt(chunk);
  const railOffY = halfD * 0.86;
  const cableDur = DUR - startT - 0.18;
  for (let side = 0; side < 2; side += 1) {
    const sy = side === 0 ? -railOffY : railOffY;
    fx.ribbon({
      name: 'leadCables',
      space: 'ground',
      at: startT,
      dur: cableDur,
      path: (s, u) => {
        const globalU = (startT + u * cableDur) / DUR;
        const prog = rollAt(globalU);
        const endX = -halfW * 0.92 + prog * (matW * 0.92);
        const x = -halfW * 0.92 + s * Math.max(0.08, endX + halfW * 0.92);
        const ripple = calm ? 0 : Math.sin(s * Math.PI * 3 - globalU * 14) * 0.016 * (1 - prog * 0.5);
        const sc = bedScale(globalU);
        return [x * sc, (sy + ripple) * sc];
      },
      width: (u) => {
        const globalU = (startT + u * cableDur) / DUR;
        const popIn = 0.4 + 0.6 * ease.out(clamp01(u / 0.08));
        const shrink = 1 - ease.in(clamp01((globalU - 0.77) / 0.11));
        return flat && shrink < 0.22 ? 0 : railW * popIn * shrink;
      },
      taper: (s) => 0.65 + 0.35 * Math.sin(s * Math.PI),
      color: side === 0 ? ['primary', 'core', 'accent'] : ['accent', 'core', 'primary'],
      alpha: (u) => {
        const globalU = (startT + u * cableDur) / DUR;
        return flat ? (globalU > 0.87 ? 0 : 1) : 1 - ease.in(clamp01((globalU - 0.76) / 0.13));
      },
      glow: soft ? 0.95 : 0.14,
      segments: 20,
    });
  }

  // ---- 3. Rolling industrial cable-spool drum & crawler treads advancing across the plot ----
  const drumW = 0.46 * dScale;
  const drumH = halfD * 1.32 * (0.72 + 0.28 * dScale);
  const drumAlpha = (u: number): number => {
    const t = u * DUR;
    const inA = flat ? (t < startT ? 0 : 1) : ease.out(clamp01((t - 0.02) / 0.06));
    const outStart = Math.min(rollEndT + 0.16, DUR * 0.76);
    const outA = flat
      ? (t > outStart + 0.14 ? 0 : 1)
      : 1 - ease.in(clamp01((t - outStart) / 0.16));
    return inA * outA;
  };
  const drumSizeScale = (u: number): number => {
    const t = u * DUR;
    const inS = 0.55 + 0.45 * ease.out(clamp01(t / 0.08));
    const outStart = Math.min(rollEndT + 0.14, DUR * 0.74);
    const outS = 1 - ease.in(clamp01((t - outStart) / 0.16));
    return flat && outS < 0.24 ? 0 : inS * outS;
  };
  fx.shape(loomDrum, {
    name: 'loomDrum',
    space: 'ground',
    pos: (u) => [-halfW * 0.92 + rollAt(u) * (matW * 0.92), 0],
    size: [(u) => drumW * drumSizeScale(u), (u) => drumH * drumSizeScale(u)],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: drumAlpha,
    glow: soft ? 0.78 : 0.1,
    p: {
      spin: (u) => (calm ? 0 : rollAt(u) * 2.5),
      glowW: gWidth,
      fade: drumAlpha,
    },
  });

  // ---- 4. Warm thawing regolith steam wisps rising off the freshly heated lanes ----
  if (steam > 0) {
    const emitDur = Math.min(rollDur + 0.16, DUR - 0.58);
    const sMul = flat ? 0.72 : 1.0;
    fx.sprites({
      name: 'steamWisps',
      sprite: 'puff',
      at: startT + 0.06,
      dur: emitDur,
      rate: (steam / emitDur) * n,
      life: [0.3, 0.46],
      from: { shape: 'box', w: matW * 0.84, h: matD * 0.68, at: [0, 0] },
      dir: UP,
      spread: 1.15,
      speed: [0.35, 0.88],
      gravity: -1.45,
      drag: 1.55,
      wobble: { amp: calm ? 0.03 : 0.16, freq: 2.8 },
      size: [0.065 * sMul * Math.sqrt(gWidth), 0.115 * sMul * Math.sqrt(gWidth)],
      sizeOver: pix ? keys([0, 0.45], [0.22, 1], [0.76, 0.72], [1, 0]) : bump(0.35),
      alphaOver: pix ? undefined : fade(0.14, 0.44),
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.78 : 0.06,
    });
  }

  // ---- 5. Crisp cable-contact sparks & soil grit kicking back off the drum under gravity ----
  if (sparks > 0) {
    const emitDur = Math.min(rollDur, DUR - 0.52);
    fx.sprites({
      name: 'weldSparks',
      sprite: 'spark',
      at: startT,
      dur: emitDur,
      rate: (sparks / emitDur) * n,
      life: [0.22, 0.4],
      from: { shape: 'box', w: matW * 0.8, h: matD * 0.74, at: [0, 0] },
      dir: UP + 0.35,
      spread: 2.1,
      speed: [1.1, 2.4],
      gravity: 3.4,
      drag: 1.85,
      size: [0.055 * Math.sqrt(dScale), 0.1 * Math.sqrt(dScale)],
      aspect: [2.0, 3.3],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.76, 0.72], [1, 0]) : fall(0.32),
      alphaOver: pix ? undefined : fade(0.06, 0.42),
      color: ['core', 'primary', 'accent'],
      glow: 1,
    });
  }

  // ---- 6. Warm expanding thermal light over the heated cable mat ----
  fx.light({
    name: 'light',
    pos: [0, 0],
    color: 'primary',
    intensity: (u) => {
      const up = ease.out(clamp01(u / 0.22));
      const dn = 1 - ease.in(clamp01((u - 0.75) / 0.15));
      return (0.65 + 0.3 * rollAt(u)) * up * dn * Math.min(1.35, 0.75 + 0.3 * gWidth);
    },
    radius: Math.max(matW, matD) * 0.95,
  });

  // ---- Industrial crawler roll-out, cable hum, and bus-bar lock-in audio ----
  fx.sound('charge', { at: 0.03, pitch: 0.85, volume: 0.34 });
  fx.sound('sweep', { at: 0.12, pitch: 0.92 * Math.min(1.25, 0.7 + 0.3 * rSpeed), volume: 0.3 });
  fx.sound('sparkle', { at: Math.min(rollEndT, DUR * 0.75), pitch: 1.15, volume: 0.28 });

  if (!calm) {
    fx.feel({ at: startT, shake: 0.05 });
  }
}

export default defineEffect({
  id: 'tech.soil-heating-cable-mats',
  title: 'Soil Heating Cable Mats',
  category: 'tech',
  kind: 'trace',
  objects: ['regolithBed', 'loomDrum'],
  source: 'soil-heating-cable-mats/veyra-loom-roll-out',
  use: 'A crawler cable drum rolls across cold regolith soil, unspooling parallel heating cable lanes that light up in warm glowing lines behind it.',
  find: {
    en: ['heating mat', 'cable loom', 'soil heater', 'regolith grid', 'thermal cable', 'crawler spool', 'colony heater', 'wire mat'],
    zh: ['地热电缆垫', '土壤加热网', '铺缆滚筒', '殖民地暖网', '热缆铺设'],
  },
  events: ['checkpoint'],
  timing: 'once',
  duration: DUR,
  extent: 1.95,
  center: [0, 0],
  extentMax: 2.65,
  elemental: true,
  params: {
    rollSpeed: { default: 1.0, min: 0.65, max: 1.75, about: 'How briskly the crawler drum rolls across the regolith bed to lay and light the heating mat.' },
    cableGap: { default: 0.28, min: 0.16, max: 0.46, about: 'Spacing between parallel heating cable lanes across the soil mat; smaller packs tighter runs.' },
    glowWidth: { default: 1.0, min: 0.45, max: 1.9, about: 'Width of the glowing thermal band warming the soil around each laid heating cable.' },
    matWidth: { default: 2.6, min: 1.6, max: 3.4, about: 'Length the cable-laying drum rolls across the regolith plot, in units.' },
    matDepth: { default: 1.7, min: 1.0, max: 2.3, about: 'Breadth of the heated soil mat from top bus bar to bottom bus bar, in units.' },
    drumScale: { default: 1.0, min: 0.55, max: 1.55, about: 'Size of the rolling cable-spool drum and crawler yoke unspooling the mat.' },
    steamRate: { default: 16, min: 0, max: 36, about: 'Warm thawing steam wisps lifting off the heated regolith behind the drum; 0 for none.' },
    sparkCount: { default: 18, min: 0, max: 40, about: 'Contact sparks and soil grit kicked back off the unspooling drum under gravity; 0 for none.' },
  },
  variants: {
    veyraAmber: {
      about: 'Classic Veyra basin rollout: warm amber heating lanes glowing across slate regolith with rising thaw steam.',
      colors: ['#ff9c38', '#445263', '#ffe58a'],
      params: { cableGap: 0.24, glowWidth: 1.25, steamRate: 24 },
    },
    cryoGrid: {
      about: 'High-density cryo-station lattice laid rapidly in icy cyan and deep indigo with crisp sparks and zero steam.',
      colors: ['#4be3ff', '#1c355e', '#c8f8ff'],
      params: { rollSpeed: 1.55, cableGap: 0.17, sparkCount: 34, steamRate: 0 },
      parts: { steamWisps: { off: true } },
    },
    copperBus: {
      about: 'Wide heavy-duty copper heating bars rolled slowly across a broad terrace with wide thermal bands.',
      colors: ['#e86f3a', '#4a3228', '#ffcf6b'],
      params: { cableGap: 0.42, glowWidth: 1.75, matWidth: 3.2, matDepth: 2.15, rollSpeed: 0.72 },
      speed: 0.85,
    },
    emeraldHydro: {
      about: 'Greenhouse hydroponic mat unspooling briskly in vivid emerald and lime with dense rising vapour.',
      colors: ['#38e882', '#1b4a3a', '#d8ff66'],
      params: { rollSpeed: 1.3, cableGap: 0.22, steamRate: 34, sparkCount: 10 },
      speed: 1.15,
    },
    cleanTrace: {
      about: 'Pure glowing cable grid and rolling drum with steam wisps and contact sparks switched off.',
      params: { cableGap: 0.26, glowWidth: 1.45, drumScale: 1.25, steamRate: 0, sparkCount: 0 },
      parts: { steamWisps: { off: true }, weldSparks: { off: true } },
    },
    blackFloorCable: {
      about: 'A steel spool rolls across the floor, paying out black rubber cable behind it.',
      colors: ['#22272c', '#828b93', '#bec4ca'],
      glow: 0,
      params: { rollSpeed: 0.82, matWidth: 3.3, matDepth: 1, drumScale: 0.8, glowWidth: 1.8, steamRate: 0, sparkCount: 0 },
      parts: {
        regolithBed: { off: true },
        leadCables: { colors: ['#282b30', '#202328', '#25292e', '#383d43'], stretch: [1, 0.1], size: 2.5 },
        light: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
