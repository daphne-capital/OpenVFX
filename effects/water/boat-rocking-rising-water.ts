import { defineEffect, ease, TAU } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { tideDinghy, tideSwell } from '../../shapes/water-boat-rocking-rising-water.ts';

type Params = 'rise' | 'boatSize' | 'rock' | 'cycles' | 'width' | 'swell' | 'ripples';

function tide(fx: Fx<Params>, calm: boolean) {
  const { rise, boatSize, rock, cycles, width, swell, ripples } = fx.p;
  const seed = (fx.rand.next() + fx.rand.next() + fx.rand.next()) * TAU;
  const k = Math.sqrt(fx.intensity);
  const scale = (u: number) => k * ease.smooth(Math.min(1, u / 0.12, Math.max(0, (0.975 - u) / 0.18)));
  const phase = (u: number) => seed + u * cycles * TAU * (calm ? 0.34 : 1);
  const level = (u: number) => rise * (ease.smooth(Math.min(1, u / 0.8)) - 0.65) * (calm ? 0.48 : 1);
  const wave = swell * (calm ? 0.33 : 1);
  const duration = fx.duration;

  // The bow and stern sample opposite sides of the same passing crest.
  const sea = (back: boolean) => {
    const span = width * (back ? 1 : 0.92);
    fx.shape(tideSwell, {
      name: back ? 'swell' : 'waterline', dur: duration,
      size: [u => span * scale(u), u => 0.76 * scale(u)],
      pos: u => [0, (level(u) + (back ? -0.045 : -0.23)) * scale(u)],
      color: back ? 'secondary' : 'primary', color2: back ? 'primary' : 'secondary', color3: 'core',
      glow: 0.06,
      p: {
        phase: u => phase(u) + (back ? 0.74 : 0),
        height: wave / 0.76, depth: u => (back ? 0.56 : 0.5 + 0.24 * ease.smooth(u)),
        span, rear: back ? 1 : 0,
      },
    });
  };

  sea(true);
  fx.shape(tideDinghy, {
    name: 'boat', dur: duration, size: u => 1.65 * boatSize * scale(u),
    pos: u => [0, (level(u) + 0.72 * wave * Math.sin(phase(u) - 0.24)) * scale(u)],
    color: 'accent', color2: 'core', color3: 'secondary', glow: 0.04,
    p: {
      roll: u => rock * (calm ? 0.24 : 1) * Math.cos(phase(u) - 0.44),
      flutter: u => phase(u) * 2,
    },
  });
  sea(false);

  for (let i = 0; i < Math.round(ripples * fx.intensity); i++) {
    const x = (fx.rand.next() - 0.5) * 1.36;
    const y = 0.035 + fx.rand.next() * 0.21;
    const offset = fx.rand.next() * TAU;
    const length = 0.06 + 0.12 * fx.rand.next();
    fx.ribbon({
      name: 'ripples', dur: duration, color: i % 3 ? 'core' : 'secondary',
      head: u => ease.smooth(Math.max(0, Math.min(1, (0.92 - u) / 0.16))),
      segments: 8,
      path: (s, u) => {
        const a = phase(u) + offset;
        return [
          (width * x + length * (2 * s - 1) + 0.07 * Math.cos(a)) * scale(u),
          (level(u) - 0.095 - y + 0.035 * Math.sin(a + s)) * scale(u),
        ];
      },
      width: u => scale(u) * (0.053 + 0.034 * Math.cos(phase(u) + offset)),
      taper: s => Math.sin(Math.PI * s), glow: 0.12,
    });
  }
  fx.sound('rain', { at: 0.06, volume: 0.24, pitch: 0.82 });
  fx.sound('whoosh', { at: duration * 0.36, volume: 0.22, pitch: 0.67 });
}

export default defineEffect({
  id: 'water.boat-rocking-rising-water',
  title: 'Boat rocking on rising water',
  category: 'water',
  use: 'Play at the middle of a flooding harbour to lift a little sailboat with the incoming tide.',
  find: {
    en: ['boat rocking rising water', 'sailboat bobbing on waves', 'incoming tide', 'dinghy rising with flood water'],
    zh: ['涨潮时摇晃的小船', '水位上升', '帆船随波起伏', '海浪托起小船'],
  },
  events: ['water.splash'],
  timing: 'once',
  duration: 3.4,
  extent: 2.1,
  extentMax: 2.75,
  center: [0, 0.24],
  kind: 'liquid',
  objects: ['boat'],
  elemental: true,
  params: {
    rise: { default: 1.15, min: 0.55, max: 1.6, about: 'Vertical distance the tide lifts the boat.' },
    boatSize: { default: 1, min: 0.75, max: 1.22, about: 'Size of the sailboat relative to the waves.' },
    rock: { default: 0.22, min: 0.07, max: 0.36, about: 'Peak roll angle in radians as each crest passes.' },
    cycles: { default: 3.2, min: 1.6, max: 4.5, about: 'Number of waves passing under the keel.' },
    width: { default: 2.06, min: 1.73, max: 2.66, about: 'Half the width of the rising water.' },
    swell: { default: 0.12, min: 0.055, max: 0.18, about: 'Height of the undulations across the surface.' },
    ripples: { default: 10, min: 4, max: 18, about: 'Number of broken reflections in the foreground.' },
  },
  variants: {
    sheltered: {
      about: 'A slow, gentle lift for a boat tied up in harbour.',
      speed: 0.78, params: { cycles: 1.8, rock: 0.08, swell: 0.06, rise: 0.62, boatSize: 1.16 },
    },
    stormSurge: {
      about: 'Choppy waves throw the boat high as a flood rushes in.',
      speed: 1.17, params: { cycles: 4.3, rock: 0.35, swell: 0.18, rise: 1.58, ripples: 17 },
    },
    distant: {
      about: 'A small boat rocks far out on a broad stretch of water.',
      scale: 0.78, params: { width: 2.58, boatSize: 0.76, ripples: 5 },
    },
    goldenFilm: {
      about: 'A thin, shimmering film of golden water rising smoothly without a boat.',
      colors: ['#ffd700', '#e6a817', '#ffe866', '#fff8c4'],
      alpha: 0.78,
      glow: 1.6,
      stretch: [1, 0.78],
      params: { rise: 1.58, swell: 0.06, cycles: 2.2, width: 2.28, ripples: 15 },
      parts: {
        boat: { off: true },
        swell: { alpha: 0.58 },
        waterline: { alpha: 0.82 },
        ripples: { glow: 1.85 },
      },
    },
  },
  build(fx) { tide(fx, false); },
  reduced(fx) { tide(fx, true); },
});
