import { defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { coilSpool, scaleJoint } from '../../shapes/arcane-snake-coil-unspool.ts';

type Params =
  | 'unspoolSpeed'
  | 'ropeWidth'
  | 'jointCount'
  | 'ropeReach'
  | 'coilSize'
  | 'waveAmp'
  | 'scaleSparks'
  | 'dustMotes';

const DUR = 1.8;
const END = 1.62;

/** Smooth serpentine path peeling tangentially off the loosening coil shoulder and unspooling across the floor. */
function ropePoint(
  s: number,
  u: number,
  startX: number,
  startY: number,
  coilR: number,
  reach: number,
  joints: number,
  amp: number,
  calm: boolean,
): Vec2 {
  // Peel off the upper-right shoulder arc of the unwinding coil rather than its dead centre.
  const peelX = startX + coilR * 0.34 * (1 - Math.min(1, s * 2.5));
  const peelY = startY + coilR * 0.24 * (1 - Math.min(1, s * 2.5));
  const x = peelX + reach * s;
  // Drops smoothly from shoulder height down onto the stone floor (-0.24) as it unspools.
  const floorDrop = peelY - (startY + 0.24) * ease.out(Math.min(1, s * 1.45));
  const env = Math.sin(Math.min(1, s) * Math.PI) ** 0.70;
  const phase = calm ? 0 : u * 4.0;
  const wave = Math.sin(s * joints * Math.PI - phase) * amp * env;
  return [x, floorDrop + wave];
}

/** Local tangent angle along the serpentine rope so each articulated scale joint aligns with the flow. */
function ropeAngle(
  s: number,
  u: number,
  startX: number,
  startY: number,
  coilR: number,
  reach: number,
  joints: number,
  amp: number,
  calm: boolean,
): number {
  const ds = 0.015;
  const p0 = ropePoint(Math.max(0, s - ds), u, startX, startY, coilR, reach, joints, amp, calm);
  const p1 = ropePoint(Math.min(1, s + ds), u, startX, startY, coilR, reach, joints, amp, calm);
  return Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
}

function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const speed = fx.p.unspoolSpeed;
  const ropeW = fx.p.ropeWidth * (0.92 + 0.08 * k);
  const joints = Math.round(fx.p.jointCount);
  const reach = fx.p.ropeReach;
  const coilR = fx.p.coilSize * (0.92 + 0.08 * k);
  const amp = fx.p.waveAmp;

  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light';
  const hot: Role = lightBg ? 'accent' : 'core';

  const startX = -reach * 0.44;
  const startY = 0.22;

  // How quickly the ribbon head reaches full length (faster with higher unspoolSpeed).
  const leadEnd = Math.min(0.74, Math.max(0.28, 0.54 / speed));
  const tailStart = Math.min(0.72, leadEnd * 0.84 + 0.16);
  // The coiled shoulder stays warmly glowing until the last strand leaves it (right as tailStart pulls away).
  const coreFadeStart = Math.max(0.26, tailStart - 0.10);
  const coreFadeEnd = Math.min(0.86, tailStart + 0.14);

  // ---- 1. Loosening shiftling shoulder coil core ----
  const coreScale = (u: number): number => {
    if (u >= coreFadeEnd) return 0;
    let s = 1;
    if (u < 0.09) {
      s = 0.25 + 0.75 * ease.outBack(u / 0.09);
    } else if (u > coreFadeStart) {
      const q = Math.min(1, (u - coreFadeStart) / Math.max(coreFadeEnd - coreFadeStart, 0.10));
      s = 1 - ease.in(q);
    }
    if (flat && s < 0.25) return 0;
    return Math.max(0, s);
  };

  fx.shape(coilSpool, {
    name: 'coilCore', dur: END, pos: [startX, startY],
    size: (u) => coilR * coreScale(u),
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.80,
    alpha: flat
      ? (u) => (coreScale(u) > 0 ? 1 : 0)
      : (u) => {
        if (u >= coreFadeEnd) return 0;
        if (u < 0.08) return 0.15 + 0.85 * (u / 0.08);
        if (u > coreFadeStart) return Math.max(0, 1 - ease.in((u - coreFadeStart) / Math.max(coreFadeEnd - coreFadeStart, 0.10)));
        return 1;
      },
    p: {
      unwind: (u) => Math.min(1, ease.inOut(Math.min(1, u / Math.max(coreFadeEnd, 0.45)))),
      turns: 2.3 + 0.35 * joints,
      glow: 0.98 + 0.22 * k,
    },
  });

  // ---- 2. Unspooling serpentine rope of light (broad body ribbon + blazing inner thread) ----
  const ribbonHead = (u: number): number => ease.outCubic(Math.min(1, u / leadEnd));
  const ribbonTail = (u: number): number => {
    if (u <= tailStart) return 0;
    return ease.inOut(Math.min(1, (u - tailStart) / Math.max(0.88 - tailStart, 0.14)));
  };
  const ribbonWidthEnv = (u: number): number => {
    let env = 1;
    if (u < 0.08) env = 0.28 + 0.72 * ease.out(u / 0.08);
    else if (u > 0.68) env = Math.max(0, 1 - ease.in((u - 0.68) / 0.19));
    if (flat && env < 0.22) return 0;
    return env;
  };
  const ribbonAlpha = flat
    ? keys([0, 1], [0.85, 1], [0.88, 0])
    : keys([0, 0], [0.06, 0.96], [0.72, 0.92], [0.89, 0]);

  const bodyW = Math.max(ropeW, pix ? 0.13 : 0.09);
  fx.ribbon({
    name: 'unspoolRope', dur: END, segments: 40,
    path: (s, u) => ropePoint(s, u, startX, startY, coilR, reach, joints, amp, calm),
    head: ribbonHead,
    tail: ribbonTail,
    width: (u) => bodyW * ribbonWidthEnv(u),
    taper: (s) => 0.36 + 0.64 * Math.sin(s * Math.PI) ** 0.52,
    color: ['secondary', 'primary', 'secondary'],
    alpha: ribbonAlpha,
    glow: 0.68,
  });

  const threadW = Math.max(ropeW * 0.46, pix ? 0.072 : 0.048);
  fx.ribbon({
    name: 'lightThread', dur: END, segments: 40,
    path: (s, u) => ropePoint(s, u, startX, startY, coilR, reach, joints, amp, calm),
    head: ribbonHead,
    tail: ribbonTail,
    width: (u) => threadW * ribbonWidthEnv(u),
    taper: (s) => 0.28 + 0.72 * Math.sin(s * Math.PI) ** 0.45,
    color: ['accent', hot, 'accent'],
    alpha: ribbonAlpha,
    glow: 0.92,
  });

  // ---- 3. Articulated tangent-aligned scale-hinge nodes blooming along the unspooling bends ----
  const nodeR = Math.max(ropeW * 0.88, 0.165) * (0.92 + 0.08 * k);
  for (let j = 0; j < joints; j++) {
    const sPos = (j + 0.65) / (joints + 0.35);
    const hitU = Math.min(0.66, sPos * leadEnd);
    const leaveU = Math.min(0.87, tailStart + sPos * (0.87 - tailStart));
    const atT = hitU * END;
    const nodeDur = Math.max(0.28, (leaveU - hitU) * END);
    const nodeScale = (u: number): number => {
      let s = 1;
      if (u < 0.18) s = 0.2 + 0.8 * ease.outBack(u / 0.18);
      else if (u > 0.66) s = Math.max(0, 1 - ease.in((u - 0.66) / 0.32));
      if (flat && s < 0.24) return 0;
      return s;
    };

    fx.shape(scaleJoint, {
      name: 'jointNodes', at: atT, dur: nodeDur,
      pos: (u) => {
        const globalU = (atT + u * nodeDur) / END;
        return ropePoint(sPos, globalU, startX, startY, coilR, reach, joints, amp, calm);
      },
      size: (u) => nodeR * nodeScale(u),
      color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.84,
      alpha: flat ? (u) => (nodeScale(u) > 0 ? 1 : 0) : keys([0, 0.2], [0.16, 1], [0.70, 0.92], [1, 0]),
      p: {
        flash: (u) => 1.18 - 0.35 * u,
        spin: (u) => {
          const globalU = (atT + u * nodeDur) / END;
          return ropeAngle(sPos, globalU, startX, startY, coilR, reach, joints, amp, calm);
        },
      },
    });
  }

  // ---- 4. Shed scale glints falling toward the stone floor (real downward gravity) ----
  const sparkCount = Math.round(fx.p.scaleSparks * (calm ? 0.4 : 1) * fx.intensity);
  if (sparkCount > 0) {
    fx.sprites({
      name: 'scaleGlints', sprite: 'spark', at: 0.05, emit: Math.min(0.76, leadEnd * END), count: sparkCount,
      life: [0.28, 0.48],
      from: { shape: 'box', w: reach * 0.90, h: amp * 1.25 + 0.26, at: [startX + reach * 0.50, -0.02] },
      dir: -Math.PI / 2 + 0.22, spread: 1.05, speed: [0.35, 0.92], gravity: 2.4, drag: 1.1,
      rot: 'velocity', size: [0.046, 0.082], aspect: [2.1, 3.6],
      sizeOver: pix ? keys([0, 0.45], [0.18, 1], [0.74, 0.78], [1, 0]) : ramp(1, 0),
      alphaOver: flat ? undefined : fade(0.1, 0.36),
      color: [hot, 'accent', 'primary', 'secondary'], glow: 0.95,
    });
  }

  // ---- 5. Warm pale dust motes lifting off the loosening shoulder and floor trail (buoyant rise) ----
  const dustCount = Math.round(fx.p.dustMotes * (calm ? 0.45 : 1) * fx.intensity);
  if (dustCount > 0) {
    fx.sprites({
      name: 'shedDust', sprite: 'mote', at: 0.04, emit: Math.min(0.78, (leadEnd + 0.10) * END), count: dustCount,
      life: [0.32, 0.52],
      from: { shape: 'box', w: reach * 0.96, h: amp * 1.1 + 0.34, at: [startX + reach * 0.44, 0.0] },
      dir: Math.PI / 2, spread: 0.85, speed: [0.24, 0.56], gravity: -1.2, drag: 0.8,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.8 },
      size: [0.052, 0.098],
      sizeOver: pix ? keys([0, 0.4], [0.2, 1], [0.72, 0.8], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.74, 0.82], [1, 0]),
      alphaOver: flat ? undefined : fade(0.14, 0.34),
      color: ['secondary', 'primary', 'accent', hot], glow: 0.88,
    });
  }

  // ---- 6. Warm shoulder light + floor trail light ----
  fx.light({
    name: 'light', dur: END, pos: [startX, startY],
    color: 'primary', radius: coilR * 3.8,
    intensity: (u) => 1.05 * coreScale(u),
  });
  fx.light({
    name: 'light', dur: END,
    pos: [startX + reach * 0.58, -0.14],
    color: 'accent', radius: reach * 1.2,
    intensity: (u) => 0.9 * ribbonWidthEnv(u) * (0.75 + 0.25 * Math.sin(u * TAU * 2)),
  });

  // Soft magical unspool whoosh and hinge chimes.
  fx.feel({ shake: 0.04 * k, at: 0.02 });
  fx.sound('whoosh', { at: 0.02, volume: 0.38, pitch: 0.9 + 0.18 * speed });
  fx.sound('sparkle', { at: Math.min(0.85, leadEnd * END * 0.55), volume: 0.32, pitch: 1.05 });
}

export default defineEffect({
  id: 'arcane.snake-coil-unspool',
  title: 'Snake Coil Unspool',
  category: 'arcane',
  kind: 'cord',
  objects: ['coilCore'],
  source: 'snake-coil-unspool/shiftling-shoulder-loosen',
  use: 'A shapeshifter\'s coiled shoulder loosens and unspools into a serpentine ribbon of light across the floor with articulated scale-hinge glints and lifting dust; play for shapeshift transitions, arcane dodges, or serpent-coil casts.',
  find: {
    en: ['snake coil', 'unspool', 'shiftling', 'shapeshift', 'serpent ribbon', 'light rope', 'arcane coil', 'scale glint', 'unravel'],
    zh: ['蛇形解卷', '变形解开', '光带展开', '奥术蛇卷', '鳞片微光', '丝带蜿蜒'],
  },
  events: ['dash', 'teleport.out', 'spell.cast'],
  timing: 'once',
  duration: DUR,
  attack: 0.18,
  extent: 2.0,
  extentMax: 3.1,
  elemental: true,
  params: {
    unspoolSpeed: {
      default: 1, min: 0.55, max: 1.75,
      about: 'How fast the coiled shoulder loosens and unspools its ribbon of light across the stone floor.',
    },
    ropeWidth: {
      default: 0.28, min: 0.12, max: 0.46,
      about: 'Thickness of the unspooling serpentine ribbon of light, in world units.',
    },
    jointCount: {
      default: 4, min: 2, max: 7,
      about: 'Number of articulated scale-hinge bends and glowing joint nodes along the unspooled rope; rounded to a whole number.',
    },
    ropeReach: {
      default: 2.45, min: 1.35, max: 3.2,
      about: 'How far the unspooling serpentine ribbon stretches across the floor, in world units.',
    },
    coilSize: {
      default: 0.72, min: 0.36, max: 0.96,
      about: 'Radius of the loosening coiled shoulder silhouette before the last strand leaves it, in world units.',
    },
    waveAmp: {
      default: 0.40, min: 0.12, max: 0.64,
      about: 'Amplitude of the serpentine S-curve bends along the unspooling rope.',
    },
    scaleSparks: {
      default: 18, min: 0, max: 44,
      about: 'Glinting scale sparks shed along the unspooling rope joints; 0 for none.',
    },
    dustMotes: {
      default: 16, min: 0, max: 40,
      about: 'Warm luminous dust motes lifting off the loosening coil and floor trail; 0 for none.',
    },
  },
  variants: {
    paleShiftling: {
      about: 'Ethereal jade-silver shapeshifter unspooling gracefully across the floor with four luminous scale joints.',
      colors: ['#8ef2d4', '#2c5c7a', '#fff3b8'],
      params: { ropeWidth: 0.30, jointCount: 4, waveAmp: 0.42 },
    },
    viperWhip: {
      about: 'Fast crimson-amber serpentine lash unspooling rapidly into six tight coil-hinges with heavy scale sparks.',
      colors: ['#ff5733', '#7a1238', '#ffe066'],
      speed: 1.3,
      params: { unspoolSpeed: 1.55, jointCount: 6, ropeReach: 3.0, scaleSparks: 38, dustMotes: 8 },
    },
    silkRibbon: {
      about: 'Slow broad violet-rose ceremonial ribbon gliding across the floor in two wide sweeping arcs with no sparks.',
      colors: ['#d46bff', '#4a1b8c', '#ffd6f5'],
      speed: 0.78,
      params: { unspoolSpeed: 0.65, ropeWidth: 0.42, jointCount: 2, waveAmp: 0.54, scaleSparks: 0, dustMotes: 32 },
    },
    compactShed: {
      about: 'Tight emerald-gold shoulder unspool with a large coiled core, short reach and crisp articulated joints.',
      colors: ['#47e888', '#155940', '#d8ff7a'],
      params: { coilSize: 0.90, ropeReach: 1.55, jointCount: 3, dustMotes: 0 },
    },
    ropeWhip: {
      about: 'A tan rope whips out of a tight coil in a fast succession of bends.',
      colors: ['#a76934', '#693b22', '#c39154', '#dcb77d'],
      speed: 1.35, glow: 0,
      params: {
        unspoolSpeed: 1.26, ropeWidth: 0.18, jointCount: 4, ropeReach: 3.1,
        coilSize: 0.64, waveAmp: 0.48, scaleSparks: 0, dustMotes: 0,
      },
      parts: { jointNodes: { off: true }, light: { off: true } },
    },
    gardenHose: {
      about: 'A green hose slowly uncoils across the ground in a shallow S bend.',
      colors: ['#1a7849', '#123e37', '#5f9c56', '#7db169'],
      speed: 0.77, glow: 0,
      params: {
        unspoolSpeed: 0.7, ropeWidth: 0.26, jointCount: 2, ropeReach: 2.95,
        coilSize: 0.68, waveAmp: 0.24, scaleSparks: 0, dustMotes: 0,
      },
      parts: { jointNodes: { off: true }, light: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
