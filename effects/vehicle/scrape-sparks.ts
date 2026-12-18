import { defineEffect, ease, fade, keys, ramp, Rng } from '../../core/index.ts';
import type { Fx, Pen, Role, SimIo } from '../../core/index.ts';
import { scrapeGouge, scrapePoint } from '../../shapes/scrape-gouge.ts';

type Params = 'density' | 'spread' | 'gouge' | 'gougeWidth' | 'speed' | 'bounce' | 'flyers' | 'sparkSize';

/** One second: a whole number of drawings in both stepped themes (15 at toon, 12 at pixel). */
const PERIOD = 1;
/** Seconds the scrape takes to die out after stop(): sparks cut off fast, then the gouge cools and fades. */
const RELEASE = 0.45;
/** Quick bite-in when metal first hits the surface. */
const OPEN = 0.05;
/** Fixed sim step, for sub-step interpolation when drawing between 60 Hz ticks. */
const STEP = 1 / 60;
/** Base downward gravity for metal sparks, in units per second squared (multiplied by io.gravity). */
const GRAVITY = 12;
/** Spark shapes that look right stretched along their velocity; other shapes (cross, star, ring) stay compact. */
const STRETCHY = new Set<string>(['streak', 'triangle', 'drop', 'diamond', 'disc', 'glow', 'petal', 'smoke']);

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  aspect: number;
  canBounce: boolean;
  bounced: boolean;
  isAccent: boolean;
  r: number;
}

interface SparkState {
  rng: Rng;
  sparks: Spark[];
  owed: number;
  opened: boolean;
  t: number;
}

/** Shared builder for normal and reduced-motion versions so they never drift apart. */
function make(fx: Fx<Params>, calm: boolean): void {
  const { density, spread, gouge, gougeWidth, speed, bounce, flyers, sparkSize } = fx.p;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const stretchy = STRETCHY.has(fx.look.sprites.spark);
  const elem = fx.look.element !== null;
  const onLight = fx.look.backdrop === 'light';
  // Flat themes enlarge small marks by up to chunk (1.7 toon, 1.5 pixel); trim lightly so chips stay sharp and bold.
  const markScale = flat ? 0.86 : 1;

  // Colour roles. Left to the theme (no element, no recolour), scrape sparks burn in hot core, molten gold and
  // cooling cherry-red ember (bad); over a light backdrop neon's core is navy, so unrecoloured default uses gold there.
  // Given a recolour or an element, primary/secondary/accent/core all carry a real share so any 2- or 3-colour palette shines.
  const hotFor = (part: string): Role => (onLight && !elem && !fx.recoloured(part) ? 'gold' : 'core');
  const mainFor = (part: string): Role => (elem || fx.recoloured(part) ? 'primary' : 'gold');
  const coolFor = (part: string): Role => (elem || fx.recoloured(part) ? 'secondary' : 'bad');
  const hiFor = (part: string): Role => (elem || fx.recoloured(part) ? 'accent' : 'gold');

  // ---- 1. Glowing gouge line trailing behind the contact point along -x, cooling toward dark ember.
  if (gouge > 0) {
    // Inside scrapeGouge, the groove spans uv.x from -0.80 to +0.76 (1.56 UV units = gouge world units),
    // with generous border margin so its quad never clips.
    const halfW = gouge / 1.56;
    const halfH = Math.max(0.34, 0.32 * gougeWidth * (flat ? 1.12 : 1));
    const grooveW = Math.min(0.5, (0.155 * gougeWidth * (pixel ? 1.3 : flat ? 1.15 : 1)) / halfH);
    const gougePos: readonly [number, number] = [-halfW * 0.76, 0];
    const gougeSpec = {
      name: 'gouge',
      pos: gougePos,
      size: [halfW, halfH] as const,
      color: mainFor('gouge'),
      color2: hotFor('gouge'),
      color3: coolFor('gouge'),
      glow: flat ? 0 : 0.9,
    };
    const commonP = {
      scroll: calm ? 0 : 1,
      onLight: onLight ? 1 : 0,
      halo: soft ? 1 : 0,
    };
    // Opening bite: gouge rapidly draws back from the contact point, solid on flat themes.
    fx.shape(scrapeGouge, {
      ...gougeSpec,
      loop: false,
      dur: OPEN,
      alpha: flat ? 1 : ramp(0.65, 1, ease.out),
      p: { ...commonP, width: grooveW, len: ramp(0.35, 1, ease.outCubic), heat: 1 },
    });
    // Standing gouge: holds while scraping, then cools to dark ember (heat 1 -> 0) and thins/fades completely
    // before release ends (finished by e=0.70 on flat themes so even 12 fps pixel art holds an empty last frame).
    fx.shape(scrapeGouge, {
      ...gougeSpec,
      at: OPEN,
      alpha: 1,
      p: { ...commonP, width: grooveW, len: 1, heat: 1 },
      close: flat
        ? { size: keys([0, 1], [0.68, 1], [0.72, 0]), p: { width: keys([0, 1], [0.42, 0.62], [0.7, 0]), len: keys([0, 1], [0.7, 0.1]), heat: ramp(1, 0, ease.out) } }
        : { alpha: keys([0, 1], [0.4, 0.72], [0.78, 0]), p: { width: keys([0, 1], [0.78, 0.1]), heat: ramp(1, 0, ease.out) } },
    });
  }

  // ---- 2. Hot contact bead right at (0, 0) where metal bites into the surface, plus dynamic friction light.
  const contactQuad = (0.42 + 0.15 * gougeWidth) * (flat ? 1.08 : 1);
  const contactClose = flat
    ? { size: keys([0, 1], [0.24, 1], [0.26, 0]), p: { size: keys([0, 1], [0.24, 0]) } }
    : { size: keys([0, 1], [0.28, 0]), alpha: keys([0, 1], [0.28, 0]) };
  fx.shape(scrapePoint, {
    name: 'contact',
    pos: [-0.04, 0.03],
    size: contactQuad,
    color: mainFor('contact'),
    color2: hotFor('contact'),
    color3: hiFor('contact'),
    alpha: 1,
    glow: flat ? 0 : 1,
    p: { size: 0.45, flicker: calm ? 0 : 1, halo: soft ? 1 : 0 },
    close: contactClose,
  });
  fx.light({
    name: 'contact',
    pos: [-0.06, 0.08],
    color: mainFor('contact'),
    intensity: calm ? 0.9 : (u) => 0.9 + 0.25 * Math.sin(u * Math.PI * 12),
    radius: 2.5 + 0.6 * gougeWidth,
    close: { alpha: keys([0, 1], [0.45, 0]) },
  });

  // ---- 3. Dense fan of short bright friction sparks spraying along -x, some bouncing once off the floor.
  // Built as a pure stepped sim so sparks physically arc under io.gravity, drift with io.wind, and bounce once
  // off the scrape surface (y = 0) or the game's io.floor.
  const sparkSeed = fx.rand.int(0x7fffffff);
  const sparkRate = (calm ? 34 : 88) * density;
  const sparkHot = hotFor('sparks');
  const sparkMain = mainFor('sparks');
  const sparkCool = coolFor('sparks');
  const sparkHi = hiFor('sparks');

  const initSparks = (): SparkState => ({ rng: new Rng(sparkSeed), sparks: [], owed: 0, opened: false, t: 0 });
  const stepSparks = (s: SparkState, dt: number, t: number, _rng: unknown, io: SimIo): void => {
    s.t = t + dt;
    const rng = s.rng;
    const floor = io.floor;
    const gScale = io.gravity;
    const grav = GRAVITY * gScale;
    const wind = io.wind;

    const spawnOne = (initial = false): void => {
      // Split into an upper-backward fan (62%) and lower shallow skimmers (38%) that reliably strike y=0 and bounce up.
      const lowBouncer = rng.next() < 0.38;
      const a = lowBouncer
        ? Math.PI - rng.range(0.06, 0.06 + spread * 0.42)
        : Math.PI - 0.14 - rng.range(0.08, 1.0) * spread;
      const spd = (lowBouncer ? rng.range(4.2, 7.2) : rng.range(4.0, 8.2)) * speed * (calm ? 0.74 : 1);
      const life = rng.range(0.22, 0.44) * (calm ? 1.15 : 1);
      const baseY = lowBouncer ? rng.range(0.04, 0.12) : rng.range(0.02, 0.08);
      const pre = initial ? rng.range(0.01, 0.07) : 0;
      const vx = Math.cos(a) * spd;
      const vy = Math.sin(a) * spd;
      const startY = floor ? Math.max(floor.y + 0.02, baseY + vy * pre) : Math.max(0.02, baseY + vy * pre);
      s.sparks.push({
        x: rng.range(-0.08, 0.01) + vx * pre,
        y: startY,
        vx,
        vy,
        age: pre,
        life,
        size: rng.range(0.052, 0.085) * sparkSize * markScale,
        aspect: rng.range(2.6, 5.0),
        canBounce: lowBouncer || rng.next() < 0.5,
        bounced: false,
        isAccent: rng.next() < 0.3,
        r: rng.next(),
      });
    };

    // Initial strike burst on frame 1 so the scrape reads immediately on impact.
    if (!s.opened) {
      s.opened = true;
      const burst = Math.max(3, Math.round((calm ? 7 : 14) * density * io.intensity * io.density));
      for (let i = 0; i < burst; i += 1) spawnOne(true);
    }

    // Cut off spark emission immediately on stop().
    if (!io.stopped) {
      s.owed += sparkRate * io.intensity * io.density * dt;
      const cap = Math.max(16, Math.round(160 * io.density * Math.max(1, io.intensity)));
      while (s.owed >= 1 && s.sparks.length < cap) {
        s.owed -= 1;
        spawnOne(false);
      }
    }

    const drag = Math.exp(-1.15 * dt);
    const hasFloor = floor !== null;
    const surfaceY = hasFloor ? floor.y : 0;

    for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
      const p = s.sparks[i]!;
      p.age += dt;
      if (p.age >= p.life) {
        s.sparks.splice(i, 1);
      } else {
        p.vx = (p.vx + wind * dt) * drag;
        p.vy = (p.vy - grav * dt) * drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Single bounce off the game's floor (always solid) or off the default scrape surface y = 0 when gravity pulls down.
        if (hasFloor) {
          if (p.y < surfaceY) {
            p.y = surfaceY;
            if (p.vy < 0) {
              if (!p.bounced && p.canBounce) {
                p.vy = -p.vy * Math.max(0.32, floor.bounce * 0.78 + 0.16) + rng.range(0.4, 1.1);
                p.vx *= 1 - floor.friction;
                p.bounced = true;
              } else {
                p.vy = 0;
                p.vx *= 1 - Math.min(0.6, floor.friction + 0.2);
                p.life = Math.min(p.life, p.age + 0.04);
              }
            }
          }
        } else if (gScale > 0.05 && p.y < 0 && p.vy < 0) {
          p.y = 0.008;
          if (!p.bounced && p.canBounce) {
            p.vy = Math.max(1.5, -p.vy * (0.7 + bounce * 0.75)) * rng.range(0.82, 1.25);
            p.vx *= 0.86;
            p.bounced = true;
            p.life = Math.min(0.56, Math.max(p.life, p.age + 0.16));
          } else {
            // Non-bouncers or second hit skitter out right on the surface.
            p.vy = 0;
            p.vx *= 0.65;
            p.life = Math.min(p.life, p.age + 0.035);
          }
        }
      }
    }
  };

  const drawSparks = (s: SparkState, pen: Pen, lt: number, io: SimIo): void => {
    // On stop(), sparks in flight cut off briskly by 0.22s so the cooling gouge finishes alone.
    const cut = !io.stopped ? 1 : Math.max(0, 1 - io.sinceStop / 0.22);
    if (cut <= 0) return;
    const since = Math.max(0, Math.min(STEP, lt - s.t));
    const floorY = io.floor ? io.floor.y : -Infinity;
    for (const p of s.sparks) {
      const u = p.age / p.life;
      const x = p.x + p.vx * since;
      const y = Math.max(floorY, p.y + p.vy * since);
      const spd = Math.hypot(p.vx, p.vy);
      const rot = Math.atan2(p.vy, p.vx);
      const tailShrink = u > 0.66 ? Math.max(0, 1 - (u - 0.66) / 0.34) : 1;
      const sz = p.size * (flat ? tailShrink * cut : (1 - 0.36 * u) * cut);
      if (sz > 0.004) {
        const asp = !stretchy
          ? 1
          : pixel
            ? Math.min(2.2, 1.25 + spd * 0.14)
            : flat
              ? Math.min(3.4, 1.6 + spd * 0.24)
              : Math.min(5.6, p.aspect * (0.6 + spd * 0.1));
        const col: Role = p.bounced
          ? u > 0.58 ? sparkCool : sparkMain
          : u < 0.26
            ? sparkHot
            : u < 0.64
              ? (p.isAccent ? sparkHi : sparkMain)
              : sparkCool;
        const a = flat ? 1 : (u > 0.6 ? Math.max(0, 1 - (u - 0.6) / 0.4) : 1) * cut;
        pen.mark({ x, y, size: sz, aspect: asp, rot, sprite: 'spark', color: col, alpha: a, glow: flat ? 0 : 1, rand: p.r });
      }
    }
  };

  fx.sim<SparkState>({ name: 'sparks', init: initSparks, step: stepSparks, draw: drawSparks });

  // ---- 4. Big far-flying sparks ("now and then a bigger spark flies far")
  if (flyers > 0) {
    const flyerSeed = fx.rand.int(0x7fffffff);
    const flyerRate = (calm ? 0.45 : 1) * flyers;
    const flyerHot = hotFor('flyers');
    const flyerHi = hiFor('flyers');
    const flyerCool = coolFor('flyers');

    const initFlyers = (): SparkState => ({ rng: new Rng(flyerSeed), sparks: [], owed: 0.6, opened: false, t: 0 });
    const stepFlyers = (s: SparkState, dt: number, t: number, _rng: unknown, io: SimIo): void => {
      s.t = t + dt;
      const rng = s.rng;
      const floor = io.floor;
      const gScale = io.gravity;
      const grav = GRAVITY * 0.66 * gScale;
      const wind = io.wind;

      const launchFlyer = (initial = false): void => {
        const a = Math.PI - rng.range(0.32, 0.32 + spread * 0.72);
        const spd = rng.range(6.4, 9.6) * speed * (calm ? 0.75 : 1);
        const life = rng.range(0.34, 0.52);
        const pre = initial ? 0.03 : 0;
        const vx = Math.cos(a) * spd;
        const vy = Math.sin(a) * spd;
        const startY = floor ? Math.max(floor.y + 0.03, 0.05 + vy * pre) : 0.05 + vy * pre;
        s.sparks.push({
          x: -0.05 + vx * pre,
          y: startY,
          vx,
          vy,
          age: pre,
          life,
          size: rng.range(0.088, 0.125) * sparkSize * markScale,
          aspect: rng.range(3.6, 5.8),
          canBounce: rng.next() < 0.55,
          bounced: false,
          isAccent: true,
          r: rng.next(),
        });
      };

      if (!s.opened) {
        s.opened = true;
        if (flyerRate * io.intensity * io.density >= 1) launchFlyer(true);
      }
      if (!io.stopped) {
        s.owed += flyerRate * io.intensity * io.density * dt;
        const cap = Math.max(4, Math.round(36 * io.density * Math.max(1, io.intensity)));
        while (s.owed >= 1 && s.sparks.length < cap) {
          s.owed -= 1;
          launchFlyer(false);
        }
      }

      const drag = Math.exp(-0.95 * dt);
      const hasFloor = floor !== null;
      const surfaceY = hasFloor ? floor.y : 0;

      for (let i = s.sparks.length - 1; i >= 0; i -= 1) {
        const p = s.sparks[i]!;
        p.age += dt;
        if (p.age >= p.life) {
          s.sparks.splice(i, 1);
        } else {
          p.vx = (p.vx + wind * dt) * drag;
          p.vy = (p.vy - grav * dt) * drag;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (hasFloor) {
            if (p.y < surfaceY) {
              p.y = surfaceY;
              if (p.vy < 0) {
                if (!p.bounced && p.canBounce) {
                  p.vy = -p.vy * Math.max(0.32, floor.bounce * 0.8 + 0.15) + 0.6;
                  p.vx *= 1 - floor.friction;
                  p.bounced = true;
                } else {
                  p.vy = 0;
                  p.life = Math.min(p.life, p.age + 0.045);
                }
              }
            }
          } else if (gScale > 0.05 && p.y < 0 && p.vy < 0) {
            p.y = 0.01;
            if (!p.bounced && p.canBounce) {
              p.vy = Math.max(1.6, -p.vy * (0.75 + bounce * 0.75)) * rng.range(0.85, 1.2);
              p.vx *= 0.88;
              p.bounced = true;
            } else {
              p.vy = 0;
              p.life = Math.min(p.life, p.age + 0.04);
            }
          }
        }
      }
    };

    const drawFlyers = (s: SparkState, pen: Pen, lt: number, io: SimIo): void => {
      const cut = !io.stopped ? 1 : Math.max(0, 1 - io.sinceStop / 0.24);
      if (cut <= 0) return;
      const since = Math.max(0, Math.min(STEP, lt - s.t));
      const floorY = io.floor ? io.floor.y : -Infinity;
      for (const p of s.sparks) {
        const u = p.age / p.life;
        const x = p.x + p.vx * since;
        const y = Math.max(floorY, p.y + p.vy * since);
        const spd = Math.hypot(p.vx, p.vy);
        const rot = Math.atan2(p.vy, p.vx);
        const tailShrink = u > 0.64 ? Math.max(0, 1 - (u - 0.64) / 0.36) : 1;
        const sz = p.size * (flat ? tailShrink * cut : (1 - 0.34 * u) * cut);
        if (sz > 0.005) {
          const a = flat ? 1 : (u > 0.58 ? Math.max(0, 1 - (u - 0.58) / 0.42) : 1) * cut;
          const asp = !stretchy
            ? 1
            : pixel
              ? Math.min(2.4, 1.35 + spd * 0.14)
              : flat
                ? Math.min(3.6, 1.8 + spd * 0.25)
                : Math.min(6.2, p.aspect * (0.62 + spd * 0.1));
          if (soft) {
            pen.mark({ x, y, size: sz * 2.2, sprite: 'glow', color: flyerHi, alpha: 0.52 * a, glow: 1, rand: p.r });
          }
          pen.mark({
            x, y, size: sz, aspect: asp, rot, sprite: 'spark',
            color: u < 0.78 ? flyerHi : flyerCool, alpha: a, glow: flat ? 0 : 1, rand: p.r,
          });
          if (u < 0.58) {
            const coreSz = sz * (pixel ? 0.55 : 0.48) * (1 - u / 0.58);
            if (coreSz > 0.005) {
              pen.mark({
                x, y, size: coreSz, aspect: stretchy && !pixel ? Math.max(1, asp * 0.48) : 1, rot,
                sprite: 'mote', color: flyerHot, alpha: a, glow: flat ? 0 : 1, rand: p.r,
              });
            }
          }
        }
      }
    };

    fx.sim<SparkState>({ name: 'flyers', init: initFlyers, step: stepFlyers, draw: drawFlyers });
  }

  // ---- 5. Cooling hot metal shavings/embers skimming low behind the contact along the gouge.
  // Uses fx.sprites with real gravity so the core applies wind, lift, floor and themed sprite swaps.
  const emberRate = (calm ? 10 : 24) * density * fx.intensity;
  const emberSize = sparkSize * markScale;
  fx.sprites({
    name: 'embers',
    sprite: 'mote',
    rate: emberRate,
    life: [0.22, 0.44],
    from: { shape: 'line', from: [-0.08, 0.05], to: [-Math.max(0.4, gouge * 0.7), 0.05] },
    dir: Math.PI - 0.48,
    spread: Math.min(1.4, spread * 0.9),
    speed: [1.0 * speed, 2.8 * speed],
    gravity: 7,
    drag: 2.5,
    size: [0.052 * emberSize, 0.088 * emberSize],
    sizeOver: flat ? keys([0, 0.45], [0.15, 1], [0.7, 0.8], [1, 0]) : keys([0, 0.3], [0.15, 1], [1, 0.25]),
    alphaOver: flat ? undefined : fade(0.08, 0.4),
    color: [mainFor('embers'), coolFor('embers'), coolFor('embers')],
    glow: flat ? 0 : 0.85,
    close: { size: keys([0, 1], [0.35, 0]) },
  });

  // ---- Feel & Sound
  fx.feel({ shake: 0.14 });
  fx.sound('hit', { volume: 0.45, pitch: 1.45 });
  fx.sound('charge', { loop: true, volume: Math.min(0.85, 0.35 + 0.18 * density), pitch: 1.3 });
  fx.sound('whoosh', { when: 'stop', volume: 0.35, pitch: 1.25 });
}

export default defineEffect({
  id: 'vehicle.scrape-sparks',
  title: 'Scrape sparks',
  category: 'vehicle',
  kind: 'spray',
  objects: [],
  use: 'Metal grinding along a surface: a car scraping a barrier, a blade dragged on stone, or a hull sliding on the floor. Place at the contact point with +x along the direction of motion and stop it when contact ends.',
  find: {
    en: ['scrape sparks', 'metal scrape', 'grinding sparks', 'car scrape', 'wall grind', 'barrier sparks', 'friction sparks', 'blade drag', 'hull scrape', 'rail grind'],
    zh: ['刮擦火花', '金属摩擦', '摩擦火花', '刮壁火花', '车辆擦碰', '铁轨摩擦'],
  },
  events: ['slide'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.02,
  extent: 2.1,
  center: [-1.25, 0.35],
  extentMax: 4.8,
  elemental: true,
  params: {
    density: { default: 1, min: 0.35, max: 2.4, about: 'How thickly friction sparks and hot shavings pour from the contact point: 0.35 a light graze, 2.4 a dense shower.' },
    spread: { default: 0.72, min: 0.18, max: 1.5, about: 'Angular width of the spark fan in radians: 0.18 a tight razor jet, 1.5 a wide spray.' },
    gouge: { default: 2.0, min: 0, max: 3.2, about: 'Length of the glowing friction gouge line drawn behind the contact point, in units; 0 for none.' },
    gougeWidth: { default: 1, min: 0.45, max: 2.2, about: 'Thickness of the glowing gouge groove and hot contact bead: 0.45 a fine scratch, 2.2 a deep molten trench.' },
    speed: { default: 1, min: 0.55, max: 1.65, about: 'How fast and far the sparks shoot backward from the contact point: 0.55 a slow drag, 1.65 a high-speed rail grind.' },
    bounce: { default: 0.5, min: 0.1, max: 0.85, about: 'How livelily falling sparks bounce once off the surface: 0.1 barely skims, 0.85 hops high on rebound.' },
    flyers: { default: 6, min: 0, max: 16, about: 'Larger hot sparks per second that break free and arc far behind the fan; 0 for none.' },
    sparkSize: { default: 1, min: 0.6, max: 1.7, about: 'Size and thickness of the sparks and shavings: 0.6 fine needle sparks, 1.7 chunky molten flakes.' },
  },
  variants: {
    railGrind: {
      about: 'A fast, tight arcade rail grind: a narrow jet of bright cyan and gold sparks pouring straight back along a long thin gouge.',
      colors: ['#5ef2ff', '#2575ff', '#ffe159'],
      params: { density: 1.8, spread: 0.28, gouge: 2.8, gougeWidth: 0.7, speed: 1.45, flyers: 10 },
    },
    heavyHull: {
      about: 'A heavy armoured hull dragging across steel: a wide, deep glowing trench with thick orange-red molten flakes and heavy shake.',
      colors: ['#ff7a1a', '#b8250e', '#ffd447'],
      params: { density: 1.6, spread: 1.15, gouge: 2.6, gougeWidth: 2, sparkSize: 1.5, bounce: 0.35, flyers: 12 },
      shake: 1.8,
    },
    bladeStone: {
      about: 'A sword dragged across stone: a tight trail of crisp steel-blue sparks and warm glints with a narrow scratch and no low embers.',
      colors: ['#5f96f5', '#2a4d8f', '#ffca28'],
      params: { density: 0.85, spread: 0.4, gouge: 1.5, gougeWidth: 0.82, sparkSize: 0.92, flyers: 4 },
      parts: { embers: { off: true } },
    },
    plasmaBurn: {
      about: 'Superheated plasma scraping a bulkhead: vivid magenta-violet arcs and glowing scorch line with high-bouncing flyers.',
      colors: ['#ff38c8', '#7a1cff', '#5ef2ff'],
      params: { density: 1.5, spread: 0.9, gouge: 2.2, bounce: 0.8, flyers: 14 },
      glow: 1.4,
    },
    rockGlint: {
      about: 'Pale mineral flecks glint along a fresh grey scrape in rock.',
      colors: ['#85939a', '#454950', '#d2dce0'],
      glow: 0.14,
      params: { density: 1.05, spread: 0.2, gouge: 2.85, gougeWidth: 1.35, speed: 0.55, flyers: 0, sparkSize: 0.94 },
      parts: { sparks: { off: true }, contact: { off: true }, embers: { colors: ['#fffbe1', '#c9d7df', '#fff3c0'] } },
    },
    bareSparks: {
      about: 'Pure contact sparks with no surface gouge: useful on surfaces that should not show a scorch mark.',
      params: { density: 1.7, spread: 1.1, gouge: 0, bounce: 0.75, flyers: 12, sparkSize: 1.25 },
      parts: { gouge: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
