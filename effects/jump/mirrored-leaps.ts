import { defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';

type Params = 'height' | 'reach' | 'gap' | 'flight' | 'width' | 'wake' | 'dust' | 'count' | 'spread';

// One horizontal flight clock drives both heads, their wakes and the touchdown cue.
function choreography(motion: number) {
  return (fx: Fx<Params>) => {
    const { height, reach, gap, flight, width, wake, dust, count, spread } = fx.p as Record<Params, number>;
    const weight = Math.sqrt(fx.intensity);
    const h = height * motion;
    const dx = reach * motion;
    const launch = 0.055;
    const land = launch + flight;
    const radius = width * weight;
    const soft = fx.look.edge > 0.2;
    const arc = (t: number) => 4 * h * t * (1 - t);
    const envelope = keys([0, 0.24], [0.09, 1], [0.955, 1], [1, 0]);

    for (const side of [-1, 1]) {
      // Sample a moving section of the parabola, never a line between its ends.
      for (const lane of [0, 1]) {
        fx.ribbon({
          name: 'arcs', at: launch, dur: flight,
          path: (s, u) => {
            const span = Math.min(u, wake * (lane ? 0.74 : 1));
            const t = u - (1 - s) * span;
            const bow = lane * radius * 0.95 * Math.sin(Math.PI * s) * Math.sin(Math.PI * u);
            return [side * (gap + dx * t + bow * (1 - 2 * t)), arc(t) - bow + 0.08];
          },
          width: u => radius * (lane ? 0.33 : 1.1) * envelope(u),
          taper: s => Math.sin(s * Math.PI * 0.61) * s ** 0.32,
          color: lane ? 'accent' : ['secondary', 'primary', 'secondary'], glow: lane ? 0.25 : 0.42,
        });
      }
      // A pointed lozenge pitches forward on ascent and tips down on descent.
      for (const inset of [false, true]) {
        fx.ribbon({
          name: 'leapers', at: launch, dur: flight,
          path: (s, u) => {
            const vy = 4 * h * (1 - 2 * u);
            const tip = (s - 0.5) * radius * (inset ? 1.55 : 2.85) * envelope(u) / Math.hypot(dx, vy);
            return [side * (gap + dx * (u + tip)), arc(u) + 0.08 + vy * tip];
          },
          width: u => radius * (inset ? 0.62 : 1.56) * envelope(u),
          taper: s => 1 - Math.abs(2 * s - 1), color: inset ? 'core' : 'accent', glow: inset ? 0.75 : 0.24,
        });
      }
    }

    // Mirror each clod's initial conditions; after release the world's forces take over.
    for (const landing of [false, true]) {
      const x = gap + (landing ? dx : 0);
      const at = landing ? land - 0.025 : 0;
      const n = Math.max(2, Math.round(count * fx.intensity));
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n;
        const a = 0.18 + 0.95 * f + 0.1 * Math.sin(fx.rand.angle());
        const outward = i % 3 !== 1;
        const speed = spread * motion * (1.15 - 0.64 * f) * (outward ? 1 : 0.66);
        const size = dust * (soft ? 1.75 : 0.97) * (0.85 + 0.15 * Math.cos(fx.rand.angle()));
        const delay = 0.054 * f;
        for (const side of [-1, 1]) {
          const sign = outward ? side : -side;
          fx.sprites({
            name: 'dust', sprite: 'puff', count: 1, at: at + delay, life: 0.29 + 0.11 * f,
            from: { shape: 'point', at: [side * x + sign * 0.06, 0.05] },
            dir: sign > 0 ? a : Math.PI - a, spread: 0, speed, drag: 4.5, gravity: -0.8,
            size, rot: sign * a, spin: -sign * 2.8 * motion,
            sizeOver: keys([0, 0.32], [0.28, 1], [0.58, 0.89], [1, 0]),
            alphaOver: u => 1 - u ** 3, color: i % 2 ? 'secondary' : 'primary', glow: 0.06,
          });
          fx.sprites({
            name: 'grit', sprite: 'mote', count: 1, at: at + delay, life: 0.22 + f * 0.1,
            from: { shape: 'point', at: [side * x, 0.07] },
            dir: Math.PI / 2 - sign * (1.22 - a), spread: 0, speed: (3.1 + 2.15 * f) * motion,
            gravity: 14 * motion, drag: 1.3, size: dust * (0.15 + 0.15 * f),
            sizeOver: u => 1 - u * u, color: ['core', 'accent', 'secondary'], glow: 0.42,
          });
        }
      }
    }
    fx.signal('land', land);
    fx.sound('whoosh', { at: launch, volume: 0.53, pitch: 1.18 });
    fx.sound('hit', { at: land, volume: 0.38, pitch: 0.87 });
    fx.feel({ at: land, shake: 0.08 });
  };
}

export default defineEffect({
  id: 'jump.mirrored-leaps', title: 'Mirrored leaps with matching dust', category: 'jump',
  use: 'Place midway between two jumpers at floor level for twin outward vaults with matched clouds at launch and landing.',
  find: {
    en: ['mirrored leaps with matching dust', 'synchronized twin jumps', 'paired vault trails', 'symmetric takeoff and landing puffs'],
    zh: ['镜像跳跃与对称扬尘', '双人同步起跳', '左右跳跃弧线', '成对落地烟尘'],
  },
  events: ['jump'], timing: 'once', duration: 1.35, center: [0, 0.95], extent: 2.74, extentMax: 3.7,
  kind: 'sweep', objects: [], elemental: true,
  params: {
    height: { default: 1.95, min: 0.95, max: 2.75, about: 'Height of both vaults above the floor.' },
    reach: { default: 1.63, min: 0.93, max: 2.15, about: 'Distance each jumper travels away from the center.' },
    gap: { default: 0.41, min: 0.25, max: 0.69, about: 'Starting distance of each leap from the midpoint.' },
    flight: { default: 0.73, min: 0.49, max: 0.84, about: 'Seconds from takeoff to the matched landing.' },
    width: { default: 0.22, min: 0.14, max: 0.31, about: 'Weight of the bright tips and their curved tracks.' },
    wake: { default: 0.57, min: 0.22, max: 0.72, about: 'Fraction of the jump traced behind each tip.' },
    dust: { default: 0.245, min: 0.15, max: 0.35, about: 'Size of the rolling puffs and loose grit.' },
    count: { default: 7, min: 4, max: 11, about: 'Number of dust lobes at each footfall.' },
    spread: { default: 3.4, min: 1.8, max: 4.6, about: 'Speed at which dust fans across the ground.' },
  },
  variants: {
    skip: { about: 'A quick low skip with broad tips and a brisk scuff.', speed: 1.23, params: { height: 1.12, width: 0.29, reach: 1.89, dust: 0.26, count: 5 } },
    moonbound: { about: 'High slow arcs leave long violet and mint wakes.', speed: 0.8, colors: ['#966bff', '#514fc2', '#65ffe3'], params: { height: 2.66, wake: 0.7, flight: 0.84 } },
    sandKick: { about: 'Wide amber vaults throw heavy fans of sand at both ends.', colors: ['#ffb951', '#c46432', '#ffeab9'], params: { reach: 2, spread: 4.5, dust: 0.34, count: 10, width: 0.27 } },
  },
  build: choreography(1), reduced: choreography(0.46),
});
