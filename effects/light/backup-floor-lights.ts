import { defineEffect, keys } from '../../core/index.ts';
import { floorPocket, floorSpill, floorTube } from '../../shapes/backup-floor-lights.ts';

export default defineEffect({
  id: 'light.backup-floor-lights',
  title: 'Backup floor lights flick on',
  category: 'light', kind: 'lamprow', objects: ['sockets'],
  use: 'Place at the centre of an evacuation aisle during a blackout and stop when normal lighting returns.',
  find: {
    en: ['backup floor lights flick on', 'emergency floor lighting kicks in', 'recessed aisle lamps switch on together', 'blackout standby lights'],
    zh: ['备用地灯突然亮起', '应急照明启动', '停电后地面灯同时亮起', '走道灯闪亮'],
  },
  events: ['objective'],
  timing: 'sustained', duration: 1, release: 0.42,
  extent: 2.15, extentMax: 3.1,
  params: {
    pairs: { default: 3, min: 2, max: 5, about: 'Opposing pairs of lights on the same circuit.' },
    span: { default: 1.27, min: 0.9, max: 1.8, about: 'Distance from the aisle centre to either row.' },
    depth: { default: 1.35, min: 1, max: 2.1, about: 'Distance to the first and last pairs along the aisle.' },
    length: { default: 0.44, min: 0.27, max: 0.55, about: 'Half length of a strip, limited by the spacing of its neighbours.' },
    width: { default: 0.18, min: 0.12, max: 0.26, about: 'Half width of each recessed fitting.' },
    throw: { default: 0.96, min: 0.54, max: 1.26, about: 'Reach of the light cast across the floor in aisle half widths.' },
    ignition: { default: 0.38, min: 0.24, max: 0.72, about: 'Seconds from the first relay click until the power settles.' },
  },
  variants: {
    evacuation: { about: 'A long row of short amber lamps marks an evacuation lane.', colors: ['#ff8516', '#9a3217', '#ffd549'], params: { pairs: 5, depth: 2, length: 0.3, span: 1.05 } },
    airlock: { about: 'Two broad blue pairs snap on beside an airlock.', colors: ['#35bcff', '#25449d', '#50ffed'], params: { pairs: 2, depth: 1, width: 0.26, length: 0.55, ignition: 0.25 } },
    lowBattery: { about: 'Thin red strips sputter to life with little light reaching the walkway.', colors: ['#ff3425', '#801538', '#ff9352'], params: { ignition: 0.7, width: 0.13, throw: 0.55 }, parts: { spill: { opacity: 0.58 } } },
  },
  build(fx) {
    const { pairs, span, depth, length, width, throw: reach, ignition } = fx.p as Record<
      'pairs' | 'span' | 'depth' | 'length' | 'width' | 'throw' | 'ignition', number>;
    const count = Math.round(pairs);
    const spacing = 2 * depth / (count - 1);
    const h = Math.min(length, spacing * 0.43);
    const fade = keys([0, 1], [0.22, 0.9], [0.68, 0], [1, 0]);
    const shut = keys([0, 1], [0.32, 1], [0.56, 0.58], [0.69, 0], [1, 0]);
    // Close the carrier quads too, so a game swapping in its own artwork gets an ending.
    const release = keys([0, 1], [0.69, 1], [0.91, 0], [1, 0]);
    const power = Math.min(1, Math.sqrt(fx.intensity));
    const beam = span * reach;
    const carrier = span + 1.6 * width;
    const field = span + 0.44 * beam;
    for (let i = 0; i < count; ++i) {
      const pos = [0, i * spacing - depth] as const;
      const focus = 0.21 + fx.rand.next() * 0.17;
      const strength = 0.86 + fx.rand.next() * 0.14;
      // Both sides share a relay. Ballast delays are independent of position down the aisle.
      const circuit = { ignition, lag: fx.rand.next() * 0.04, calm: fx.reduced ? 1 : 0, power, closing: 1 };
      const close = { size: release, p: { closing: fade } };
      fx.shape(floorSpill, {
        name: 'spill', space: 'ground', pos, size: [field, h * 1.72], close,
        color: 'primary', color2: 'secondary', color3: 'accent', glow: 0.84,
        p: { ...circuit, centre: span / field, reach: beam * strength / field },
      });
      fx.shape(floorPocket, {
        name: 'sockets', space: 'ground', pos, size: [carrier, h * 1.14],
        close: { size: release, p: { closing: shut } }, color: 'secondary', color2: 'primary', color3: 'accent',
        p: { centre: span / carrier, width: width / carrier, closing: 1 },
      });
      fx.shape(floorTube, {
        name: 'lamps', space: 'ground', pos, size: [carrier, h * 0.92], close,
        color: 'accent', color2: 'core', color3: 'primary', glow: 0.64,
        p: { ...circuit, centre: span / carrier, width: width * 0.65 / carrier, focus },
      });
    }
    fx.sound('hit', { at: ignition * 0.14, volume: 0.22, pitch: 1.45 });
    fx.sound('hit', { at: ignition * 0.7, volume: 0.35, pitch: 0.85 });
  },
});
