import { defineEffect } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { foldingPanel } from '../../shapes/concrete-floor-fold.ts';

function smooth(x: number) {
  const t = Math.max(0, Math.min(x, 1));
  return t * t * (3 - 2 * t);
}

export default defineEffect({
  id: 'earth.concrete-floor-fold', category: 'earth', title: 'Concrete floor lifting and folding',
  use: 'Place at the centre of a floor hit to buckle the paving into two raised ridges before it slams flat.',
  find: {
    en: ['concrete floor lifting and folding', 'buckling pavement', 'accordion slab upheaval', 'earthquake folding the ground', 'heaving concrete panels'],
    zh: ['混凝土地面隆起折叠', '水泥地板翘起', '地震路面拱起', '地面折起'],
  },
  events: ['hit.heavy'], timing: 'once', duration: 1.65, extent: 2.75, extentMax: 3.45, center: [0, 0.31],
  kind: 'deform', objects: ['leftSlabs', 'rightSlabs'],
  params: {
    span: { default: 1, min: 0.74, max: 1.24, about: 'Length of each concrete section before it tilts.' },
    angle: { default: 0.94, min: 0.52, max: 1.06, about: 'Maximum hinge rotation in radians.' },
    depth: { default: 0.77, min: 0.48, max: 0.96, about: 'Visible depth of the twin rows of paving.' },
    thickness: { default: 0.19, min: 0.11, max: 0.26, about: 'Thickness of the exposed slab faces.' },
    delay: { default: 0.13, min: 0.035, max: 0.23, about: 'Time in seconds between the two ridges breaking upward.' },
    chips: { default: 15, min: 5, max: 30, about: 'Fragments thrown from each rising joint.' },
    throwSpeed: { default: 3.2, min: 1.8, max: 4.3, about: 'Initial speed of the broken aggregate.' },
  },
  variants: {
    sidewalk: { about: 'A shallow, narrow sidewalk buckle with only a few chips.', params: { angle: 0.56, depth: 0.5, thickness: 0.12, chips: 6 }, speed: 1.22 },
    fault: { about: 'Thick concrete snaps into high ridges in rapid succession.', params: { span: 1.2, angle: 1.05, delay: 0.05, thickness: 0.25, chips: 26 }, colors: ['#b7aca1', '#453d38', '#d49e60', '#fff1d3'] },
    frostHeave: { about: 'A slow wave lifts a broad strip of frost-crusted pavement.', speed: 0.72, params: { delay: 0.23, depth: 0.94, throwSpeed: 1.9 }, colors: ['#90b6ce', '#345275', '#def5ff'] },
  },
  build(fx) {
    const { span, angle, depth, thickness, delay, chips, throwSpeed } = fx.p as Record<
      'span' | 'angle' | 'depth' | 'thickness' | 'delay' | 'chips' | 'throwSpeed', number>;
    const length = span * Math.sqrt(fx.intensity);
    const calm = fx.reduced;
    const scale = (u: number) => length * (0.74 + 0.26 * smooth(u / 0.1)) * smooth((0.96 - u) / 0.21);
    const lead = fx.rand.sign();
    const relief = fx.rand.range(0.67, 0.84);
    fx.shape(disc, { name: 'shadow', color: fx.recoloured('shadow') ? 'secondary' : 'dark', glow: 0,
      pos: u => [0, -thickness * scale(u)], size: [u => 2.16 * scale(u), u => (depth * 0.55 + 0.1) * scale(u)],
      p: { hole: -0.1, radius: 0.93 }, alpha: u => (calm ? 0.39 : 0.53) * smooth((0.92 - u) / 0.21) });

    // Measure outwards from the common valley. Horizontal travel is the
    // foreshortening of a rigid panel, not a stretch of the concrete.
    for (const side of [1, -1]) {
      const first = side === lead;
      const lag = first ? 0 : delay;
      const peak = angle * (first ? 1 : relief) * (calm ? 0.63 : 1);
      const turn = (u: number) => {
        const t = u * fx.duration - lag;
        const lift = smooth((t - 0.12) / (calm ? 0.53 : 0.34));
        const sink = smooth((t - 0.81) / 0.39);
        const recoil = calm ? 0 : 0.09 * smooth((t - 0.46) / 0.13);
        return peak * lift * (1 - sink) * (1 - recoil);
      };
      for (const inner of (side > 0 ? [false, true] : [true, false])) {
        const slope = (inner ? 1 : -1) * side;
        fx.shape(foldingPanel, {
          name: side < 0 ? 'leftSlabs' : 'rightSlabs',
          size: u => scale(u) * 1.12,
          pos: u => [side * (inner ? 0.5 : 1.5) * Math.cos(turn(u)) * scale(u), 0.5 * Math.sin(turn(u)) * scale(u)],
          color: slope > 0 ? 'primary' : 'accent', color2: 'secondary', color3: 'core', glow: 0,
          p: { run: u => Math.cos(turn(u)), rise: u => slope * Math.sin(turn(u)), depth, thickness,
            mineral: fx.recoloured(side < 0 ? 'leftSlabs' : 'rightSlabs') ? 0 : 0.79,
            grain: fx.rand.range(0.1, 5), fracture: fx.rand.range(0.18, 0.69) },
        });
      }
      const at = (calm ? 0.36 : 0.28) + lag;
      const launch = turn(at / fx.duration);
      const x = side * length * Math.cos(launch);
      const y = length * Math.sin(launch);
      const half = length * depth * 0.46;
      const speed = throwSpeed * (calm ? 0.48 : 1);
      fx.sprites({ name: 'chips', sprite: 'shard', at, emit: 0.055,
        from: { shape: 'line', from: [x - half * 0.31, y - half], to: [x + half * 0.31, y + half] },
        count: chips * fx.intensity, life: [0.29, 0.57], gravity: 9, drag: 1.4,
        speed: [speed * 0.52, speed], dir: Math.PI / 2 - side * 0.36, spread: 1.82,
        size: [0.035 * length, 0.079 * length], aspect: [1, 1.55], sizeOver: u => 1 - u * u,
        color: ['core', 'primary', 'secondary'], glow: 0 });
      fx.sound('hit', { at: 0.18 + lag, volume: first ? 0.8 : 0.51, pitch: first ? 0.65 : 0.81 });
    }
    fx.sprites({ name: 'dust', sprite: 'puff', at: 1.03, emit: 0.14, count: chips * fx.intensity,
      from: { shape: 'line', from: [-1.7 * length, -0.15 * length], to: [1.7 * length, -0.15 * length] },
      life: [0.21, 0.38], size: [0.08 * length, 0.17 * length], sizeOver: u => 1 - u * u,
      dir: Math.PI / 2, spread: 2.7, speed: [0.3, 1.3], gravity: -0.46, drag: 3,
      color: ['secondary', 'accent', 'primary'], alphaOver: u => 0.74 * (1 - u), glow: 0 });
    fx.feel({ at: 0.19, shake: 0.19, hitstop: 28 });
    fx.feel({ at: 1.11, shake: 0.13 });
    fx.sound('hit', { at: 1.11, volume: 0.62, pitch: 0.5 });
  },
});
