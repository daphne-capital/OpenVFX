import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { tidewaterNodeLamp, tidewaterStrait } from '../../shapes/tech-syn-ack-arc-exchange.ts';

type Param =
  | 'lampGlow'
  | 'waterHaze'
  | 'straitWidth'
  | 'arcHeight'
  | 'arcWidth'
  | 'lampScale'
  | 'rippleSpeed'
  | 'sparkRate';

/** Smooth bell pulse centred at `center` with half-width `half`, periodic on u in 0..1. */
function beatPeak(u: number, center: number, half: number): number {
  let d = Math.abs(u - center);
  if (d > 0.5) d = 1 - d;
  if (d >= half) return 0;
  const t = 1 - d / half;
  return t * t * (3 - 2 * t);
}

function buildSynAck(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const k = Math.sqrt(n);
  const soft = fx.look.edge > 0.2;
  const solid = fx.look.solid > 0;
  const chunk = fx.look.chunk;

  const glow = fx.p.lampGlow;
  const haze = fx.p.waterHaze;
  const strait = fx.p.straitWidth;
  const arch = fx.p.arcHeight * (calm ? 0.72 : 1);
  const arcW = fx.p.arcWidth * k * (solid ? Math.min(1.24, chunk * 0.8) : 1);
  const lampSc = fx.p.lampScale;
  const ripples = Math.max(1, Math.round(fx.p.rippleSpeed));

  // Shared anchor geometry so the twin squat lamps sit grounded on the water's edge right above their reflections.
  const waterW = 2.72 * strait * k;
  const waterH = 0.96 * k;
  const waterY = -0.84 * k;
  const bankX = waterW * 0.56;
  const lampSize = 0.84 * lampSc * k;
  const lampY = waterY + waterH * 0.44 + lampSize * 0.34;

  // Handshake timing over the 3 s seamless cycle:
  // Leg 1 (SYN, u 0.02..0.35): left -> right; Leg 2 (SYN-ACK, u 0.35..0.68): right -> left;
  // Leg 3 (ACK, u 0.68..0.95): left -> right, locking both lamps bright together.
  const leftPulse = (u: number): number =>
    clamp01(
      0.24
        + 0.45 * beatPeak(u, 0.06, 0.12)
        + 0.72 * beatPeak(u, 0.66, 0.14)
        + 0.62 * beatPeak(u, 0.90, 0.12),
    );
  const rightPulse = (u: number): number =>
    clamp01(
      0.24
        + 0.76 * beatPeak(u, 0.34, 0.14)
        + 0.68 * beatPeak(u, 0.90, 0.14),
    );
  const arcActivity = (u: number): number =>
    clamp01(
      0.28
        + 0.68 * beatPeak(u, 0.18, 0.16)
        + 0.72 * beatPeak(u, 0.51, 0.16)
        + 0.72 * beatPeak(u, 0.81, 0.14),
    );

  // Release closing curves: arcs disconnect cleanly first (e = 0..0.2), then lamps & strait snap shut cleanly.
  const bodyClose = {
    size: (e: number): number => (e < 0.68 ? 1 + 0.03 * ease.out(e / 0.68) : 1.03 * (1 - (e - 0.68) / 0.32)),
    alpha: solid ? 1 : keys([0, 1], [0.38, 1], [0.64, 0]),
    p: {
      open: keys([0, 1], [0.18, 1], [0.54, 0]),
    },
  };
  const arcClose = {
    size: keys([0, 1], [0.12, 0.85], [0.2, 0]),
    alpha: solid ? keys([0, 1], [0.2, 1], [0.26, 0]) : keys([0, 1], [0.24, 0]),
  };

  // 1. The narrow shimmering tidewater strait carrying twin vertical lamp reflections and water haze.
  fx.shape(tidewaterStrait, {
    name: 'straitWater',
    pos: [0, waterY],
    size: [waterW, waterH],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: solid ? 1 : 0.96,
    glow: soft ? 0.28 : 0,
    p: {
      haze,
      leftLit: (u) => clamp01(leftPulse(u) * (0.65 + 0.35 * Math.min(glow, 1.8))),
      rightLit: (u) => clamp01(rightPulse(u) * (0.65 + 0.35 * Math.min(glow, 1.8))),
      arcLit: arcActivity,
      ripples,
      open: 1,
      bloom: soft ? 0.82 : 0,
    },
    close: bodyClose,
  });

  // 2. Delicate tidewater mist wisps skimming gently over the strait without hiding the water reflections.
  // Max life 1.0 s divides the 3 s period cleanly.
  const puffScale = (solid ? 0.58 : 0.92) * k / Math.sqrt(chunk);
  const mistRate = Math.max(2, Math.round((2.5 + 5.5 * haze) * n));
  fx.sprites({
    name: 'waterMist',
    sprite: 'puff',
    rate: mistRate,
    life: [0.55, 1],
    from: { shape: 'line', from: [-bankX * 0.78, waterY + waterH * 0.32], to: [bankX * 0.78, waterY + waterH * 0.32] },
    dir: Math.PI * 0.5,
    spread: 1.6,
    speed: [0.14 * k, 0.36 * k],
    drag: 2.2,
    gravity: -0.38 * k,
    size: [(0.11 + 0.07 * haze) * puffScale, (0.18 + 0.1 * haze) * puffScale],
    sizeOver: ramp(0.5, 1.2, ease.outCubic),
    rot: [0, 6.283],
    spin: calm ? [-0.2, 0.2] : [-0.45, 0.45],
    color: ['primary', 'accent', 'secondary'],
    alpha: solid ? 0.85 : Math.min(0.56, 0.22 + 0.18 * haze),
    alphaOver: bump(0.35),
    glow: soft ? 0.28 : 0,
    close: { size: keys([0, 1], [0.34, 0]) },
  });

  // 3. The twin squat tidewater bank lamps standing face to face across the strait.
  const banks: readonly { x: number; pulse: (u: number) => number }[] = [
    { x: -bankX, pulse: leftPulse },
    { x: bankX, pulse: rightPulse },
  ];
  for (const b of banks) {
    fx.shape(tidewaterNodeLamp, {
      name: 'twinLamps',
      pos: [b.x, lampY],
      size: [lampSize, lampSize],
      color: 'secondary',
      color2: 'primary',
      color3: 'core',
      alpha: solid ? 1 : 0.98,
      glow: soft ? 0.52 : 0,
      p: {
        glow,
        pulse: b.pulse,
        open: 1,
        bloom: soft ? 0.9 : 0,
      },
      close: bodyClose,
    });
  }

  // 4. Three-way SYN / SYN-ACK / ACK handshake arcs bouncing across the strait + faint standing bridge line.
  fx.ribbon({
    name: 'handshakeArcs',
    segments: 20,
    path: (s) => {
      const x = -bankX + 2 * bankX * s;
      const y = lampY + Math.sin(s * Math.PI) * (0.24 * arch * k);
      return [x, y];
    },
    head: 1,
    tail: 0,
    width: Math.max(0.06, arcW * 0.36),
    taper: (s) => 0.55 + 0.45 * Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent'],
    alpha: solid ? 1 : 0.48,
    glow: soft ? 0.48 : 0,
    close: arcClose,
  });

  const legs: readonly {
    from: number;
    to: number;
    t0: number;
    t1: number;
    height: number;
    wMul: number;
    colors: readonly Role[];
  }[] = [
    { from: -bankX, to: bankX, t0: 0.02, t1: 0.36, height: 1.44 * arch * k, wMul: 1.05, colors: ['primary', 'accent', 'core'] },
    { from: bankX, to: -bankX, t0: 0.34, t1: 0.68, height: 1.0 * arch * k, wMul: 1.0, colors: ['accent', 'core', 'primary'] },
    { from: -bankX, to: bankX, t0: 0.66, t1: 0.96, height: 0.56 * arch * k, wMul: 0.92, colors: ['core', 'accent', 'primary'] },
  ];

  for (const leg of legs) {
    const spanT = leg.t1 - leg.t0;
    fx.ribbon({
      name: 'handshakeArcs',
      segments: 24,
      path: (s, u) => {
        const x = leg.from + (leg.to - leg.from) * s;
        const sway = calm ? 0 : Math.sin(s * Math.PI * 2 + u * 6.2831853 * ripples) * 0.045 * k * Math.sin(s * Math.PI);
        const y = lampY + Math.sin(s * Math.PI) * leg.height + sway;
        return [x, y];
      },
      head: (u) => {
        if (u <= leg.t0 || u >= leg.t1) return 0;
        return ease.outCubic(clamp01((u - leg.t0) / (spanT * 0.62)));
      },
      tail: (u) => {
        if (u <= leg.t0 + spanT * 0.24 || u >= leg.t1) return 0;
        return ease.inOut(clamp01((u - (leg.t0 + spanT * 0.24)) / (spanT * 0.72)));
      },
      width: (u) => {
        if (u <= leg.t0 || u >= leg.t1) return 0;
        const local = clamp01((u - leg.t0) / spanT);
        const env = Math.sin(local * Math.PI);
        return arcW * leg.wMul * (0.35 + 0.65 * env) * (0.75 + 0.25 * Math.min(glow, 1.8));
      },
      taper: (s) => 0.35 + 0.65 * Math.sin(s * Math.PI),
      color: leg.colors,
      alpha: solid ? 1 : 0.95,
      glow: soft ? 0.92 : 0,
      close: arcClose,
    });
  }

  // 5. Signal sparks flicked off the twin lamp domes as arcs depart and land, falling toward the water under gravity.
  // Max life 0.5 s divides the 3 s period cleanly.
  if (fx.p.sparkRate >= 1) {
    const eachRate = (fx.p.sparkRate * 0.5) * n;
    for (const bx of [-bankX, bankX]) {
      fx.sprites({
        name: 'arcSparks',
        sprite: 'spark',
        rate: eachRate,
        life: [0.24, 0.5],
        from: { shape: 'ring', r: 0.28 * lampSc * k, at: [bx, lampY + 0.08 * k] },
        dir: Math.PI * 0.5,
        spread: 2.2,
        speed: calm ? [0.5 * k, 1.1 * k] : [1.1 * k, 2.5 * k],
        drag: 3.0,
        gravity: 2.9 * k,
        size: [0.055 * k, 0.095 * k],
        aspect: [1.6, 2.8],
        rot: 'velocity',
        sizeOver: fall(0.32),
        alphaOver: solid ? 1 : fall(0.42),
        color: ['core', 'accent', 'primary'],
        glow: soft ? 0.92 : 0,
        close: { size: keys([0, 1], [0.34, 0]) },
      });

      // Small closing scatter from each bank lamp when the exchange stops.
      fx.sprites({
        name: 'arcSparks',
        when: 'stop',
        at: 0.02,
        sprite: 'spark',
        count: Math.max(4, Math.round(fx.p.sparkRate * 0.4 * n)),
        life: [0.16, 0.34],
        from: { shape: 'ring', r: 0.28 * lampSc * k, at: [bx, lampY + 0.05 * k] },
        spread: 6.283,
        speed: calm ? [0.6 * k, 1.3 * k] : [1.4 * k, 3.0 * k],
        drag: 3.4,
        gravity: 3.2 * k,
        size: [0.055 * k, 0.095 * k],
        aspect: [1.6, 2.8],
        rot: 'velocity',
        sizeOver: fall(0.3),
        alphaOver: solid ? 1 : fall(0.45),
        color: ['core', 'primary', 'accent'],
        glow: soft ? 0.92 : 0,
      });
    }
  }

  // 6. Twin beacon lights cast from the opposite bank lamps across the narrow strait.
  for (const b of banks) {
    fx.light({
      name: 'lampLight',
      pos: [b.x, lampY],
      color: 'accent',
      radius: 3.8 * lampSc * k,
      intensity: (u) => (calm ? 0.75 : 1.25) * b.pulse(u) * Math.min(glow, 1.8),
      close: { alpha: keys([0, 1], [0.42, 0]) },
    });
  }

  if (!calm) {
    fx.feel({ at: 0.04, shake: 0.04 });
    fx.feel({ when: 'stop', shake: 0.05 });
  }
  fx.sound('portal', { loop: true, pitch: 1.05, volume: 0.32 });
  fx.sound('sparkle', { at: 0.04, pitch: 0.96, volume: 0.45 });
  fx.sound('pop', { when: 'stop', pitch: 0.88, volume: 0.48 });
}

export default defineEffect({
  id: 'tech.syn-ack-arc-exchange',
  title: 'Syn Ack Arc Exchange',
  category: 'tech',
  use: 'Two squat tidewater lamps face each other across a hazy strait, exchanging three glowing handshake arcs while their reflections ripple on the water below. Place it across a gap or link crossing.',
  find: {
    en: [
      'syn ack arc exchange',
      'twin node lamps',
      'tidewater lamps',
      'handshake arcs',
      'network handshake',
      'signal exchange',
      'twin beacons',
      'strait reflection',
      'three way handshake',
      'link bridge',
    ],
    zh: ['握手电弧', '双灯节点', '潮水信号灯', '三次握手', '信号交换', '海峡倒影', '连线桥接'],
  },
  events: ['teleport.gate', 'charge.gather', 'objective'],
  timing: 'sustained',
  duration: 3,
  release: 0.5,
  attack: 0.18,
  extent: 3,
  extentMax: 4.3,
  elemental: true,
  source: 'syn-ack-arc-exchange/twin-node-tidewater-lamps',
  params: {
    lampGlow: {
      default: 1.15,
      min: 0.35,
      max: 2,
      about: 'Brightness and core halo of the twin squat tidewater lamps and their shimmering water reflections.',
    },
    waterHaze: {
      default: 1,
      min: 0.2,
      max: 2,
      about: 'Density of the atmospheric haze veil over the narrow strait and the low tidewater mist drifting between the banks.',
    },
    straitWidth: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Width of the narrow strait separating the twin bank lamps and stretching the three handshake arcs.',
    },
    arcHeight: {
      default: 1,
      min: 0.45,
      max: 1.75,
      about: 'How high the outgoing SYN and returning SYN-ACK handshake arcs bow over the water.',
    },
    arcWidth: {
      default: 0.18,
      min: 0.08,
      max: 0.3,
      about: 'Thickness of the three handshake signal arcs bouncing between the twin lamps.',
    },
    lampScale: {
      default: 1,
      min: 0.65,
      max: 1.45,
      about: 'Size of the squat tidewater beacon lamps and their bank plinths.',
    },
    rippleSpeed: {
      default: 2,
      min: 1,
      max: 4,
      about: 'Tidewater ripple cycles passing across the strait every 3 seconds; rounded to a whole number so the loop closes seamlessly.',
    },
    sparkRate: {
      default: 12,
      min: 0,
      max: 32,
      about: 'Signal sparks flicked off the twin lamp domes per second as handshake arcs launch and land; 0 for none.',
    },
  },
  variants: {
    amberStrait: {
      about: 'Warm maritime amber twin lamps over dark teal tidewater with thick harbour mist and patient reflections.',
      colors: ['#56d6d2', '#265c73', '#ffbd4a', '#fff4cc'],
      params: { lampGlow: 1.5, waterHaze: 1.65, arcHeight: 0.85, arcWidth: 0.15 },
    },
    stormRelay: {
      about: 'High-arching electric cyan and magenta handshake arcs snapping across a wide stormy strait with heavy sparks.',
      colors: ['#4cf2ff', '#3142a8', '#ff4fd8', '#ffffff'],
      params: { straitWidth: 1.32, arcHeight: 1.6, arcWidth: 0.22, sparkRate: 28, rippleSpeed: 4 },
    },
    moonlightCrossing: {
      about: 'Pale silver-blue moonlit strait with tall luminous lamps, low graceful arcs and crisp cool reflections.',
      colors: ['#9ecbff', '#3b518a', '#e6f4ff', '#ffffff'],
      params: { lampScale: 1.25, lampGlow: 1.75, waterHaze: 0.55, arcHeight: 0.65, rippleSpeed: 1 },
    },
    quietHarbour: {
      about: 'Compact, still tidewater crossing with slender glowing arcs, light haze and no loose sparks.',
      scale: 0.8,
      params: { straitWidth: 0.78, arcWidth: 0.09, waterHaze: 0.45, sparkRate: 0 },
    },
  },
  build(fx) {
    buildSynAck(fx, false);
  },
  reduced(fx) {
    buildSynAck(fx, true);
  },
});
