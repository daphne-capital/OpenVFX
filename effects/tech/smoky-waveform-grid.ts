import { clamp01, defineEffect, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { scopeGrid, smokeSignal } from '../../shapes/smoky-waveform-grid.ts';

type Controls = 'span' | 'cells' | 'amplitude' | 'cycles' | 'harmonics' | 'smoke' | 'stroke' | 'sweeps';

function build(fx: Fx<Controls>) {
  const { span, cells, amplitude, cycles, harmonics, smoke, stroke, sweeps } = fx.p as Record<Controls, number>;
  const seed = fx.rand.next() * Math.PI * 2;
  const calm = fx.reduced;
  const w = span * Math.sqrt(fx.intensity);
  const size = [w, w * 0.5] as const;
  const close = { size: keys([0, 1], [0.24, 0.86], [0.61, 0.16], [0.75, 0]) };
  const phase = (u: number) => calm ? 0.19 * Math.sin(2 * Math.PI * u) : 2 * Math.PI * u * Math.round(sweeps);
  // A host can feed RMS loudness and treble energy independently, in 0..1.
  const level = (u: number) => clamp01(fx.input('level', calm ? 0.63 :
    0.71 + 0.19 * Math.cos(4 * Math.PI * u + seed) + 0.1 * Math.sin(10 * Math.PI * u)));
  const signal = {
    phase, seed, cycles,
    height: (u: number) => amplitude * level(u) * (calm ? 0.64 : 1),
    hiss: () => harmonics * clamp01(fx.input('treble', 0.75)),
    spread: (u: number) => smoke * (0.25 + level(u) * 0.9),
    pen: stroke,
  };
  fx.shape(scopeGrid, {
    name: 'grid', size, close, color: 'secondary', color2: 'primary', color3: 'accent',
    p: { cells: Math.round(cells), weight: 0.009 + stroke * 0.23 },
  });
  fx.shape(smokeSignal, {
    name: 'smoke', size, close, color: 'secondary', color2: 'primary', color3: 'accent',
    p: { ...signal, mist: 1 }, glow: 0.16,
  });
  fx.shape(smokeSignal, {
    name: 'trace', size, close, color: 'primary', color2: 'accent', color3: 'core',
    p: signal, glow: 0.65,
  });
  fx.sound('pop', { volume: 0.13, pitch: 1.25 });
}

export default defineEffect({
  id: 'tech.smoky-waveform-grid',
  title: 'Smoky waveform grid', category: 'tech', kind: 'hud', objects: [],
  use: 'Centre on an audio display and set live level and treble from 0 to 1 to drive the smoky oscilloscope trace.',
  find: {
    en: ['audio responsive smoky waveform grid', 'smoke oscilloscope', 'music visualizer', 'audio reactive vapor trail', 'sound wave monitor', 'oscillating signal'],
    zh: ['音频响应烟雾波形网格', '示波器', '音乐可视化', '声波轨迹', '声音波形图'],
  },
  events: ['ui.target'], timing: 'reactive', duration: 3, attack: 0.12, release: 0.48,
  extent: 3, extentMax: 4.5,
  params: {
    span: { default: 3, min: 1.8, max: 4.5, about: 'Half the width of the display in scene units.' },
    cells: { default: 6, min: 3, max: 9, about: 'Grid columns on either side of the centre, rounded to whole divisions.' },
    amplitude: { default: 0.8, min: 0.35, max: 0.91, about: 'Peak deflection as a fraction of the display half-height.' },
    cycles: { default: 4.6, min: 2, max: 7, about: 'Number of carrier waves across the scope.' },
    harmonics: { default: 0.19, min: 0, max: 0.34, about: 'Strength of fine ripples from treble, with 0 for a smooth wave.' },
    smoke: { default: 0.31, min: 0.13, max: 0.52, about: 'Width of the curling smoke left by a loud signal.' },
    stroke: { default: 0.026, min: 0.016, max: 0.046, about: 'Thickness of the trace and grid markings.' },
    sweeps: { default: 3, min: 1, max: 5, about: 'Whole carrier oscillations in three seconds, rounded to preserve the loop.' },
  },
  variants: {
    bass: { about: 'Broad, slow bass peaks stir a dense purple wake.', colors: ['#b367ff', '#5924ac', '#ff8ab9'], params: { cycles: 2.4, cells: 4, smoke: 0.46, sweeps: 1, stroke: 0.038 } },
    radio: { about: 'A fine green radio signal ripples rapidly over a close grid.', colors: ['#48ef9e', '#167754', '#dbff77'], params: { cells: 8, cycles: 6.4, harmonics: 0.3, smoke: 0.17, sweeps: 5 } },
    embers: { about: 'A free floating amber signal trails smoke without a measuring grid.', colors: ['#ff8536', '#b73631', '#ffe269'], params: { amplitude: 0.58, smoke: 0.5, stroke: 0.041 }, parts: { grid: { off: true } } },
  },
  build, reduced: build,
});
