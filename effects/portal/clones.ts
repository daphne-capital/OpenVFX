import { defineEffect, ease, keys, TAU } from '../../core/index.ts';
import type { Curve, Fx, Vec2 } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';
import { figure } from '../../shapes/portal-figure.ts';

type Params = 'strobe' | 'spacing' | 'fade' | 'size' | 'radius' | 'pose' | 'edge' | 'dust' | 'flicker';

// Two seconds: a whole number of drawings in the stepped themes (30 at 15 a second, 24 at 12), so the loop never stutters.
const PERIOD = 2;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// Half the figure's quad, in units, at size 1: the figure fills about 0.9 of it, so it stands about 1.7 units tall.
const HALF = 1.08;
// Half-angle of the sweep at spacing 1, in radians. The dancer swings across the fan and back once a period.
const SWEEP = 0.5;

/** A number wrapped into 0..1, however far it has run. */
const wrap = (x: number): number => x - Math.floor(x);

/** Both versions share one builder; `calm` is the reduced-motion one: copies drift in without the strobe, the lamp holds steady. */
function make(fx: Fx<Params>, calm: boolean): void {
  const n = Math.max(4, Math.min(12, Math.round(fx.p.strobe * PERIOD)));
  const A = SWEEP * fx.p.spacing * (calm ? 0.7 : 1);
  const R = fx.p.radius;
  const H = HALF * fx.p.size;
  // A copy lives this share of a period (the fade rate): at least a quarter of a period, never as long as a whole one.
  const life = Math.min(0.92, 0.5 / fx.p.fade);
  const pose = calm ? 0 : fx.p.pose;
  const soft = fx.look.edge > 0.2;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  // The rim, as a share of the quad. Hard-edged themes draw it wider so it never breaks into dots.
  const rim = 0.05 * fx.p.edge * Math.sqrt(chunk);

  // The fan stands on a pivot below the figures, and each figure leans outward from it.
  const pivot: Vec2 = [0, -R];
  const spot = (angle: number): Vec2 => [pivot[0] + R * Math.sin(angle), pivot[1] + R * Math.cos(angle)];
  const sweep = (t: number): number => A * Math.sin(TAU * t);
  const step = (t: number): number => pose * Math.sin(2 * TAU * t);

  // ---- the dancer: always at the head of the fan, in the brightest colours. It crosses the fan and back each period.
  fx.shape(figure, {
    name: 'dancer', size: H, color: 'core', color2: 'accent', color3: 'secondary', glow: 0.5,
    pos: (u) => spot(sweep(u)), rot: (u) => -sweep(u),
    p: { swing: (u) => step(u), body: 1, rim: rim * 0.8 },
    close: { size: keys([0, 1], [0.6, 0]) },
  });

  // ---- the copies: one stamp each time the lamp flashes. A copy is born at full strength where the dancer stood, then
  // its body thins away while its outline lingers, so by the end only the silhouette is left glowing. Each copy's age is
  // the time since its own flash, wrapped over the period, so the loop closes by itself.
  for (let k = 0; k < n; k += 1) {
    // Flashes sit half a step off the loop's seam, so no copy is born exactly where the loop wraps.
    const s = (k + 0.5) / n;
    const where = spot(sweep(s));
    const turned = -sweep(s);
    const swing = step(s);
    const x = (u: number): number => wrap(u - s) / life;
    // Calm copies come in over a short while instead of popping in.
    const come = (u: number): number => (calm ? Math.min(1, wrap(u - s) / 0.08) : 1);
    // The body draws in from its edge over the first half of the copy's life; the outline stays to the end.
    const body: Curve = (u) => Math.max(0, 1 - x(u) / 0.55) ** 0.8 * come(u);
    const edgeAlpha: Curve = (u) => (x(u) >= 1 ? 0 : 0.95 * (1 - x(u) ** 3) * come(u));
    // Flat themes cannot fade: the outline thins and the whole copy shuts at the very end.
    const flatSize: Curve = (u) => H * (x(u) >= 1 ? 0 : 1 - ease.in(Math.max(0, (x(u) - 0.8) / 0.2)));
    const flatRim: Curve = (u) => rim * (1 - 0.6 * Math.min(1, x(u)));
    fx.shape(figure, {
      name: 'ghosts', size: flat ? flatSize : (u) => (x(u) >= 1 ? 0 : H), pos: where, rot: turned,
      color: 'secondary', color2: 'secondary', color3: 'accent', glow: 0.7,
      alpha: flat ? undefined : edgeAlpha, p: { swing, body, rim: flat ? flatRim : rim }, close: { size: keys([0, 1], [0.5, 0]) },
    });
  }

  // ---- the lamp: a pool of light over the dancer that flares at each flash. Soft themes only; flat ones have the light.
  const flare = (u: number): number => {
    if (calm) return 0.4;
    let peak = 0;
    for (let k = 0; k < n; k += 1) peak = Math.max(peak, Math.exp(-wrap(u - k / n) / 0.035));
    return peak;
  };
  if (soft) {
    fx.shape(glow, {
      name: 'lamp', pos: [0, 0.2], size: [R * 0.5 + H, H * 1.2], color: 'primary', color2: 'core', glow: 1,
      alpha: (u) => 0.1 + 0.2 * fx.p.flicker * flare(u), p: { power: 1.5 },
    });
  }
  fx.light({
    name: 'lamp', pos: [0, 0.8], color: 'accent', intensity: (u) => 0.5 + 0.7 * fx.p.flicker * flare(u), radius: R * 2 + 2,
  });

  // ---- dust: pale specks shed by the copies as they thin out. Their longest life divides the period.
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: fx.p.dust * fx.intensity, life: [0.35, 0.5],
    from: { shape: 'box', w: 2 * R * Math.sin(Math.min(1.2, A)), h: 1.2 * H, at: [0, 0] }, dir: Math.PI / 2, spread: 1.2,
    speed: [0.1, 0.5], gravity: -0.5, drag: 0.5,
    size: [0.04, 0.08], sizeOver: pix ? keys([0, 0.5], [0.15, 1], [1, 0]) : keys([0, 0.2], [0.15, 1], [1, 0.3]),
    alphaOver: pix ? undefined : keys([0, 0], [0.15, 0.9], [1, 0]),
    color: ['core', 'accent', 'primary'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });

  fx.sound('sweep', { loop: true, volume: 0.5 });
}

export default defineEffect({
  id: 'portal.clones',
  title: 'Stroboscope ghosts',
  category: 'portal',
  use: 'A character is moving fast or dancing under a flickering light and leaves a fan of fading copies. Play it at their feet while the haste or the dance lasts, and stop it when it ends.',
  find: {
    en: ['stroboscope', 'afterimage', 'ghost copies', 'clones', 'echo copies', 'motion trail copies', 'speed ghosts', 'strobe dancer', 'duplicates'],
    zh: ['频闪残影', '残影', '分身', '幻影', '重影', '镜像分身'],
  },
  events: ['buff.speed'],
  timing: 'loop',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.2,
  // At the defaults the fan reaches about 1.9 units either side of the middle and the figures about 1.4 above and below.
  extent: 2.3,
  center: [0, 0.05],
  // At radius 3, spacing 1.6 and size 1.5 the fan swings 2.2 units wide and the figures stand 2 units tall.
  extentMax: 4.5,
  elemental: true,
  params: {
    strobe: { default: 3.5, min: 2, max: 6, about: 'Flashes of the lamp per second, each leaving one copy; 3.5 stamps seven copies per 2 s loop. Rounded to a whole number of copies per loop.' },
    spacing: { default: 1.15, min: 0.4, max: 1.6, about: 'How far the dancer swings across the fan, so how far apart the copies stand: 0.4 a tight huddle, 1.6 a wide fan.' },
    fade: { default: 0.8, min: 0.55, max: 3, about: 'How fast the copies fade: 0.55 leaves nearly a whole loop of them standing, 3 only the last few.' },
    size: { default: 1, min: 0.6, max: 1.5, about: 'Size of the dancer and every copy; 1 is about a character and a half tall.' },
    radius: { default: 2.2, min: 1, max: 3, about: 'Distance from the pivot of the fan to the figures, in units: a small number bends the fan sharply, a large one lays the copies nearly in a row.' },
    pose: { default: 0.5, min: 0, max: 1, about: 'How wide the arms and legs swing from copy to copy; 0 holds a still stance.' },
    edge: { default: 1, min: 0.4, max: 2.2, about: 'Width of the glowing outline each copy keeps to the end.' },
    dust: { default: 10, min: 0, max: 30, about: 'Specks of light shed over the fan per second; 0 for none.' },
    flicker: { default: 1, min: 0, max: 1.5, about: 'How hard the lamp flares at every flash; 0 holds it steady.' },
  },
  variants: {
    phantom: {
      about: 'Pale blue ghosts that linger: slow to fade, with a thin outline and little dust.',
      colors: ['#bfdcff', '#6f9dff', '#eaf4ff', '#9a8bff'], params: { fade: 0.6, edge: 0.7, dust: 4, pose: 0.4 },
    },
    rapid: {
      about: 'A fast burst of copies: six flashes a second, quickly fading, with a tight fan.',
      params: { strobe: 6, fade: 2.4, spacing: 0.7, flicker: 1.5 },
    },
    dance: {
      about: 'A wide, slow dance floor: a broad fan of big, widely posed copies in a violet, magenta and gold palette.',
      colors: ['#ff4fa8', '#7c3cff', '#ffd45e', '#3de3ff'], speed: 0.7,
      params: { spacing: 1.5, pose: 1, radius: 2.6, size: 1.2, dust: 22 },
    },
    shade: {
      about: 'Dark echoes: deep red copies with a heavy outline, no lamp flare and no dust.',
      colors: ['#e0243a', '#4a0613', '#ff8a5c', '#ffd2c2'], params: { edge: 2, flicker: 0, dust: 0, fade: 1.4 },
      parts: { lamp: { off: true } },
    },
    mini: {
      about: 'A tiny pocket-sized echo: small figures close together with a handful of specks.',
      scale: 0.7, colors: ['#1f3dff', '#7a1fd6', '#ff3d7a', '#0b0b3a'], params: { size: 0.9, radius: 1.3, strobe: 4.5, dust: 5 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
