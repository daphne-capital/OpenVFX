import { clamp01, defineEffect, ease, fade, fall, keys, ramp, TAU } from '../../core/index.ts';
import type { Fx, Particle, Vec2 } from '../../core/index.ts';
import { driftRigPlateau, skyTimelapseCanopy } from '../../shapes/weather-sky-colour-timelapse-shift.ts';

type Params =
  | 'plumeDensity'
  | 'tintStrength'
  | 'driftSpeed'
  | 'rigCount'
  | 'plumeHeight'
  | 'ridgeWidth'
  | 'shiftCycles'
  | 'moteRate';

// Sustained period: 3 s divides cleanly into 15 fps (45 steps) and 12 fps (36 steps) and allows 1.5 s particle lives.
const PERIOD = 3;
// Flat-theme opening span (> attack 0.3 s) so opaque layers start at full strength right as the grow-in finishes.
const OPEN = 0.34;
// Plateau quad vertical centre and half-height (matches driftRigPlateau shader coordinates).
const RIDGE_Y = -1.08;
const RIDGE_HY = 0.96;
const RIG_SPREAD = 0.62;

/** Exact match for plateauCrestY() inside shapes/weather-sky-colour-timelapse-shift.ts. */
function plateauCrestY(u: number): number {
  return -0.28 + 0.11 * Math.cos(u * 2.1 - 0.25) + 0.04 * Math.sin(u * 5.2) - 0.22 * u * u;
}

interface RigAnchor {
  x: number;
  y: number;
  phase: number;
}

/** World-space nozzle crown positions for every rig on the plateau ridge. */
function rigAnchors(rigCount: number, ridgeWidth: number): RigAnchor[] {
  const n = Math.max(2, Math.min(5, Math.round(rigCount)));
  const hx = ridgeWidth * 0.56;
  const out: RigAnchor[] = [];
  for (let i = 0; i < n; i += 1) {
    const slot = n <= 1 ? 0.5 : i / (n - 1);
    const u = (slot - 0.5) * 2 * RIG_SPREAD;
    const baseU = plateauCrestY(u) - 0.05;
    const rigH = 0.94 + 0.11 * Math.cos(i * 2.2 + 0.4);
    const topU = baseU + rigH;
    out.push({
      x: u * hx,
      y: RIDGE_Y + topU * RIDGE_HY,
      phase: i * 1.15,
    });
  }
  return out;
}

/** Shared builder for normal and reduced-motion versions so both stay aligned. */
function make(fx: Fx<Params>, calm: boolean): void {
  const density = fx.p.plumeDensity;
  const tint = fx.p.tintStrength;
  const drift = fx.p.driftSpeed;
  const nRigs = Math.max(2, Math.min(5, Math.round(fx.p.rigCount)));
  const height = fx.p.plumeHeight;
  const ridgeW = fx.p.ridgeWidth;
  const cycles = Math.max(1, Math.min(3, Math.round(fx.p.shiftCycles)));
  const moteRate = fx.p.moteRate;
  const k = Math.sqrt(fx.intensity);

  const flat = fx.look.solid > 0;
  const coarse = fx.look.theme.pixel > 0;
  const soft = fx.look.edge > 0.2;
  const phase = fx.rand.next();

  const anchors = rigAnchors(nRigs, ridgeW);
  const ridgeHx = ridgeW * 0.56;
  // Horizontal drift reach of the plumes across the plateau (keeps max-param framing comfortably inside extentMax).
  const driftReach = 0.62 * drift;

  // Sky canopy framing: arches gracefully above the plateau ridge and encompasses the climbing plumes.
  const skyBottom = -1.42;
  const skyTop = -0.18 + height * 1.18;
  const skyCenterY = (skyBottom + skyTop) * 0.5;
  const skyHalfH = (skyTop - skyBottom) * 0.5 + 0.22;
  const skyHalfW = ridgeW * 0.60 + driftReach * 0.44 + 0.36;
  const skyCenterX = driftReach * 0.20;
  const driftCycles = Math.max(1, Math.min(4, Math.round(drift * 1.15)));

  // Sequenced closing envelopes: plumes dissipate first inside the dome, then the sky wash recedes,
  // then the rigs & plateau tuck down cleanly, all reaching exact 0 by e = 0.58 (6.38 s) so no tail ghosts ever appear.
  const closeRibbon = {
    size: keys([0, 1], [0.36, 0]),
    alpha: keys([0, 1], [0.35, 1], [0.38, 0]),
  };
  const closePuffs = {
    size: keys([0, 1], [0.32, 0]),
  };
  const closeMotes = {
    size: keys([0, 1], [0.30, 0]),
  };
  const closeSky = {
    size: keys([0, 1], [0.22, 0.96], [0.52, 0]),
    alpha: keys([0, 1], [0.22, 0.88], [0.50, 0]),
    p: { open: keys([0, 1], [0.16, 0.94], [0.50, 0]) },
  };
  const closeRigs = {
    size: keys([0, 1], [0.42, 1], [0.58, 0]),
    p: { open: keys([0, 1], [0.16, 0.95], [0.54, 0]) },
  };

  // ---- 1. Sky timelapse canopy (skyWash): shifts from dusty secondary haze toward watery primary sky & accent crests.
  const skyParams = {
    tint,
    cycles,
    drift: driftCycles,
    density,
    open: 1,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
    phase,
  };
  if (flat) {
    fx.shape(skyTimelapseCanopy, {
      name: 'skyWash',
      loop: false,
      dur: OPEN,
      pos: [skyCenterX, skyCenterY],
      size: [skyHalfW, skyHalfH],
      color: 'primary',
      color2: 'secondary',
      color3: 'accent',
      glow: 0,
      p: { ...skyParams, open: ramp(0.06, 1, ease.outCubic) },
      close: closeSky,
    });
  }
  fx.shape(skyTimelapseCanopy, {
    name: 'skyWash',
    at: flat ? OPEN : 0,
    pos: [skyCenterX, skyCenterY],
    size: [skyHalfW, skyHalfH],
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    glow: soft ? 0.42 : 0,
    p: skyParams,
    close: closeSky,
  });

  // Soft sky-tint illumination shared under the skyWash part.
  fx.light({
    name: 'skyWash',
    pos: [skyCenterX, skyCenterY + 0.3],
    color: 'primary',
    intensity: (u) => (0.55 + 0.35 * tint) * (0.85 + 0.15 * Math.sin(u * cycles * TAU)),
    radius: Math.max(skyHalfW, skyHalfH) * 1.15,
    close: { alpha: keys([0, 1], [0.48, 0]) },
  });

  // ---- 2. Plume stream ribbons (plumeStreams): flaring, curving gas plumes anchored cleanly to each rig nozzle.
  // Staying on a ribbon guarantees the exhaust roots stay locked to the rig crowns even under strong game wind.
  const ribbonBaseW = (flat ? 0.28 : 0.46) * (0.55 + 0.45 * density) * (coarse ? 1.12 : 1);
  for (let i = 0; i < anchors.length; i += 1) {
    const a = anchors[i]!;
    const swayCycles = Math.max(1, Math.min(3, cycles));
    const rigLean = 0.86 + 0.20 * Math.sin(a.phase + 0.5);
    // Keep ribbon peaks tucked harmoniously inside the arched sky canopy.
    const archScale = 0.86 + 0.08 * Math.cos(a.phase);
    const plumePath = (s: number, u: number): Vec2 => {
      const rise = s * height * archScale;
      const bend = driftReach * rigLean * Math.pow(s, 1.5);
      const waveAmp = calm ? 0.04 : (0.11 + 0.06 * drift) * Math.pow(s, 1.15);
      const sway = Math.sin(TAU * (u * swayCycles - s * 1.2) + a.phase + phase * TAU) * waveAmp;
      return [a.x + bend + sway, a.y + rise];
    };
    const taper = (s: number): number => {
      // Focused vent neck at the nozzle (s = 0), billowing generously mid-climb, then feathering softly into the sky.
      const neck = 0.22 + 0.96 * ease.out(clamp01(s / 0.55));
      const tip = 1 - ease.in(clamp01((s - 0.66) / 0.34));
      return neck * tip;
    };
    const widthCurve = (u: number): number => {
      const pulse = calm ? 1 : 0.88 + 0.12 * Math.sin(TAU * (u * swayCycles) + a.phase);
      return ribbonBaseW * pulse;
    };

    if (flat) {
      fx.ribbon({
        name: 'plumeStreams',
        loop: false,
        dur: OPEN,
        path: plumePath,
        head: ramp(0.08, 1, ease.outCubic),
        tail: 0,
        width: (u) => ribbonBaseW * (0.35 + 0.65 * ease.out(u)),
        taper,
        color: ['core', 'primary', 'accent'],
        alpha: 1,
        glow: 0,
        segments: 20,
        close: closeRibbon,
      });
    }
    fx.ribbon({
      name: 'plumeStreams',
      at: flat ? OPEN : 0,
      path: plumePath,
      head: 1,
      tail: 0,
      width: widthCurve,
      taper,
      color: ['core', 'primary', 'accent'],
      alpha: flat ? 1 : clamp01(0.46 + 0.20 * density),
      glow: soft ? 0.45 : 0,
      segments: 20,
      close: closeRibbon,
    });
  }

  // ---- 3. Sculpted plateau ridge & tall white drift rigs (ridgeRigs): drawn cleanly over the plume roots.
  const rigParams = {
    rigs: nRigs,
    spread: RIG_SPREAD,
    open: 1,
    pulse: cycles,
    solid: flat ? 1 : 0,
    calm: calm ? 1 : 0,
  };
  if (flat) {
    fx.shape(driftRigPlateau, {
      name: 'ridgeRigs',
      loop: false,
      dur: OPEN,
      pos: [0, RIDGE_Y],
      size: [ridgeHx, RIDGE_HY],
      color: 'primary',
      color2: 'secondary',
      color3: 'core',
      glow: 0,
      p: { ...rigParams, open: ramp(0.08, 1, ease.outCubic) },
      close: closeRigs,
    });
  }
  fx.shape(driftRigPlateau, {
    name: 'ridgeRigs',
    at: flat ? OPEN : 0,
    pos: [0, RIDGE_Y],
    size: [ridgeHx, RIDGE_HY],
    color: 'primary',
    color2: 'secondary',
    color3: 'core',
    glow: soft ? 0.48 : 0,
    p: rigParams,
    close: closeRigs,
  });

  // ---- 4. Buoyant billowing gas plumes (gasPlumes):
  // Note: for Vec2 gravity `[gx, gy]`, +gy is upward buoyancy (scaled by Styling.gravity so gravity: 0 stops buoyancy).
  // Soft atmospheric boundary clip in `each` (fades alpha softly, never overwrites p.x/p.y or p.rgb).
  const maxReachX = skyCenterX + skyHalfW - 0.18;
  const minReachX = skyCenterX - skyHalfW + 0.18;
  const maxReachY = skyTop + 0.08;
  const minReachY = skyBottom - 0.12;

  const softClip = (p: Particle): void => {
    const rx = Math.min(maxReachX - p.x, p.x - minReachX);
    const ry = Math.min(maxReachY - p.y, p.y - minReachY);
    const edge = clamp01(Math.min(rx, ry) / 0.55);
    p.alpha *= ease.smooth(edge);
  };

  // Upward buoyant acceleration (+gy) and downwind drift (+gx) scale cleanly with plumeHeight and driftSpeed.
  const riseScale = height / 1.85;
  const puffGravityY = 2.10 * riseScale;
  const puffGravityX = 0.92 * drift;
  const puffRatePerRig = (calm ? 3.5 : 6.8) * density * k;
  const puffBaseSize = (coarse ? 0.17 : 0.24) * (0.72 + 0.28 * density);

  for (let i = 0; i < anchors.length; i += 1) {
    const a = anchors[i]!;
    // Startup ignition vent burst when rigs come online.
    fx.sprites({
      name: 'gasPlumes',
      loop: false,
      at: 0.04,
      emit: 0.22,
      sprite: 'puff',
      count: Math.max(2, Math.round((calm ? 2 : 4) * density * k)),
      life: [0.45, 0.75],
      from: { shape: 'disc', r: 0.06, at: [a.x, a.y + 0.05] },
      dir: Math.PI * 0.5 - 0.18 * Math.min(drift, 1.8),
      spread: 0.40,
      speed: [0.55 * riseScale, 1.05 * riseScale],
      drag: 1.5,
      gravity: [puffGravityX * 0.65, puffGravityY * 0.85],
      size: [puffBaseSize * 0.65, puffBaseSize * 1.1],
      sizeOver: ramp(0.45, 1.45, ease.outCubic),
      rot: [0, TAU],
      spin: calm ? 0 : [-1.2, 1.2],
      color: ['core', 'primary', 'secondary'],
      alpha: flat ? 0.94 : 0.68,
      alphaOver: fade(0.15, 0.52),
      glow: soft ? 0.32 : 0,
      each: softClip,
    });

    // Sustained rising gas puffs climbing from each rig crown into the sky canopy (max life 1.5 s divides PERIOD 3 s).
    fx.sprites({
      name: 'gasPlumes',
      sprite: 'puff',
      rate: puffRatePerRig,
      life: [0.75, 1.5],
      from: { shape: 'disc', r: 0.07, at: [a.x, a.y + 0.06] },
      dir: Math.PI * 0.5 - 0.20 * Math.min(drift, 1.8),
      spread: 0.34,
      speed: [0.45 * riseScale, 0.90 * riseScale],
      drag: 1.35,
      gravity: [puffGravityX, puffGravityY],
      size: [puffBaseSize * 0.75, puffBaseSize * 1.28],
      sizeOver: ramp(0.42, 1.85, ease.out),
      rot: [0, TAU],
      spin: calm ? 0 : [-0.9, 0.9],
      color: ['core', 'primary', 'secondary'],
      alpha: flat ? 0.95 : 0.64,
      alphaOver: fade(0.16, 0.46),
      glow: soft ? 0.28 : 0,
      wobble: calm ? undefined : { amp: 0.14, freq: 1.5 },
      close: closePuffs,
      each: softClip,
    });

    // Crisp shutdown vent puff when stopped (finishes within 0.40 s < release 0.65 s).
    fx.sprites({
      name: 'gasPlumes',
      when: 'stop',
      at: 0,
      emit: 0.08,
      sprite: 'puff',
      count: Math.max(1, Math.round(2.5 * density * k)),
      life: [0.18, 0.30],
      from: { shape: 'disc', r: 0.06, at: [a.x, a.y + 0.05] },
      dir: Math.PI * 0.5 - 0.2 * Math.min(drift, 1.8),
      spread: 0.65,
      speed: [0.35, 0.70],
      drag: 2.2,
      gravity: [puffGravityX * 0.4, puffGravityY * 0.45],
      size: [puffBaseSize * 0.55, puffBaseSize * 0.86],
      sizeOver: fall(0.30, ease.out),
      color: ['core', 'secondary'],
      alpha: flat ? 0.9 : 0.58,
      alphaOver: fall(0.30),
      glow: soft ? 0.22 : 0,
      each: softClip,
    });
  }

  // ---- 5. Sunlit seeding sparkles & settling plateau dust (dustMotes):
  // Buoyant upper motes rise into the tinted sky (+gy), while fine plateau dust settles downward (-gy).
  if (moteRate > 0) {
    const riseMotes = (calm ? 0.55 : 1) * moteRate * 0.68 * k;
    const fallDust = (calm ? 0.45 : 1) * moteRate * 0.32 * k;

    fx.sprites({
      name: 'dustMotes',
      sprite: 'mote',
      rate: riseMotes,
      life: [0.75, 1.5],
      from: { shape: 'box', w: ridgeW * 0.78, h: 0.42, at: [driftReach * 0.14, -0.45] },
      dir: Math.PI * 0.5 - 0.24 * Math.min(drift, 1.8),
      spread: 0.48,
      speed: [0.25 * riseScale, 0.65 * riseScale],
      drag: 1.25,
      gravity: [0.58 * drift, 1.45 * riseScale],
      size: coarse ? [0.065, 0.105] : [0.06, 0.115],
      sizeOver: keys([0, 0.4], [0.3, 1], [1, 0.15]),
      color: ['accent', 'core', 'primary'],
      alpha: flat ? 0.95 : 0.84,
      alphaOver: fade(0.2, 0.45),
      glow: soft ? 0.85 : 0,
      wobble: calm ? undefined : { amp: 0.18, freq: 2.0 },
      close: closeMotes,
      each: softClip,
    });

    // Settling lower-atmosphere dust grains clearing out downward (-gy) as the sky shifts clear.
    fx.sprites({
      name: 'dustMotes',
      sprite: 'spark',
      rate: fallDust,
      life: [0.5, 1.0],
      from: { shape: 'box', w: ridgeW * 0.86, h: 0.55, at: [driftReach * 0.18, -0.15 + height * 0.55] },
      dir: -Math.PI * 0.5 + 0.32 * Math.min(drift, 1.8),
      spread: 0.65,
      speed: [0.15, 0.42],
      drag: 1.5,
      gravity: [0.42 * drift, -1.85],
      size: coarse ? [0.055, 0.085] : [0.055, 0.092],
      aspect: coarse ? [1, 1.35] : [1.3, 2.2],
      sizeOver: keys([0, 0.45], [0.25, 1], [1, 0.1]),
      color: ['secondary', 'accent'],
      alpha: flat ? 0.9 : 0.72,
      alphaOver: fade(0.18, 0.45),
      glow: soft ? 0.55 : 0,
      close: closeMotes,
      each: softClip,
    });
  }

  // ---- Audio: quiet atmospheric hum while the seeding rigs breathe, soft vent whoosh on start & stop.
  fx.sound('whoosh', { volume: 0.45, pitch: 0.82 });
  fx.sound('rise', { loop: true, volume: Math.min(0.85, 0.3 + 0.25 * density), pitch: 0.72 + 0.12 * drift });
  fx.sound('whoosh', { when: 'stop', volume: 0.38, pitch: 0.65 });
}

export default defineEffect({
  id: 'weather.sky-colour-timelapse-shift',
  title: 'Sky colour timelapse shift',
  category: 'weather',
  kind: 'wash',
  objects: ['ridgeRigs'],
  source: 'sky-colour-timelapse-shift/vessa-tor-drift-rig-plumes',
  use: 'Play over a terraformed ridge or horizon when atmospheric seeding rigs vent rising gas plumes that thicken and shift the sky colour in a sustained timelapse.',
  find: {
    en: [
      'sky colour timelapse',
      'sky color shift',
      'terraforming rigs',
      'drift rig plumes',
      'atmosphere seeding',
      'sky weather',
      'gas plumes',
      'sci-fi sky',
      'horizon tint',
    ],
    zh: ['天空变色', '延时天空', '大气改造', '羽流塔', '气柱', '科幻天气', '地平线渐变'],
  },
  events: ['weather.fog', 'ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  attack: 0.3,
  release: 0.65,
  extent: 3.5,
  extentMax: 5.0,
  elemental: true,
  params: {
    plumeDensity: {
      default: 1,
      min: 0.25,
      max: 2.0,
      about: 'Density and thickness of the rising gas plumes and billowing clouds breathed out by the drift rigs.',
    },
    tintStrength: {
      default: 1,
      min: 0.25,
      max: 1.8,
      about: 'Strength and vividness of the timelapse sky colour shift spreading above the plateau ridge.',
    },
    driftSpeed: {
      default: 1,
      min: 0.2,
      max: 2.4,
      about: 'Lateral wind drift and timelapse scroll speed bending the rising plumes across the sky.',
    },
    rigCount: {
      default: 3,
      min: 2,
      max: 5,
      about: 'Number of tall atmospheric seeding rigs spaced along the plateau ridge; rounded to a whole number.',
    },
    plumeHeight: {
      default: 1.85,
      min: 1.0,
      max: 2.8,
      about: 'How high the gas plumes and timelapse sky canopy climb above the rig nozzles, in units.',
    },
    ridgeWidth: {
      default: 4.4,
      min: 2.6,
      max: 6.2,
      about: 'Width of the plateau ridge and the horizontal spread of the seeding rig row, in units.',
    },
    shiftCycles: {
      default: 1,
      min: 1,
      max: 3,
      about: 'Timelapse colour-shift waves that sweep across the sky canopy every 3 s period; rounded to a whole number.',
    },
    moteRate: {
      default: 24,
      min: 0,
      max: 54,
      about: 'Sunlit atmospheric seeding sparkles and settling dust motes per second; 0 for none.',
    },
  },
  variants: {
    wateryBlue: {
      about: 'An early terraforming shift: pale watery-blue sky tint rising over steady drift rigs and dusty slate rock.',
      colors: ['#58beff', '#87786e', '#d6f3ff'],
      params: { tintStrength: 1.35, plumeDensity: 1.25, driftSpeed: 0.85 },
    },
    rustDawn: {
      about: 'A dusty rust-ochre pre-dawn horizon warming into amber gold as low dense plumes creep across the plateau.',
      colors: ['#ea8c48', '#7d4636', '#ffe3a8'],
      params: { plumeHeight: 1.35, plumeDensity: 1.55, driftSpeed: 0.55, shiftCycles: 2 },
    },
    galeSeeding: {
      about: 'A high-wind terraforming surge with five rigs venting swept diagonal plumes beneath fast timelapse sky bands.',
      colors: ['#3ad9d9', '#3d587a', '#bdfff6'],
      params: { rigCount: 5, driftSpeed: 2.1, plumeHeight: 2.35, shiftCycles: 3, moteRate: 42 },
      volume: 1.2,
    },
    quietHush: {
      about: 'A calm dusk hush with two distant seeding rigs, sparse low plumes, and no drifting dust motes.',
      colors: ['#8c7eff', '#453d6b', '#e2d9ff'],
      params: { rigCount: 2, plumeDensity: 0.45, tintStrength: 0.72, driftSpeed: 0.35, moteRate: 0 },
      parts: { dustMotes: { off: true } },
      volume: 0.5,
    },
    emeraldRisingBand: {
      about: 'A glowing emerald colour band with rising luminous waves and upward-drifting motes, without rigs or plumes.',
      colors: ['#00e87b', '#0b3d3a', '#b6ffdc'],
      params: {
        tintStrength: 1.65,
        plumeDensity: 1.25,
        driftSpeed: 0.25,
        plumeHeight: 1.2,
        ridgeWidth: 5.0,
        shiftCycles: 3,
        moteRate: 24,
      },
      parts: {
        skyWash: { stretch: [1.08, 0.42], offset: [0, 0.16] },
        dustMotes: { stretch: [1.0, 0.55], offset: [0, 0.22], opacity: 0.75 },
        ridgeRigs: { off: true },
        plumeStreams: { off: true },
        gasPlumes: { off: true },
      },
      glow: 0.9,
      volume: 0.4,
    },
    apricotSkyBand: {
      about: 'A sleek pale horizon sky band pulsing gently with warm apricot light and no rigs or plumes.',
      colors: ['#ffab73', '#d8e6f2', '#fff0dc'],
      params: {
        tintStrength: 1.35,
        plumeDensity: 0.9,
        driftSpeed: 0.22,
        plumeHeight: 1.0,
        ridgeWidth: 5.4,
        shiftCycles: 3,
        moteRate: 0,
      },
      parts: {
        skyWash: { stretch: [1.14, 0.32], offset: [0, 0.24] },
        ridgeRigs: { off: true },
        plumeStreams: { off: true },
        gasPlumes: { off: true },
        dustMotes: { off: true },
      },
      glow: 0.65,
      volume: 0.35,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
