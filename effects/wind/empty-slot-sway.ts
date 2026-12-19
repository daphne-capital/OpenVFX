import { defineEffect, keys, TAU, type Fx } from '../../core/index.ts';
import { disc } from '../../shapes/basic.ts';
import { emptySlot } from '../../shapes/empty-slot-sway.ts';

type Control = 'count' | 'spacing' | 'height' | 'drop' | 'rim' | 'bevel' | 'sway' | 'gusts' | 'curl';

function rack(calm: boolean) {
  return function build(fx: Fx<Control>) {
    const { count, spacing, height, drop, rim, bevel, sway, gusts, curl } = fx.p as Record<Control, number>;
    const n = Math.round(count);
    const span = spacing * (n - 0.22) / 2;
    const phase = fx.rand.angle();
    const cycles = calm ? 1 : Math.round(gusts);
    const force = (calm ? 0.15 : 1) * Math.min(1.15, Math.sqrt(fx.intensity));
    const pivot = (height + drop) / 2;
    const half = height / 1.8;
    const depth = drop + height / 2;
    const close = { size: keys([0, 1], [0.12, 0.98], [0.62, 0]) };
    const wire = { size: keys([0, 1], [0.3, 0]), alpha: keys([0, 1], [0.24, 1], [0.32, 0]) };
    const gauge = fx.look.theme.pixel > 0 ? 0.14 : 0.098;

    // Each stroke unrolls towards the right and disappears before the phase wraps.
    for (let i = 0; i < 3; i++) {
      const offset = i / 3 + phase / TAU;
      const pass = (u: number) => (cycles * u + offset) % 1;
      fx.ribbon({
        name: 'gusts', color: ['secondary', 'primary', 'accent'], segments: 36, glow: 0.18,
        path(s, u) {
          const t = pass(u);
          const a = TAU * (s - t * 0.42 + offset);
          const x = span * (1.28 * (t - 0.5) + 0.76 * (s - 0.5));
          const y = -pivot - 0.34 - curl + 0.17 * (i - 1) + curl * Math.sin(a);
          return [x, y];
        },
        width: u => gauge * 1.65 * (calm ? 0.52 : force) * Math.sin(Math.PI * pass(u)),
        taper: s => Math.sin(Math.PI * s), close: wire,
      });
    }
    fx.ribbon({
      name: 'rail', segments: 12, color: ['secondary', 'primary', 'secondary'],
      path: s => [span * (2 * s - 1), pivot], width: gauge * 1.28, taper: () => 1, close: wire,
    });
    for (let i = 0; i < n; i++) {
      const x = spacing * (i - (n - 1) / 2);
      const lag = phase - i * 0.39 + fx.rand.range(-0.08, 0.08);
      const strength = sway * force * fx.rand.range(0.9, 1);
      const angle = (u: number) => {
        const a = TAU * u * cycles + lag;
        return strength * (0.2 + 0.68 * Math.sin(a) + 0.12 * Math.sin(2 * a - 0.8));
      };
      fx.ribbon({
        name: 'straps', color: ['accent', 'secondary', 'primary'], segments: 8, width: gauge,
        path(s, u) {
          const a = angle(u);
          const r = s * (drop + height * rim * 0.3);
          return [x + r * Math.sin(a), pivot - r * Math.cos(a)];
        },
        taper: s => 1 + 0.8 * s ** 4, close: wire,
      });
      fx.shape(disc, {
        name: 'rail', pos: [x, pivot], size: 0.135, color: 'secondary', color2: 'accent',
        p: { radius: 0.83, hole: -0.1, bloom: 0 }, close: { size: wire.size },
      });
      fx.shape(emptySlot, {
        name: 'slots', color: 'primary', color2: 'secondary', color3: 'accent',
        pos: u => [x + depth * Math.sin(angle(u)), pivot - depth * Math.cos(angle(u))],
        rot: angle, size: [spacing * 0.38, half], close,
        p: { rim, bevel, glint: u => 1.2 * Math.sin(TAU * cycles * u + lag - 0.6) * force },
      });
    }
    fx.sound('whoosh', { loop: true, volume: 0.11 });
  };
}

export default defineEffect({
  id: 'wind.empty-slot-sway', title: 'Empty slots swaying in the wind', category: 'wind',
  use: 'Centre on an unfilled inventory rack to rock each vacant slot as a breeze passes along the row.',
  find: {
    en: ['empty slots swaying in wind', 'swinging inventory slots', 'vacant equipment sockets', 'hanging empty frames', 'windblown slot row'],
    zh: ['空槽位随风摇摆', '摇晃的空物品栏', '风中摆动的空格子', '悬挂的空框', '空装备栏'],
  },
  events: ['weather.storm'], kind: 'hud', objects: ['rail', 'straps', 'slots'],
  timing: 'loop', duration: 5, attack: 0, release: 0.6, extent: 3.4, extentMax: 5.2,
  params: {
    count: { default: 4, min: 2, max: 5, about: 'Number of vacant sockets along the rack.' },
    spacing: { default: 1.48, min: 1.25, max: 1.8, about: 'Pitch of the slots and width of each frame.' },
    height: { default: 1.25, min: 0.88, max: 1.54, about: 'Outer height of the empty frames.' },
    drop: { default: 0.44, min: 0.26, max: 0.76, about: 'Strap length from rail to socket.' },
    rim: { default: 0.29, min: 0.2, max: 0.38, about: 'Thickness of the lip around the opening.' },
    bevel: { default: 0.24, min: 0.08, max: 0.42, about: 'Amount cut from the corners of each socket.' },
    sway: { default: 0.37, min: 0.12, max: 0.48, about: 'Peak swing from vertical in radians.' },
    gusts: { default: 2, min: 1, max: 4, about: 'Number of gust cycles every five seconds.' },
    curl: { default: 0.15, min: 0.05, max: 0.32, about: 'Height of the ripples tracing the passing air.' },
  },
  variants: {
    paired: { about: 'A pair of tall bronze sockets rocks gently on long straps.', params: { count: 2, height: 1.52, drop: 0.7, gusts: 1, sway: 0.2 }, colors: ['#e2a356', '#85463c', '#ffec9d'] },
    squall: { about: 'A sharp gust kicks five short slots across a close packed rack.', params: { count: 5, height: 0.94, spacing: 1.27, sway: 0.48, gusts: 4, curl: 0.3 } },
    jewel: { about: 'Three heavy gem settings with broad chamfers hang from a short rail.', params: { count: 3, spacing: 1.7, rim: 0.33, bevel: 0.42, drop: 0.28 }, colors: ['#61e4c3', '#31578d', '#fff4b2'] },
  },
  build: rack(false), reduced: rack(true),
});
