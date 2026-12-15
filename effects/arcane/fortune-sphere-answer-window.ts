import { bump, clamp01, defineEffect, ease, fade, keys, lerp, TAU } from '../../core/index.ts';
import type { Fx, Role } from '../../core/index.ts';
import { disc, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { fortuneGlassOrb, murkwellInkBloom, triangleAnswerPane } from '../../shapes/arcane-fortune-sphere-answer-window.ts';

type Params =
  | 'inkDensity'
  | 'bloomSpread'
  | 'glassTint'
  | 'sphereRadius'
  | 'swirlRate'
  | 'windowSize'
  | 'bubbles';

/** 2 s period is an exact whole number of drawings in both 12 fps (24) and 15 fps (30) stepped themes. */
const PERIOD = 2;
const RELEASE = 0.55;
const ATTACK = 0.06;

function compose(fx: Fx<Params>, calm: boolean): void {
  const flat = fx.look.solid > 0;
  const pixel = fx.look.theme.pixel > 0;
  const lightBg = fx.look.backdrop === 'light' ? 1 : 0;
  const k = Math.sqrt(fx.intensity);

  const R = fx.p.sphereRadius * k;
  const density = fx.p.inkDensity;
  const spread = fx.p.bloomSpread;
  const tint = fx.p.glassTint;
  const turns = calm ? 0 : Math.round(fx.p.swirlRate);
  const winScale = fx.p.windowSize;

  // Clean shrink-out curves finishing by 0.48 of RELEASE (0.55 s) so flat & pixel themes end spotless.
  const closeSize = (e: number): number => {
    if (e < 0.14) return 1 + 0.04 * ease.out(e / 0.14);
    return 1.04 * Math.max(0, 1 - ease.in(clamp01((e - 0.14) / 0.36)));
  };
  const closeAlpha = keys([0, 1], [0.46, 0]);
  const flatCutAlpha = keys([0, 1], [0.48, 1], [0.50, 0]);
  const closeBand = flat ? { size: closeSize } : { size: closeSize, alpha: closeAlpha };

  const hot: Role = lightBg > 0.5 ? 'accent' : 'core';

  // Generous quad radius so glass halo never clips borders while keeping bounds compact.
  const orbQuad = R * 1.38;
  const innerR = 0.72;

  // 1. Opening dye droplet falling from the top of the sphere into the liquid heart on start (loop: false).
  fx.shape(disc, {
    name: 'inkCloud',
    loop: false,
    at: 0,
    dur: 0.42,
    pos: (u) => [0, lerp(R * 0.72, 0.04 * R, ease.in(u))],
    size: (u) => R * lerp(0.16, 0.24, ease.out(u)),
    color: 'secondary',
    color2: 'primary',
    alpha: flat ? keys([0, 1], [0.75, 1], [0.95, 0]) : keys([0, 0.9], [0.65, 0.95], [1, 0]),
    glow: flat ? 0 : 0.45,
    p: { radius: 0.65, hole: 0, bloom: 0.6 },
  });

  // 2. Sealed crystal glass sphere shell & liquid bath behind the ink cloud.
  fx.shape(fortuneGlassOrb, {
    name: 'glassOrb',
    size: orbQuad,
    color: 'primary',
    color2: 'secondary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.55,
    close: closeBand,
    p: {
      radius: innerR,
      tint,
      glowAmt: tint,
      phase: (u) => (calm ? 0.15 : u),
      lightBg,
    },
  });

  // 3. Slow dark murkwell ink cloud blooming outward toward the glass rim.
  fx.shape(murkwellInkBloom, {
    name: 'inkCloud',
    size: orbQuad,
    color: 'secondary',
    color2: 'primary',
    color3: 'accent',
    alpha: 1,
    glow: flat ? 0 : 0.35,
    close: closeBand,
    p: {
      radius: innerR * 0.94,
      density,
      spread,
      phase: (u) => (calm ? 0.25 : u),
      turns,
      lightBg,
    },
  });

  // 4. Curling internal dye tendril ribbon spiralling outward inside the sphere as the bloom spreads.
  const swirlR = R * Math.min(0.84, 0.44 + 0.24 * spread);
  fx.ribbon({
    name: 'inkSwirl',
    segments: 24,
    path: (s, u) => {
      const bloomCycle = 0.5 - 0.5 * Math.cos(u * TAU);
      const a0 = (calm ? 0.4 : u * Math.max(1, turns) * TAU) + s * 3.6;
      const rad = swirlR * (0.34 + 0.58 * s) * (0.78 + 0.22 * bloomCycle);
      return [Math.cos(a0) * rad, Math.sin(a0) * rad];
    },
    head: 1,
    tail: 0,
    width: Math.max(0.05 * k, R * 0.08 * (0.7 + 0.3 * density)),
    taper: (s) => Math.sin(s * Math.PI),
    color: ['secondary', 'primary', 'accent'],
    alpha: flat ? 1 : 0.82,
    glow: flat ? 0 : 0.62,
    close: { size: closeSize, alpha: flat ? flatCutAlpha : closeAlpha },
  });

  // 5. Iconic triangular fortune-die answer window surfacing through the dark ink at the heart.
  if (winScale > 0) {
    fx.shape(triangleAnswerPane, {
      name: 'answerWindow',
      size: R * 0.85,
      color: 'accent',
      color2: 'secondary',
      color3: hot,
      alpha: 1,
      glow: flat ? 0 : 0.78,
      close: closeBand,
      p: {
        size: Math.min(0.62, 0.36 * winScale),
        phase: (u) => (calm ? 0.1 : u),
        bob: calm ? 0 : 1,
        lightBg,
      },
    });
  }

  // 6. Tiny rising air bubbles & shimmering sediment specks inside the glass sphere (real negative gravity).
  // Max life 1.0 divides PERIOD (2.0) cleanly so the continuous stream loops seamlessly.
  const bubbleRate = fx.p.bubbles * fx.intensity * (calm ? 0.45 : 1);
  if (bubbleRate > 0) {
    const bubbleSize = pixel ? [0.062 * k, 0.095 * k] as const : [0.048 * k, 0.09 * k] as const;

    fx.sprites({
      name: 'bubbles',
      sprite: 'mote',
      rate: bubbleRate,
      life: [0.5, 1],
      from: { shape: 'disc', r: R * 0.48, at: [0, -R * 0.28] },
      dir: Math.PI / 2,
      spread: calm ? 0.35 : 0.7,
      speed: calm ? [0.18 * k, 0.42 * k] : [0.25 * k, 0.58 * k],
      gravity: -1.35,
      drag: 1.6,
      wobble: calm ? undefined : { amp: 0.12, freq: 2.4 },
      size: bubbleSize,
      sizeOver: flat ? keys([0, 0.4], [0.2, 1], [0.72, 0.55], [0.721, 0]) : bump(0.32),
      color: [hot, 'accent', 'primary'],
      alphaOver: flat ? fade(0, 0) : fade(0.15, 0.38),
      glow: flat ? 0.1 : 0.9,
      close: { size: keys([0, 1], [0.30, 0]) },
    });

    // Brief bubble scatter when stopped.
    fx.sprites({
      name: 'bubbles',
      when: 'stop',
      at: 0,
      count: Math.max(4, Math.round(fx.p.bubbles * 0.4 * fx.intensity)),
      sprite: 'mote',
      life: [0.16, 0.28],
      from: { shape: 'ring', r: R * 0.45 },
      speed: [0.45 * k, 1.1 * k],
      gravity: -1.6,
      drag: 2.2,
      size: bubbleSize,
      sizeOver: flat ? keys([0, 0.5], [0.25, 1], [0.72, 0.5], [0.721, 0]) : bump(0.25),
      color: [hot, 'accent', 'secondary'],
      alphaOver: flat ? fade(0, 0) : fade(0.08, 0.4),
      glow: flat ? 0.1 : 0.9,
    });
  }

  // Closing rim contraction ring on stop().
  if (flat) {
    fx.shape(solidRing, {
      name: 'glassOrb',
      when: 'stop',
      at: 0,
      dur: 0.26,
      size: orbQuad,
      color: 'primary',
      color2: 'accent',
      glow: 0,
      p: { radius: (u) => lerp(innerR, 0.16, ease.in(u)), width: (u) => lerp(0.12, 0, u) },
    });
  } else {
    fx.shape(ring, {
      name: 'glassOrb',
      when: 'stop',
      at: 0,
      dur: 0.28,
      size: orbQuad,
      color: 'primary',
      color2: 'accent',
      alpha: keys([0, 0.88], [0.5, 0.72], [1, 0]),
      glow: 0.85,
      p: { radius: (u) => lerp(innerR, 0.14, ease.inCubic(u)), width: (u) => lerp(0.09, 0.02, u), bloom: 0.7 },
    });
  }

  // Host light pulsing softly with the glass orb.
  fx.light({
    name: 'glassOrb',
    color: 'primary',
    intensity: (u) => (0.65 + 0.45 * tint) * (0.88 + 0.12 * Math.sin(u * TAU)),
    radius: R * 2.1,
    close: { alpha: closeAlpha },
  });

  // Quiet mystical hum while active and soft glass chime pop on stop.
  fx.sound('portal', { loop: true, volume: 0.22, pitch: 0.82 });
  fx.sound('pop', { when: 'stop', at: 0, volume: 0.4, pitch: 1.15 });
}

export default defineEffect({
  id: 'arcane.fortune-sphere-answer-window',
  title: 'Fortune sphere answer window',
  category: 'arcane',
  use: 'A dark drop of dye blooms into a swirling ink cloud inside a sealed glass fortune sphere around a surfacing triangular answer window. Play for divination reveals, scrying orbs, mystery prompts or arcane fortune tolls.',
  find: {
    en: ['fortune sphere', 'magic 8 ball', 'ink bloom', 'answer window', 'scrying orb', 'crystal ball', 'divination', 'liquid sphere'],
    zh: ['占卜球', '命运水晶球', '墨云晕染', '答案视窗', '神秘液球', '预言球'],
  },
  events: ['charge.gather', 'portal.open'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 2.0,
  extentMax: 3.1,
  elemental: true,
  source: 'fortune-sphere-answer-window/murkwell-ink-bloom',
  params: {
    inkDensity: { default: 1, min: 0.25, max: 2, about: 'Richness and opacity of the dark dye cloud blooming inside the liquid.' },
    bloomSpread: { default: 1, min: 0.35, max: 1.8, about: 'How far the billowing dye cloud expands from the heart toward the glass rim.' },
    glassTint: { default: 1, min: 0.25, max: 2, about: 'Strength of the tinted glass shell, specular highlight and rim glow.' },
    sphereRadius: { default: 1.35, min: 0.85, max: 2, about: 'Radius of the glass fortune sphere in units.' },
    swirlRate: { default: 1, min: 0, max: 3, about: 'Turns the curling ink tendrils make each 2 s cycle; 0 holds the cloud still. Rounded to a whole number.' },
    windowSize: { default: 1, min: 0, max: 1.6, about: 'Size of the surfacing triangular answer window at the heart of the sphere; 0 for none.' },
    bubbles: { default: 14, min: 0, max: 32, about: 'Tiny rising air bubbles and shimmering sediment specks inside the sphere per second; 0 for none.' },
  },
  variants: {
    deepMurkwell: {
      about: 'A rich midnight-indigo ink cloud filling a wide sapphire sphere around a luminous ice-blue triangle window.',
      colors: ['#2b6cff', '#141e61', '#7df9ff'],
      params: { inkDensity: 1.75, bloomSpread: 1.5, glassTint: 1.35, bubbles: 20 },
    },
    emeraldOracle: {
      about: 'A jade-green divination orb with brisk swirling tendrils, a large golden answer window and lively bubbles.',
      colors: ['#10b981', '#064e3b', '#fde047'],
      params: { swirlRate: 2, windowSize: 1.45, bloomSpread: 1.35, bubbles: 26 },
    },
    clearDrop: {
      about: 'A delicate magenta dye plume hovering inside a bright tinted crystal sphere with no answer window.',
      colors: ['#f472b6', '#831843', '#fef08a'],
      params: { inkDensity: 0.55, bloomSpread: 0.5, glassTint: 1.75, windowSize: 0 },
      parts: { answerWindow: { off: true } },
    },
    pocketCharm: {
      about: 'A compact quiet fortune orb with a still ink cloud and no rising bubbles.',
      scale: 0.78,
      params: { sphereRadius: 1, swirlRate: 0, bubbles: 0, bloomSpread: 0.85 },
      parts: { bubbles: { off: true } },
    },
  },
  build(fx) {
    compose(fx, false);
  },
  reduced(fx) {
    compose(fx, true);
  },
});
