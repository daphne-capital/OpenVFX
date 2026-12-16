import { clamp01, defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { boardingCarpet, latchGlint, stanchionPost } from '../../shapes/ambient-boarding-queue-lanes.ts';

type Params =
  | 'ropeWidth'
  | 'unspoolSpeed'
  | 'laneCount'
  | 'laneLength'
  | 'laneSpacing'
  | 'ropeSag'
  | 'carpetGlow'
  | 'dustMotes';

const DURATION = 2.0;
const DOWN = -Math.PI / 2;

/** Shared builder for full motion and reduced motion (`calm`). */
function make(fx: Fx<Params>, calm: boolean): void {
  const ropeW = fx.p.ropeWidth;
  const unspoolSpeed = fx.p.unspoolSpeed;
  const lanes = Math.round(fx.p.laneCount);
  const laneLen = fx.p.laneLength;
  const laneSpace = fx.p.laneSpacing;
  const ropeSag = fx.p.ropeSag;
  const carpetGlow = fx.p.carpetGlow;
  const dustCount = fx.p.dustMotes;
  const k = Math.sqrt(fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;

  const halfLen = laneLen * 0.5;
  const totalSpanY = (lanes - 1) * laneSpace;
  const vanishAt = DURATION - 0.14;
  // Staged clean close: ropes reel back into the stanchions first (reelStart..reelEnd), stanchions retract next,
  // and the carpet clears cleanly last so no loose ropes ever float outside a shrinking carpet!
  const reelStart = DURATION - 0.48;
  const reelEnd = DURATION - 0.3;
  const postCloseStart = DURATION - 0.36;
  const postCloseEnd = DURATION - 0.22;
  const carpetCloseStart = DURATION - 0.24;

  // Lane-by-lane unspool timing: each lane deploys in crisp succession, pulls taut, catches the overhead light,
  // and relaxes into a soft catenary sag before the whole boarding queue holds steady and reels neatly away.
  const baseRollDur = clamp01(0.36 / unspoolSpeed) * 0.85 + 0.14;
  const staggerStep = Math.min(0.22, Math.max(0.1, 0.52 / Math.max(lanes, 2) / Math.sqrt(unspoolSpeed)));
  const firstStart = 0.05;

  // Overall carpet emergence/close envelope.
  const carpetScale = (u: number): number => {
    const t = u * DURATION;
    if (t < 0.14) return ease.outCubic(t / 0.14);
    if (t <= carpetCloseStart) return 1;
    if (t >= vanishAt) return 0;
    return 1 - ease.in((t - carpetCloseStart) / Math.max(0.06, vanishAt - carpetCloseStart));
  };

  // ---- 1. Boarding hall chevron carpet (`laneCarpet`): floor stripes & directional chevrons lighting lane by lane.
  if (carpetGlow > 0.01) {
    const matHalfW = (halfLen + 0.24) / 0.76;
    const matHalfH = (totalSpanY * 0.5 + laneSpace * 0.62) / 0.72;
    const lastFinish = firstStart + (lanes - 1) * staggerStep + baseRollDur;
    fx.shape(boardingCarpet, {
      name: 'laneCarpet',
      dur: DURATION,
      pos: [0, -0.06],
      size: [
        (u) => (carpetScale(u) <= 0.01 ? 0 : matHalfW),
        (u) => (carpetScale(u) <= 0.01 ? 0 : matHalfH),
      ],
      color: 'secondary',
      color2: 'primary',
      color3: 'accent',
      glow: soft ? 0.34 : 0.08,
      p: {
        lanes,
        reveal: (u) => (calm ? ease.smooth(clamp01((u * DURATION) / 0.45)) : clamp01((u * DURATION - firstStart) / Math.max(0.2, lastFinish - firstStart))),
        glowAmt: carpetGlow,
        scale: carpetScale,
      },
    });
  }

  // ---- 2, 3, 4. Precompute lane geometry/timing, then emit all stanchions, all ropes (so ribbons batch into
  // one draw item), and all latch glints cleanly in back-to-front draw order.
  const postQuad = Math.min(0.5, Math.max(0.32, laneSpace * 0.5));
  const ropeAttachYOff = postQuad * 0.34;
  let finalLatchAt = firstStart + baseRollDur;

  const laneSpecs = Array.from({ length: lanes }, (_, i) => {
    const yBase = totalSpanY * 0.5 - i * laneSpace + laneSpace * 0.18;
    const dir = i % 2 === 0 ? 1 : -1;
    const xStart = -dir * halfLen;
    const xEnd = dir * halfLen;
    const laneStart = calm ? 0.05 + i * 0.05 : firstStart + i * staggerStep;
    const rollDur = calm ? 0.3 : baseRollDur;
    const latchAt = Math.min(reelStart - 0.16, laneStart + rollDur);
    finalLatchAt = Math.max(finalLatchAt, latchAt);
    return { i, yBase, xStart, xEnd, laneStart, rollDur, latchAt, ropeAttachY: yBase + ropeAttachYOff };
  });

  // ---- 2. Metallic stanchion posts (`stanchions`): set down in pairs just ahead of each rope.
  for (const lane of laneSpecs) {
    const postSpecs = [
      { x: lane.xStart, setAt: Math.max(0.02, lane.laneStart - 0.04), pulseAt: lane.laneStart + 0.04 },
      { x: lane.xEnd, setAt: Math.max(0.04, lane.laneStart + lane.rollDur * 0.38), pulseAt: lane.latchAt },
    ];
    for (const ps of postSpecs) {
      const postDur = Math.max(0.3, postCloseEnd - ps.setAt);
      const postScale = (u: number): number => {
        const t = ps.setAt + u * postDur;
        if (t < ps.setAt + 0.12) return ease.outBack(clamp01((t - ps.setAt) / 0.12));
        if (t <= postCloseStart) return 1;
        if (t >= postCloseEnd) return 0;
        return 1 - ease.in((t - postCloseStart) / Math.max(0.06, postCloseEnd - postCloseStart));
      };
      const postPulse = (u: number): number => {
        const t = ps.setAt + u * postDur;
        const dt = t - ps.pulseAt;
        if (dt < 0 || dt > 0.42) return 0.32;
        return 0.32 + 1.05 * Math.sin(clamp01(dt / 0.42) * Math.PI);
      };
      fx.shape(stanchionPost, {
        name: 'stanchions',
        at: ps.setAt,
        dur: postDur,
        pos: [ps.x, lane.yBase],
        size: (u) => (postScale(u) <= 0.01 ? 0 : postQuad),
        color: 'secondary',
        color2: 'accent',
        color3: 'core',
        glow: soft ? 0.48 : 0.12,
        p: {
          pulse: postPulse,
          scale: postScale,
        },
      });
    }
  }

  // ---- 3. Unspooling queue ropes (`laneRopes`): emitted contiguously so all lanes batch into one ribbon draw item.
  const widthVal = (flat ? ropeW * 1.18 : ropeW * 1.08) * (0.9 + 0.1 * k);
  for (const lane of laneSpecs) {
    const ropeDur = Math.max(0.34, reelEnd - lane.laneStart + 0.04);
    fx.ribbon({
      name: 'laneRopes',
      at: lane.laneStart,
      dur: ropeDur,
      path: (s, u) => {
        const t = lane.laneStart + u * ropeDur;
        const x = lane.xStart + (lane.xEnd - lane.xStart) * s;
        let sag = 0;
        if (calm) {
          sag = ropeSag * 0.85 * Math.sin(s * Math.PI);
        } else if (t < lane.latchAt) {
          const pRoll = clamp01((t - lane.laneStart) / Math.max(0.05, lane.rollDur));
          const unspoolWave = Math.sin(s * Math.PI * 2.5 - pRoll * Math.PI * 3) * 0.045 * (1 - pRoll);
          sag = (ropeSag * 0.14 + unspoolWave) * Math.sin(s * Math.PI);
        } else {
          const dt = t - lane.latchAt;
          const settle = ease.outCubic(clamp01(dt / 0.3));
          const bounce = Math.sin(clamp01(dt / 0.46) * Math.PI * 2) * Math.exp(-dt * 6.5) * 0.18;
          const reelTighten = t > reelStart ? 1 - 0.65 * clamp01((t - reelStart) / Math.max(0.06, reelEnd - reelStart)) : 1;
          sag = ropeSag * (0.08 + 0.92 * settle + bounce) * reelTighten * Math.sin(s * Math.PI);
        }
        return [x, lane.ropeAttachY - sag];
      },
      head: (u) => {
        const t = lane.laneStart + u * ropeDur;
        if (t >= reelEnd) return 0;
        if (t > reelStart) return 1 - ease.in(clamp01((t - reelStart) / Math.max(0.06, reelEnd - reelStart)));
        if (calm) return ease.outCubic(clamp01(u / 0.22));
        return ease.outCubic(clamp01((t - lane.laneStart) / Math.max(0.06, lane.rollDur)));
      },
      tail: 0,
      width: (u) => {
        const t = lane.laneStart + u * ropeDur;
        if (t >= reelEnd) return 0;
        const closeF = t > reelStart ? 1 - 0.55 * ease.in(clamp01((t - reelStart) / Math.max(0.06, reelEnd - reelStart))) : 1;
        const tautDt = Math.abs(t - lane.latchAt);
        const tautBoost = calm ? 0 : Math.max(0, 1 - tautDt / 0.12) * 0.24;
        return widthVal * (1 + tautBoost) * closeF;
      },
      taper: (s) => 0.84 + 0.16 * Math.sin(s * Math.PI),
      color: ['primary', 'core', 'accent'],
      alpha: (u) => {
        const t = lane.laneStart + u * ropeDur;
        if (t >= reelEnd) return 0;
        return flat ? 1 : 0.96;
      },
      glow: soft ? 0.68 : 0.18,
      segments: 18,
    });
  }

  // ---- 4. Overhead light latch glints (`latchRings`) & lane audio cues.
  const glintQuad = postQuad * 0.92;
  for (const lane of laneSpecs) {
    const glintDur = Math.min(0.32, Math.max(0.18, reelStart - lane.latchAt));
    fx.shape(latchGlint, {
      name: 'latchRings',
      at: lane.latchAt,
      dur: glintDur,
      pos: [lane.xEnd, lane.ropeAttachY],
      size: (u) => (u >= 0.95 ? 0 : glintQuad),
      color: 'primary',
      color2: 'core',
      color3: 'accent',
      glow: soft ? 0.88 : 0.24,
      p: {
        radius: (u) => 0.16 + 0.5 * ease.outCubic(u),
        width: (u) => 0.075 * (1 - u),
        starLen: (u) => (calm ? 0.32 : 0.56) * Math.sin(u * Math.PI),
        strength: (u) => (1 - ease.in(u)) * (calm ? 0.65 : 1),
      },
    });
    fx.sound('whoosh', { at: lane.laneStart, volume: 0.24, pitch: 0.9 + lane.i * 0.08 });
    fx.sound('pop', { at: lane.latchAt, volume: 0.34, pitch: 1.05 + lane.i * 0.1 });
  }

  // ---- 5. Sunlit hall dust motes (`hallDust`): fine dust stirred off the carpet as the ropes unroll and settle.
  // Driven by real light positive gravity so `gravity: 0`, `wind`, and `floor` all affect them naturally.
  if (dustCount > 0) {
    const dustSizeOver = pix
      ? keys([0, 0.35], [0.15, 1], [0.72, 0.78], [1, 0])
      : keys([0, 0.28], [0.15, 1], [0.78, 0.6], [1, 0]);
    const dustAlphaOver = pix ? undefined : fade(0.08, 0.35);

    fx.sprites({
      name: 'hallDust',
      at: firstStart + 0.04,
      sprite: 'mote',
      count: Math.max(4, Math.round(dustCount * k * (calm ? 0.5 : 1))),
      emit: Math.max(0.3, finalLatchAt - firstStart),
      life: [0.32, 0.56],
      from: { shape: 'box', w: laneLen * 0.92, h: Math.max(0.6, totalSpanY + 0.4), at: [0, 0.05] },
      dir: DOWN,
      spread: 1.1,
      speed: [0.15, 0.5],
      gravity: 1.3,
      drag: 2.0,
      wobble: { amp: 0.06, freq: 1.1 },
      size: [0.042, 0.075],
      sizeOver: dustSizeOver,
      alphaOver: dustAlphaOver,
      color: ['core', 'accent', 'primary'],
      glow: soft ? 0.85 : 0.24,
    });
  }

  // ---- 6. Overhead hall lighting (`light`): warms across the boarding lanes as the stanchions lock in place.
  fx.light({
    name: 'light',
    dur: DURATION,
    color: 'primary',
    intensity: (u) => carpetScale(u) * (0.45 + 0.55 * ease.out(clamp01((u * DURATION) / Math.max(0.2, finalLatchAt)))),
    radius: laneLen * 1.1 + 1.2,
  });

  // Final queue-ready chime and subtle camera settle beat.
  fx.sound('sparkle', { at: Math.min(reelStart - 0.05, finalLatchAt + 0.04), volume: 0.4, pitch: 1.15 });
  fx.feel({ at: finalLatchAt, shake: 0.035, zoom: 0.016 });
}

export default defineEffect({
  id: 'ambient.boarding-queue-lanes',
  title: 'Boarding Queue Lanes',
  category: 'ambient',
  kind: 'cord',
  objects: ['laneCarpet', 'stanchions', 'latchRings'],
  source: 'boarding-queue-lanes/amber-lane-rope-unspool',
  use: 'Stanchion posts set down and braided queue ropes unspool lane by lane across a boarding hall carpet, pulling taut in overhead light before sagging into plush curves; play where a queue or zone barrier opens.',
  find: {
    en: [
      'boarding queue',
      'stanchion',
      'velvet rope',
      'queue lanes',
      'airport gate',
      'rope unspool',
      'crowd barrier',
      'floor chevrons',
    ],
    zh: ['登机排队通道', '隔离柱', '礼宾绳', '排队护栏', '登机口', '地面箭头'],
  },
  events: ['level.start', 'checkpoint'],
  timing: 'once',
  duration: DURATION,
  extent: 2.1,
  // At max laneLength 3.6, laneCount 4 and laneSpacing 1.0, the chevron carpet mat reaches ~2.75 vertically and 2.68 horizontally.
  extentMax: 3.1,
  elemental: true,
  params: {
    ropeWidth: {
      default: 0.13,
      min: 0.065,
      max: 0.22,
      about: 'Thickness of each unspooling queue rope in units: 0.065 is a slim belt, 0.22 a plush velvet cord.',
    },
    unspoolSpeed: {
      default: 1,
      min: 0.55,
      max: 1.8,
      about: 'Speed at which each coiled rope unrolls across its lane before latching taut and sagging.',
    },
    laneCount: {
      default: 3,
      min: 2,
      max: 4,
      about: 'Number of serpentine boarding-queue lanes set up across the hall; rounded to a whole number.',
    },
    laneLength: {
      default: 2.6,
      min: 1.6,
      max: 3.6,
      about: 'Horizontal span of each boarding lane between left and right stanchion posts in units.',
    },
    laneSpacing: {
      default: 0.72,
      min: 0.48,
      max: 1.0,
      about: 'Vertical distance between adjacent boarding queue lanes in units.',
    },
    ropeSag: {
      default: 0.24,
      min: 0.08,
      max: 0.45,
      about: 'Depth in units of the soft catenary curve each rope sags into after pulling taut.',
    },
    carpetGlow: {
      default: 1,
      min: 0,
      max: 1.6,
      about: 'Visibility and brightness of the chevron-striped boarding hall carpet beneath the lanes; 0 for none.',
    },
    dustMotes: {
      default: 14,
      min: 0,
      max: 32,
      about: 'Sunlit hall dust motes stirred off the carpet as the ropes unspool; 0 for none.',
    },
  },
  variants: {
    amberGate: {
      about: 'Warm airport boarding hall: golden amber ropes unrolling over a deep navy chevron carpet with soft curves.',
      colors: ['#ffad2e', '#1e2f59', '#ffe580'],
      params: { ropeWidth: 0.13, ropeSag: 0.3, laneCount: 3 },
    },
    vipVelvet: {
      about: 'Plush crimson red-carpet queue: thick sagging velvet ropes across two wide lanes with slow brass stanchions.',
      colors: ['#e62e4d', '#3b1526', '#ffd066'],
      speed: 0.78,
      params: { laneCount: 2, ropeWidth: 0.18, ropeSag: 0.4, laneLength: 3.1 },
    },
    expressSecurity: {
      about: 'Brisk four-lane checkpoint: slim teal retractable belts snapping rapidly taut across four compact rows.',
      colors: ['#24d6c4', '#1d3347', '#b5fff6'],
      speed: 1.3,
      params: { laneCount: 4, ropeWidth: 0.065, unspoolSpeed: 1.65, ropeSag: 0.09, laneSpacing: 0.54 },
    },
    ropeOnly: {
      about: 'Bare-floor stanchions and braided ropes with no carpet mat and no drifting dust, ready over any game floor.',
      colors: ['#ff9233', '#2e2b42', '#fff0b8'],
      params: { carpetGlow: 0, ropeWidth: 0.14 },
      parts: { hallDust: { off: true } },
    },
    nightTerminal: {
      about: 'Late-night departure hall: wide illuminated cobalt lanes with bright floor chevrons and rich drifting dust.',
      colors: ['#4d9aff', '#1d1c45', '#a6e4ff'],
      params: { laneCount: 3, laneLength: 3.2, carpetGlow: 1.5, dustMotes: 28 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
