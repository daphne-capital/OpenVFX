import { defineEffect, ease, fade, fall, keys, lerp, ramp, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';
import { chargeCone } from '../../shapes/charge-cone.ts';
import { solidRing } from '../../shapes/solid.ts';

type Params =
  | 'coneWidth'
  | 'coneLength'
  | 'coneThick'
  | 'streaks'
  | 'dust'
  | 'debris'
  | 'footfall'
  | 'impact';

// One second: 15 exact frames in toon (15 fps) and 12 in pixel (12 fps), and 3 exact 0.333 s footfall beats.
const PERIOD = 1;
const BEAT = PERIOD / 3;
// Opening snap duration before the sustained cone takes over cleanly.
const OPEN = 0.18;
// Release duration after stop(): the cone collapses fast while the front impact burst plays out cleanly.
const RELEASE = 0.45;
// Interior padding of the chargeCone quad so soft glow never touches or clips against the quad border.
const PAD = 1.32;
// Padding for expanding shock rings so outer bloom never clips the quad.
const ROOM = 1.25;
const BACK = Math.PI;

/** Closing scale of the charging cone over the release (0 at stop, 1 at end): brief impact lunge then rapid collapse. */
function coneCloseSize(e: number): number {
  if (e < 0.1) return 1 + 0.12 * ease.out(e / 0.1);
  return 1.12 * (1 - ease.in(Math.min(1, (e - 0.1) / 0.24)));
}

/** Both normal and reduced-motion versions share one builder so they stay in sync. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  const phase = fx.rand.next();

  const halfW = fx.p.coneWidth;
  const length = fx.p.coneLength;
  const thick = fx.p.coneThick;
  const streaksRate = fx.p.streaks;
  const dustRate = fx.p.dust;
  const debrisRate = fx.p.debris;
  const footCount = fx.p.footfall;
  const impactScale = fx.p.impact;

  // Cone geometry in world units: character stands at (0, 0), heavy prow pushes ahead along +x.
  const frontX = 0.45 + 0.58 * length;
  const coneCenterX = frontX - 0.5 * length;
  const quadW = 0.5 * length * PAD;
  const quadH = halfW * PAD;

  // Shape inputs in uv space, staying strictly inside [-0.74, 0.74] so soft halo never clips the quad border.
  const noseUv = 0.68;
  const spanUv = 1.32;
  const wideUv = 0.72;
  const thickUv = 0.36 * thick;
  const coneParams = {
    nose: noseUv,
    span: spanUv,
    wide: wideUv,
    thick: thickUv,
    chevron: 1,
    flow: calm ? 0 : 3,
    pulse: calm ? 0 : 3,
    solid: flat ? 1 : 0,
    phase,
    tone: 1,
  };

  // Solid shrink-out on stop() so streaming particles vanish cleanly without pixel/toon dither ghosts.
  const shrinkOut = { size: keys([0, 1], [0.2, 0]) };
  const coneClose = {
    size: coneCloseSize,
    p: {
      thick: keys([0, 1.18], [0.1, 1.08], [0.32, 0]),
      chevron: keys([0, 1], [0.22, 0]),
      tone: keys([0, 0.2], [0.14, 0.6], [0.34, 1]),
    },
  };

  // ---- 1. Opening lunge: the compressed-air cone punches forward cleanly from frame 1.
  const introGrow = (u: number): number => 0.56 + 0.44 * ease.outBack(u);
  fx.shape(chargeCone, {
    name: 'cone',
    loop: false,
    dur: OPEN,
    pos: (u) => [coneCenterX - 0.24 * (1 - ease.outCubic(u)), 0],
    size: [(u) => quadW * introGrow(u), (u) => quadH * introGrow(u)],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.85,
    alpha: flat ? 1 : fade(0.1, 0),
    p: { ...coneParams, flow: 0, pulse: 0, tone: ramp(0.35, 1, ease.out) },
    close: coneClose,
  });

  // Opening kick-off ring at the character's feet as they launch into the charge.
  if (footCount > 0) {
    if (flat) {
      fx.shape(solidRing, {
        name: 'footfalls',
        loop: false,
        at: 0.02,
        space: 'ground',
        dur: 0.22,
        pos: [-0.22, -0.52],
        size: 0.78 * ROOM,
        color: 'primary',
        color2: 'core',
        glow: 0,
        p: { radius: ramp(0.18 / ROOM, 0.84 / ROOM, ease.outCubic), width: ramp(0.15, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'footfalls',
        loop: false,
        at: 0.02,
        space: 'ground',
        dur: 0.24,
        pos: [-0.22, -0.52],
        size: 0.82 * ROOM,
        color: 'primary',
        color2: 'core',
        glow: 0.75,
        alpha: fall(0.18, ease.out),
        p: { radius: ramp(0.18 / ROOM, 0.84 / ROOM, ease.outCubic), width: ramp(0.13 / ROOM, 0.025 / ROOM) },
      });
    }
  }

  // ---- 2. Sustained compressed-air cone holding ahead of the character.
  fx.shape(chargeCone, {
    name: 'cone',
    at: OPEN,
    pos: calm ? [coneCenterX, 0] : (u) => [coneCenterX + 0.055 * Math.sin(u * TAU * 3), 0],
    size: [quadW, quadH],
    color: 'primary',
    color2: 'core',
    color3: 'secondary',
    glow: flat ? 0 : 0.85,
    p: coneParams,
    close: coneClose,
  });

  // ---- 3. Wind streaks peeling outward off the upper and lower cone flanks and sweeping backward along -x.
  if (streaksRate > 0) {
    const streakScale = Math.min(1.4, Math.max(0.55, Math.sqrt(streaksRate / 28)));
    const ribWidth = (0.12 + 0.045 * thick) * streakScale;
    const ribAlpha = flat ? 1 : 0.95;
    const ribClose = { size: keys([0, 1], [0.16, 0]), alpha: keys([0, 1], [0.16, 1], [0.22, 0]) };

    for (const side of [-1, 1] as const) {
      const sOff = side > 0 ? 0 : 0.5;
      // Sleek slipstream ribbon peeling off the outer flank well behind the cone's swept wing.
      fx.ribbon({
        name: 'streaks',
        at: OPEN * 0.4,
        path: (s, u) => {
          const flutter = calm ? 0 : Math.sin((s * 2.0 - u * 3 + sOff) * TAU) * 0.06 * s;
          const px = lerp(frontX - 0.16 * length, frontX - length * 1.65, s);
          const py = side * (halfW * (0.34 + 0.72 * Math.sqrt(Math.max(0.02, s)) + 0.14 * s * s) + flutter);
          return [px, py];
        },
        width: ribWidth,
        taper: (s) => Math.sin(s * Math.PI) ** 0.7,
        color: ['core', 'accent', 'accent', 'secondary'],
        alpha: ribAlpha,
        glow: flat ? 0 : 0.95,
        segments: 18,
        close: ribClose,
      });

      // Stream of sharp wind streaks shearing outward off each flank (sin(PI - side*a) matches side sign!).
      fx.sprites({
        name: 'streaks',
        sprite: 'spark',
        rate: streaksRate * 0.5 * fx.intensity,
        life: [0.16, 0.25],
        from: {
          shape: 'line',
          from: [frontX - 0.18 * length, side * halfW * 0.45],
          to: [frontX - 0.98 * length, side * halfW * 1.02],
        },
        dir: BACK - side * 0.24,
        spread: 0.22,
        speed: calm ? [2.2, 3.8] : [4.2, 6.8],
        drag: 2.0,
        size: [0.065, 0.11],
        aspect: [3.0, 5.0],
        rot: 'velocity',
        sizeOver: pix ? keys([0, 0.6], [0.2, 1], [1, 0]) : keys([0, 0.3], [0.2, 1], [1, 0.12]),
        alphaOver: pix ? undefined : fade(0.08, 0.32),
        color: ['core', 'accent', 'accent'],
        glow: flat ? 0 : 1,
        close: shrinkOut,
      });
    }
  }

  // ---- 4. Twin dust plumes spraying outward to both sides behind the charging character.
  if (dustRate > 0) {
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'dust',
        sprite: 'puff',
        rate: dustRate * 0.5 * fx.intensity,
        life: [0.28, 0.5],
        from: { shape: 'box', w: 0.32, h: 0.2, at: [-0.28, side * 0.32] },
        dir: BACK - side * 0.52,
        spread: 0.36,
        speed: calm ? [1.6, 2.8] : [2.8, 4.8],
        gravity: 2.6,
        drag: 2.5,
        size: [0.18, 0.31],
        sizeOver: pix
          ? keys([0, 0.55], [0.22, 1], [0.76, 0.85], [1, 0])
          : keys([0, 0.42], [0.22, 1], [0.78, 0.82], [1, 0.1]),
        alphaOver: pix ? undefined : fade(0.08, 0.34),
        rot: [0, TAU],
        spin: calm ? 0 : [-2.6, 2.6],
        color: ['primary', 'secondary', 'secondary'],
        glow: flat ? 0 : 0.48,
        close: shrinkOut,
      });
    }
  }

  // ---- 5. Ground debris and pebbles spraying outward to both sides behind.
  if (debrisRate > 0) {
    for (const side of [-1, 1] as const) {
      fx.sprites({
        name: 'debris',
        sprite: 'shard',
        rate: debrisRate * 0.5 * fx.intensity,
        life: [0.26, 0.5],
        from: { shape: 'box', w: 0.28, h: 0.2, at: [-0.24, side * 0.3] },
        dir: BACK - side * 0.62,
        spread: 0.4,
        speed: calm ? [1.8, 3.0] : [3.2, 5.4],
        gravity: 6.2,
        drag: 1.8,
        size: [0.075, 0.13],
        aspect: [1.3, 2.1],
        rot: [0, TAU],
        spin: calm ? 0 : [-10, 10],
        sizeOver: pix
          ? keys([0, 0.75], [0.2, 1], [0.75, 0.8], [1, 0])
          : keys([0, 0.6], [0.15, 1], [0.8, 0.72], [1, 0.08]),
        alphaOver: pix ? undefined : fade(0.06, 0.28),
        color: ['accent', 'secondary'],
        glow: flat ? 0 : 0.68,
        close: shrinkOut,
      });
    }
  }

  // ---- 6. Heavy footfall puff every 0.33 s (three exact beats per 1 s period, offset from boundaries for seamless loops).
  if (footCount > 0) {
    const beatAt = BEAT * 0.5;
    fx.sprites({
      name: 'footfalls',
      at: beatAt,
      dur: BEAT,
      sprite: 'puff',
      count: footCount * k,
      emit: 0.03,
      life: [0.16, 0.28],
      from: { shape: 'box', w: 0.28, h: 0.14, at: [-0.14, -0.56] },
      dir: BACK - 0.22,
      spread: 0.8,
      speed: calm ? [1.2, 2.2] : [2.2, 3.6],
      gravity: 3.4,
      drag: 3.8,
      size: [0.16, 0.27],
      sizeOver: pix ? keys([0, 0.55], [0.2, 1], [0.75, 0.7], [1, 0]) : keys([0, 0.42], [0.2, 1], [1, 0.1]),
      alphaOver: pix ? undefined : fade(0.06, 0.35),
      rot: [0, TAU],
      color: ['core', 'primary', 'secondary'],
      glow: flat ? 0 : 0.55,
      close: shrinkOut,
    });

    if (flat) {
      fx.shape(solidRing, {
        name: 'footfalls',
        at: beatAt,
        dur: BEAT,
        space: 'ground',
        pos: [-0.14, -0.58],
        size: 0.72 * ROOM,
        color: 'secondary',
        color2: 'core',
        glow: 0,
        p: {
          radius: (u) => (0.16 + 0.68 * ease.outCubic(Math.min(1, u / 0.78))) / ROOM,
          width: (u) => (u < 0.78 ? 0.15 * (1 - u / 0.78) : 0),
        },
        close: { size: keys([0, 1], [0.2, 0]) },
      });
    } else {
      fx.shape(ring, {
        name: 'footfalls',
        at: beatAt,
        dur: BEAT,
        space: 'ground',
        pos: [-0.14, -0.58],
        size: 0.76 * ROOM,
        color: 'primary',
        color2: 'core',
        glow: 0.7,
        alpha: (u) => (u < 0.8 ? 0.8 * (1 - ease.out(u / 0.8)) : 0),
        p: {
          radius: (u) => (0.16 + 0.68 * ease.outCubic(Math.min(1, u / 0.8))) / ROOM,
          width: (u) => (0.13 - 0.1 * Math.min(1, u / 0.8)) / ROOM,
        },
        close: { size: keys([0, 1], [0.2, 0]) },
      });
    }
  }

  // ---- 7. Dynamic light riding the prow and pulsing with each stride.
  fx.light({
    name: 'light',
    pos: [frontX * 0.72, 0],
    color: 'primary',
    intensity: calm ? 1.0 : (u) => 0.9 + 0.25 * Math.cos(u * TAU * 3),
    radius: 2.3 + 0.9 * halfW,
    close: { alpha: keys([0, 1], [0.28, 0]) },
  });

  // ---- 8. On stop(): heavy collision burst at the front as the charge connects or ends.
  const hitPos: readonly [number, number] = [frontX, 0];
  if (soft) {
    fx.shape(glow, {
      name: 'impact',
      when: 'stop',
      dur: 0.19,
      pos: hitPos,
      size: 1.2 * impactScale,
      color: 'primary',
      color2: 'core',
      glow: 1,
      alpha: keys([0, 0.92], [0.22, 0.82], [1, 0]),
      p: { power: 1.4 },
    });
  }
  fx.shape(burst, {
    name: 'impact',
    when: 'stop',
    dur: 0.21,
    pos: hitPos,
    rot: fx.rand.angle(),
    size: flat
      ? keys([0, 0.3 * impactScale], [0.24, 1.1 * impactScale], [0.7, 0.82 * impactScale], [1, 0])
      : ramp(0.32 * impactScale, 1.18 * impactScale, ease.outExpo),
    color: 'primary',
    color2: 'core',
    glow: flat ? 0 : 0.95,
    alpha: flat ? 1 : fall(0.32, ease.out),
    p: { spikes: 8, sharp: 1.7, inner: 0.3, jitter: 0.38 },
  });
  if (flat) {
    fx.shape(solidRing, {
      name: 'impact',
      when: 'stop',
      dur: 0.28,
      pos: hitPos,
      size: [0.9 * impactScale * ROOM, 1.25 * impactScale * ROOM],
      color: 'primary',
      color2: 'core',
      glow: 0,
      p: { radius: ramp(0.2 / ROOM, 0.88 / ROOM, ease.outCubic), width: ramp(0.2, 0) },
    });
  } else {
    fx.shape(ring, {
      name: 'impact',
      when: 'stop',
      dur: 0.28,
      pos: hitPos,
      size: [0.9 * impactScale * ROOM, 1.25 * impactScale * ROOM],
      color: 'primary',
      color2: 'core',
      glow: 0.95,
      alpha: fall(0.15, ease.outCubic),
      p: { radius: ramp(0.2 / ROOM, 0.9 / ROOM, ease.outCubic), width: ramp(0.18 / ROOM, 0.03 / ROOM) },
    });
  }

  fx.sprites({
    name: 'impact',
    when: 'stop',
    sprite: 'spark',
    count: Math.round(18 * impactScale) * k,
    emit: 0.02,
    life: [0.13, 0.25],
    from: { shape: 'disc', r: 0.22 * impactScale, at: hitPos },
    dir: 0,
    spread: 2.5,
    speed: calm ? [1.8 * impactScale, 3.4 * impactScale] : [3.5 * impactScale, 6.8 * impactScale],
    gravity: 4.8,
    drag: 4.5,
    size: [0.068, 0.115],
    aspect: [2.5, 4.2],
    rot: 'velocity',
    sizeOver: pix ? keys([0, 0.75], [0.2, 1], [1, 0]) : fall(0.22),
    alphaOver: pix ? undefined : fall(0.4),
    color: ['core', 'accent', 'primary'],
    glow: flat ? 0 : 1,
  });

  fx.sprites({
    name: 'impact',
    when: 'stop',
    at: 0.015,
    sprite: 'shard',
    count: Math.round(12 * impactScale) * k,
    emit: 0.02,
    life: [0.14, 0.25],
    from: { shape: 'disc', r: 0.22 * impactScale, at: hitPos },
    dir: 0,
    spread: 2.6,
    speed: calm ? [1.4 * impactScale, 2.6 * impactScale] : [2.8 * impactScale, 5.2 * impactScale],
    gravity: 8.8,
    drag: 2.8,
    size: [0.075, 0.13],
    aspect: [1.3, 2.0],
    rot: [0, TAU],
    spin: calm ? 0 : [-10, 10],
    sizeOver: pix ? keys([0, 0.8], [0.22, 1], [1, 0]) : fall(0.32),
    alphaOver: pix ? undefined : fall(0.4),
    color: ['accent', 'secondary'],
    glow: flat ? 0 : 0.7,
  });

  fx.light({
    name: 'light',
    when: 'stop',
    dur: 0.26,
    pos: hitPos,
    color: 'core',
    intensity: ramp(2.2 * impactScale, 0, ease.out),
    radius: 3.1 * impactScale,
  });

  // ---- 9. Sound and camera feel.
  fx.sound('whoosh', { volume: 0.85, pitch: 0.85 });
  fx.sound('charge', { loop: true, volume: 0.6, pitch: 0.78 });
  fx.sound('heavy', { when: 'stop', volume: 0.95 });
  if (!calm) {
    fx.feel({ shake: 0.08, zoom: 0.02 });
    fx.feel({ when: 'stop', shake: 0.22, hitstop: 40, zoom: 0.035 });
  }
}

export default defineEffect({
  id: 'dash.shoulder-charge',
  title: 'Charge rush',
  category: 'dash',
  use: 'A heavy shoulder charge or shield-bash run held as long as the character rushes forward; attach to the charger pointing along +x and stop when the charge connects or ends.',
  find: {
    en: ['shoulder charge', 'charge rush', 'bull rush', 'shield bash', 'ram', 'tackle', 'heavy dash', 'juggernaut'],
    zh: ['冲锋', '肩撞', '盾击冲锋', '蛮牛冲撞', '重型突进', '冲撞'],
  },
  events: [],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.14,
  extent: 2.8,
  center: [0.15, 0],
  extentMax: 5.0,
  elemental: true,
  params: {
    coneWidth: {
      default: 1.25,
      min: 0.65,
      max: 2.0,
      about: 'Half-width of the compressed-air cone across the front, in units.',
    },
    coneLength: {
      default: 1.55,
      min: 0.9,
      max: 2.3,
      about: 'Length of the compressed-air cone from its front tip back over the character, in units.',
    },
    coneThick: {
      default: 1.1,
      min: 0.45,
      max: 1.8,
      about: 'Thickness of the compressed-air bow wave at its leading edge; 1.8 is a heavy armored prow.',
    },
    streaks: {
      default: 28,
      min: 0,
      max: 60,
      about: 'Wind streaks peeling backward off the cone sides per second; 0 for none.',
    },
    dust: {
      default: 24,
      min: 0,
      max: 50,
      about: 'Dust puffs spraying out to both sides behind the character per second; 0 for none.',
    },
    debris: {
      default: 20,
      min: 0,
      max: 44,
      about: 'Pebbles and ground shards kicked out behind the charge per second; 0 for none.',
    },
    footfall: {
      default: 6,
      min: 0,
      max: 14,
      about: 'Dust puffs kicked up on each 0.33 s footfall beat; 0 for none.',
    },
    impact: {
      default: 1.2,
      min: 0.5,
      max: 2.0,
      about: 'Size and burst strength of the collision flash and sparks at the front when the charge stops.',
    },
  },
  variants: {
    bullRush: {
      about: 'A heavy bull rush: a wide, thick crimson prow throwing thick dust, stones and a crushing front impact.',
      colors: ['#ff5a2a', '#991b0c', '#ffd24c'],
      params: { coneWidth: 1.65, coneThick: 1.5, dust: 38, debris: 32, footfall: 10, impact: 1.65 },
      shake: 1.6,
      pitch: 0.8,
    },
    shieldBash: {
      about: 'A compact golden shield charge: a blunt, bright front with crisp streaks and little trailing dust.',
      colors: ['#ffd04a', '#b36b00', '#fff3a8'],
      params: { coneWidth: 1.25, coneLength: 0.95, coneThick: 1.65, dust: 6, debris: 4, impact: 1.4 },
      speed: 1.15,
    },
    windPiercer: {
      about: 'A supersonic gale lance: a long, narrow cyan cone streaming dense slipstream streaks with no footfalls.',
      colors: ['#3ef0ff', '#0b6ea8', '#d4ff66'],
      params: { coneWidth: 0.72, coneLength: 2.05, coneThick: 0.6, streaks: 54, dust: 10, debris: 0, footfall: 0 },
      parts: { debris: { off: true }, footfalls: { off: true } },
      speed: 1.3,
      pitch: 1.25,
    },
    juggernaut: {
      about: 'An unstoppable violet rampage: oversized cone, churning earth debris and slow heavy stomps.',
      colors: ['#a855ff', '#3a0d78', '#ff6ad5'],
      scale: 1.25,
      speed: 0.8,
      params: { coneWidth: 1.8, coneLength: 1.75, coneThick: 1.45, debris: 40, footfall: 12, impact: 1.85 },
      shake: 1.8,
      pitch: 0.7,
    },
    ghostCharge: {
      about: 'A weightless spectral rush: an eerie pale-mint front gliding silently with no dust, debris or footfalls.',
      colors: ['#6bffd6', '#167a6e', '#e0fff5'],
      opacity: 0.85,
      params: { coneThick: 0.8, streaks: 42, dust: 0, debris: 0, footfall: 0, impact: 0.9 },
      parts: { dust: { off: true }, debris: { off: true }, footfalls: { off: true } },
      volume: 0.55,
      shake: 0.4,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
