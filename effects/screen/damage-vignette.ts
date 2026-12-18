import { defineEffect, ease, keys, ramp } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { damageVignette } from '../../shapes/vignette.ts';

type Params = 'strength' | 'thickness' | 'corners' | 'veins' | 'darkness' | 'decay';

// Total clip length: rises in 0.05 s and fades over up to 0.56 s (default 0.50 s), leaving clean empty end frames.
const CLIP = 0.65;
const RISE = 0.05;

/** Build both normal and reduced-motion (`calm`) damage vignettes from one shared envelope. */
function make(fx: Fx<Params>, calm: boolean): void {
  const k = Math.min(1.25, 0.6 + 0.4 * fx.intensity);
  const strength = Math.min(1, fx.p.strength * k * (calm ? 0.78 : 1));
  const thickness = fx.p.thickness;
  const corners = fx.p.corners;
  const veins = calm ? fx.p.veins * 0.45 : fx.p.veins;
  const darkness = fx.p.darkness;
  const decay = fx.p.decay;
  const chunk = fx.look.chunk;
  const onDark = fx.look.backdrop === 'light' ? 0 : 1;
  const seed = fx.rand.next();

  // Envelope: sharp 0.05 s rise (gentler 0.12 s in reduced motion) followed by a smooth fade over `decay` seconds.
  const riseDur = calm ? 0.12 : RISE;
  const totalDur = Math.min(CLIP - 0.02, riseDur + decay);
  const peakU = riseDur / totalDur;

  const env = (u: number): number => {
    if (u <= peakU) return ease.out(u / Math.max(0.001, peakU));
    const t = Math.min(1, (u - peakU) / Math.max(0.001, 1 - peakU));
    return (1 - t) ** 2.1;
  };

  const baseParams = {
    thickness,
    corners,
    veins,
    spread: calm ? 1 : ramp(0.3, 1, ease.outCubic),
    seed,
    chunk,
    onDark,
  };

  // 1. Dark edge shadow behind the red tint, thickest in the corners; gives depth on both dark and light backdrops.
  if (darkness > 0.005) {
    fx.post(damageVignette, {
      name: 'shadow',
      dur: totalDur,
      color: 'ink',
      color2: 'secondary',
      alpha: (u) => Math.min(0.88, strength * darkness * 0.92) * env(u),
      p: { ...baseParams, mode: 0 },
    });
  }

  // 2. Main four-edge damage tint in the `bad` role, with a lighter inner feather and deeper corners.
  fx.post(damageVignette, {
    name: 'tint',
    dur: totalDur,
    color: 'bad',
    color2: 'secondary',
    color3: 'core',
    alpha: (u) => Math.min(0.92, strength * 0.88) * env(u),
    p: { ...baseParams, mode: 1 },
  });

  // 3. Faint jagged crack / vein texture embedded in the corner tint.
  if (veins > 0.01) {
    fx.post(damageVignette, {
      name: 'veins',
      dur: totalDur,
      color: 'secondary',
      color2: 'ink',
      alpha: (u) => Math.min(0.95, strength * 0.88) * env(u),
      p: { ...baseParams, mode: 2 },
    });
  }

  // 4. Brief impact border hugging all four edges and swelling into the corners (omitted in reduced motion).
  if (!calm) {
    const rimDur = Math.min(totalDur * 0.72, 0.28);
    fx.post(damageVignette, {
      name: 'rim',
      dur: rimDur,
      color: 'bad',
      color2: 'ink',
      alpha: (u) => Math.min(0.78, strength * 0.65) * keys([0, 0.28], [0.18, 1], [0.55, 0.45], [1, 0])(u),
      p: { ...baseParams, mode: 3 },
    });
  }

  // Light shake on impact (omitted in reduced motion) and a low hurt thud.
  if (!calm) {
    fx.feel({ at: 0, shake: 0.14 });
  }
  fx.sound('hit', { pitch: 0.78, volume: 0.65 });
}

export default defineEffect({
  id: 'screen.damage-vignette',
  title: 'Damage vignette',
  category: 'screen',
  kind: 'wash',
  objects: [],
  use: 'The player takes a hit: play it on the screen when hurt to pulse darkened, cracked red edges without obscuring the centre.',
  find: {
    en: ['damage vignette', 'player hurt', 'hurt flash', 'screen damage', 'blood vignette', 'red edges', 'hit screen', 'damage border'],
    zh: ['受伤红屏', '受击暗角', '屏幕边缘泛红', '受伤提示', '红边', '受击特效'],
  },
  events: ['player.hurt'],
  timing: 'once',
  duration: CLIP,
  extent: 4,
  params: {
    strength: { default: 0.76, min: 0.25, max: 1, about: 'Peak opacity of the edge tint, corner cracks and darkening.' },
    thickness: { default: 0.52, min: 0.2, max: 0.9, about: 'How far the vignette reaches inward from the screen edges and corners; the centre always stays clear.' },
    corners: { default: 0.55, min: 0, max: 1, about: 'How strongly the vignette gathers in the four corners compared to the straight edges.' },
    veins: { default: 0.85, min: 0, max: 1.5, about: 'Visibility of the jagged crack and vein texture in the corners; 0 draws a smooth tint.' },
    darkness: { default: 0.5, min: 0, max: 1, about: 'How deeply the outer screen border darkens behind the damage tint; 0 is pure colour tint.' },
    decay: { default: 0.5, min: 0.18, max: 0.56, about: 'Seconds the vignette takes to fade away after its 0.05 s rise.' },
  },
  variants: {
    critical: {
      about: 'A severe blow: thick crimson corners, bold jagged cracks, deep edge shadow and heavier shake.',
      params: { strength: 0.96, thickness: 0.84, veins: 1.45, darkness: 0.85, decay: 0.56 },
      shake: 1.9,
      pitch: 0.82,
    },
    graze: {
      about: 'A light scratch: a thin, brief red border with no dark shadow or corner veins.',
      params: { strength: 0.62, thickness: 0.32, veins: 0, darkness: 0, decay: 0.46 },
      parts: { shadow: { off: true }, veins: { off: true } },
      shake: 0.4,
      volume: 0.6,
    },
    poison: {
      about: 'A toxic venom hit: sickly green screen edges laced with creeping organic corner veins.',
      colors: ['#7dff36', '#215c0c', '#e6ff8a'],
      params: { strength: 0.82, thickness: 0.64, veins: 1.3, darkness: 0.45, decay: 0.54 },
    },
    frost: {
      about: 'A freezing chill hit: icy cyan corners spider-webbed with sharp frost cracks and no dark shadow.',
      colors: ['#4de2ff', '#1652a8', '#eefcff'],
      params: { strength: 0.84, thickness: 0.68, corners: 0.85, veins: 1.45, darkness: 0.12 },
      parts: { shadow: { off: true } },
    },
    shielded: {
      about: 'A blue shield absorb: crisp electric screen border and light corner ripple with minimal darkening.',
      colors: ['#3da9ff', '#1b47b8', '#e0f4ff'],
      params: { strength: 0.66, thickness: 0.4, corners: 0.28, veins: 0.35, darkness: 0.08, decay: 0.46 },
      shake: 0.5,
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
