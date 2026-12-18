import { clamp01, defineEffect, ease, fade, keys, lerp, pulse, TAU } from '../../core/index.ts';
import type { Closing, Fx, Particle, Role } from '../../core/index.ts';
import { inkBead, lightVeil } from '../../shapes/black-droplets.ts';

type Params =
  | 'count'
  | 'dropletSize'
  | 'area'
  | 'drift'
  | 'buoyancy'
  | 'beamAngle'
  | 'beamWidth'
  | 'beamStrength';

/** Six seconds: divides cleanly at 15 fps (90 frames) and 12 fps (72 frames) so stepped loops never stutter. */
const PERIOD = 6;
const ATTACK = 0.3;
const RELEASE = 0.85;
/** Cap total in-air sprite droplets so max count + max area + intensity 3 stays well inside the budget. */
const MOST = 520;

/**
 * Use ink/dark obsidian tones for the droplets until the game recolours the play or that part,
 * at which point roles reachable by recolour take over seamlessly.
 */
function dropletTone(fx: Fx<Params>, part: string, plain: Role, own: Role): Role {
  return fx.recoloured(part) ? own : plain;
}

/** Shared builder for both normal and reduced-motion versions. */
function make(fx: Fx<Params>, calm: boolean): void {
  const P = fx.p;
  const area = P.area;
  const halfW = area * 0.5;
  const halfH = area * 0.48;
  const drift = P.drift * (calm ? 0.28 : 1);
  const buoyancy = P.buoyancy;
  const sz = P.dropletSize * (calm ? 1.1 : 1);
  const strength = P.beamStrength;

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const darkBg = fx.look.backdrop === 'dark';

  // Slanted light beam geometry: slope = dx per unit dy downward.
  const angleRad = (P.beamAngle * Math.PI) / 180;
  const slope = Math.tan(angleRad) * 0.72;
  const beamHalf = area * P.beamWidth * 0.46;
  // Light direction vector pointing toward the upper source of the beam (for backlit rim and specular glints).
  const lLen = Math.hypot(-slope, 1);
  const lightX = -slope / lLen;
  const lightY = 1 / lLen;

  // Illumination 0..1 at (x, y) inside the slanted light shaft.
  const inLight = (x: number, y: number): number => {
    const beamCenter = -slope * (y * 0.62);
    const dist = Math.abs(x - beamCenter);
    return 1 - ease.smooth(clamp01((dist - beamHalf * 0.2) / Math.max(0.18, beamHalf * 0.95)));
  };

  // Soft boundary clip inside the declared area so droplets never clip hard or escape extent / extentMax.
  const edgeW = Math.min(0.65, halfW * 0.24);
  const edgeH = Math.min(0.62, halfH * 0.24);
  const boxClip = (x: number, y: number): number =>
    ease.smooth(clamp01((halfW - Math.abs(x)) / edgeW)) * ease.smooth(clamp01((halfH - Math.abs(y)) / edgeH));

  // Endings: flat themes shrink cleanly to 0 with no alpha fade (zero ghosts/checkers); soft themes fade gently.
  const spriteClose: Closing = flat
    ? { size: keys([0, 1], [0.34, 0]) }
    : { alpha: keys([0, 1], [0.75, 0.14], [0.94, 0]), size: keys([0, 1], [0.94, 0.45]) };

  const beamClose: Closing = flat
    ? { p: { retract: keys([0, 1], [0.56, 0]) }, alpha: keys([0, 1], [0.57, 1], [0.6, 0]) }
    : { alpha: keys([0, 1], [0.78, 0.12], [0.95, 0]), p: { retract: keys([0, 1], [0.92, 0.25]) } };

  const beadClose: Closing = flat
    ? { size: keys([0, 1], [0.38, 0]) }
    : { alpha: keys([0, 1], [0.78, 0.12], [0.95, 0]), size: keys([0, 1], [0.95, 0.35]) };

  // ---- 1. Luminous slanted light veil behind the drifting black droplets.
  if (strength > 0) {
    const veilAlpha = flat
      ? 1
      : darkBg
        ? Math.min(0.95, 0.72 + 0.16 * strength)
        : Math.min(0.76, 0.48 + 0.14 * strength);
    fx.shape(lightVeil, {
      name: 'lightField',
      pos: [0, 0],
      size: [halfW * 1.04, halfH * 1.04],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      alpha: veilAlpha,
      glow: soft ? (darkBg ? 0.82 : 0.16) : 0,
      p: {
        slope,
        width: P.beamWidth,
        strength: strength * Math.sqrt(fx.intensity),
        retract: 1,
        calm: calm ? 1 : 0,
        flat: flat ? 1 : 0,
      },
      close: beamClose,
    });
  }

  // ---- 2. Fine drifting dark micro-droplets in the background for delicate depth.
  const areaFactor = (area / 5.4) ** 0.72;
  const countScale = P.count * fx.intensity;
  const fineRateBase = 24 * areaFactor;
  const dropRateBase = 26 * areaFactor;
  const glintRateBase = 16 * areaFactor;
  const rawInAir = (fineRateBase * 3 + dropRateBase * 3 + glintRateBase * 2) * countScale;
  const k = countScale * Math.min(1, MOST / Math.max(1e-6, rawInAir));

  // Real buoyancy gravity so the game's gravity and wind options naturally carry all drifting sprite droplets.
  // Positive buoyancy floats upward (negative gravity); negative buoyancy sinks gently downward.
  const gMain = -1.15 * buoyancy * drift;
  const gFine = -0.82 * buoyancy * drift;
  const gGlint = -0.95 * buoyancy * drift;
  const drag = 1.65;
  const wobbleMain = calm ? undefined : { amp: 0.24 * Math.sqrt(P.drift), freq: 0.65 * Math.sqrt(P.drift) };
  const wobbleFine = calm ? undefined : { amp: 0.16 * Math.sqrt(P.drift), freq: 0.5 * Math.sqrt(P.drift) };

  const dropBox = { shape: 'box' as const, w: halfW * 1.48, h: halfH * 1.5 };
  const dropSizeOver = flat
    ? keys([0, 0], [0.14, 1], [0.84, 0.94], [1, 0])
    : keys([0, 0.35], [0.16, 1], [0.84, 0.92], [1, 0.25]);
  const dropAlphaOver = flat ? 1 : fade(0.16, 0.22);

  // Soft themes draw 'mote' with a softer halo than flat themes; give droplets crisp legible weight across themes.
  const softBoost = soft ? 1.18 : 1;

  const clipDrop = (p: Particle): void => {
    const inside = boxClip(p.x, p.y);
    if (inside <= 0.02) {
      p.alpha = 0;
      return;
    }
    const lit = inLight(p.x, p.y);
    if (flat) {
      // Keep droplets focused near the illuminated zone in pixel/toon so they silhouette crisply across the shafts.
      const zone = strength > 0 ? lerp(0.55, 1.08, lit) : 0.96;
      p.size *= inside * zone;
      if (inside < 0.14 || (strength > 0 && lit < 0.06 && p.r[2] > 0.35)) p.alpha = 0;
    } else {
      p.alpha *= inside * lerp(0.56, 0.98, lit);
      p.size *= lerp(0.82, 1.12, lit);
    }
  };

  fx.sprites({
    name: 'fineDroplets',
    sprite: 'mote',
    rate: fineRateBase * k,
    life: [2.0, 3.0],
    from: dropBox,
    dir: buoyancy >= 0 ? Math.PI * 0.5 - angleRad * 0.3 : -Math.PI * 0.5 + angleRad * 0.3,
    spread: 1.9,
    speed: [0.08 * drift, 0.24 * drift],
    gravity: gFine,
    drag,
    wobble: wobbleFine,
    size: [0.048 * sz * softBoost, 0.078 * sz * softBoost],
    aspect: [1.0, 1.28],
    sizeOver: dropSizeOver,
    alpha: flat ? 1 : 0.88,
    alphaOver: dropAlphaOver,
    color: fx.recoloured('fineDroplets') ? ['secondary', 'accent'] : ['dark', 'ink'],
    glow: 0,
    each: clipDrop,
    close: spriteClose,
  });

  // ---- 3. Medium drifting black liquid droplets rising or sinking gently on air currents.
  fx.sprites({
    name: 'droplets',
    sprite: 'puff',
    rate: dropRateBase * k,
    life: [2.0, 3.0],
    from: dropBox,
    dir: buoyancy >= 0 ? Math.PI * 0.5 - angleRad * 0.25 : -Math.PI * 0.5 + angleRad * 0.25,
    spread: 1.5,
    speed: [0.12 * drift, 0.34 * drift],
    gravity: gMain,
    drag,
    wobble: wobbleMain,
    size: [0.082 * sz * softBoost, 0.142 * sz * softBoost],
    aspect: [1.05, 1.32],
    sizeOver: dropSizeOver,
    rot: [0, TAU],
    spin: calm ? 0 : [-0.45, 0.45],
    alpha: 1,
    alphaOver: dropAlphaOver,
    color: fx.recoloured('droplets') ? ['primary', 'secondary'] : ['ink', 'dark'],
    glow: 0,
    each: clipDrop,
    close: spriteClose,
  });

  // ---- 4. Hero suspended glossy black liquid beads: unmistakable dark teardrops with backlit luminous rims.
  // Put the largest bead first so any game picture swap anchors cleanly on the hero drop.
  const beadCount = Math.max(5, Math.min(12, Math.round((calm ? 6 : 8) * (0.65 + 0.45 * P.count) * Math.sqrt(fx.intensity))));
  const beadBody = dropletTone(fx, 'beads', 'ink', 'primary');
  const beadShade = dropletTone(fx, 'beads', 'dark', 'secondary');
  const beadRim = fx.recoloured('beads') ? 'accent' : 'core';
  const flatBeadBoost = flat ? 1.24 : 1;

  for (let i = 0; i < beadCount; i += 1) {
    // Deterministic per-bead seeds; bead 0 is always the largest hero drop near the heart of the beam.
    const r0 = fx.rand.next();
    const r1 = fx.rand.next();
    const r2 = fx.rand.next();
    const r3 = fx.rand.next();
    const isHero = i === 0;
    const baseSize = (isHero ? 0.44 : lerp(0.24, 0.38, r0)) * sz * flatBeadBoost * Math.sqrt(area / 5.4);
    const phase = isHero ? 0.38 : (i / beadCount + r1 * 0.14) % 1;
    // Place beads preferentially inside and along the edges of the slanted light shaft.
    const bandSpread = Math.min(halfW * 0.78, Math.max(halfW * 0.44, beamHalf * 1.24));
    const laneX = isHero ? 0.08 * bandSpread : (r2 * 2 - 1) * bandSpread;
    const spanY = halfH * 1.24;
    const swayAmp = calm ? 0.03 * area : (0.04 + 0.05 * r3) * area * Math.min(1.4, Math.sqrt(P.drift));
    const swayCycles = 1 + (i % 2);
    const dirSign = buoyancy >= -0.05 ? 1 : -1;
    const travel = Math.min(1, 0.38 + 0.42 * Math.abs(buoyancy)) * Math.min(1.35, 0.55 + 0.45 * drift);
    const yCenter = (r3 - 0.5) * halfH * 0.55;
    const taper = lerp(0.32, 0.62, r1);

    fx.shape(inkBead, {
      name: 'beads',
      size: (u) => {
        // Seamless cyclic life over PERIOD: smooth pop-in and shrink-out at phase wrap so U=0 matches U=1 identically.
        const t = (u + phase) % 1;
        const env = t < 0.14 ? ease.outCubic(t / 0.14) : t > 0.86 ? ease.outCubic((1 - t) / 0.14) : 1;
        const breathe = calm ? 1 : 0.94 + 0.06 * Math.sin(u * TAU * 2 + r0 * TAU);
        return baseSize * env * breathe;
      },
      pos: (u) => {
        const t = (u + phase) % 1;
        const y = clamp01(0.5 + dirSign * (t - 0.5) * travel) * spanY - spanY * 0.5 + yCenter * (1 - 0.45 * travel);
        const clampedY = Math.max(-halfH * 0.76, Math.min(halfH * 0.76, y));
        const beamX = -slope * (clampedY * 0.62);
        const xRaw = beamX + laneX + Math.sin((u + r2) * TAU * swayCycles) * swayAmp;
        const clampedX = Math.max(-halfW * 0.78, Math.min(halfW * 0.78, xRaw));
        return [clampedX, clampedY];
      },
      rot: (u) => (calm ? 0 : 0.12 * Math.sin((u + r1) * TAU * swayCycles)) - angleRad * 0.14,
      color: beadBody,
      color2: beadShade,
      color3: beadRim,
      alpha: 1,
      glow: 0,
      p: {
        radius: 0.58,
        taper,
        wobble: calm ? 0.02 : 0.065,
        lightX,
        lightY,
        rim: strength > 0 ? Math.min(1, 0.58 + 0.34 * strength) : 0.42,
        phase: r0,
        calm: calm ? 1 : 0,
      },
      close: beadClose,
    });
  }

  // ---- 5. Luminous backlit glints catching droplet edges inside the light shaft.
  const glintColor: Role[] = fx.recoloured('glints', true) ? ['primary', 'accent'] : ['accent', 'core', 'primary'];
  fx.sprites({
    name: 'glints',
    sprite: 'flare',
    rate: glintRateBase * k,
    life: [1.2, 2.0],
    from: { shape: 'box', w: halfW * 1.4, h: halfH * 1.4 },
    dir: buoyancy >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
    spread: TAU,
    speed: [0.06 * drift, 0.2 * drift],
    gravity: gGlint,
    drag,
    wobble: wobbleFine,
    size: [0.052 * sz * softBoost, 0.092 * sz * softBoost],
    sizeOver: keys([0, 0], [0.42, 1], [1, 0]),
    rot: [0, TAU],
    spin: calm ? 0 : [-0.7, 0.7],
    alpha: flat ? 1 : 0.92,
    alphaOver: flat ? 1 : fade(0.24, 0.3),
    color: glintColor,
    glow: soft ? 0.94 : 0.22,
    each(p) {
      const inside = boxClip(p.x, p.y);
      const lit = inLight(p.x, p.y);
      const beamGate = strength > 0 ? lerp(0.18, 1, ease.in(lit)) : 0.7;
      const vis = inside * beamGate;
      if (vis <= (flat ? 0.24 : 0.05)) {
        p.alpha = 0;
        return;
      }
      if (flat) {
        p.size *= lerp(0.65, 1.08, vis);
      } else {
        const shimmer = calm ? 1 : 0.76 + 0.24 * Math.sin(p.age * (2.4 + p.r[0] * 1.6) + p.r[1] * TAU);
        p.alpha *= vis * shimmer;
        p.size *= lerp(0.75, 1.16, lit);
      }
    },
    close: spriteClose,
  });

  // ---- 6. Ambient light pool for 3D / lit hosts.
  const breathe = pulse(1);
  fx.light({
    name: 'light',
    pos: [-slope * halfH * 0.16, halfH * 0.18],
    color: 'primary',
    intensity: (u) => (0.26 + 0.3 * Math.min(1.4, strength)) * (calm ? 0.9 : 0.85 + 0.15 * breathe(u)),
    radius: area * 1.15,
    close: { alpha: keys([0, 1], [0.88, 0]) },
  });

  // Soft hushed ambient texture that loops seamlessly and stops cleanly.
  fx.sound('rain', { loop: true, volume: Math.min(0.26, 0.08 + 0.06 * P.count), pitch: 0.56 });
}

export default defineEffect({
  id: 'ambient.black-droplets',
  title: 'Black droplets in light',
  category: 'ambient',
  kind: 'motes',
  objects: [],
  use: 'Glossy black liquid droplets drift weightlessly through a slanted shaft of light: play it over a quiet room, dreamscape or eerie chamber and stop it when the scene changes.',
  find: {
    en: [
      'black droplets drifting in light',
      'black droplets',
      'ink droplets in light',
      'floating black drops',
      'dark droplets in light',
      'drifting ink beads',
      'obsidian droplets',
      'suspended dark drops',
      'ink drops floating',
      'shadow droplets',
    ],
    zh: ['光中漂浮的黑滴', '黑色水滴', '悬浮黑滴', '光束墨滴', '漂浮墨珠', '暗黑液滴'],
  },
  events: ['ambient.dust'],
  timing: 'loop',
  duration: PERIOD,
  attack: ATTACK,
  release: RELEASE,
  extent: 3.1,
  // At max area 10 and max dropletSize 1.65: half-span 5.0 + largest bead radius ~0.65 -> 5.8.
  extentMax: 5.8,
  params: {
    count: { default: 1, min: 0.35, max: 2.2, about: 'How densely the black droplets fill the light: 0.35 is a sparse drift, 2.2 a thick suspended swarm.' },
    dropletSize: { default: 1, min: 0.6, max: 1.65, about: 'Size of the glossy black droplets and fine beads: 0.6 delicate ink beads, 1.65 heavy drops.' },
    area: { default: 5.4, min: 2.8, max: 10, about: 'Width and height of the lit drift zone in units.' },
    drift: { default: 1, min: 0.25, max: 2.2, about: 'How briskly the droplets drift and sway through the light: 0.25 nearly still, 2.2 a lively current.' },
    buoyancy: { default: 0.7, min: -1.2, max: 1.6, about: 'Vertical pull on the droplets: positive floats gently upward, 0 hovers, negative lets them sink.' },
    beamAngle: { default: 26, min: -60, max: 60, about: 'Tilt of the light shaft in degrees from vertical: 0 shines straight down, positive tilts right, negative tilts left.' },
    beamWidth: { default: 0.66, min: 0.28, max: 0.94, about: 'Width of the luminous light shaft as a share of the area.' },
    beamStrength: { default: 1, min: 0, max: 1.8, about: 'Brightness of the light veil behind the droplets; 0 for none, leaving only the drifting droplets and glints.' },
  },
  variants: {
    goldenSunbeam: {
      about: 'Warm golden afternoon shafts illuminated behind dense, slow-rising jet-black ink droplets.',
      colors: ['#ffd970', '#c47b24', '#fff2b8'],
      glow: 1.25,
      params: { count: 1.4, beamAngle: 34, beamWidth: 0.44, beamStrength: 1.35, drift: 0.72 },
      parts: {
        beads: { colors: ['#141218', '#292230', '#ffe89c'] },
        droplets: { colors: ['#121016', '#241e2b'] },
        fineDroplets: { colors: ['#18151f', '#2d2636'] },
      },
    },
    crimsonInk: {
      about: 'Heavy crimson liquid drops sinking lazily through pale rose-wine light.',
      colors: ['#ff4d6d', '#73102b', '#ffd6df'],
      params: { buoyancy: -0.9, dropletSize: 1.35, drift: 0.75, beamAngle: -24, count: 1.25 },
    },
    moonlit: {
      about: 'Cool silver-blue moonlight slanting steeply across sparse, delicate rising obsidian beads.',
      colors: ['#94c8ff', '#325891', '#e6f4ff'],
      params: { count: 0.58, dropletSize: 0.76, beamWidth: 0.36, beamAngle: -36, drift: 0.55 },
      parts: {
        beads: { colors: ['#0d121c', '#1c273b', '#c7e5ff'] },
        droplets: { colors: ['#101622', '#202d42'] },
        fineDroplets: { off: true },
      },
    },
    voidFall: {
      about: 'Thick black droplets sinking briskly down a narrow vertical shaft of light, with no sparkling glints.',
      params: { buoyancy: -1.1, drift: 1.75, count: 1.7, dropletSize: 1.25, beamAngle: 0, beamWidth: 0.32 },
      parts: { glints: { off: true } },
    },
    bareSwarm: {
      about: 'Weightless black droplets drifting freely with the light veil switched off, to place over your own lit scene.',
      params: { beamStrength: 0, count: 1.55, dropletSize: 1.28, buoyancy: 0.25 },
      parts: { lightField: { off: true } },
    },
    brownPowder: {
      about: 'Fine warm brown powder motes hanging and drifting gently inside a slanted golden sunbeam.',
      colors: ['#ffe399', '#c98838', '#fff5d1'],
      glow: 0.85,
      density: 1.45,
      params: {
        count: 2.2,
        dropletSize: 0.74,
        drift: 0.5,
        buoyancy: -0.2,
        beamAngle: 30,
        beamWidth: 0.62,
        beamStrength: 1.05,
      },
      parts: {
        beads: { off: true },
        droplets: { colors: ['#7d4620', '#542c11', '#ab6a38'], size: 0.82 },
        fineDroplets: { colors: ['#a16232', '#703d1a', '#c98a52'], size: 1.1 },
        glints: { colors: ['#e0a663', '#b37032', '#ffe0a8'], size: 0.62 },
      },
    },
    whitePowder: {
      about: 'Fine white powder motes sinking gently down through a warm shaft of lamplight.',
      colors: ['#f2b548', '#8c4912', '#ffe099'],
      glow: 0.72,
      density: 1.55,
      params: {
        count: 2.15,
        dropletSize: 0.72,
        drift: 0.72,
        buoyancy: -0.95,
        beamAngle: 8,
        beamWidth: 0.54,
        beamStrength: 0.96,
      },
      parts: {
        beads: { off: true },
        droplets: { colors: ['#ffffff', '#eaf0f7', '#ffffff'], size: 0.84 },
        fineDroplets: { colors: ['#ffffff', '#f2f6fb', '#ffffff'], size: 1.12 },
        glints: { colors: ['#fff4d1', '#ffd780', '#ffffff'], size: 0.48 },
      },
    },
    goldenBroth: {
      about: 'Glossy golden oil droplets and fine round amber beads suspended gently as if in warm broth, with no light shaft.',
      colors: ['#f5be2a', '#9e5208', '#fff4b8'],
      glow: 0.6,
      params: {
        count: 1.85,
        dropletSize: 1.04,
        drift: 0.62,
        buoyancy: 0.55,
        beamAngle: 0,
        beamWidth: 0.94,
        beamStrength: 0,
      },
      parts: {
        lightField: { off: true },
        droplets: { off: true },
        beads: { colors: ['#f7c431', '#a15208', '#fff7cc'], size: 0.9 },
        fineDroplets: { colors: ['#ffd659', '#c97810'], size: 1.55 },
        glints: { colors: ['#fff3b0', '#f5be2a'], size: 0.4 },
      },
    },
    obsidianBubbleGlint: {
      about: 'Glossy jet-black obsidian bubbles rising gently with crisp glassy rims and bright specular glints.',
      colors: ['#d6e4ff', '#3a4166', '#ffffff'],
      glow: 1.45,
      density: 1.2,
      params: {
        count: 1.55,
        dropletSize: 1.44,
        area: 4.5,
        drift: 0.65,
        buoyancy: 1.15,
        beamAngle: 0,
        beamWidth: 0.94,
        beamStrength: 1.35,
      },
      parts: {
        lightField: { off: true },
        droplets: { off: true },
        beads: { colors: ['#08080d', '#222133', '#f2f7ff'], size: 1.2 },
        fineDroplets: { colors: ['#0e0d17', '#2b2940'], size: 0.85 },
        glints: { colors: ['#ffffff', '#c7dcff', '#eef5ff'], size: 1.4 },
      },
    },
    cellarSunbeam: {
      about: 'A warm golden sunbeam slanting steeply into a dark cellar, illuminating sparse floating dust motes.',
      colors: ['#ffe08a', '#9e621c', '#fff6d4'],
      glow: 1.25,
      params: {
        count: 1.25,
        dropletSize: 0.68,
        area: 6.2,
        drift: 0.38,
        buoyancy: -0.15,
        beamAngle: 38,
        beamWidth: 0.36,
        beamStrength: 1.55,
      },
      parts: {
        beads: { off: true },
        droplets: { off: true },
        fineDroplets: { colors: ['#ffe6a8', '#b8823c'], size: 0.72 },
        glints: { colors: ['#fff5cc', '#ffd269', '#ffffff'], size: 0.55 },
      },
    },
    bathDropletShadow: {
      about: 'Soft blue-grey droplet shadows drift slowly downward over a bath surface supplied by the scene.',
      speed: 0.32,
      params: { count: 0.4, dropletSize: 1.24, drift: 0.28, buoyancy: -0.55, beamAngle: 0, beamStrength: 0 },
      parts: {
        lightField: { off: true },
        beads: { colors: ['#577981', '#577981', '#486d74'] },
        droplets: { off: true },
        fineDroplets: { colors: ['#577981', '#486d74', '#63868b'] },
        glints: { off: true },
      },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
