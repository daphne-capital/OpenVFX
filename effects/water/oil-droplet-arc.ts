import { clamp01, defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { oilBead } from '../../shapes/water-oil-droplet-arc.ts';

type Controls = 'count' | 'radius' | 'reach' | 'height' | 'release' | 'spread' | 'viscosity' | 'sheen' | 'spray';

function fling(fx: Fx<Controls>, calm: boolean): void {
  const p = fx.p;
  const strength = Math.sqrt(fx.intensity);
  const flight = 0.72;
  const g = 8 * p.height / (flight * flight);
  const speed = Math.hypot(p.reach, 4 * p.height) / flight;
  const angle = Math.atan2(4 * p.height, p.reach);
  const spacing = p.reach * p.release / (4 * 0.55);
  const size = p.radius * Math.sqrt(strength) * Math.min(1.1, Math.sqrt(8 / p.count)) * Math.min(1, Math.sqrt(spacing));
  const span = calm ? 0.1 : p.release;

  // Fine spray detaches first and falls inside the heavy strand.
  fx.sprites({
    name: 'spray', sprite: 'drop', count: p.spray * fx.intensity, emit: span * 0.86,
    speed: [speed * 0.81, speed * 0.99], dir: angle, spread: p.spread * 0.4,
    gravity: g, life: [0.34, 0.54], size: [size * 0.24, size * 0.46], rot: 'velocity',
    aspect: [1.1, 1.3 + p.viscosity], sizeOver: keys([0, 0.38], [0.16, 1], [0.62, 0.86], [1, 0]),
    color: ['primary', 'accent', 'secondary'], glow: 0,
  });

  // The small beads fly as a single particle batch. The larger ones carry the reflections.
  fx.sprites({
    name: 'satellites', sprite: 'drop', count: p.count * fx.intensity * 1.6, at: 0.035, emit: span,
    speed: [speed * 0.94, speed * 1.03], dir: angle, spread: p.spread * 0.38,
    gravity: g, life: [0.55, 0.7], size: [size * 0.31, size * 0.63], rot: 'velocity',
    aspect: [1, 1 + p.viscosity * 0.54], sizeOver: keys([0, 0.25], [0.13, 1], [0.72, 0.92], [1, 0]),
    color: 'secondary', glow: 0,
  });
  const count = Math.round(p.count);
  for (let i = 0; i < count; i++) {
    const fraction = i / count;
    const delay = span * fraction;
    const dur = calm ? 1.15 : flight * fx.rand.range(0.95, 1.04);
    const scatter = p.spread * 0.45;
    const dx = p.reach * (1 + scatter * fx.rand.range(-0.3, 0.3));
    const dy = p.height * (1 + scatter * (fx.rand.range(-0.38, 0.38) + (i % 2 ? -0.38 : 0.38)));
    const radius = 1.23 * size * (i % 3 === 0 ? 1.28 : fx.rand.range(0.73, 1.04));
    const phase = (u: number) => calm ? 0.86 - fraction * 0.75 + 0.06 * u : u;
    const tilt = (u: number) => Math.atan2(4 * dy * (1 - 2 * phase(u) * fx.look.gravity), dx + fx.look.wind * dur * dur * phase(u));
    const envelope = (u: number) => radius * ease.out(clamp01(u * 8)) * ease.smooth(clamp01((1 - u) * 4.8));
    const pull = (u: number) => p.viscosity * (0.16 + 0.84 * Math.abs(2 * phase(u) - 1));
    fx.shape(oilBead, {
      name: 'drops', at: delay, dur,
      pos: u => {
        const s = phase(u);
        return [dx * s + 0.5 * fx.look.wind * (s * dur) ** 2, 4 * dy * s * (1 - s * fx.look.gravity)];
      },
      size: [u => envelope(u) * (1.06 + pull(u)), u => envelope(u) * (1 - 0.21 * pull(u))],
      rot: tilt, color: 'secondary', color2: i % 3 === 1 ? 'accent' : 'primary',
      color3: 'core', glow: 0,
      p: { neck: pull, axisX: u => Math.cos(tilt(u)), axisY: u => Math.sin(tilt(u)), sheen: p.sheen },
    });
  }
  fx.sound('pop', { pitch: 0.67, volume: 0.46 });
  fx.sound('whoosh', { at: 0.04, pitch: 1.28, volume: 0.22 });
  fx.sound('pop', { at: span * 0.8, pitch: 1.15, volume: 0.25 });
}

export default defineEffect({
  id: 'water.oil-droplet-arc', title: 'Oil droplet arc', category: 'water',
  use: 'Place at a ruptured hose or spinning gear to fling a curved strand of glossy oil drops toward +x.',
  find: {
    en: ['arc of flying oil droplets', 'oil splatter', 'grease flung from a gear', 'lubricant spray', 'viscous beads', 'oil slick splash'],
    zh: ['油滴弧线飞溅', '机油甩出', '润滑油喷溅', '黏稠油珠'],
  },
  events: ['water.splash'], timing: 'once', duration: 1.4, kind: 'spray', objects: [],
  extent: 2.35, extentMax: 3.25, center: [2, 0.8],
  params: {
    count: { default: 8, min: 5, max: 12, about: 'Number of heavy beads thrown from the source.' },
    radius: { default: 0.19, min: 0.13, max: 0.27, about: 'Radius of a typical drop at the crest.' },
    reach: { default: 4, min: 2.8, max: 4.8, about: 'Horizontal distance covered in a full flight.' },
    height: { default: 1.75, min: 1.1, max: 2.3, about: 'Height of the arch above the nozzle.' },
    release: { default: 0.55, min: 0.32, max: 0.64, about: 'Seconds over which the strand breaks into drops.' },
    spread: { default: 0.32, min: 0.11, max: 0.54, about: 'Separation of the satellite drops from the main arc.' },
    viscosity: { default: 0.77, min: 0.15, max: 1.1, about: 'How far each bead stretches into a trailing neck.' },
    sheen: { default: 1, min: 0.55, max: 1.45, about: 'Breadth of the curved reflection on the oil film.' },
    spray: { default: 19, min: 7, max: 36, about: 'Number of fine spatters shed inside the arch.' },
  },
  variants: {
    crankcase: { about: 'Heavy dark engine oil leaves the gear in long slow globs.', colors: ['#ba711d', '#38223d', '#e3aa44', '#fff8ca'], speed: 0.77, params: { count: 6, radius: 0.25, viscosity: 1.1, height: 1.34 } },
    fineJet: { about: 'A pressurised jet scatters many small drops over a wide arc.', speed: 1.24, params: { count: 12, radius: 0.18, spread: 0.51, reach: 4.65, spray: 35 } },
    rainbowSlick: { about: 'A tall flick of iridescent oil catches bright coloured reflections.', colors: ['#399dbe', '#341259', '#f05cbd', '#faffbf'], params: { reach: 3.1, height: 2.24, sheen: 1.4, viscosity: 0.36 } },
  },
  build(fx) { fling(fx, false); },
  reduced(fx) { fling(fx, true); },
});
