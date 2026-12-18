import { defineEffect, ease, fade, keys, type Fx } from '../../core/index.ts';
import { sealDoor, sealLight, lockBand, lockShine } from '../../shapes/door-ring.ts';

type Controls = 'radius' | 'width' | 'travel' | 'span' | 'boards' | 'glints' | 'flare' | 'spread';

function unlock(fx: Fx<Controls>, calm: boolean) {
  const { radius, width, travel, span, boards, glints, flare, spread } = fx.p;
  const scale = Math.sqrt(fx.intensity);
  const box = (radius + Math.max(flare, 1.6 * width) + 0.1) * scale;
  const angle = fx.rand.range(0.25, 1.2);
  const turn = (u: number) => angle + (calm ? 0.04 : 0.82) * ease.out(u);
  const distance = (u: number) => radius * (calm ? 0.62 + 0.1 * u : 0.13 + 0.87 * ease.out(Math.min(1, u * 1.14)));
  const front = (u: number) => distance(u) * scale / box;
  const gauge = (u: number) => width * scale / box * (1.23 - 0.6 * u);
  const life = travel + 0.12;
  const arch = 1.9 * scale;
  const settle = keys([0, 0.8], [0.1, 1], [0.66, 1], [0.88, 0.24], [0.91, 0], [1, 0]);
  fx.shape(sealDoor, {
    name: 'door', dur: life, size: u => arch * settle(u), glow: 0,
    color: 'secondary', color2: 'primary', color3: 'accent',
    p: { span, boards: Math.round(boards), wave: u => distance(Math.max(0, (life * u - 0.08) / travel)) / 1.9 },
  });
  fx.shape(sealLight, {
    name: 'radiance', at: 0.08, dur: travel, size: box,
    color: 'accent', color2: 'secondary', glow: 0.62, alpha: fade(0.13, 0.41),
    p: { radius: front, width: u => gauge(u) * spread, silver: fx.recoloured('radiance') ? 0 : 0.74 },
  });
  fx.shape(lockBand, {
    name: 'ring', at: 0.08, dur: travel, size: box,
    color: 'primary', color2: 'secondary', color3: fx.recoloured('ring') ? 'core' : 'light', glow: 0.08, alpha: fade(0.07, 0.53),
    p: { radius: front, width: gauge, turn, silver: fx.recoloured('ring') ? 0 : 0.92 },
  });
  const sparkle = keys([0, 0], [0.19, 0.75], [0.37, 0.48], [0.6, 1], [0.91, 0], [1, 0]);
  fx.shape(lockShine, {
    name: 'glints', at: 0.08, dur: travel, size: box,
    color: fx.recoloured('glints') ? 'core' : 'light', color2: 'accent', glow: 0.46,
    p: { radius: front, turn, rays: Math.round(glints), flare: u => 0.0001 + flare * scale / box * sparkle(u) },
  });
  fx.sound('chime' as Parameters<typeof fx.sound>[0], { at: 0.08, pitch: 0.86, volume: 0.6 });
}

export default defineEffect({
  id: 'light.door-ring',
  title: 'Silver ring expanding on a door',
  category: 'light',
  use: 'Place at the keyhole of a newly unlocked door to send a polished ring of light across its face.',
  find: {
    en: ['silver ring expanding on door', 'unlock door pulse', 'silver circle on a gate', 'keyhole light wave'],
    zh: ['门上扩散的银色光环', '解锁门扉', '锁孔光波', '大门银环'],
  },
  events: ['achievement'],
  timing: 'once', duration: 1.48,
  extent: 2.14, extentMax: 2.94,
  kind: 'rings', objects: ['door'],
  params: {
    radius: { default: 1.76, min: 1.12, max: 2.36, about: 'Distance the silver band reaches from the lock.' },
    width: { default: 0.185, min: 0.085, max: 0.24, about: 'Thickness of the reflective rim.' },
    travel: { default: 1.18, min: 0.72, max: 1.32, about: 'Seconds for the ring to spread and dissolve.' },
    span: { default: 0.57, min: 0.44, max: 0.72, about: 'Half-width of the doorway relative to its height.' },
    boards: { default: 3, min: 2, max: 5, about: 'Number of inset boards on each door leaf.' },
    glints: { default: 4, min: 2, max: 8, about: 'Number of glints travelling around the bevel.' },
    flare: { default: 0.26, min: 0.14, max: 0.4, about: 'Length of the sharp rays on the silver edge.' },
    spread: { default: 1.58, min: 1.16, max: 2.24, about: 'Width of the light spilling past the metal.' },
  },
  variants: {
    glowingRing: { about: 'A standalone luminous blue ring expands over the game scene without the door.',
      colors: ['#75edff', '#3653bc', '#21acff', '#efffff'], parts: { door: { off: true }, glints: { off: true } },
      params: { spread: 2.16, width: 0.13 } },
    royalSeal: { about: 'A gold seal with eight bright facets spreads slowly over a wide violet gate.',
      colors: ['#ffbc48', '#53276e', '#e88028', '#fff8bf'], speed: 0.82,
      params: { span: 0.7, boards: 5, glints: 8, width: 0.21, radius: 2.14 } },
    quickLatch: { about: 'A small green pulse with twin glints marks a fast latch release.',
      colors: ['#8df6be', '#164450', '#27c785', '#f0ffdf'],
      params: { radius: 1.13, span: 0.46, travel: 0.74, glints: 2, boards: 2, width: 0.1 } },
  },
  build(fx) { unlock(fx, false); },
  reduced(fx) { unlock(fx, true); },
});
