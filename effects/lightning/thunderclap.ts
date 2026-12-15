import { clamp01, defineEffect, ease, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Vec2 } from '../../core/index.ts';
import { burst, glow, screenTint } from '../../shapes/basic.ts';
import { thunderRing } from '../../shapes/thunderclap.ts';

type Param = 'radius' | 'bolts' | 'boltHeight' | 'ringWidth' | 'jag' | 'echo' | 'sparks' | 'smoke';

/** Primary lightning ring races from origin to full radius in 0.2 s, then coasts briefly as it thins out. */
const RACE_DUR = 0.2;
const RING_DUR = 0.34;
/** Quad headroom over the ring radius so jagged kinks and soft halo never clip the quad edge. */
const QUAD_ROOM = 1.44;

/** Ground radius of the primary lightning ring at global time t (seconds), given target radius R. */
function primaryRadiusAt(t: number, R: number): number {
  if (t <= RACE_DUR) {
    return R * (0.22 + 0.78 * ease.outCubic(clamp01(t / RACE_DUR)));
  }
  const coast = clamp01((t - RACE_DUR) / (RING_DUR - RACE_DUR));
  return R * (1.0 + 0.04 * ease.out(coast));
}

/**
 * Shared builder for both full and reduced-motion (`calm`) plays.
 * In `calm`, the rings expand steadily without crackling jitter or screen flash, edge bolts rise and settle once,
 * and shake/zoom are omitted.
 */
function buildThunderclap(fx: Fx<Param>, calm: boolean): void {
  const R = fx.p.radius;
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const chunk = fx.look.chunk;
  const solidFlag = flat ? 1 : 0;
  const glowAmt = flat ? 0 : 1;

  // ---- 1. Origin slam flash: electric starburst on the ground, soft glow in glowing themes, brief screen flash.
  if (!calm && fx.look.backdrop !== 'light') {
    fx.post(screenTint, {
      name: 'flash', dur: 0.08, flash: true, color: 'core',
      alpha: keys([0, 0.12], [0.35, 0.06], [1, 0]),
    });
  }
  if (soft) {
    fx.shape(glow, {
      name: 'flash', space: 'ground', dur: 0.34, size: ramp(0.42 * R * k, 0.72 * R * k, ease.outCubic),
      color: 'secondary', color2: 'primary', alpha: keys([0, 0.34], [0.45, 0.26], [1, 0]), glow: 0.62, p: { power: 2.0 },
    });
  }
  if (!calm) {
    fx.shape(burst, {
      name: 'flash', space: 'ground', dur: 0.24,
      size: flat ? keys([0, 0.3 * R], [0.35, 0.4 * R], [1, 0]) : ramp(0.24 * R, 0.38 * R, ease.outExpo),
      rot: fx.rand.angle(), color: 'primary', color2: 'accent',
      alpha: flat ? 1 : keys([0, 0.52], [0.48, 0.36], [1, 0]), glow: glowAmt * 0.55,
      p: { spikes: 12, sharp: 2.6, inner: ramp(0.3, 0.12), jitter: 0.6 },
    });
  }

  // ---- 2. Primary lightning ring: races outward along the floor from the origin in 0.2 s, crackling with an
  // intertwined secondary filament, then thins cleanly away by 0.34 s (never fading by alpha on flat themes).
  const ringQuad = R * QUAD_ROOM;
  const jagUv = Math.min(0.115, fx.p.jag * 0.34);
  const mainWidthUv = Math.min(0.16, (fx.p.ringWidth * chunk) / ringQuad);
  const ringPhase = fx.rand.next();

  fx.shape(thunderRing, {
    name: 'ring', space: 'ground', dur: RING_DUR, size: ringQuad,
    color: 'core', color2: 'primary', color3: 'secondary',
    alpha: flat ? 1 : keys([0, 0.76], [0.22, 0.85], [0.55, 0.68], [1, 0]),
    glow: glowAmt * 0.66,
    p: {
      radius: (u) => primaryRadiusAt(u * RING_DUR, R) / ringQuad,
      width: flat
        ? keys([0, mainWidthUv * 0.8], [0.18, mainWidthUv * 1.15], [0.58, mainWidthUv * 0.9], [1, 0])
        : keys([0, mainWidthUv * 0.58], [0.16, mainWidthUv * 1.15], [0.6, mainWidthUv * 0.72], [1, mainWidthUv * 0.14]),
      jag: calm ? jagUv * 0.65 : jagUv,
      segs: 20,
      crackle: calm ? 0 : 20,
      strand: 0.85,
      bloom: 0.58,
      solid: solidFlag,
      phase: ringPhase,
    },
  });

  // ---- 3. Second, fainter ring following behind the primary surge (painted with accent & secondary).
  if (fx.p.echo > 0) {
    const echoDur = 0.34;
    const echoAt = 0.09;
    const echoQuad = R * QUAD_ROOM;
    const echoScale = fx.p.echo;
    const echoWidthUv = Math.min(0.13, (fx.p.ringWidth * 0.66 * echoScale * chunk) / echoQuad);

    fx.shape(thunderRing, {
      name: 'echoRing', space: 'ground', at: echoAt, dur: echoDur, size: echoQuad,
      color: 'core', color2: 'accent', color3: 'secondary',
      alpha: flat ? 1 : keys([0, 0], [0.14, 0.82 * Math.min(1.2, echoScale)], [0.65, 0.52 * Math.min(1.2, echoScale)], [1, 0]),
      glow: glowAmt * 0.52,
      p: {
        radius: ramp(0.14 / QUAD_ROOM, 0.98 / QUAD_ROOM, ease.outCubic),
        width: flat
          ? keys([0, 0], [0.14, echoWidthUv], [0.62, echoWidthUv * 0.75], [1, 0])
          : keys([0, echoWidthUv * 0.6], [0.18, echoWidthUv], [0.65, echoWidthUv * 0.55], [1, echoWidthUv * 0.1]),
        jag: (calm ? jagUv * 0.5 : jagUv * 0.8),
        segs: 14,
        crackle: calm ? 0 : 14,
        strand: 0.65,
        bloom: 0.42,
        solid: solidFlag,
        phase: (ringPhase + 0.37) % 1,
      },
    });
  }

  // ---- 4. Short bolts jumping up and down from the ring's edge at a dozen points (or `bolts` parameter).
  // Kept in ground space so every bolt stays locked onto the floor ring in both top-down and side-view perspectives.
  const boltCount = fx.p.bolts > 0 ? Math.max(1, Math.round(fx.p.bolts)) : 0;
  const boltWidthBase = (0.12 + 0.28 * fx.p.ringWidth) * (soft ? 1.18 : chunk) * Math.min(1.25, k);
  const jumpHeight = fx.p.boltHeight;
  const boltJag = fx.p.jag * 1.15;

  for (let i = 0; i < boltCount; i += 1) {
    const slot = (i + 0.5) / Math.max(1, boltCount);
    const angle = slot * TAU + fx.rand.range(-0.14, 0.14);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const tx = -sa;
    const ty = ca;
    // Alternate between sharp jumping radial/upward spikes and leaping jagged rim arches.
    const isArch = i % 2 === 1;
    const at = 0.03 + (i % 3) * 0.036 + fx.rand.range(0, 0.028);
    const dur = calm ? 0.25 : fx.rand.range(0.18, 0.27);
    const hScale = fx.rand.range(0.78, 1.16);
    const arcSpan = (fx.rand.sign() * (0.34 + fx.rand.range(0, 0.2))) / Math.max(0.75, R / 2.2);
    const k1 = fx.rand.range(-1, 1);
    const k2 = fx.rand.range(-1, 1);
    const k3 = fx.rand.range(-1, 1);
    const k4 = fx.rand.range(-1, 1);
    const lean = fx.rand.range(-0.24, 0.24);

    // Height curve: leaps sharply up, dips, pops again, and snaps cleanly back down to the ring.
    const jumpCurve = calm
      ? keys([0, 0.15], [0.32, 0.92], [0.75, 0.62], [1, 0])
      : keys([0, 0.15], [0.22, 1.0], [0.46, 0.42], [0.68, 0.88], [1, 0]);

    const widthCurve = keys([0, 0.3], [0.12, 1.0], [0.74, 0.84], [1, 0]);
    const bw = boltWidthBase * (isArch ? 0.92 : 1.08);

    const path = (s: number, u: number): Vec2 => {
      const tNow = Math.min(at + u * dur, RING_DUR - 0.01);
      const rNow = primaryRadiusAt(tNow, R);
      const hNow = jumpHeight * hScale * jumpCurve(u);
      // Re-jitter intermediate kinks once mid-life in normal motion so each bolt visibly crackles.
      const flip = !calm && u > 0.45 ? -1 : 1;
      // Piecewise-linear jagged sideways offset pinned to 0 at s = 0 (and at s = 1 for arches).
      let jagOff = 0;
      if (s > 0.05 && s < (isArch ? 0.95 : 0.99)) {
        const seg = s * 4;
        if (seg < 1) jagOff = k1 * seg;
        else if (seg < 2) jagOff = k1 + (k2 - k1) * (seg - 1);
        else if (seg < 3) jagOff = k2 + (k3 - k2) * (seg - 2);
        else jagOff = k3 + ((isArch ? 0 : k4) - k3) * (seg - 3);
      }
      const jig = jagOff * boltJag * flip * (0.5 + 0.5 * hScale);

      if (isArch) {
        const aS = angle + arcSpan * s;
        const cas = Math.cos(aS);
        const sas = Math.sin(aS);
        const bx = cas * rNow;
        const by = sas * rNow;
        const archBow = Math.sin(s * Math.PI) * hNow * 0.78;
        const radKick = archBow + Math.sin(s * Math.PI) * jig * 0.85;
        return [bx + cas * radKick - sas * jig * 0.3, by + sas * radKick + cas * jig * 0.3 + archBow * 0.25];
      }

      // Jumping edge spike: anchored on the ring perimeter, shooting outward and upward with sharp lightning kinks.
      const bx = ca * rNow;
      const by = sa * rNow;
      const reach = s * hNow;
      return [
        bx + ca * reach * 0.72 + tx * (jig + lean * reach),
        by + sa * reach * 0.65 + ty * (jig + lean * reach) + reach * 0.36,
      ];
    };

    fx.ribbon({
      name: 'bolts', space: 'ground', at, dur, path, segments: 6,
      width: (u) => bw * widthCurve(u),
      taper: isArch ? (s) => 0.45 + 0.65 * Math.sin(s * Math.PI) : (s) => 1.08 - 0.72 * s,
      color: isArch ? ['accent', 'core', 'accent'] : ['core', 'accent', 'accent'],
      alpha: 1,
      glow: glowAmt * 0.95,
    });
  }

  // ---- 5. Sparks rain: fountain of sparks bursting up from the slam zone and raining down under real gravity,
  // plus ground-hugging electric crackle motes shimmering along the ring rim.
  if (fx.p.sparks > 0) {
    const speedScale = Math.sqrt(R / 2.2);
    const sparkCount = fx.p.sparks * n;
    fx.sprites({
      name: 'sparks', sprite: 'spark', at: 0.04, count: sparkCount * 0.68, emit: 0.14,
      life: [0.36, 0.6], from: { shape: 'disc', r: R * 0.52, at: [0, 0.12 * R] },
      dir: Math.PI / 2, spread: 2.45, speed: [3.0 * speedScale, 6.0 * speedScale],
      drag: 2.6, gravity: 12.0,
      size: [0.068, 0.11], aspect: [2.6, 4.4],
      sizeOver: flat ? keys([0, 0.75], [0.18, 1], [0.76, 0.75], [1, 0]) : fall(0.32),
      alphaOver: flat ? undefined : fall(0.48),
      color: ['core', 'accent', 'primary'],
      glow: glowAmt,
    });
    // Ground-rim crackle motes left dancing around the perimeter of the ring.
    fx.sprites({
      name: 'sparks', sprite: 'mote', space: 'ground', at: 0.12, count: sparkCount * 0.32, emit: 0.14,
      life: [0.3, 0.52], from: { shape: 'ring', r: R * 0.92 },
      speed: [0.5 * speedScale, 1.5 * speedScale], drag: 3.0,
      size: [0.072, 0.115],
      sizeOver: flat ? keys([0, 0.7], [0.2, 1], [0.74, 0.7], [1, 0]) : keys([0, 0.4], [0.18, 1], [1, 0.15]),
      alphaOver: flat ? undefined : fall(0.45),
      color: ['accent', 'secondary', 'primary'],
      glow: glowAmt * 0.9,
    });
  }

  // ---- 6. Thin ring of smoke left on the floor around the outer edge of the lightning ring.
  if (fx.p.smoke > 0) {
    const puffScale = Math.min(1.25, Math.sqrt(R / 2.2)) / Math.sqrt(chunk);
    fx.sprites({
      name: 'smoke', sprite: 'puff', space: 'ground', at: 0.13, count: fx.p.smoke * n, emit: 0.14,
      life: [0.44, 0.62], from: { shape: 'ring', r: R * 0.9 },
      speed: [0.32 * Math.sqrt(R / 2.2), 0.9 * Math.sqrt(R / 2.2)], drag: 3.4,
      size: flat ? [0.22 * puffScale, 0.34 * puffScale] : [0.28 * puffScale, 0.44 * puffScale],
      sizeOver: flat ? keys([0, 0.35], [0.18, 1], [0.7, 0.82], [1, 0]) : keys([0, 0.45], [0.25, 1.05], [1, 1.3]),
      rot: [0, TAU], spin: [-0.8, 0.8],
      color: ['secondary', 'secondary', fx.recoloured('smoke') ? 'primary' : 'dark'],
      alpha: flat ? 1 : 0.68,
      alphaOver: flat ? undefined : keys([0, 0], [0.18, 1], [0.6, 0.74], [1, 0]),
      glow: flat ? 0 : 0.12,
    });
  }

  // ---- 7. Light, strong camera feel, and deep thunderclap sound.
  fx.light({
    name: 'light', dur: 0.44, color: 'primary',
    intensity: calm ? keys([0, 0], [0.15, 1.6], [1, 0]) : keys([0, 2.8], [0.12, 2.2], [0.42, 1.1], [1, 0]),
    radius: R * 2.6,
  });
  fx.feel(calm ? { hitstop: 45 } : { shake: 0.62, hitstop: 55, zoom: 0.04 });
  fx.sound('heavy', { volume: 0.72 });
  fx.sound('thunder', { at: 0.01, volume: 1 });
  fx.sound('zap', { at: 0.04, volume: 0.85 });
}

export default defineEffect({
  id: 'lightning.thunderclap',
  title: 'Thunderclap',
  category: 'lightning',
  use: 'A caster slams down a ring of thunder all around them along the floor. Play it at their feet when the blast releases.',
  find: {
    en: ['thunderclap', 'thunder ring', 'lightning nova', 'electric shockwave', 'storm slam', 'ground lightning', 'thunder burst', 'aoe lightning'],
    zh: ['雷霆震击', '雷暴冲击', '雷环', '雷电新星', '落雷震荡', '霹雳'],
  },
  events: ['charge.release', 'weather.thunder'],
  timing: 'once',
  duration: 0.9,
  extent: 3.4,
  // At radius 4, boltHeight 1.5, jag 0.4, ringWidth 0.44 together, the ring quad reaches 5.76 and topmost bolts ~5.95.
  extentMax: 5.9,
  elemental: true,
  params: {
    radius: { default: 2.2, min: 1.0, max: 4.0, about: 'Outer radius the lightning ring reaches along the floor, in units.' },
    bolts: { default: 12, min: 0, max: 20, about: 'Short jagged bolts jumping up and down around the ring edge; 0 for none. Rounded to a whole number.' },
    boltHeight: { default: 0.85, min: 0.35, max: 1.5, about: 'Height the short edge bolts leap above the floor ring, in units.' },
    ringWidth: { default: 0.24, min: 0.1, max: 0.44, about: 'Thickness of the primary lightning ring in units: 0.10 a fine wire, 0.44 a broad surge.' },
    jag: { default: 0.22, min: 0.06, max: 0.4, about: 'How jagged the lightning rings and edge bolts kink; 0.06 is nearly smooth, 0.40 is wild.' },
    echo: { default: 1, min: 0, max: 1.6, about: 'Weight of the second fainter lightning ring following behind the main surge; 0 for none.' },
    sparks: { default: 22, min: 0, max: 44, about: 'Number of sparks thrown up from the ring to rain back down; 0 for none.' },
    smoke: { default: 20, min: 0, max: 32, about: 'Puffs forming the thin ring of smoke left behind on the floor; 0 for none.' },
  },
  variants: {
    arcane: {
      about: 'A violet arcane thunderclap: magenta-violet rings with tall, jagged bolts and no floor smoke.',
      colors: ['#b84dff', '#5c1aff', '#ff66e0'],
      params: { bolts: 16, boltHeight: 1.2, jag: 0.32, smoke: 0 },
    },
    solar: {
      about: 'A blazing golden sun-burst: wide amber lightning rings, thick arcs and a dense rain of golden sparks.',
      colors: ['#ffb81c', '#d9480f', '#fff066'],
      params: { radius: 2.8, ringWidth: 0.36, sparks: 38, echo: 1.4 },
    },
    frost: {
      about: 'A brittle frost shatter: icy cyan rings with crisp low spikes, slower surge and a thick ring of mist.',
      colors: ['#5ce1ff', '#1b6ef3', '#d6f7ff'],
      speed: 0.75,
      params: { jag: 0.34, boltHeight: 0.55, sparks: 10, smoke: 26 },
    },
    mini: {
      about: 'A compact static snap: smaller radius, fewer bolts, lighter shake and quieter crack.',
      scale: 0.65, shake: 0.4, volume: 0.6,
      params: { radius: 1.4, bolts: 6, sparks: 10, smoke: 8 },
    },
    tempest: {
      about: 'A massive storm slam: wide radius, maximum jumping bolts, heavy echo ring and thunderous shake.',
      shake: 1.5,
      params: { radius: 3.5, bolts: 20, boltHeight: 1.35, ringWidth: 0.36, echo: 1.5, sparks: 40, smoke: 26 },
    },
  },
  build(fx) {
    buildThunderclap(fx, false);
  },
  reduced(fx) {
    buildThunderclap(fx, true);
  },
});
