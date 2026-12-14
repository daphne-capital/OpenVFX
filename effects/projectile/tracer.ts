import { clamp01, defineEffect, ease, keys, lerp, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Params = 'speed' | 'length' | 'width' | 'reach' | 'hairline' | 'fade' | 'drift';

const DURATION = 0.25;
const BASE_FLIGHT = 0.1;

/** Smooth bullet-nose taper from `knee` to 1 so ribbons end in a sharp supersonic point rather than a flat step. */
function nose(q: number, knee: number): number {
  return q <= knee ? 1 : Math.sqrt(Math.max(0, 1 - ((q - knee) / (1 - knee)) ** 2));
}

/** Both normal and reduced-motion versions share one builder. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const soft = fx.look.edge > 0.2;
  const pixel = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;

  // With a target the tracer runs from muzzle (0, 0) to fx.target; without one it crosses `reach` units centred on 0.
  const reach = fx.p.reach;
  const startX = fx.target ? 0 : -reach * 0.5;
  const endPt = (): readonly [number, number] => fx.target ?? [reach * 0.5, 0];
  const end0 = endPt();
  const dist = Math.max(0.5, Math.hypot(end0[0] - startX, end0[1]));

  // Flight time in seconds: 0.10 s at speed 1 (0.062 s at 1.6, 0.15 s at 0.65).
  const speed = fx.p.speed * (calm ? 0.68 : 1);
  const flight = Math.min(DURATION * 0.6, BASE_FLIGHT / speed);
  const streakFrac = clamp01(fx.p.length / dist);
  // Streak finishes pulling its tail into the target right after the head arrives so stepped themes catch it mid-flight.
  const streakDur = Math.min(DURATION - 0.035, flight * (1 + streakFrac * 0.65));
  const hairDur = Math.min(DURATION - 0.02, flight + fx.p.fade);

  // Per-shot subtle variation so consecutive shots feel alive without adding bursts at either end.
  const seedPhase = fx.rand.next() * 6.2831853;
  const driftSign = fx.rand.sign();
  const driftAmp = calm ? 0 : fx.p.drift;
  // Tiny per-shot lateral offset in preview mode only (when a target is given, stay pinned to muzzle & target).
  const shotOffset = fx.target ? 0 : (fx.rand.next() - 0.5) * 0.12;

  // Flat themes scale thin streaks by `chunk` so the line stays bold and readable in toon and pixel.
  const wBase = fx.p.width * k * (flat ? chunk : 1);
  const minHair = pixel ? 0.095 : flat ? 0.065 : 0.038;
  const hairW = Math.max(minHair, wBase * fx.p.hairline);

  // Straight ballistic track for the fast bullet streak.
  const linePath = (s: number): readonly [number, number] => {
    const g = endPt();
    return [lerp(startX, g[0], s), lerp(shotOffset, g[1] + shotOffset, s)];
  };

  // Lingering hairline path: starts straight along the bullet track, then develops a subtle seeded vapor curl
  // strictly between muzzle and target (pinned to 0 drift at both ends).
  const vaporPath = (s: number, u: number): readonly [number, number] => {
    const g = endPt();
    const dx = g[0] - startX;
    const dy = g[1];
    const len = Math.max(1e-4, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const env = Math.sin(Math.PI * s);
    const wave = Math.sin(s * 9.5 + seedPhase) * 0.6 + 0.4 * driftSign;
    const off = driftAmp * env * wave * ease.in(u);
    return [lerp(startX, g[0], s) + nx * off, lerp(shotOffset, g[1] + shotOffset, s) + ny * off];
  };

  // ---- 1. Fainter lingering hairline: trails right behind the bullet, stays for `fade` s, and wipes from the start end.
  const arrivalU = clamp01(flight / hairDur);
  const hairHead = (u: number): number => clamp01(u / Math.max(0.05, arrivalU));
  const hairTail = (u: number): number => {
    const startWipe = arrivalU * 0.52;
    if (u <= startWipe) return 0;
    return ease.inOut(clamp01((u - startWipe) / Math.max(0.05, 0.92 - startWipe)));
  };
  const hairWidth = (u: number): number => hairW * keys([0, 0.92], [arrivalU, 1], [0.76, 0.65], [0.92, 0])(u);
  fx.ribbon({
    name: 'hairline', dur: hairDur, path: vaporPath, head: hairHead, tail: hairTail,
    width: hairWidth,
    taper: (q) => (pixel ? (q > 0.12 ? 1 : q / 0.12) : (q ** 0.5) * nose(q, 0.85)),
    color: ['secondary', 'primary', 'primary'],
    alpha: flat ? 1 : keys([0, 0.68], [arrivalU, 0.62], [0.74, 0.36], [0.94, 0]),
    glow: calm ? 0.35 : 0.68, segments: 24,
  });

  // ---- 2. Supersonic slipstream wake closely trailing the bright streak (gives soft neon glow & crisp depth).
  const wakeDur = Math.min(hairDur, streakDur * 1.15);
  const wakeLead = (u: number): number => u * (1 + streakFrac * 0.72);
  fx.ribbon({
    name: 'wake', dur: wakeDur, path: vaporPath,
    head: (u) => clamp01(wakeLead(u)),
    tail: (u) => clamp01(wakeLead(u) - streakFrac * 1.35),
    width: (u) => wBase * (soft ? 2.5 : 1.7) * keys([0, 0.9], [0.5, 1], [0.88, 0.25], [1, 0])(u),
    taper: (q) => (q ** 0.9) * nose(q, 0.72),
    color: ['secondary', 'primary', 'primary'],
    alpha: flat ? 0.95 : keys([0, 0.44], [0.72, 0.38], [1, 0]),
    glow: calm ? 0.4 : 0.85, segments: 20,
  });

  // ---- 3. The bright ~1.5-unit tracer streak crossing from muzzle to target.
  const streakLead = (u: number): number => u * (1 + streakFrac * 0.65);
  const streakHead = (u: number): number => clamp01(streakLead(u));
  const streakTail = (u: number): number => clamp01(streakLead(u) - streakFrac);
  const streakWidth = (u: number): number => wBase * keys([0, 0.92], [0.18, 1], [0.85, 0.92], [1, 0])(u);
  fx.ribbon({
    name: 'streak', dur: streakDur, path: linePath, head: streakHead, tail: streakTail,
    width: streakWidth, taper: (q) => (q ** 0.68) * nose(q, 0.82),
    color: ['secondary', 'primary', 'primary'],
    alpha: flat ? 1 : keys([0, 0.98], [0.85, 0.96], [1, 0]),
    glow: calm ? 0.6 : 0.95, segments: 20,
  });

  // ---- 4. Hot white-core head riding the front half of the streak so the tip is always brightest at every moment.
  const headFrac = streakFrac * 0.6;
  fx.ribbon({
    name: 'head', dur: streakDur, path: linePath, head: streakHead,
    tail: (u) => clamp01(streakLead(u) - headFrac),
    width: (u) => wBase * (flat ? 0.65 : 0.76) * keys([0, 0.95], [0.18, 1], [0.82, 0.92], [1, 0])(u),
    taper: (q) => (q ** 0.75) * nose(q, 0.78),
    color: ['primary', 'core', 'core'],
    alpha: flat ? 1 : keys([0, 1], [0.85, 1], [1, 0]),
    glow: calm ? 0.7 : 1, segments: 16,
  });

  // ---- Brief travelling light pulse & supersonic snap sound (no muzzle flash, no impact burst).
  fx.light({
    name: 'light', dur: streakDur, pos: [lerp(startX, end0[0], 0.5), lerp(0, end0[1], 0.5)],
    color: 'primary', intensity: ramp(1.1, 0, ease.out), radius: 2.2 * k,
  });
  fx.sound('shoot', { volume: 0.65, pitch: 1.25 });
}

export default defineEffect({
  id: 'projectile.tracer',
  title: 'Bullet tracer',
  category: 'projectile',
  use: 'The visible streak of a fast bullet crossing from muzzle to target. Pass target for exact aim, or rotate along +x; pair with separate muzzle flash and impact effects.',
  find: {
    en: ['bullet tracer', 'tracer', 'gunshot line', 'bullet streak', 'bullet trail', 'rifle shot', 'sniper trail', 'fast bullet', 'hitscan'],
    zh: ['曳光弹', '子弹轨迹', '弹道线', '高速子弹', '枪线', '狙击弹道'],
  },
  events: ['attack.shoot'],
  timing: 'once',
  duration: DURATION,
  extent: 1.75,
  // At reach 7.6 with drift 0.28 and width 0.36, the line spans +-3.8 units.
  extentMax: 4.1,
  elemental: true,
  params: {
    speed: { default: 1.0, min: 0.6, max: 1.6, about: 'How fast the bright streak crosses from muzzle to target; 1 takes 0.10 s, 1.6 takes 0.062 s.' },
    length: { default: 1.5, min: 0.6, max: 2.8, about: 'Length of the bright moving bullet streak, in units.' },
    width: { default: 0.22, min: 0.08, max: 0.36, about: 'Thickness of the bright tracer streak at its head, in units.' },
    reach: { default: 3.2, min: 1.6, max: 7.6, about: 'Distance crossed along +x in units when the game gives no target.' },
    hairline: { default: 0.42, min: 0.15, max: 0.8, about: 'Thickness of the fainter lingering hairline behind the bullet, as a share of the main width.' },
    fade: { default: 0.11, min: 0.04, max: 0.15, about: 'Seconds the fainter hairline stays behind the bullet while wiping out from the start end.' },
    drift: { default: 0.08, min: 0, max: 0.28, about: 'Subtle sideways curl of the lingering vapor hairline after the bullet passes; 0 stays ruler-straight.' },
  },
  variants: {
    sniper: {
      about: 'A heavy high-calibre sniper round: long blazing gold streak, bold wake and a lingering smoky hairline.',
      colors: ['#ffd95c', '#ff7b1c', '#fffbe6'],
      params: { length: 2.5, width: 0.28, hairline: 0.6, fade: 0.15, drift: 0.14, reach: 5.4 },
      pitch: 0.72, volume: 1.2,
    },
    smg: {
      about: 'A snappy submachine-gun tracer: short, ultra-fast, needle-thin streak with almost no lingering wake.',
      params: { speed: 1.55, length: 0.85, width: 0.1, hairline: 0.22, fade: 0.05, drift: 0.02 },
      parts: { wake: { off: true } },
      pitch: 1.35, volume: 0.75,
    },
    plasma: {
      about: 'A superheated violet-cyan railgun tracer: thick glowing bolt line with a wide shimmering slipstream.',
      colors: ['#c04dff', '#4f2dff', '#7ef2ff'],
      params: { width: 0.32, length: 2.2, speed: 0.8, hairline: 0.68, fade: 0.14, drift: 0.2 },
      pitch: 1.15,
    },
    incendiary: {
      about: 'A burning crimson tracer round: slower fiery red streak leaving a thick, curling heat trail.',
      colors: ['#ff3b2f', '#a61400', '#ffe066'],
      params: { speed: 0.72, length: 2.0, width: 0.24, hairline: 0.72, fade: 0.15, drift: 0.24 },
      pitch: 0.9,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
