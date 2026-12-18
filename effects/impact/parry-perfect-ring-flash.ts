import { defineEffect, ease, fall, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { screenTint } from '../../shapes/basic.ts';
import { parryCrossStar, parryGongRing } from '../../shapes/impact-parry-perfect-ring-flash.ts';

type Param =
  | 'ringRadius'
  | 'ringThickness'
  | 'fadeSpeed'
  | 'shiver'
  | 'starSize'
  | 'tilt'
  | 'echoScale'
  | 'sparks'
  | 'glints';

const DURATION = 0.42;
// Keep the expanding ring inside 0.72 of its quad so standing-wave shiver and soft halo never clip the quad border.
const RING_MAX = 0.72;

/** Shared builder for normal and reduced-motion (`calm`) plays. */
function buildParry(fx: Fx<Param>, calm: boolean): void {
  const { ringRadius, ringThickness, fadeSpeed, shiver, starSize, tilt, echoScale } = fx.p;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const px = fx.look.theme.pixel;

  const own = (part: string): boolean => fx.recoloured(part, true);
  const hot = (part: string): Role => (own(part) ? 'primary' : 'core');

  // 1. Primary brass-gong parry ring: snaps open from blade contact, sharpens as it grows, shivers and thins cleanly away.
  const ringDur = Math.max(0.19, Math.min(0.36, 0.31 / fadeSpeed));
  const ringQuad = (ringRadius / RING_MAX) * (0.86 + 0.14 * k);
  const baseW = Math.min(0.18, ringThickness * RING_MAX * (flat ? Math.min(1.45, fx.look.chunk) : 1));
  const shiverAmp = calm ? 0 : 0.0046 * shiver;
  const ringRadiusCurve = (u: number): number => lerp(0.14, RING_MAX, ease.outExpo(u));
  const ringWidthCurve = (u: number): number => {
    const w = baseW * (1 - ease.in(Math.min(1, u / 0.88)));
    return flat && w < 0.022 ? 0 : Math.max(0, w);
  };

  fx.shape(parryGongRing, {
    name: 'gongRing',
    dur: ringDur,
    size: ringQuad,
    color: 'primary',
    color2: hot('gongRing'),
    color3: 'accent',
    glow: soft ? 0.92 : 0.15,
    alpha: flat ? 1 : keys([0, 1], [0.55, 0.96], [0.9, 0]),
    p: {
      radius: ringRadiusCurve,
      width: ringWidthCurve,
      shiver: (u) => shiverAmp * (1 - u * 0.55),
      nodes: 12,
      sharp: ramp(0.1, 1, ease.outCubic),
      px,
    },
  });

  // 2. Harmonic trailing echo ring: follows closely behind in secondary/accent, carrying the gong's overtone.
  if (echoScale > 0.005) {
    const echoAt = 0.036;
    const echoDur = Math.max(0.17, Math.min(0.33, ringDur * 0.85));
    const echoQuad = ringQuad * Math.max(0.45, echoScale);
    const echoW = Math.min(0.15, baseW * 0.84);
    fx.shape(parryGongRing, {
      name: 'echoRing',
      at: echoAt,
      dur: echoDur,
      size: echoQuad,
      color: 'secondary',
      color2: 'accent',
      color3: 'primary',
      glow: soft ? 0.8 : 0.1,
      alpha: flat ? 1 : keys([0, 0.95], [0.48, 0.8], [0.88, 0]),
      p: {
        radius: (u) => lerp(0.1, RING_MAX, ease.outCubic(u)),
        width: (u) => {
          const w = echoW * (1 - ease.in(Math.min(1, u / 0.86)));
          return flat && w < 0.022 ? 0 : Math.max(0, w);
        },
        shiver: (u) => shiverAmp * 1.2 * (1 - u * 0.5),
        nodes: 16,
        sharp: ramp(0.2, 1, ease.outCubic),
        px,
      },
    });
  }

  // 3. Dramatic four-point blade-clash glint star flashing wide across the point of parry contact.
  const starDur = Math.max(0.16, Math.min(0.26, 0.22 / Math.sqrt(fadeSpeed)));
  const starQuad = starSize * 1.18 * (0.86 + 0.14 * k);
  const starRot = tilt + fx.rand.range(-0.08, 0.08);
  fx.shape(parryCrossStar, {
    name: 'clashStar',
    dur: starDur,
    size: (u) => starQuad * (calm ? 0.78 + 0.22 * ease.outCubic(u) : 0.36 + 0.64 * ease.outExpo(u)),
    color: 'primary',
    color2: hot('clashStar'),
    color3: 'accent',
    glow: soft ? 0.95 : 0.15,
    alpha: flat ? 1 : keys([0, 1], [0.45, 0.92], [0.88, 0]),
    p: {
      angle: starRot,
      pinch: (u) => {
        const p = keys([0, 1.15], [0.22, 1], [0.82, 0])(u);
        return flat && p < 0.3 ? 0 : p;
      },
      px,
    },
  });

  // 4. Twin bold opposing deflection slip-arcs sweeping around the parry ring in secondary and accent.
  const arcDur = Math.max(0.18, Math.min(0.34, ringDur * 0.84));
  const arcSpan = 1.75;
  const arcW = (0.24 + 0.05 * k) * Math.min(1.25, Math.max(0.75, ringRadius / 1.85));
  const arcHead = calm ? 0.85 : ramp(0.08, 1, ease.outQuint);
  const arcTail = calm ? 0.15 : keys([0, 0], [0.25, 0], [0.86, 1]);
  const arcWidthCurve = keys([0, arcW * 1.08], [0.32, arcW * 0.88], [0.84, 0]);
  for (const side of [0, Math.PI]) {
    const baseAngle = tilt + side;
    const arcPath = (s: number, u: number): [number, number] => {
      const a = baseAngle + lerp(-arcSpan * 0.5, arcSpan * 0.5, s);
      const r = ringRadius * (0.3 + 0.64 * ease.outCubic(u)) * (0.88 + 0.12 * k);
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    fx.ribbon({
      name: 'deflectArcs',
      at: 0.012,
      dur: arcDur,
      path: arcPath,
      head: arcHead,
      tail: arcTail,
      width: arcWidthCurve,
      taper: (s) => Math.sin(Math.min(1, Math.max(0, s)) * Math.PI) ** 0.58,
      color: own('deflectArcs') ? ['secondary', 'primary', 'primary'] : soft ? ['secondary', 'accent', hot('deflectArcs')] : 'secondary',
      alpha: flat ? 1 : fall(0.65),
      glow: soft ? 0.88 : 0.15,
      segments: 20,
    });
  }

  // 5. Fierce bilateral steel-on-steel spark fan shearing past the gong ring under real gravity.
  if (fx.p.sparks >= 1) {
    const halfCount = fx.p.sparks * 0.5 * n;
    const maxSpeed = 6.2 + ringRadius * 1.85;
    for (const side of [0, Math.PI]) {
      fx.sprites({
        name: 'sparks',
        sprite: 'spark',
        at: 0.008,
        count: halfCount,
        emit: 0.02,
        life: [0.14, 0.27],
        from: { shape: 'disc', r: 0.18 },
        dir: tilt + side,
        spread: 1.15,
        speed: [maxSpeed * 0.48 * k, maxSpeed * k],
        drag: 4.2,
        gravity: 10.5,
        size: pix ? [0.065, 0.105] : [0.072, 0.118],
        aspect: pix ? [1, 1.2] : [2.8, 5.2],
        sizeOver: pix ? keys([0, 0.5], [0.15, 1], [0.7, 0.78], [1, 0]) : fall(0.28),
        alphaOver: pix ? undefined : fall(0.45),
        color: own('sparks') ? ['primary', 'secondary', 'accent'] : soft ? ['core', 'accent', 'primary'] : ['accent', 'primary', 'secondary'],
        glow: 1,
      });
    }
  }

  // 6. Ringing chime glints popping along the expanding gong rim and lifting gently.
  if (fx.p.glints >= 1) {
    fx.sprites({
      name: 'glints',
      sprite: 'flare',
      at: 0.025,
      count: fx.p.glints * n,
      emit: 0.04,
      life: [0.14, 0.24],
      from: { shape: 'ring', r: ringRadius * 0.58 },
      spread: 6.28,
      speed: [1.2 * k, 2.8 * k],
      drag: 3.2,
      gravity: -2.2,
      size: [0.1, 0.17],
      sizeOver: pix ? keys([0, 0.45], [0.2, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.25], [0.2, 1], [0.65, 0.85], [1, 0]),
      alphaOver: pix ? undefined : fall(0.5),
      color: own('glints') ? ['primary', 'secondary'] : ['accent', 'secondary'],
      glow: soft ? 0.92 : 0.15,
    });
  }

  // 7. Single crisp parry punctuation flash (omitted in reduced motion and over light backdrops).
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, {
      name: 'flash',
      dur: 0.07,
      flash: true,
      color: hot('flash'),
      alpha: keys([0, 0.24], [0.3, 0.12], [1, 0]),
    });
  }

  // 8. Bright contact light pulsing on parry impact and ringing down with the gong.
  fx.light({
    name: 'light',
    dur: Math.min(0.36, ringDur + 0.03),
    color: 'primary',
    intensity: keys([0, 2.6 * k], [0.2, 1.4 * k], [0.65, 0.55 * k], [1, 0]),
    radius: ringRadius * 2.4,
  });

  if (!calm) {
    fx.feel({ at: 0, shake: 0.22, hitstop: 65, zoom: 0.04 });
  }
  fx.sound('hit', { at: 0, pitch: 1.45, volume: 0.85 });
  fx.sound('sparkle', { at: 0.02, pitch: 1.2, volume: 0.9 });
  fx.sound('whoosh', { at: 0.04, pitch: 1.35, volume: 0.45 });
}

export default defineEffect({
  id: 'impact.parry-perfect-ring-flash',
  title: 'Parry Perfect Ring Flash',
  category: 'impact',
  kind: 'rings',
  objects: [],
  use: 'Reward a perfectly timed blade or shield parry: place at weapon contact for a sharpening gong ring flash, four-point clash glint and shearing spark fan.',
  find: {
    en: ['parry', 'perfect parry', 'deflect', 'gong ring', 'parry flash', 'guard counter', 'blade clash', 'riposte'],
    zh: ['弹反', '完美格挡', '招架闪光', '格挡光环', '拼刀火花'],
  },
  events: ['hit.blocked', 'hit.crit'],
  timing: 'once',
  duration: DURATION,
  extent: 2.8,
  extentMax: 4.9,
  elemental: true,
  params: {
    ringRadius: {
      default: 1.85,
      min: 0.9,
      max: 3,
      about: 'Outer radius of the expanding gong parry ring in units.',
    },
    ringThickness: {
      default: 0.11,
      min: 0.04,
      max: 0.22,
      about: 'Starting thickness of the parry ring as a share of its radius: 0.04 is a razor thread, 0.22 a heavy gong wave.',
    },
    fadeSpeed: {
      default: 1,
      min: 0.65,
      max: 1.6,
      about: 'How rapidly the parry ring and its echo thin away to nothing: 0.65 lingers like a deep gong, 1.6 snaps shut in a few frames.',
    },
    shiver: {
      default: 1,
      min: 0,
      max: 2.2,
      about: 'Harmonic standing-wave vibration rippling around the struck gong ring; 0 leaves a pure smooth hoop.',
    },
    starSize: {
      default: 1.95,
      min: 0.8,
      max: 2.8,
      about: 'Span of the four-point blade-clash glint star at the contact point, in units.',
    },
    tilt: {
      default: 0.35,
      min: -1.2,
      max: 1.2,
      about: 'Angle in radians of the blade-clash star, deflection arcs and bilateral spark fan.',
    },
    echoScale: {
      default: 0.78,
      min: 0,
      max: 1.1,
      about: 'Size of the trailing harmonic echo ring relative to the main ring; 0 for none.',
    },
    sparks: {
      default: 22,
      min: 0,
      max: 44,
      about: 'Metallic parry sparks shearing off the blade contact point; 0 for none.',
    },
    glints: {
      default: 10,
      min: 0,
      max: 22,
      about: 'Ringing chime glints popping along the expanding gong rim; 0 for none.',
    },
  },
  variants: {
    brassGong: {
      about: 'A resonant gilded gong parry: warm brass-gold rings with deep standing-wave shiver and a slow, singing fade.',
      colors: ['#ffe27a', '#c97a16', '#fff6cc'],
      params: { ringRadius: 2.35, ringThickness: 0.14, fadeSpeed: 0.72, shiver: 1.8, echoScale: 0.95 },
    },
    steelGuard: {
      about: 'A razor-crisp cold-steel deflection: narrow icy-white ring, snapping fast fade, long clash star and fierce spark fan.',
      colors: ['#dff4ff', '#4b86c9', '#7ef0ff'],
      params: { ringThickness: 0.06, fadeSpeed: 1.45, shiver: 0.25, starSize: 2.5, sparks: 36, echoScale: 0 },
      parts: { echoRing: { off: true } },
    },
    royalCounter: {
      about: 'A dramatic counter-parry burst: crimson-violet rings, steeply tilted deflection arcs and boosted hitstop feel.',
      colors: ['#ff3d7f', '#6b1cff', '#ffd84a'],
      params: { ringRadius: 2.5, tilt: -0.75, echoScale: 1.05, sparks: 32, glints: 18 },
      hitstop: 1.4,
      shake: 1.5,
    },
    jadeChi: {
      about: 'A serene martial deflection: emerald-cyan harmonic rings with smooth shiver, floating chime glints and no harsh flash.',
      colors: ['#36f5a8', '#0e7a6d', '#c2ffe8'],
      speed: 0.85,
      params: { ringThickness: 0.15, shiver: 1.4, glints: 20, sparks: 8 },
      parts: { flash: { off: true } },
    },
    ghostShieldEcho: {
      about: 'A pale mint shield flashes at the parry point as a lavender echo ripples out behind its rim.',
      colors: ['#81f5e4', '#9781ef', '#d1caff'],
      speed: 0.62,
      intensity: 0.75,
      params: {
        ringRadius: 2.2, ringThickness: 0.095, fadeSpeed: 0.8, shiver: 0.95,
        starSize: 0.9, tilt: 0, echoScale: 0.76, sparks: 0, glints: 7,
      },
      parts: { flash: { off: true } },
    },
    snapBlock: {
      about: 'A tight, brisk light parry: compact fast-snapping ring and crisp star with echo ring and glints switched off.',
      speed: 1.3,
      params: { ringRadius: 1.15, starSize: 1.15, fadeSpeed: 1.5, echoScale: 0, glints: 0, sparks: 10 },
      parts: { echoRing: { off: true }, glints: { off: true }, flash: { off: true } },
    },
  },
  source: 'parry-perfect-ring-flash/brass-gong-parry-ring',
  build(fx) {
    buildParry(fx, false);
  },
  reduced(fx) {
    buildParry(fx, true);
  },
});
