import { clamp01, defineEffect, ease, fade, keys, TAU } from '../../core/index.ts';
import type { Fx, Role, Vec2 } from '../../core/index.ts';
import { risingLightVeil, risingSmokeBird } from '../../shapes/smoke-bird-rise.ts';

type ParamKey =
  | 'rise'
  | 'wingspan'
  | 'birdSize'
  | 'wingbeats'
  | 'billow'
  | 'smokePuffs'
  | 'curls'
  | 'veilGlow'
  | 'motes';

const DURATION = 2.4;
const UP = Math.PI / 2;

/** Shared builder for normal and reduced-motion plays. */
function make(fx: Fx<ParamKey>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const H = fx.p.rise;
  const span = fx.p.wingspan;
  const bSize = fx.p.birdSize * (0.9 + 0.1 * k);
  const beats = fx.p.wingbeats * (calm ? 0.28 : 1);
  const billowAmt = fx.p.billow;
  const puffTotal = Math.round(fx.p.smokePuffs * fx.intensity);
  const curlAmt = fx.p.curls;
  const veilAmt = fx.p.veilGlow;
  const moteTotal = Math.round(fx.p.motes * fx.intensity);

  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const isPixel = fx.look.theme.pixel > 0;
  const airy = flat ? 1 / Math.sqrt(fx.look.chunk) : 1;

  // Respect inverted gravity when a game flips gravity downward, and gentle wind drift on non-particle layers.
  const up = fx.look.gravity < 0 ? -1 : 1;
  const windLean = clamp01(Math.abs(fx.look.wind) / 40) * Math.sign(fx.look.wind) * 0.72;
  const swaySign = fx.rand.sign();
  const swayAmp = (calm ? 0.08 : 0.22) * (0.85 + 0.3 * fx.rand.next());
  const swayPhase = fx.rand.angle();
  const flapPhase = fx.rand.next() * 0.9;

  // Check per-part recolouring so default looks like authentic rising grey smoke while any recolour paints vividly.
  const birdRecol = fx.recoloured('birdSmoke');
  const veilRecol = fx.recoloured('riseVeil');
  const plumeRecol = fx.recoloured('smokePlume');
  const wispRecol = fx.recoloured('wingWisps');
  const moteRecol = fx.recoloured('ashMotes');

  // Shared ascending trajectory for the smoke bird and its trailing wingtip vapour ribbons.
  const birdAt = 0.06;
  const birdDur = 2.04;
  const birdPos = (u: number): Vec2 => {
    const climb = ease.out(clamp01(u));
    const y = up * (0.36 + H * 0.92 * climb);
    const x = swaySign * swayAmp * Math.sin(u * Math.PI * 1.45 + swayPhase) * Math.sin(u * Math.PI) + windLean * climb * H * 0.24;
    return [x, y];
  };

  // ---- 1. riseVeil: faint rising vertical column of pale silver-grey light & mist behind the ascending smoke bird.
  const veilOpen = keys([0, 0], [0.16, 1], [0.68, 1], [0.92, 0], [1, 0]);
  fx.shape(risingLightVeil, {
    name: 'riseVeil',
    at: 0.02,
    dur: 1.98,
    pos: (u) => [windLean * 0.25 * u * H, up * (0.36 + H * (0.28 + 0.28 * ease.out(u)))],
    size: [0.64 + 0.46 * veilAmt, 0.44 * H + 0.44 * veilAmt],
    color: veilRecol ? 'secondary' : 'dark',
    color2: veilRecol ? 'primary' : 'secondary',
    color3: veilRecol ? 'accent' : 'core',
    alpha: flat ? 1 : keys([0, 0], [0.16, 0.92], [0.74, 0.84], [1, 0]),
    glow: soft ? 0.56 : 0,
    p: {
      open: veilOpen,
      strength: veilAmt,
      phase: (u) => (calm ? 0.35 : u * 2.4),
      desat: veilRecol ? 0 : (flat ? 0.74 : 0.66),
    },
  });

  // Subtle ambient lift light carried upward inside the rising column.
  fx.light({
    name: 'riseVeil',
    at: 0.04,
    dur: 2.05,
    pos: [windLean * 0.14 * H, up * (0.45 + 0.48 * H)],
    color: 'accent',
    intensity: (u) => (0.38 + 0.36 * veilAmt) * k * Math.sin(clamp01(u) * Math.PI),
    radius: Math.max(1.8, 1.3 + 0.55 * H),
  });

  // ---- 2. smokePlume: billowing grey smoke puffs rising from the base stem and breaking off as the bird dissipates.
  const basePuffs = Math.max(3, Math.round(puffTotal * 0.58));
  const breakupPuffs = Math.max(2, puffTotal - basePuffs);
  const pScale = (soft ? 1.54 : 0.92 * airy) * (0.78 + 0.22 * bSize);
  // In default look keep smoke puffs cool grey (dark/core in soft themes, charcoal dark in flat themes so toon never turns yellow).
  const puffCol: readonly Role[] = plumeRecol ? ['primary', 'secondary', 'accent'] : soft ? ['dark', 'core', 'dark'] : ['dark', 'dark'];
  const puffColAlt: readonly Role[] = plumeRecol ? ['secondary', 'accent', 'primary'] : soft ? ['core', 'dark', 'dark'] : ['dark', 'dark'];

  // Lower rising stem puffs lifting buoyantly from origin (real negative gravity so Styling.gravity reaches them).
  fx.sprites({
    name: 'smokePlume',
    sprite: 'puff',
    at: 0,
    emit: 1.05,
    count: basePuffs,
    life: [0.62, 0.98],
    from: { shape: 'box', w: 0.60 * span, h: 0.20, at: [0, up * 0.14] },
    dir: up * UP,
    spread: 0.46,
    speed: [0.46 * H, 0.80 * H],
    gravity: -0.95 * H,
    drag: 1.45,
    wobble: calm ? undefined : { amp: 0.18 * billowAmt, freq: 1.5 },
    size: [0.20 * pScale, 0.34 * pScale],
    sizeOver: keys([0, 0.35], [0.24, 0.94], [0.76, 1.16], [1, 0]),
    rot: [0, TAU],
    spin: calm ? 0 : [-0.9, 0.9],
    alpha: flat ? 0.92 : clamp01(0.50 + 0.16 * billowAmt),
    alphaOver: flat ? fade(0.08, 0.14) : fade(0.12, 0.38),
    color: puffCol,
    glow: soft ? 0.08 : 0,
  });

  // Upper breakup puffs peeling off the ascending wings as the smoke bird rises and disperses cleanly before 2.25 s.
  const breakupAt = birdPos(0.62);
  fx.sprites({
    name: 'smokePlume',
    sprite: 'puff',
    at: 0.96,
    emit: 0.54,
    count: breakupPuffs,
    life: [0.40, 0.66],
    from: { shape: 'box', w: 1.0 * bSize * span, h: 0.44 * bSize, at: breakupAt },
    dir: up * UP,
    spread: 0.95,
    speed: [0.30 * H, 0.56 * H],
    gravity: -0.68 * H,
    drag: 1.85,
    wobble: calm ? undefined : { amp: 0.18 * billowAmt, freq: 1.9 },
    size: [0.18 * pScale, 0.30 * pScale],
    sizeOver: keys([0, 0.32], [0.22, 1.0], [0.74, 1.08], [1, 0]),
    rot: [0, TAU],
    spin: calm ? 0 : [-1.2, 1.2],
    alpha: flat ? 0.90 : clamp01(0.46 + 0.16 * billowAmt),
    alphaOver: flat ? fade(0.08, 0.14) : fade(0.14, 0.40),
    color: puffColAlt,
    glow: soft ? 0.08 : 0,
  });

  // ---- 3. wingWisps: curling vapour ribbons sweeping upward off both wingtips and the rising tail spine.
  if (curlAmt > 0) {
    const wispDur = 1.90;
    const thick = (isPixel ? 0.14 : flat ? 0.115 : 0.135) * (0.55 + 0.45 * curlAmt) * (0.85 + 0.15 * bSize);
    const sides: readonly (readonly [number, number, number])[] = [
      [-1, 0.08, 0.0],
      [1, 0.10, 0.04],
      [0, 0.04, 0.08],
    ];
    for (let i = 0; i < sides.length; i += 1) {
      const cfg = sides[i];
      if (cfg) {
        const side = cfg[0];
        const atOff = cfg[1];
        const phaseOff = cfg[2] * TAU + fx.rand.next() * 1.4;
        const wispCol: readonly Role[] = wispRecol
          ? (i === 0 ? ['primary', 'accent', 'secondary'] : i === 1 ? ['secondary', 'primary', 'accent'] : ['accent', 'secondary', 'primary'])
          : soft
            ? (i === 2 ? ['dark', 'core', 'dark'] : ['core', 'dark', 'core'])
            : ['dark', 'dark'];

        fx.ribbon({
          name: 'wingWisps',
          at: birdAt + atOff,
          dur: wispDur,
          segments: 24,
          path: (s, u) => {
            const anchor = birdPos(s);
            const flare = 0.24 + 0.76 * Math.sin(clamp01(s) * Math.PI * 0.72);
            const wingOffX = side === 0
              ? -0.06 * bSize + 0.06 * Math.sin(s * 6.0 + phaseOff)
              : side * (0.58 * bSize * span * flare);
            const curlWave = (calm ? 0.06 : 0.17 * curlAmt) * Math.sin(s * 8.5 - u * 4.0 + phaseOff) * (0.3 + 0.7 * s);
            const tailLag = side === 0 ? -0.40 * bSize * up : -0.04 * bSize * up;
            return [anchor[0] + wingOffX + curlWave, anchor[1] + tailLag];
          },
          head: (u) => ease.out(clamp01(u / 0.74)),
          tail: (u) => ease.inOut(clamp01((u - 0.20) / 0.76)),
          width: (u) => {
            if (flat && (u < 0.04 || u > 0.92)) return 0;
            const env = Math.sin(clamp01(u) * Math.PI);
            return thick * (side === 0 ? 1.15 : 0.92) * Math.pow(env, 0.85);
          },
          taper: (q) => Math.pow(Math.sin(clamp01(q) * Math.PI), 0.72),
          color: wispCol,
          alpha: flat ? 1 : keys([0, 0], [0.16, 0.72], [0.76, 0.64], [1, 0]),
          glow: soft ? 0.22 : 0,
        });
      }
    }
  }

  // ---- 4. birdSmoke: the iconic rising grey smoke bird silhouette coalescing, beating its wings, and dissolving upward.
  const birdForm = keys([0, 0], [0.18, 1], [0.72, 1], [0.96, 0], [1, 0]);
  const quadSize = bSize * 1.48 * (flat ? Math.min(1.06, Math.sqrt(fx.look.chunk)) : 1);
  fx.shape(risingSmokeBird, {
    name: 'birdSmoke',
    at: birdAt,
    dur: birdDur,
    pos: birdPos,
    size: quadSize,
    rot: (u) => (calm ? 0 : swaySign * 0.06 * Math.cos(u * Math.PI * 1.45 + swayPhase)) - windLean * 0.16,
    color: birdRecol ? 'primary' : 'dark',
    color2: 'secondary',
    color3: birdRecol ? 'accent' : 'core',
    alpha: flat ? 1 : keys([0, 0], [0.14, 0.96], [0.78, 0.94], [0.98, 0], [1, 0]),
    glow: soft ? 0.12 : 0,
    p: {
      form: birdForm,
      flap: (u) => Math.sin(u * beats * TAU + flapPhase),
      spread: span,
      billow: billowAmt,
      phase: (u) => (calm ? 0.4 : u * 2.6),
      desat: birdRecol ? 0 : (flat ? 0.74 : 0.62),
    },
  });

  // ---- 5. ashMotes: delicate pale ash specks & tiny light motes carried upward through the rising plume.
  if (moteTotal > 0) {
    const moteCol: readonly Role[] = moteRecol ? ['accent', 'primary', 'secondary'] : ['core', 'accent', 'secondary'];
    fx.sprites({
      name: 'ashMotes',
      sprite: 'mote',
      at: 0.06,
      emit: 1.05,
      count: moteTotal,
      life: [0.50, 0.88],
      from: { shape: 'box', w: 0.85 * bSize * span, h: 0.45 * H, at: [0, up * (0.45 + 0.28 * H)] },
      dir: up * UP,
      spread: 0.55,
      speed: [0.34 * H, 0.62 * H],
      gravity: -0.76 * H,
      drag: 1.75,
      wobble: calm ? undefined : { amp: 0.15, freq: 2.2 },
      size: flat ? [0.044, 0.068] : [0.062, 0.105],
      sizeOver: keys([0, 0.3], [0.2, 1], [0.78, 0.85], [1, 0]),
      alpha: flat ? 1 : 0.78,
      alphaOver: flat ? fade(0.08, 0.14) : fade(0.16, 0.38),
      color: moteCol,
      glow: soft ? 0.72 : 0,
    });
  }

  // ---- Sounds: soft ascending air rush as the smoke bird forms and lifts, followed by a gentle dispersing whisper.
  fx.sound('whoosh', { at: 0.08, volume: 0.52, pitch: 0.78 });
  fx.sound('sweep', { at: 0.62, volume: 0.38, pitch: 1.08 });
}

export default defineEffect({
  id: 'smoke.bird-rise',
  title: 'Bird smoke rise',
  category: 'smoke',
  use: 'A plume of rising grey smoke coalesces into an ascending bird with outspread wings before breaking apart into wisps; play it at the base of a fire, altar, spirit departure or omen.',
  find: {
    en: [
      'bird shaped rising grey smoke',
      'bird smoke rise',
      'rising smoke bird',
      'grey smoke bird',
      'smoke bird silhouette',
      'phoenix smoke plume',
      'ascending vapour bird',
      'spirit bird smoke',
      'faint grey light rising',
    ],
    zh: [
      '鸟形升腾灰烟',
      '飞鸟形青烟上升',
      '烟雾飞鸟升空',
      '灰烟化鸟',
      '微弱灰光上升',
    ],
  },
  events: ['spawn', 'spell.cast', 'teleport.out'],
  timing: 'once',
  duration: DURATION,
  extent: 3.5,
  center: [0, 2.3],
  extentMax: 5.5,
  elemental: true,
  kind: 'vapour',
  objects: [],
  params: {
    rise: { default: 2.9, min: 1.6, max: 4.2, about: 'Vertical climb height of the rising smoke bird and plume in units.' },
    wingspan: { default: 1.08, min: 0.65, max: 1.42, about: 'Width of the outspread smoky bird wings relative to the body.' },
    birdSize: { default: 1.48, min: 0.9, max: 1.9, about: 'Half-size of the rising smoke bird silhouette in units.' },
    wingbeats: { default: 2.0, min: 0.5, max: 4.0, about: 'Number of gentle wingbeats the smoky bird completes while climbing.' },
    billow: { default: 0.72, min: 0.2, max: 1.25, about: 'Amount of swirling vapour turbulence puffing out the smoky wings and tail.' },
    smokePuffs: { default: 18, min: 6, max: 34, about: 'Count of buoyant grey smoke puffs rising from the base and upper breakup.' },
    curls: { default: 1.0, min: 0, max: 1.8, about: 'Width and curl of the vapour ribbons trailing from the wings; 0 for none.' },
    veilGlow: { default: 0.55, min: 0.25, max: 1.6, about: 'Strength of the faint rising vertical light and mist column behind the plume.' },
    motes: { default: 14, min: 0, max: 32, about: 'Count of buoyant ash and light motes lifting through the smoke; 0 for none.' },
  },
  variants: {
    faintGreyLight: {
      about: 'A faint column of pale silver-grey light and ghostly wisps rising softly upward without the bird silhouette.',
      colors: ['#c4ccd6', '#6c7582', '#eef2f7'],
      speed: 0.82,
      params: { rise: 3.2, veilGlow: 1.55, curls: 1.25, smokePuffs: 8, motes: 26, billow: 0.85 },
      parts: {
        birdSmoke: { off: true },
        smokePlume: { opacity: 0.48 },
      },
    },
    ashPhoenix: {
      about: 'A blazing cinder-lit bird of orange-gold smoke climbing swiftly with wide wings and dense rising sparks.',
      colors: ['#ff7a29', '#7a2314', '#ffe07a'],
      speed: 1.18,
      params: { rise: 3.5, wingspan: 1.32, birdSize: 1.72, wingbeats: 3.0, billow: 1.05, smokePuffs: 26, curls: 1.45, veilGlow: 1.15, motes: 30 },
    },
    ghostWisp: {
      about: 'A slow, ethereal pale cyan mist bird drifting gently upward with long curling vapour ribbons.',
      colors: ['#8fdfff', '#35607a', '#e6f8ff'],
      speed: 0.7,
      params: { rise: 3.3, wingspan: 1.18, birdSize: 1.35, wingbeats: 1.0, billow: 0.95, smokePuffs: 10, curls: 1.6, veilGlow: 1.1, motes: 18 },
    },
    incenseSwallow: {
      about: 'A compact, crisp swirl of dark slate incense smoke forming a darting small bird with no loose motes.',
      colors: ['#6b7788', '#2a303b', '#c6d1e0'],
      params: { rise: 2.1, wingspan: 0.82, birdSize: 1.05, wingbeats: 3.4, billow: 0.28, smokePuffs: 10, curls: 0.85, veilGlow: 0.32, motes: 0 },
      parts: { ashMotes: { off: true } },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
