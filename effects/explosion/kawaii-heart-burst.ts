import { bump, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { heartRing, mochiCushion, plumpHeart } from '../../shapes/explosion-kawaii-heart-burst.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'puffSize'
  | 'pastelTint'
  | 'puffCount'
  | 'heartBounce'
  | 'cushionSize'
  | 'popDelay'
  | 'cloudPuffs'
  | 'starSparkles';

const DUR = 1.2;
const ROOM = 1.22;
const UP = Math.PI / 2;

function make(fx: Fx<Params>, calm: boolean): void {
  const S = fx.p.puffSize * Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  const pastel = fx.p.pastelTint;
  const bounce = calm ? 0.25 * fx.p.heartBounce : fx.p.heartBounce;
  const count = Math.round(fx.p.puffCount);
  const popU = fx.p.popDelay;
  const popAt = popU * DUR;
  const afterDur = DUR - popAt;
  const phase = fx.rand.next();

  // Cushion and heart world sizes
  const cushionQuad = 1.18 * S * fx.p.cushionSize;
  const heartQuad = 1.08 * S;
  const ringQuad = 1.62 * S * Math.max(0.88, fx.p.cushionSize * 0.95);
  const borderW = Math.max(0.062 * Math.sqrt(chunk), pix ? 0.09 / Math.max(cushionQuad, 0.5) : 0);

  // ====================================================================
  // 1. MOCHI CUSHION: plump pastel pillow beneath the inflating heart
  // ====================================================================
  const cushionDur = DUR * 0.9;
  const cushionPopU = popAt / cushionDur;
  const cushionSizeCurve = (u: number): number => {
    if (u < 0.16) return cushionQuad * (0.25 + 0.75 * ease.outBack(u / 0.16));
    if (u < cushionPopU) {
      // Gentle pillowy swell while the heart inflates on top of it
      const t = (u - 0.16) / Math.max(0.05, cushionPopU - 0.16);
      return cushionQuad * (1.0 + 0.08 * bounce * ease.inOut(t));
    }
    const post = (u - cushionPopU) / Math.max(0.05, 1 - cushionPopU);
    if (post < 0.22) {
      // Bouncy recoil puff right when the heart pops
      return cushionQuad * (1.08 + 0.07 * bounce * Math.sin((post / 0.22) * Math.PI));
    }
    if (post < 0.62) {
      return cushionQuad * (1.06 - 0.04 * ((post - 0.22) / 0.4));
    }
    const shrink = (post - 0.62) / 0.38;
    const s = 1.02 * (1 - ease.inCubic(Math.min(1, shrink)));
    return flat && s < 0.24 ? 0 : cushionQuad * s;
  };
  const cushionSquash = (u: number): number => {
    if (u < cushionPopU) {
      return 0.24 * bounce * Math.sin(u * Math.PI * 3);
    }
    const post = (u - cushionPopU) / Math.max(0.05, 1 - cushionPopU);
    return 0.42 * bounce * Math.exp(-5.5 * post) * Math.cos(post * TAU * 1.5);
  };

  fx.shape(mochiCushion, {
    name: 'cushion', dur: cushionDur,
    size: cushionSizeCurve,
    color: 'secondary', color2: 'primary', color3: 'core', glow: 0.05,
    p: { radius: 0.74, squash: cushionSquash, pastel, border: borderW },
  });

  // ====================================================================
  // 2. INFLATING HEART: plump kawaii balloon heart swelling until pop
  // ====================================================================
  const heartSizeCurve = (u: number): number => {
    if (u >= 0.995) return 0;
    const grow = 0.26 + 0.86 * ease.outCubic(u);
    const taut = u > 0.78 ? 0.12 * bounce * ease.out((u - 0.78) / 0.22) : 0;
    return heartQuad * (grow + taut);
  };
  const heartSquash = (u: number): number => {
    // Playful balloon-breath squash and stretch during inflation, taut puff just before pop
    const breath = 0.36 * bounce * Math.sin(u * Math.PI * 2.5);
    const swell = u > 0.72 ? -0.22 * bounce * ease.out((u - 0.72) / 0.28) : 0;
    return breath + swell;
  };

  fx.shape(plumpHeart, {
    name: 'heart', dur: popAt,
    size: heartSizeCurve,
    color: 'primary', color2: 'accent', color3: 'core', glow: 0.35,
    p: {
      scale: 0.95,
      squash: heartSquash,
      pastel,
      tension: ramp(0, 0.9, ease.in),
    },
  });

  // ====================================================================
  // 3. POP RING & FLASH: joyful puff ring right at the pop moment
  // ====================================================================
  const popRingDur = Math.min(0.26, afterDur * 0.62);
  if (soft && !calm) {
    fx.shape(glow, {
      name: 'popRing', at: popAt, dur: Math.min(0.14, afterDur * 0.35),
      size: ramp(0.75 * S, 1.35 * S, ease.outCubic),
      color: 'accent', color2: 'core', glow: 1,
      alpha: fall(0.2, ease.out),
      p: { power: 1.8 },
    });
  }
  if (flat) {
    fx.shape(solidRing, {
      name: 'popRing', at: popAt, dur: popRingDur,
      size: ringQuad, color: 'accent', color2: 'core', glow: 0,
      p: { radius: ramp(0.22, 0.94, ease.outCubic), width: ramp(0.15 * Math.sqrt(chunk), 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'popRing', at: popAt, dur: popRingDur,
      size: ringQuad * ROOM, color: 'accent', color2: 'core', glow: 1,
      alpha: fall(0.18, ease.out),
      p: { radius: ramp(0.2 / ROOM, 0.94 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.04 / ROOM, ease.out) },
    });
  }
  fx.light({
    name: 'popRing', at: popAt, dur: Math.min(0.38, afterDur * 0.85),
    color: 'accent', radius: 3.2 * S,
    intensity: keys([0, 1.5], [0.25, 1.0], [1, 0]),
  });

  // ====================================================================
  // 4. MINI HEARTS RING: tiny pale hearts drifting out to cushion's edge
  // ====================================================================
  const miniDur = afterDur * 0.86;
  const miniQuad = cushionQuad * 1.24;
  // Settle radius lands neatly along the cushion's outer edge (~0.70 of miniQuad)
  const settleR = 0.7;
  const heartBaseSize = Math.min(0.3, Math.max(0.18, 2.2 / count)) * (flat ? Math.sqrt(chunk) * 0.92 : 1);
  const miniHeartSize = (u: number): number => {
    if (u < 0.14) return heartBaseSize * (0.45 + 0.55 * ease.outBack(u / 0.14));
    if (u < 0.68) return heartBaseSize * (1.0 + 0.08 * bounce * Math.sin(((u - 0.14) / 0.54) * Math.PI));
    const s = 1 - ease.inCubic((u - 0.68) / 0.32);
    return flat && s < 0.36 ? 0 : heartBaseSize * s;
  };

  fx.shape(heartRing, {
    name: 'miniHearts', at: popAt, dur: miniDur,
    size: miniQuad,
    color: 'accent', color2: 'primary', color3: 'core', glow: 0.65,
    p: {
      radius: ramp(0.18, settleR, ease.outBack),
      count,
      heartSize: miniHeartSize,
      turn: calm ? phase : ramp(phase, phase + 0.08, ease.outCubic),
      pastel,
    },
  });

  // ====================================================================
  // 5. CLOUD PUFFS: soft marshmallow air puffs popping outside cushion
  // ====================================================================
  const emitWin = Math.min(0.08, afterDur * 0.15);
  const puffLife: [number, number] = [afterDur * 0.45, afterDur * 0.76];
  if (fx.p.cloudPuffs > 0) {
    const pScale = S * (flat ? 0.68 : 1.0);
    fx.sprites({
      name: 'puffs', at: popAt, sprite: 'puff',
      count: fx.p.cloudPuffs * n, emit: emitWin, life: puffLife,
      from: { shape: 'ring', r: 0.56 * S },
      speed: [2.2 * S, 3.8 * S], drag: 2.3,
      // Buoyant marshmallow puffs drift gently upward (scaled by io.gravity)
      gravity: -1.15 * S,
      wobble: calm ? undefined : { amp: 0.1, freq: 1.8 },
      size: [0.16 * pScale, 0.27 * pScale],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.72, 0.85], [1, 0]) : keys([0, 0.45], [0.22, 1], [0.75, 0.9], [1, 0.15]),
      alpha: flat ? 0.9 : 0.78,
      alphaOver: pix ? undefined : fade(0.08, 0.42),
      color: ['core', 'primary', 'secondary'], glow: 0.65,
    });
  }

  // ====================================================================
  // 6. STAR SPARKLES: twinkling kawaii stars & falling candy petals
  // ====================================================================
  if (fx.p.starSparkles > 0) {
    const sparkLife: [number, number] = [afterDur * 0.42, afterDur * 0.76];
    fx.sprites({
      name: 'sparkles', at: popAt, sprite: 'flare',
      count: fx.p.starSparkles * 0.6 * n, emit: emitWin, life: sparkLife,
      from: { shape: 'ring', r: 0.54 * S },
      speed: [2.5 * S, 4.6 * S], drag: 2.1,
      gravity: 2.2 * S,
      size: [0.13 * S, 0.22 * S],
      sizeOver: pix ? keys([0, 0.5], [0.2, 1], [0.72, 0.85], [1, 0]) : bump(0.28),
      alphaOver: pix ? undefined : fade(0.06, 0.38),
      spin: calm || pix ? 0 : [-4, 4],
      color: ['core', 'accent', 'primary'], glow: 0.95,
    });
    fx.sprites({
      name: 'sparkles', at: popAt + 0.02, sprite: 'petal',
      count: fx.p.starSparkles * 0.4 * n, emit: emitWin, life: [afterDur * 0.4, afterDur * 0.72],
      from: { shape: 'ring', r: 0.52 * S },
      dir: UP, spread: 2.8, speed: [2.0 * S, 3.8 * S], drag: 1.8,
      // Candy petals tumble gently down under real gravity
      gravity: 3.4 * S,
      size: [0.09 * S, 0.15 * S], aspect: [1.2, 1.7],
      rot: pix ? 0 : [0, TAU], spin: calm || pix ? 0 : [-5, 5],
      sizeOver: pix ? keys([0, 0.6], [0.25, 1], [0.75, 0.85], [1, 0]) : fall(0.55),
      alphaOver: pix ? undefined : fall(0.55),
      color: ['accent', 'primary'], glow: 0.65,
    });
  }

  // ====================================================================
  // SOUND & CAMERA FEEL
  // ====================================================================
  fx.sound('rise', { volume: 0.42, pitch: 1.25 });
  fx.sound('pop', { at: popAt, volume: 0.78, pitch: 1.18 });
  fx.sound('sparkle', { at: popAt + 0.04, volume: 0.55, pitch: 1.1 });

  if (!calm) {
    fx.feel({ at: popAt, shake: 0.08 * Math.min(1.5, fx.p.heartBounce), zoom: 0.018 });
  }
}

export default defineEffect({
  id: 'explosion.kawaii-heart-burst',
  title: 'Kawaii Heart Burst',
  category: 'explosion',
  source: 'kawaii-heart-burst/mochi-heart-puff',
  use: 'A plump pastel heart inflates on a round mochi cushion, gives a joyful puff and scatters a ring of tiny hearts along the cushion edge; play on cute pickups, cheers, charms or cheerful pops.',
  find: {
    en: [
      'kawaii heart', 'heart burst', 'mochi puff', 'cute pop', 'pastel heart', 'heart explosion',
      'love burst', 'charm pop', 'cartoon hearts', 'blush pop', 'candy burst', 'squash stretch',
    ],
    zh: ['可爱爱心爆发', '糯米糍爱心', '粉彩心形', 'Q萌爆炸', '爱心泡泡', '治愈弹出', '卡通星星爱心'],
  },
  events: ['pickup.health', 'reward.big', 'ui.confirm'],
  timing: 'once',
  duration: DUR,
  extent: 1.85,
  // At puffSize 1.75, cushionSize 1.45, heartBounce 2.0 and early popDelay, cushion, pop ring and drifting sparkles reach ~4.76 units.
  extentMax: 4.8,
  elemental: true,
  params: {
    puffSize: {
      default: 1.0, min: 0.55, max: 1.75,
      about: 'Overall size of the mochi cushion, inflating heart and burst spread in units.',
    },
    pastelTint: {
      default: 0.55, min: 0, max: 1,
      about: 'How softly pastel-blended the cushion and hearts are: 0 is vivid candy colour, 1 is airy cream-pastel.',
    },
    puffCount: {
      default: 8, min: 4, max: 14,
      about: 'Number of tiny hearts in the ring that drifts out to settle along the cushion edge; rounded to a whole number.',
    },
    heartBounce: {
      default: 1.0, min: 0.2, max: 2.0,
      about: 'How strongly the inflating heart and cushion squash and stretch before popping.',
    },
    cushionSize: {
      default: 1.0, min: 0.65, max: 1.45,
      about: 'Width of the round mochi cushion behind the heart, as a share of the burst size.',
    },
    popDelay: {
      default: 0.45, min: 0.28, max: 0.62,
      about: 'When the inflating heart pops as a share of the burst duration: 0.28 snaps early, 0.62 swells longer.',
    },
    cloudPuffs: {
      default: 12, min: 0, max: 28,
      about: 'Soft marshmallow air puffs floating outward when the heart pops; 0 for none.',
    },
    starSparkles: {
      default: 14, min: 0, max: 32,
      about: 'Twinkling candy stars and heart-burst petals scattered on the pop; 0 for none.',
    },
  },
  variants: {
    strawberryMochi: {
      about: 'A sweet strawberry-cream pop: soft pastel pink and warm cream with twelve drifting mini hearts and airy puffs.',
      colors: ['#ff7eb3', '#ffd6e7', '#fff0a6'],
      params: { pastelTint: 0.85, puffCount: 12, cloudPuffs: 22, cushionSize: 1.2 },
    },
    bubblegumPop: {
      about: 'A snappy, vivid bubblegum pop that bursts early with lively squash-and-stretch and bright sparkles.',
      colors: ['#ff2d95', '#7b3dff', '#5ef2ff'],
      speed: 1.35,
      params: { pastelTint: 0.1, popDelay: 0.3, heartBounce: 1.8, starSparkles: 28 },
    },
    mintSherbet: {
      about: 'A cool pastel mint and lemon-cream puff with a wide cushion and gentle floating clouds, without sparkles.',
      colors: ['#63e6be', '#b8f2e6', '#ffe066'],
      params: { cushionSize: 1.35, puffCount: 10, cloudPuffs: 24, starSparkles: 0 },
      parts: { sparkles: { off: true } },
    },
    pocketHeart: {
      about: 'A compact, quick, quiet heart puff for a UI tap or small pickup, with six mini hearts and no cloud puffs.',
      params: { puffSize: 0.6, puffCount: 6, cloudPuffs: 0, starSparkles: 8, popDelay: 0.34 },
      parts: { puffs: { off: true } },
      volume: 0.6, shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
