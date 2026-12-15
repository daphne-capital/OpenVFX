import { bump, defineEffect, ease, fade, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { shadowPool } from '../../shapes/shadow-pool.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params = 'tendrils' | 'height' | 'poolRadius' | 'thickness' | 'curl' | 'whip' | 'wisps' | 'motes';

const DURATION = 1.65;
const POOL_OPEN = 0.2;
const ROOM = 1.2;

/** Shared builder; `calm` is reduced motion: calmer curl, no rapid whipping, no shakes, same sounds. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const count = Math.max(3, Math.min(8, Math.round(fx.p.tendrils)));
  const H = fx.p.height * (1 + 0.14 * (k - 1));
  const poolR = fx.p.poolRadius * (1 + 0.12 * (k - 1));
  const thick = fx.p.thickness * (1 + 0.1 * (k - 1));
  const curl = fx.p.curl;
  const whip = calm ? fx.p.whip * 0.2 : fx.p.whip;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;

  // ---- 1. Pool of darkness spreading on the floor (ground space) in 0.2 s, holding until tendrils slither down, then shrinking shut.
  const poolDur = 1.48;
  const poolQuad = poolR / 0.78;
  const poolScale = (u: number): number => {
    const t = u * poolDur;
    if (t < POOL_OPEN) return 0.08 + 0.92 * ease.outCubic(t / POOL_OPEN);
    if (t < 1.18) return 1 + (calm ? 0 : 0.03 * Math.sin(((t - POOL_OPEN) / 0.98) * TAU * 2));
    const e = Math.min(1, (t - 1.18) / (poolDur - 1.18));
    return e >= 0.88 ? 0 : 1 - ease.in(e / 0.88);
  };
  fx.shape(shadowPool, {
    name: 'pool', space: 'ground', pos: [0, 0], dur: poolDur,
    size: (u) => poolQuad * poolScale(u),
    color: 'secondary', color2: 'bad', color3: fx.recoloured('pool') ? 'accent' : 'dark',
    glow: soft ? 0.22 : 0,
    alpha: flat ? 1 : keys([0, 0.3], [0.1, 0.96], [0.85, 0.96], [1, 0]),
    p: { radius: 0.78, churn: calm ? 0 : 1, lobes: 0.12 },
  });

  // ---- 2. Thick, tapering dark tendrils bursting up out of the pool, whipping into S-curves, hooking inward to squeeze, then slithering down.
  interface Anchor {
    x0: number;
    y0: number;
    side: number;
    hMul: number;
    grabY: number;
    phase: number;
    delay: number;
    bendDir: number;
  }
  const anchors: Anchor[] = [];
  const baseRot = fx.rand.range(-0.26, 0.26);
  for (let i = 0; i < count; i += 1) {
    const a = baseRot + ((i + 0.5) / count) * TAU;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const rAnchor = poolR * (0.62 + 0.16 * fx.rand.next());
    const x0 = ca * rAnchor;
    const y0 = sa * rAnchor * 0.26;
    const side = x0 >= 0 ? 1 : -1;
    // Stagger heights noticeably (0.68..1.12) so tentacles weave and grab at different levels rather than forming a uniform cage.
    const hMul = 0.68 + 0.44 * ((i % 2 === 0 ? 0.55 : 0.0) + 0.45 * fx.rand.next());
    const grabY = 0.48 + 0.36 * fx.rand.next();
    const phase = fx.rand.angle();
    const delay = (i / Math.max(1, count - 1)) * 0.08;
    const bendDir = i % 2 === 0 ? 1 : -1;
    anchors.push({ x0, y0, side, hMul, grabY, phase, delay, bendDir });
  }
  // Draw back anchors (higher y0) before front anchors (lower y0).
  anchors.sort((a, b) => b.y0 - a.y0);

  for (let i = 0; i < anchors.length; i += 1) {
    const an = anchors[i];
    if (an) {
      const startAt = 0.1 + an.delay;
      // Finish slithering down inside the pool (by 1.24 s) before the pool shrinks shut (1.18..1.48 s).
      const dur = 1.14 - an.delay;
      const myH = H * an.hMul;
      const myW = thick * (0.88 + 0.28 * (1 - Math.abs(an.y0) / Math.max(poolR * 0.3, 0.1)));
      const archOut = an.side * (0.34 + 0.28 * Math.abs(an.x0) / Math.max(poolR, 0.2)) * poolR;

      // Lash up fast (0..0.22), writhe and squeeze (0.22..0.74), then slither smoothly back down (0.74..1.0).
      const headCurve = (u: number): number => {
        if (u < 0.22) return ease.outCubic(u / 0.22);
        if (u < 0.74) return 1;
        return 1 - ease.in((u - 0.74) / 0.26);
      };
      const widthCurve = (u: number): number => {
        if (u < 0.08) return myW * (0.35 + 0.65 * ease.out(u / 0.08));
        if (u < 0.85) return myW;
        return myW * (1 - ease.in((u - 0.85) / 0.15));
      };
      const path = (s: number, u: number): Vec2 => {
        const grab = ease.inOut(Math.min(1, Math.max(0, (u - 0.14) / 0.24)));
        const pulse = calm ? 0 : 0.16 * Math.sin(Math.max(0, u - 0.28) * TAU * 2.4 + an.phase * 0.4) * grab;
        const retract = u > 0.74 ? ease.in((u - 0.74) / 0.26) : 0;
        const clench = (0.74 + 0.24 * curl + pulse) * grab * (1 - 0.55 * retract);

        // Smooth C2-continuous sinuous S-curve whip traveling up each tentacle without sharp kinks.
        const waveFreq = 4.6;
        const waveSpeed = calm ? 1.5 : 12.0;
        const sCurve = Math.sin(s * waveFreq - u * waveSpeed + an.phase) * 0.26 * whip * (0.16 + 0.88 * s);
        const coilX = Math.cos(s * 3.4 + an.phase) * 0.14 * an.bendDir * curl * s * s;

        // Arch outward low, then curve smoothly inward toward the centre to grip & squeeze.
        const bow = Math.sin(s * Math.PI) * archOut * (1 - 0.48 * clench);
        const hookIn = -an.x0 * (s ** 1.55) * Math.min(1.25, 0.72 + 0.42 * curl) * grab;
        const x = an.x0 + bow + hookIn + sCurve + coilX;

        // Smooth arching height with an organic downward claw-curl near the tip (s^2.6, zero elbow kink).
        const tipHookY = -0.24 * myH * curl * (s ** 2.6) * grab;
        const yWave = Math.cos(s * 4.2 - u * waveSpeed * 0.85 + an.phase) * 0.11 * whip * s;
        const y = an.y0 + myH * Math.sin(s * Math.PI * 0.58) * (0.86 + 0.14 * an.grabY) + tipHookY + yWave;
        return [x, y];
      };

      fx.ribbon({
        name: 'tendrils', at: startAt, dur, segments: 24,
        path,
        head: headCurve,
        tail: 0,
        width: widthCurve,
        taper: (s) => Math.max(0.02, (1 - s * 0.94) ** 0.65),
        color: fx.recoloured('tendrils') ? ['accent', 'secondary', 'primary', 'accent'] : ['dark', 'dark', 'bad', 'secondary'],
        alpha: flat ? 1 : keys([0, 0.94], [0.88, 0.94], [1, 0]),
        glow: soft ? 0.2 : 0,
      });
    }
  }

  // ---- 3. Inward-contracting squeeze pulse at the centre as the tendril tips clamp shut.
  const sqY = H * 0.52;
  const sqR = poolR * 0.85;
  if (flat) {
    fx.shape(solidRing, {
      name: 'squeeze', at: 0.38, dur: 0.34, pos: [0, sqY], size: sqR,
      color: 'bad', color2: 'secondary', glow: 0,
      p: { radius: ramp(0.84, 0.14, ease.inCubic), width: keys([0, 0.04], [0.35, 0.16], [1, 0]) },
    });
  } else {
    fx.shape(ring, {
      name: 'squeeze', at: 0.38, dur: 0.38, pos: [0, sqY], size: sqR * ROOM,
      color: 'bad', color2: 'secondary', glow: 0.72,
      alpha: keys([0, 0], [0.22, 0.8], [0.65, 0.65], [1, 0]),
      p: { radius: ramp(0.84 / ROOM, 0.12 / ROOM, ease.inCubic), width: ramp(0.06 / ROOM, 0.14 / ROOM, ease.out), bloom: 0.65 },
    });
  }

  // ---- 4. Dark shadowy wisps peeling off the writhing tendrils and rising away.
  const wispCount = fx.p.wisps * fx.intensity;
  const wispScale = flat ? 0.68 / Math.sqrt(fx.look.chunk) : 1.05;
  if (wispCount > 0) {
    fx.sprites({
      name: 'wisps', sprite: 'puff', at: 0.18, count: wispCount, emit: 0.88, life: [0.34, 0.48],
      from: { shape: 'box', w: poolR * 1.5, h: H * 0.74, at: [0, H * 0.42] },
      dir: Math.PI / 2, spread: 1.6, speed: [0.4, 1.15], drag: 2.2, gravity: -0.95,
      wobble: { amp: 0.11, freq: 1.8 },
      size: [0.28 * wispScale, 0.46 * wispScale], sizeOver: bump(0.28),
      rot: [0, TAU], spin: calm ? 0 : [-1.8, 1.8],
      color: fx.recoloured('wisps') ? ['secondary', 'primary', 'accent'] : ['dark', 'secondary', 'dark'], alpha: soft ? 0.68 : 1, alphaOver: fade(0.15, 0.45), glow: 0,
    });
  }

  // ---- 5. Sinister motes in the `bad` role peeling off the lashing tendrils and drifting upward.
  const moteCount = fx.p.motes * fx.intensity;
  const moteScale = flat ? 0.8 / Math.sqrt(fx.look.chunk) : 1.05;
  if (moteCount > 0) {
    fx.sprites({
      name: 'motes', sprite: 'mote', at: 0.15, count: moteCount, emit: 0.92, life: [0.34, 0.48],
      from: { shape: 'box', w: poolR * 1.6, h: H * 0.85, at: [0, H * 0.46] },
      dir: Math.PI / 2, spread: 2.1, speed: [0.45, 1.4], drag: 2.0, gravity: -0.75,
      wobble: { amp: 0.14, freq: 2.1 },
      size: [0.095 * moteScale, 0.16 * moteScale], sizeOver: bump(0.3),
      color: ['bad', 'bad', 'secondary'], glow: soft ? 0.9 : 0, alphaOver: fade(0.1, 0.4),
    });
  }

  // ---- 6. Eerie dark-crimson ground glow, grab shakes, and shadowy audio cues.
  fx.light({
    name: 'light', pos: [0, H * 0.35], dur: poolDur, color: 'bad', radius: poolR * 2.8 + 1.2,
    intensity: keys([0, 0], [0.16, 0.85], [0.34, 1.2], [0.76, 0.72], [1, 0]),
  });

  if (!calm) {
    fx.feel({ at: 0.16, shake: 0.18 * k });
    fx.feel({ at: 0.44, shake: 0.22 * k, zoom: 0.03 });
  }

  fx.sound('whoosh', { at: 0, pitch: 0.52, volume: 0.65 });
  fx.sound('slash', { at: 0.16, pitch: 0.68, volume: 0.68 });
  fx.sound('heavy', { at: 0.44, pitch: 0.58, volume: 0.72 });
  fx.sound('whoosh', { at: 1.08, pitch: 0.44, volume: 0.5 });
}

export default defineEffect({
  id: 'shadow.tendrils',
  title: 'Shadow tendrils',
  category: 'shadow',
  use: 'Dark tentacles erupt from a spreading shadow pool on the floor, lash up to grab and squeeze a target, then slither back down into the ground.',
  find: {
    en: ['shadow tendrils', 'dark tentacles', 'shadow grasp', 'void tendrils', 'shadow snare', 'darkness grab', 'eldritch tentacles'],
    zh: ['暗影触手', '阴影藤蔓', '黑暗触须', '暗影缠绕', '虚空触手'],
  },
  events: ['spell.cast'],
  timing: 'once',
  duration: DURATION,
  extent: 2.55,
  center: [0, 0.7],
  // At poolRadius 2.2 the floor pool reaches y = -2.82 (3.52 from center.y 0.7); at height 3.6 tendrils reach y = 4.1 (3.4 from center.y).
  extentMax: 3.85,
  params: {
    tendrils: { default: 5, min: 3, max: 8, about: 'Number of shadow tentacles erupting from the pool; rounded to a whole number.' },
    height: { default: 2.4, min: 1.2, max: 3.6, about: 'How high the shadow tendrils lash above the floor pool, in units.' },
    poolRadius: { default: 1.3, min: 0.7, max: 2.2, about: 'Radius of the dark pool spreading on the floor, in units.' },
    thickness: { default: 0.4, min: 0.2, max: 0.62, about: 'Base thickness of each tapering shadow tendril, in units.' },
    curl: { default: 1.0, min: 0.3, max: 1.8, about: 'How tightly the tendril tips hook inward to grab and squeeze the centre.' },
    whip: { default: 1.0, min: 0.2, max: 2.0, about: 'How wildly the tendrils writhe and whip while holding.' },
    wisps: { default: 20, min: 0, max: 40, about: 'Dark shadowy wisps peeling off the writhing tendrils. Use 0 for none.' },
    motes: { default: 28, min: 0, max: 56, about: 'Glowing motes shed by the tendrils as they lash and squeeze. Use 0 for none.' },
  },
  variants: {
    abyss: {
      about: 'A colossal deep-violet void grasp: eight towering thick tentacles writhing wildly out of a wide pool.',
      colors: ['#8b3dff', '#260b4a', '#ff3df0'],
      params: { tendrils: 8, height: 3.4, poolRadius: 2.0, thickness: 0.54, whip: 1.7, motes: 48 },
      shake: 1.5,
      volume: 1.25,
    },
    blood: {
      about: 'A crimson blood-tendril snare: six sharp crimson whips clenching tightly inward with dense glowing motes.',
      colors: ['#e0243c', '#520a18', '#ff8a8a'],
      params: { tendrils: 6, thickness: 0.34, curl: 1.65, motes: 48, wisps: 8 },
    },
    snare: {
      about: 'A compact low ankle-grab: four short, swift tendrils snapping in quickly with no wisps.',
      params: { tendrils: 4, height: 1.4, poolRadius: 0.9, curl: 1.5, wisps: 0 },
      parts: { wisps: { off: true } },
      speed: 1.25,
    },
    eldritch: {
      about: 'Toxic acid-green tentacles whipping erratically from a wide pool with diamond motes.',
      colors: ['#63e639', '#1b5424', '#d8ff66'],
      shapes: { mote: 'diamond' },
      params: { tendrils: 7, whip: 1.85, height: 2.9, poolRadius: 1.7 },
    },
    whisper: {
      about: 'A quiet spectral grasp: three slender slow-curling strands with soft wisps and no squeeze pulse.',
      params: { tendrils: 3, thickness: 0.26, whip: 0.45, curl: 0.7, motes: 12 },
      parts: { squeeze: { off: true } },
      speed: 0.85,
      shake: 0,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
