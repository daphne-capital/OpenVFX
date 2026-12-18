import { defineEffect, keys } from '../../core/index.ts';
import { wicker, wickerBead } from '../../shapes/wicker-drip.ts';

export default defineEffect({
  id: 'ambient.wicker-drip',
  title: 'Water dripping from wicker',
  category: 'ambient',
  use: 'Place the origin on the lower edge of a rain-soaked basket or woven awning when a light tap shakes the water loose.',
  find: {
    en: ['wet woven wood dripping beads', 'wicker drips', 'water drops on basket weave', 'soaked wooden slats', 'rainwater dripping off cane'],
    zh: ['湿木编织物滴水', '藤篮滴水', '竹编上的水珠', '木条渗水', '雨水滴落'],
  },
  events: ['hit.light'],
  timing: 'once',
  duration: 2.8,
  extent: 1.85,
  extentMax: 2.35,
  kind: 'drops',
  objects: ['wicker'],
  params: {
    span: { default: 1.55, min: 0.95, max: 2.05, about: 'Half the width of the wet edge.' },
    height: { default: 0.92, min: 0.6, max: 1.3, about: 'Depth of the three courses of bent wood.' },
    weave: { default: 9, min: 5, max: 15, about: 'Number of upright splints crossing the band.' },
    count: { default: 5, min: 1, max: 8, about: 'Number of beads collecting along the edge.' },
    dropSize: { default: 0.152, min: 0.105, max: 0.205, about: 'Radius of a full bead before it breaks loose.' },
    formTime: { default: 0.76, min: 0.45, max: 1.1, about: 'Seconds a bead clings before it pulls free.' },
    fallSpeed: { default: 6.1, min: 3.2, max: 7.5, about: 'Downward acceleration of the detached beads.' },
  },
  variants: {
    slowDark: {
      about: 'A single dark bead hangs and drops slowly from a narrow strip of stained wood.',
      speed: 0.55, colors: ['#776088', '#423856', '#35263f', '#bbb2d1'],
      params: { span: 0.95, height: 0.6, weave: 5, count: 1, formTime: 1.1, dropSize: 0.205, fallSpeed: 4.5 },
      parts: { dew: { off: true }, drops: { colors: { accent: '#68547c' } } },
    },
    honeyCane: {
      about: 'Large amber drops gather under a tightly woven strip of golden cane.',
      colors: ['#aa591f', '#532b18', '#ffb536', '#fff2a2'],
      params: { count: 3, weave: 13, height: 0.7, dropSize: 0.2, fallSpeed: 3.6 },
    },
    siltFlap: {
      about: 'A heavy bead of brown silt hangs from a closed woven flap before dropping away.',
      colors: ['#52605b', '#394442', '#90704c', '#a48865'], speed: 0.65,
      params: { span: 1.12, height: 1.18, weave: 15, count: 1, dropSize: 0.205, formTime: 1.1, fallSpeed: 3.6 },
      parts: {
        dew: { off: true }, wicker: { colors: { accent: '#53625c' } },
        beads: { colors: { secondary: '#57412e' } }, drops: { size: 1.45, colors: { accent: '#b48b5d' } },
      },
    },
    downpour: {
      about: 'A broad rain-soaked screen sheds a quick row of small blue drops.',
      colors: ['#738c9b', '#21364d', '#49bdff', '#dafbff'], speed: 1.25,
      params: { span: 1.8, count: 8, weave: 11, dropSize: 0.12, formTime: 0.5, fallSpeed: 7.2 },
    },
  },
  build(fx) {
    const { span, height, weave, dropSize, formTime, fallSpeed } = fx.p;
    const count = Math.min(9, Math.max(1, Math.round(fx.p.count * Math.sqrt(fx.intensity))));
    const open = keys([0, 0.01], [0.09, 1], [0.81, 1], [0.98, 0]);
    fx.shape(wicker, {
      name: 'wicker', dur: 2.7, size: Math.max(span, height) + 0.1, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      p: { span: u => span * Math.max(0.001, open(u)), height: u => height * Math.max(0.001, open(u)),
        weave: Math.round(weave), wet: keys([0, 0.2], [0.34, 1], [0.7, 0.6], [1, 0.1]) },
    });
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) / count - 0.5) * 1.78;
      const x = span * t;
      const lip = 0.08 * t * t;
      const r = dropSize * fx.rand.range(0.76, 1.06);
      const at = 0.2 + (count === 1 ? 0 : ((i * 0.618 + 0.29) % 1) * 0.73);
      const hold = formTime * fx.rand.range(0.83, 1);
      const y = lip - 1.68 * r;
      const grow = keys([0, 0], [0.26, 0.55], [0.74, 0.93], [1, 1]);
      const pull = keys([0, 0], [0.64, 0.55], [0.88, 1.05], [1, 1.68]);
      fx.shape(wickerBead, {
        name: 'beads', at, dur: hold, size: 2 * r, pos: [x, lip - 0.9 * r],
        color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
        p: { radius: u => r * grow(u), y: u => r * (0.9 - pull(u)), neck: u => r * pull(u) },
      });
      if (i % 2 === 0) fx.shape(wickerBead, {
        name: 'dew', at: 0.22, dur: 2.05, size: 0.78 * r, pos: [x + r * 0.61, lip + height * fx.rand.range(0.14, 0.76)],
        color: 'accent', color2: 'secondary', color3: 'core', glow: 0,
        p: { radius: u => r * 0.56 * open(u), neck: 0 },
      });
      fx.sprites({
        name: 'drops', at: at + hold, count: 1, from: { shape: 'point', at: [x, y] }, sprite: 'mote', life: 0.7,
        gravity: fallSpeed, speed: 0, size: r / fx.look.chunk, aspect: 1.28, rot: Math.PI / 2,
        sizeOver: keys([0, 1], [0.59, 0.96], [0.82, 0.68], [1, 0]),
        color: 'accent', glow: 0,
      });
      fx.sound('drip' as Parameters<typeof fx.sound>[0], { at: at + hold, volume: 0.25, pitch: 1.15 - r });
    }
  },
});
