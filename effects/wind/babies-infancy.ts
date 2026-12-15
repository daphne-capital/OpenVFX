import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { scanHalo, scanImage, scanWedge } from '../../shapes/wind-scanfan.ts';

type Params = 'fanWidth' | 'sweep' | 'glowDepth' | 'reach' | 'field' | 'linger' | 'discSize' | 'pulse' | 'speckle' | 'motes';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
/** One back-and-forth of the sweep. 2 s is a whole number of drawings at 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 2;
// Seconds the ending takes after stop().
const RELEASE = 0.6;
// The shapes' own quad, in units of the reach: half-width, half-height and the height of its centre above the probe.
const HALF_W = 0.9;
const HALF_H = 0.55;
const MID = 0.5;

/** The scan, shared by the full and the calm (reduced-motion) version. */
function scan(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.reach;
  const n = fx.intensity;
  const soft = fx.look.edge > 0.2;
  const width = (fx.p.fanWidth / 2) * DEG;
  // The calm version keeps the wedge near the middle of the picture and sweeps it only a little, so the picture stays lit.
  const field = calm ? Math.max(0.5, width + 0.12) : Math.max(fx.p.field * DEG, width + 0.1);
  const cycles = calm ? 1 : Math.round(fx.p.sweep);
  const swell = (u: number): number => Math.sin(u * TAU);
  const quad = { pos: [0, MID * L] as [number, number], size: [HALF_W * L, HALF_H * L] as [number, number] };
  // At the end the fan folds shut: the sector narrows to the probe and the quad shrinks solid, rather than fading.
  const fold = {
    size: keys([0, 1], [0.7, 0.6], [1, 0]),
    p: { field: (e: number) => 1 - 0.9 * ease.in(e), width: (e: number) => 1 - 0.8 * ease.in(e) },
  };
  const sweepP = { field, width, cycles };

  // The amber halo behind the sweep: blooms where the wedge has been and fades slowly.
  fx.shape(scanHalo, {
    name: 'halo', ...quad, color: 'accent', color2: 'core', glow: 1,
    p: { ...sweepP, linger: fx.p.linger, disc: 0.26 * fx.p.discSize, depth: fx.p.glowDepth }, close: fold,
  });

  // The picture the sweep paints: a soft disc, lit as the wedge crosses it.
  fx.shape(scanImage, {
    name: 'image', ...quad, color: 'secondary', color2: 'core', glow: 0.5,
    p: { ...sweepP, linger: fx.p.linger, disc: 0.26 * fx.p.discSize, speckle: fx.p.speckle }, close: fold,
  });

  // The wedge: edges, a far arc and sound arcs travelling out inside it.
  fx.shape(scanWedge, {
    name: 'wedge', ...quad, color: 'primary', color2: 'core', glow: 0.9,
    p: { ...sweepP, pulse: Math.round(fx.p.pulse) }, close: fold,
  });

  // The probe at the point of the fan.
  fx.shape(disc, {
    name: 'probe', pos: [0, 0.03 * L], size: 0.07 * L + 0.06, color: 'secondary', color2: 'core', glow: 0.4, alpha: 1,
    p: { radius: 0.6, hole: -1, bloom: 0.3 }, close: { size: keys([0, 1], [0.5, 0.5], [1, 0]) },
  });

  // Warm air rising off the picture: buoyant motes, so the game's gravity and wind move them. The longest life
  // (2 s) is the period.
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: 6 * fx.p.motes * n, life: [1, PERIOD],
    from: { shape: 'disc', r: 0.3 * fx.p.discSize * L, at: [0, 0.62 * L] }, dir: Math.PI / 2, spread: 1.2, speed: [0.05, 0.25], gravity: -0.18, drag: 0.3,
    size: soft ? [0.04, 0.08] : [0.03, 0.05], sizeOver: keys([0, 0.4], [0.25, 1], [1, 0.2]), alphaOver: soft ? keys([0, 0], [0.25, 0.8], [1, 0]) : undefined,
    wobble: { amp: 0.05, freq: 0.9 }, color: ['core', 'accent', 'accent'], glow: 1, close: { size: keys([0, 1], [0.4, 0]) },
  });

  fx.light({ name: 'light', pos: [0, 0.6 * L], color: 'accent', intensity: (u) => 0.5 + 0.1 * fx.p.glowDepth * swell(u), radius: 1.5 * L + 0.5 });

  fx.sound('whoosh', { loop: true, volume: 0.1 });
  fx.sound('pop', { when: 'stop', volume: 0.3 });
}

export default defineEffect({
  id: 'wind.babies-infancy',
  title: 'Scan fan',
  category: 'wind',
  use: 'An ultrasound-style scan: a narrow wedge sweeps across a sector and paints a soft grey picture, with a pale amber glow blooming behind it. Place it at the probe and stop it when the scan ends.',
  find: {
    en: ['ultrasound scan', 'scan fan', 'sonar sweep', 'radar sweep', 'sonogram', 'pregnancy scan', 'scanner', 'medical scan', 'sweeping wedge'],
    zh: ['超声扫描', '扇形扫描', '声呐扫描', '雷达扫描', '孕检'],
  },
  events: ['ui.target', 'objective'],
  source: 'babies-infancy/scan-fan',
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.25,
  // The fan opens upward from the probe at the origin, so the square that holds it sits above it.
  extent: 1.7,
  center: [0, 0.95],
  extentMax: 2.8,
  params: {
    fanWidth: { default: 16, min: 8, max: 40, about: 'Width of the sweeping wedge, in degrees.' },
    sweep: { default: 1, min: 1, max: 4, about: 'Back-and-forth sweeps in each two-second loop, rounded to a whole number so the loop has no jump.' },
    glowDepth: { default: 1, min: 0, max: 2, about: 'Strength of the amber halo left behind the sweep; 0 for none.' },
    reach: { default: 1.8, min: 1, max: 3, about: 'How far the fan reaches from the probe, in units.' },
    field: { default: 45, min: 25, max: 65, about: 'Half-angle of the whole scanned sector, in degrees.' },
    linger: { default: 0.5, min: 0.2, max: 1, about: 'How long the picture and the halo take to fade behind the sweep, in sweeps.' },
    discSize: { default: 1, min: 0.5, max: 1.6, about: 'Size of the soft disc the scan paints.' },
    pulse: { default: 2, min: 1, max: 4, about: 'Sound arcs travelling out of the probe in each loop, rounded to a whole number.' },
    speckle: { default: 1, min: 0, max: 2, about: 'Grain in the picture; 0 for a smooth disc.' },
    motes: { default: 1, min: 0, max: 3, about: 'Warm motes drifting up off the picture; 0 for none.' },
  },
  variants: {
    sonar: {
      about: 'A green sonar sweep: a wide wedge, a long fade and no grain.',
      colors: ['#3cff9a', '#0f8f5a', '#b8ffd8', '#e8fff2'], params: { fanWidth: 30, linger: 0.9, speckle: 0, glowDepth: 0.6 },
    },
    scanner: {
      about: 'A fast, thin scanner beam with a short fade and a cool blue light.',
      colors: ['#58b8ff', '#2f6fd8', '#bfe4ff', '#ffffff'], params: { fanWidth: 9, sweep: 3, linger: 0.25, pulse: 4 },
    },
    glowing: {
      about: 'A warm, deep amber bloom: a big soft picture and a strong halo that fades slowly.',
      params: { glowDepth: 2, linger: 1, discSize: 1.4, speckle: 0.3, motes: 3 },
    },
    mini: {
      about: 'A small handheld scan: a short fan with a small picture and a quick sweep.',
      params: { reach: 1.1, field: 35, sweep: 2, discSize: 0.7, pulse: 1 },
    },
    quiet: {
      about: 'A hushed scan: no sound arcs travelling, no motes, a slow even sweep.',
      params: { motes: 0, glowDepth: 0.5 }, parts: { wedge: { opacity: 0.6 } },
    },
  },
  build(fx) {
    scan(fx, false);
  },
  // Reduced motion: the wedge keeps near the middle of the picture and sweeps once a loop, so the picture stays lit.
  reduced(fx) {
    scan(fx, true);
  },
});
