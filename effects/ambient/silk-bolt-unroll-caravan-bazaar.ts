import { bump, clamp01, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { bazaarTableLip, wrappedSilkBolt } from '../../shapes/ambient-silk-bolt-unroll-caravan-bazaar.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'unrollSpeed'
  | 'sheenStrength'
  | 'clothWidth'
  | 'boltSize'
  | 'spanReach'
  | 'drapeDepth'
  | 'rippleAmp'
  | 'dustMotes';

const DUR = 1.6;

/** Builds both the full silk-bolt unroll and its calm reduced-motion counterpart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const k = Math.sqrt(fx.intensity);

  const reach = fx.p.spanReach;
  const drape = fx.p.drapeDepth;
  const clothW = fx.p.clothWidth;
  const boltR = fx.p.boltSize;
  const sheenStr = fx.p.sheenStrength;
  const ripple = calm ? 0 : fx.p.rippleAmp;

  const boltX = -reach * 0.48;
  const tableY = -0.18;
  const boltY = tableY + 0.34;
  const lipX = reach * 0.44;

  // Timing phases inside DUR (1.6 s): bolt settles -> selvedge tongue peels free & slides over the lip -> clean finish.
  const peelStart = 0.06;
  const peelSpan = Math.max(0.28, Math.min(0.62, 0.48 / fx.p.unrollSpeed));
  const peelEnd = peelStart + peelSpan;
  const lipCrossU = peelStart + peelSpan * 0.56;
  const lipAt = lipCrossU * DUR;

  const widthHold = (u: number): number => (u <= peelStart || u >= 0.84 ? 0 : u < 0.68 ? 1 : Math.max(0, 1 - (u - 0.68) / 0.16));

  // Parametric path of the unrolling silk span resting flush across the counter and curving smoothly over the brass lip.
  const centerline = (s: number, u: number): Vec2 => {
    const wave = ripple * 0.065 * Math.sin(s * 7.5 - u * 11.0) * Math.sin(Math.PI * s);
    if (s <= 0.58) {
      const t = s / 0.58;
      const x = boltX + 0.12 + (lipX - (boltX + 0.12)) * t;
      const liftArc = Math.sin(Math.PI * t) * 0.11 * (1 - 0.3 * t);
      const y = (tableY + 0.24) * (1 - t) + (tableY + 0.16) * t + liftArc + wave;
      return [x, y];
    }
    const t = (s - 0.58) / 0.42;
    const bend = Math.sin(t * Math.PI * 0.5);
    const x = lipX + 0.28 * bend + wave * 0.6;
    const y = tableY + 0.16 - drape * (t * t * 0.72 + t * 0.28);
    return [x, y];
  };

  const silkPath = (s: number, u: number, edgeSign: number): Vec2 => {
    const [x, y] = centerline(s, u);
    if (edgeSign === 0) return [x, y];
    // Continuous perpendicular normal across the counter lip knee so the twin selvedge hems never pinch.
    const knee = ease.smooth(clamp01((s - 0.46) / 0.24));
    const nx = knee;
    const ny = Math.sqrt(Math.max(0.02, 1 - knee * knee));
    const edgeOff = edgeSign * clothW * widthHold(u) * 0.36;
    return [x + nx * edgeOff, y + ny * edgeOff];
  };

  // ---- 1. Carved caravan bazaar merchant counter ledge (`tableLip`).
  const tableQuadX = reach * 0.76;
  const tableQuadY = 0.64;
  fx.shape(bazaarTableLip, {
    name: 'tableLip',
    dur: DUR * 0.92,
    pos: [-reach * 0.04, tableY],
    size: [tableQuadX, tableQuadY],
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    glow: 0.28,
    alpha: flat ? 1 : keys([0, 0], [0.09, 0.96], [0.82, 0.96], [1, 0]),
    p: {
      open: keys([0, 0.2], [0.11, 1], [0.82, 1], [0.97, 0]),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 2. Turning wrapped silk bolt on its wooden core dowel (`silkBolt`).
  const boltQuad = boltR * 1.32;
  fx.shape(wrappedSilkBolt, {
    name: 'silkBolt',
    dur: DUR * 0.92,
    pos: [boltX, boltY],
    size: (u) => {
      const enter = ease.outBack(Math.min(1, u / 0.12));
      const exit = u < 0.8 ? 1 : Math.max(0, 1 - ease.in((u - 0.8) / 0.18));
      return boltQuad * enter * exit;
    },
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: 0.45,
    alpha: flat ? 1 : keys([0, 0.1], [0.1, 0.98], [0.82, 0.98], [1, 0]),
    p: {
      turn: (u) => {
        if (calm || u <= peelStart) return 0;
        const p = Math.min(1, (u - peelStart) / peelSpan);
        return ease.inOut(p) * 5.2 * fx.p.unrollSpeed;
      },
      sheen: sheenStr,
      peel: (u) => (u <= peelStart ? 0 : Math.min(1, (u - peelStart) / peelSpan)),
      solid: flat ? 1 : 0,
    },
  });

  // ---- 3. Unrolling silk span & contrasting woven selvedge border edges (`silkSpan`).
  const spanHead = (u: number): number => {
    if (u <= peelStart) return 0;
    if (u >= peelEnd) return 1;
    return ease.outCubic((u - peelStart) / peelSpan);
  };
  const spanTail = (u: number): number => {
    if (u < 0.68) return 0;
    return ease.in(Math.min(1, (u - 0.68) / 0.16));
  };
  const spanWidth = (u: number): number => clothW * widthHold(u) * (pixel ? 1.15 : 1);
  const spanAlpha = (u: number): number => {
    if (u <= peelStart || u >= 0.84) return 0;
    return u < 0.68 ? (flat ? 0.98 : 0.92) : Math.max(0, 1 - (u - 0.68) / 0.16);
  };

  // Wide main silk cloth body.
  fx.ribbon({
    name: 'silkSpan',
    dur: DUR,
    segments: 28,
    path: (s, u) => silkPath(s, u, 0),
    head: spanHead,
    tail: spanTail,
    width: spanWidth,
    taper: (s) => 0.84 + 0.16 * Math.sin(Math.PI * s) ** 0.45,
    color: ['primary', 'secondary', 'primary'],
    alpha: spanAlpha,
    glow: 0.45,
  });

  // Twin woven selvedge border hems along both edges of the silk tongue in vivid accent + core.
  for (const edgeSign of [-1, 1] as const) {
    fx.ribbon({
      name: 'silkSpan',
      dur: DUR,
      segments: 26,
      path: (s, u) => silkPath(s, u, edgeSign),
      head: spanHead,
      tail: spanTail,
      width: (u) => spanWidth(u) * 0.24,
      taper: (s) => 0.82 + 0.18 * Math.sin(Math.PI * s) ** 0.45,
      color: ['accent', 'accent', 'core'],
      alpha: (u) => spanAlpha(u) * (flat ? 1 : 0.95),
      glow: 0.72,
    });
  }

  // ---- 4. Soft gliding silk sheen wave & table-lip bend gleam (`sheen`).
  const sheenHead = (u: number): number => {
    if (u <= peelStart + 0.04) return 0;
    const t = Math.min(1, (u - (peelStart + 0.04)) / (peelSpan * 0.95));
    return Math.min(spanHead(u), ease.out(t));
  };
  const sheenTail = (u: number): number => {
    const h = sheenHead(u);
    return Math.max(spanTail(u), h - (0.28 + 0.14 * Math.min(1.6, sheenStr)));
  };
  fx.ribbon({
    name: 'sheen',
    dur: DUR,
    segments: 20,
    path: (s, u) => silkPath(s, u, 0),
    head: sheenHead,
    tail: sheenTail,
    width: (u) => spanWidth(u) * (0.34 + 0.18 * Math.min(1.6, sheenStr)),
    taper: (s) => Math.sin(Math.PI * s) ** 0.7,
    color: ['accent', 'core', 'accent'],
    alpha: (u) => {
      if (u <= peelStart + 0.04 || u >= 0.8) return 0;
      const env = u < 0.64 ? 1 : Math.max(0, 1 - (u - 0.64) / 0.16);
      return env * Math.min(1, 0.55 + 0.32 * sheenStr);
    },
    glow: Math.min(1, 0.6 + 0.35 * sheenStr),
  });

  // Crisp sheen glint ring right where the selvedge crests the brass lip of the table.
  const lipPos: Vec2 = [lipX + 0.06, tableY + 0.14];
  const lipQuad = (0.38 + 0.2 * sheenStr) * (clothW / 0.56);
  if (flat) {
    fx.shape(solidRing, {
      name: 'sheen',
      at: lipAt,
      dur: 0.28,
      pos: lipPos,
      size: lipQuad,
      color: 'accent',
      color2: 'core',
      glow: 0,
      p: {
        radius: ramp(0.16, 0.68, ease.outCubic),
        width: ramp(0.2, 0, ease.out),
      },
    });
  } else {
    fx.shape(ring, {
      name: 'sheen',
      at: lipAt,
      dur: 0.32,
      pos: lipPos,
      size: lipQuad,
      color: 'core',
      color2: 'accent',
      glow: Math.min(1, 0.6 + 0.35 * sheenStr),
      alpha: fall(0.2, ease.out),
      p: {
        radius: ramp(0.14, 0.62, ease.outCubic),
        width: ramp(0.18, 0.03, ease.outCubic),
      },
    });
  }

  fx.light({
    name: 'sheen',
    at: peelStart * DUR,
    dur: Math.max(0.35, DUR * 0.78 - peelStart * DUR),
    pos: [0, 0.06],
    color: 'primary',
    radius: reach * 1.25,
    intensity: keys([0, 0.25], [0.25, 0.7 * sheenStr], [0.72, 0.6 * sheenStr], [1, 0]),
  });

  // ---- 5. Sunlit bazaar dust & fine silk lint lifting off the bolt and settling off the lip (`motes`).
  if (fx.p.dustMotes > 0) {
    const liftCount = Math.max(2, Math.round(fx.p.dustMotes * 0.55 * k));
    const fallCount = Math.max(2, Math.round(fx.p.dustMotes * 0.45 * k));

    // Warm sunlit silk lint lifting gently above the turning bolt and sliding span (buoyant rise).
    fx.sprites({
      name: 'motes',
      at: peelStart * DUR,
      sprite: 'mote',
      count: liftCount,
      emit: Math.min(0.5, peelSpan * DUR * 0.85),
      life: [0.36, 0.62],
      from: { shape: 'line', from: [boltX + 0.1, boltY + 0.15], to: [lipX, tableY + 0.24] },
      dir: Math.PI / 2,
      spread: 1.5,
      speed: [0.25, 0.68],
      drag: 2.3,
      gravity: -0.95,
      size: [0.065, 0.115],
      sizeOver: bump(0.32),
      alphaOver: flat ? 1 : bump(0.35),
      color: ['core', 'accent'],
      glow: 0.82,
    });

    // Shimmering thread flecks / bazaar dust tumbling down over the table lip under real downward gravity.
    fx.sprites({
      name: 'motes',
      at: lipAt,
      sprite: 'spark',
      count: fallCount,
      emit: 0.14,
      life: [0.24, 0.38],
      from: { shape: 'box', w: 0.34, h: 0.22, at: [lipX + 0.16, tableY + 0.04] },
      dir: -Math.PI * 0.35,
      spread: 1.4,
      speed: [0.35, 0.95],
      drag: 1.4,
      gravity: 4.2,
      size: [0.055, 0.09],
      aspect: pixel ? [1.2, 1.6] : [1.6, 2.4],
      sizeOver: fall(0.32),
      alphaOver: flat ? 1 : fall(0.42),
      color: ['accent', 'primary'],
      glow: 0.72,
    });
  }

  // ---- 6. Sound and subtle tactile feel.
  fx.sound('whoosh', { at: peelStart * DUR, volume: 0.42, pitch: 1.2 * Math.sqrt(fx.p.unrollSpeed) });
  fx.sound('sparkle', { at: lipAt, volume: 0.42, pitch: 1.15 });
  if (!calm) {
    fx.feel({ at: lipAt, zoom: 0.01 });
  }
}

export default defineEffect({
  id: 'ambient.silk-bolt-unroll-caravan-bazaar',
  title: 'Selvedge tongue peels free',
  category: 'ambient',
  kind: 'peel',
  objects: ['tableLip', 'silkBolt'],
  source: 'silk-bolt-unroll-caravan-bazaar/selvedge-tongue-peels-free',
  use: 'The loose selvedge tongue of a wrapped silk bolt lifts from its wooden core, glides with a soft sheen over the lip of a bazaar counter and drapes down while the bolt begins to turn; place on a stall, cloth table or merchant reveal.',
  find: {
    en: ['silk bolt', 'cloth unroll', 'selvedge', 'caravan bazaar', 'fabric sheen', 'draping ribbon', 'merchant stall', 'woven silk'],
    zh: ['丝绸卷', '展开丝绸', '布边', '商队集市', '丝绸光泽', '绸缎垂落', '摊位布匹'],
  },
  events: ['chest.open', 'ui.select'],
  timing: 'once',
  duration: DUR,
  extent: 2.05,
  extentMax: 2.95,
  params: {
    unrollSpeed: {
      default: 1.0,
      min: 0.55,
      max: 1.85,
      about: 'Pace at which the loose silk edge peels off the bolt and slides over the table lip.',
    },
    sheenStrength: {
      default: 1.0,
      min: 0.25,
      max: 1.85,
      about: 'Brightness and fullness of the soft silk sheen gliding across the bolt and unrolled spans.',
    },
    clothWidth: {
      default: 0.56,
      min: 0.32,
      max: 0.82,
      about: 'Width of the unrolling silk cloth span and its woven selvedge borders in units.',
    },
    boltSize: {
      default: 0.62,
      min: 0.4,
      max: 0.86,
      about: 'Size of the wrapped silk bolt turning on its wooden core dowel in units.',
    },
    spanReach: {
      default: 1.85,
      min: 1.2,
      max: 2.5,
      about: 'Horizontal distance from the turning bolt across the carved counter lip in units.',
    },
    drapeDepth: {
      default: 0.88,
      min: 0.45,
      max: 1.38,
      about: 'How far the first span of silk cascades downward over the lip of the table in units.',
    },
    rippleAmp: {
      default: 1.0,
      min: 0.2,
      max: 1.85,
      about: 'Amplitude of the soft silken wave rippling along the sliding cloth.',
    },
    dustMotes: {
      default: 18,
      min: 0,
      max: 42,
      about: 'Sunlit bazaar dust and silk flecks lifting from the bolt and settling off the lip; 0 for none.',
    },
  },
  variants: {
    saffronBazaar: {
      about: 'Warm saffron-gold and crimson caravan silk sliding across a cedar stall with luminous amber sheen.',
      colors: ['#f5a623', '#a82c2c', '#fff0a6'],
      params: { sheenStrength: 1.45, dustMotes: 26 },
    },
    indigoDamask: {
      about: 'Deep Persian indigo and turquoise silk unrolling briskly with bold rippling folds and crisp selvedge.',
      colors: ['#3b6cff', '#1f2d7a', '#52f0ff'],
      params: { unrollSpeed: 1.5, clothWidth: 0.7, rippleAmp: 1.4 },
    },
    emeraldBrocade: {
      about: 'Wide jade-green ceremonial brocade with a heavy turning bolt, long drape and bright golden sheen.',
      colors: ['#2bd97c', '#146b48', '#ffe866'],
      params: { boltSize: 0.8, drapeDepth: 1.28, spanReach: 2.3 },
    },
    quietLinen: {
      about: 'A slow, understated bolt unroll with delicate sheen and no floating bazaar dust.',
      params: { unrollSpeed: 0.65, sheenStrength: 0.45, dustMotes: 0 },
      parts: { motes: { off: true } },
      volume: 0.55,
    },
    paperRoll: {
      about: 'A roll of ivory paper unwinds across a wooden table and curls just over the edge.',
      colors: ['#f6f4ee', '#eae7df', '#c6c1b6'],
      glow: 0,
      params: {
        unrollSpeed: 0.8, sheenStrength: 0.25, clothWidth: 0.67, boltSize: 0.67,
        spanReach: 2.28, drapeDepth: 0.45, rippleAmp: 0.2, dustMotes: 0,
      },
      parts: {
        tableLip: { colors: ['#af7650', '#62402c', '#ce9764'] },
        silkBolt: { colors: ['#f4f1e9', '#8e6449', '#fffdf5'] },
        sheen: { off: true },
      },
      volume: 0.25,
    },
    ribbonSwish: {
      about: 'A slender silk sash whipped swiftly over a compact counter lip with a light rustle.',
      params: { clothWidth: 0.36, unrollSpeed: 1.75, boltSize: 0.44, spanReach: 1.4 },
      pitch: 1.2,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
