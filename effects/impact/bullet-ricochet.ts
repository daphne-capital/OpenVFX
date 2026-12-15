import { defineEffect, ease, keys, ramp, Rng, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { ricochetFlash } from '../../shapes/ricochet.ts';

type Param = 'sparks' | 'fanWidth' | 'bounceAngle' | 'sparkSpeed' | 'tracerLength' | 'flashSize' | 'dots' | 'dust';

const DURATION = 0.4;

interface DotSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spawnAt: number;
  age: number;
  life: number;
  size: number;
  r: number;
  tone: Role;
  born: boolean;
}

interface DotState { rng: Rng; items: DotSpark[]; initDone: boolean }

/**
 * Bullet glancing off metal and skipping away along `bounceAngle`. `calm` is the reduced-motion version:
 * softer glint, steadier tracer, tighter calmer fan and no camera shake.
 */
function ricochet(fx: Fx<Param>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const n = fx.intensity;
  const ang = fx.p.bounceAngle;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const tracerLen = fx.p.tracerLength * (0.85 + 0.15 * k);
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  // Compact dust puff, sleek sparks and crisp dotted line: temper look.chunk on flat themes so streaks stay distinct.
  const puffComp = 1 / Math.pow(fx.look.chunk, 0.78);
  const dotComp = 1 / Math.pow(fx.look.chunk, 0.65);
  const sparkComp = 1 / Math.pow(fx.look.chunk, 0.42);

  // ---- 1. Small puff of scrape dust hanging for ~0.3 s right at the metal contact point (drawn behind sparks/flash).
  if (fx.p.dust > 0) {
    const dustSizeCurve = soft
      ? keys([0, 0.35], [0.22, 1.15], [0.7, 1.2], [1, 0.1])
      : keys([0, 0.42], [0.18, 1.08], [0.65, 1.0], [0.88, 0], [1, 0]);
    const dustAlphaCurve = soft
      ? keys([0, 0], [0.12, 0.82], [0.55, 0.6], [1, 0])
      : keys([0, 0.85], [0.08, 1], [0.88, 1], [0.92, 0], [1, 0]);
    fx.sprites({
      name: 'dust',
      sprite: 'puff',
      at: 0.01,
      count: fx.p.dust * n,
      emit: 0.025,
      life: [0.24, 0.31],
      from: { shape: 'disc', r: 0.06, at: [ca * 0.05, sa * 0.05] },
      dir: ang + 0.22,
      spread: 1.35,
      speed: [0.4, 1.15],
      drag: 4.8,
      gravity: -0.35,
      size: [0.11 * puffComp * (soft ? 1.25 : 1), 0.18 * puffComp * (soft ? 1.25 : 1)],
      sizeOver: dustSizeCurve,
      rot: [0, TAU],
      spin: [-2.2, 2.2],
      color: fx.recoloured('dust') ? ['primary', 'accent', 'secondary'] : ['core', 'light', 'dark'],
      alpha: soft ? 0.56 : 1,
      alphaOver: dustAlphaCurve,
      glow: soft ? 0.1 : 0.02,
    });
  }

  // ---- 2. One long tracer line that leaves the frame within ~0.1 s along the reflected direction.
  const tracerDur = calm ? 0.13 : 0.098;
  const tracerW = (soft ? 0.115 : 0.095 * fx.look.chunk) * Math.min(1.3, 0.85 + 0.15 * k);
  fx.ribbon({
    name: 'tracer',
    at: 0,
    dur: tracerDur,
    segments: 16,
    path: (s) => [ca * s * tracerLen, sa * s * tracerLen],
    head: ramp(0.24, 1, ease.outExpo),
    tail: keys([0, 0], [0.22, 0.05], [1, 1]),
    width: keys([0, tracerW], [0.55, tracerW * 0.88], [0.9, tracerW * 0.18], [1, 0]),
    taper: (s) => 0.18 + 0.82 * Math.sin(Math.PI * Math.pow(s, 0.72)),
    color: fx.recoloured('tracer') ? ['secondary', 'secondary', 'primary'] : ['secondary', 'primary', 'core'],
    alpha: soft ? keys([0, 1], [0.72, 0.95], [1, 0]) : keys([0, 1], [0.88, 1], [1, 0]),
    glow: soft ? 1 : 0.32,
  });

  // ---- 3. Thin dotted line of fading sparks marking the exact bounce path behind the fleeing tracer.
  // Drawn as crisp evenly-spaced dots ('mote') so the dotted bounce line reads distinctly from the fan of streaks.
  if (fx.p.dots > 0) {
    const dotSeed = fx.rand.int(0x7fffffff);
    const dotCount = Math.max(1, Math.round(fx.p.dots));
    const px = -sa;
    const py = ca;
    fx.sim<DotState>({
      name: 'bounceLine',
      at: 0,
      init: () => ({ rng: new Rng(dotSeed), items: [], initDone: false }),
      step(state, dt, t, _rng, io) {
        if (!state.initDone) {
          state.initDone = true;
          const rng = state.rng;
          const count = Math.max(1, Math.round(dotCount * Math.min(1.5, 0.65 + 0.35 * io.intensity) * io.density));
          const tones: readonly Role[] = ['core', 'primary', 'primary', 'secondary'];
          for (let i = 0; i < count; i += 1) {
            const frac = (i + 0.5) / count;
            const dist = (0.28 + frac * (tracerLen * 0.88 - 0.28)) + rng.range(-0.025, 0.025);
            const jitter = rng.range(-0.018, 0.018);
            const x = ca * dist + px * jitter;
            const y = sa * dist + py * jitter;
            const drift = rng.range(0.2, 0.6) * (calm ? 0.5 : 1);
            // Spawn sequentially as the fleeing tracer zips past each point on the bounce line.
            const spawnAt = 0.006 + frac * (calm ? 0.06 : 0.048);
            const life = Math.max(0.18, (DURATION - 0.045 - spawnAt) * rng.range(0.76, 0.96));
            state.items.push({
              x,
              y,
              vx: ca * drift + px * rng.range(-0.08, 0.08),
              vy: sa * drift + py * rng.range(-0.08, 0.08),
              spawnAt,
              age: 0,
              life,
              size: rng.range(0.052, 0.078) * (1 - 0.16 * frac) * dotComp * (soft ? 1.15 : 1),
              r: rng.next(),
              tone: tones[i % tones.length]!,
              born: false,
            });
          }
        }

        const g = 2.2 * io.gravity;
        for (let i = state.items.length - 1; i >= 0; i -= 1) {
          const d = state.items[i]!;
          if (t >= d.spawnAt) {
            d.born = true;
            d.age += dt;
            if (d.age >= d.life) {
              state.items.splice(i, 1);
            } else {
              d.vx += io.wind * dt;
              d.vy -= g * dt;
              const drag = Math.max(0, 1 - 3.4 * dt);
              d.vx *= drag;
              d.vy *= drag;
              d.x += d.vx * dt;
              d.y += d.vy * dt;
            }
          }
        }
      },
      draw(state, pen) {
        for (const d of state.items) {
          if (d.born) {
            const u = Math.min(1, d.age / d.life);
            const popIn = Math.min(1, u / 0.1);
            const shrink = u > 0.52 ? ease.out(Math.max(0, (1 - u) / 0.48)) : 1;
            const sz = d.size * popIn * shrink;
            if (sz > 0.004) {
              const alpha = soft ? (1 - u * u * 0.9) * 0.96 : 1;
              pen.mark({
                x: d.x,
                y: d.y,
                size: sz,
                aspect: 1,
                rot: ang,
                sprite: 'mote',
                color: u < 0.3 ? 'core' : d.tone,
                alpha,
                glow: soft ? 1 : 0.2,
                rand: d.r,
              });
            }
          }
        }
      },
    });
  }

  // ---- 4. Tight one-sided fan of fast streaks thrown along the reflected direction, each thinning as it travels.
  const topSpeed = fx.p.sparkSpeed * (calm ? 0.68 : 1);
  const fanHalf = fx.p.fanWidth * (calm ? 0.4 : 0.48);
  fx.sprites({
    name: 'sparks',
    sprite: 'spark',
    at: 0,
    count: fx.p.sparks * n,
    emit: 0.015,
    life: [0.18, 0.33],
    from: { shape: 'arc', r: 0.14, a0: ang - fanHalf, a1: ang + fanHalf },
    dir: ang,
    spread: fx.p.fanWidth * (calm ? 0.8 : 1),
    speed: [topSpeed * 0.5, topSpeed],
    drag: 3.6,
    gravity: calm ? 2.4 : 5.4,
    size: [0.064 * sparkComp, 0.1 * sparkComp],
    aspect: pixel ? [1.8, 3.0] : [3.8, 6.6],
    rot: 'velocity',
    sizeOver: keys([0, 1.05], [0.32, 0.84], [0.76, 0.32], [1, 0]),
    alphaOver: soft ? keys([0, 1], [0.6, 0.88], [1, 0]) : keys([0, 1], [0.8, 1], [1, 0]),
    color: fx.recoloured('sparks') ? ['accent', 'secondary', 'primary'] : ['core', 'core', 'primary', 'secondary', 'accent'],
    glow: soft ? 1 : 0.25,
  });

  // ---- 5. Hard flash in the hot core, two frames long, right at the metal contact point.
  const flashDur = calm ? 0.095 : 0.08;
  const flashS = fx.p.flashSize * k;
  fx.shape(ricochetFlash, {
    name: 'flash',
    at: 0,
    dur: flashDur,
    pos: [0, 0],
    size: flashS,
    rot: ang,
    color: fx.recoloured('flash') ? 'secondary' : 'core',
    color2: 'primary',
    color3: 'accent',
    alpha: soft ? keys([0, 1], [0.55, 0.92], [1, 0]) : 1,
    glow: soft ? 1 : 0.25,
    p: {
      scale: keys([0, 1], [0.48, 0.94], [1, 0]),
      sharp: calm ? 0.88 : 1.15,
      bloom: soft ? 0.92 : 0,
    },
  });

  // ---- 6. Sharp glint light, crisp metallic recoil feel, and ricochet ping + whine sounds.
  fx.light({
    name: 'light',
    at: 0,
    dur: 0.14,
    pos: [0, 0],
    color: 'core',
    intensity: keys([0, 1.85], [0.28, 0.9], [1, 0]),
    radius: 2.6 * k,
  });

  fx.feel(calm ? { hitstop: 15 } : { shake: 0.1, hitstop: 18 });
  fx.sound('hit', { at: 0, pitch: 1.85, volume: 0.72 });
  fx.sound('whoosh', { at: 0.02, pitch: 2.1, volume: 0.45 });
}

export default defineEffect({
  id: 'impact.bullet-ricochet',
  title: 'Bullet ricochet',
  category: 'impact',
  use: 'A bullet glances off metal and skips away along a shallow reflected angle. Play it at the scrape point, rotated along the surface tangent (+x).',
  find: {
    en: ['bullet ricochet', 'ricochet', 'glancing shot', 'metal spark', 'deflect', 'bullet bounce', 'armor ping', 'steel scrape'],
    zh: ['跳弹', '子弹跳弹', '金属擦火花', '弹开', '偏转火花', '跳弹轨迹'],
  },
  events: ['bullet.impact'],
  timing: 'once',
  duration: DURATION,
  extent: 1.8,
  center: [1.1, 0.28],
  // At tracerLength 4.2, sparkSpeed 18 and bounceAngle -0.6..0.95, the fleeing tracer and fan reach ~4.2 units from center.
  extentMax: 4.2,
  elemental: true,
  source: 'weapon-impacts/skip-off-steel',
  params: {
    sparks: { default: 8, min: 4, max: 24, about: 'How many fast streak sparks fly off in the tight reflected fan.' },
    fanWidth: { default: 0.56, min: 0.15, max: 1.25, about: 'Angular width of the reflected spark fan in radians: 0.15 is a razor jet, 1.25 a wide spray.' },
    bounceAngle: { default: 0.26, min: -0.6, max: 0.95, about: 'Reflected deflection angle off +x in radians; positive glances upward, negative downward.' },
    sparkSpeed: { default: 12, min: 6, max: 18, about: 'Top speed of the reflected spark streaks in units per second; faster sparks travel further.' },
    tracerLength: { default: 2.6, min: 1.2, max: 4.2, about: 'How far the fast ricochet tracer line reaches in units before leaving the frame.' },
    flashSize: { default: 0.78, min: 0.35, max: 1.35, about: 'Size of the hard hot-core contact flash at the scrape point, in units.' },
    dots: { default: 9, min: 0, max: 20, about: 'How many fading sparks form the thin dotted line along the bounce path; 0 leaves no dotted trail.' },
    dust: { default: 5, min: 0, max: 14, about: 'How many small puffs make the scrape dust cloud that hangs at the contact point; 0 leaves clean metal sparks.' },
  },
  variants: {
    graze: {
      about: 'A shallow, razor-tight metallic graze off thin steel: narrow fan, very shallow deflection, extra-long tracer and minimal scrape dust.',
      params: { bounceAngle: 0.1, fanWidth: 0.22, sparks: 6, tracerLength: 3.6, dust: 2 },
    },
    heavyCaliber: {
      about: 'A heavy rifle round glancing off thick armour plate: blazing gold-amber flash, dense wide fan of fast streaks, thick scrape puff and stronger recoil kick.',
      colors: ['#ffbe3b', '#ff5e1a', '#fff5cc', '#ffffff'],
      params: { sparks: 18, fanWidth: 0.92, sparkSpeed: 16, flashSize: 1.15, dust: 11, dots: 14 },
      shake: 2,
      pitch: 0.75,
    },
    laserDeflect: {
      about: 'A high-energy bolt glancing off a mirror shield: electric cyan-violet tracer and dotted spark beam with no scrape dust.',
      colors: ['#47f3ff', '#7b4dff', '#e5fcff', '#ffffff'],
      params: { bounceAngle: 0.55, tracerLength: 3.8, dots: 16, dust: 0 },
      parts: { dust: { off: true } },
      pitch: 1.35,
    },
    armorPing: {
      about: 'A steep, high-angle deflection off sloped tank armour: sharp upward bounce with compact tracer and crisp dotted path.',
      params: { bounceAngle: 0.85, fanWidth: 0.65, sparks: 12, tracerLength: 2.0, flashSize: 0.92 },
      pitch: 1.25,
    },
  },
  build(fx) {
    ricochet(fx, false);
  },
  reduced(fx) {
    ricochet(fx, true);
  },
});
