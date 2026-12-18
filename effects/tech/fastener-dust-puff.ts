import { defineEffect, ease, keys } from '../../core/index.ts';
import { fastenerSeat, fastenerLedge } from '../../shapes/fastener-seat.ts';

function draw(calm: boolean): Parameters<typeof defineEffect>[0]['build'] {
  return fx => {
    const p = fx.p;
    const k = Math.sqrt(fx.intensity);
    const power = calm ? 0.74 : 1;
    const hold = (u: number) => Math.max(0, Math.min(0.5 + u / 0.18, 1, (0.88 - u) / 0.24));
    fx.shape(fastenerLedge, {
      name: 'shelf', dur: 0.91, size: u => 1.43 * k * hold(u),
      color: 'secondary', color2: 'primary', color3: 'accent', glow: 0,
      p: { depth: 0.15 },
    });
    // Let the head mask the jets until they clear its rim, leaving the slot readable.
    for (const side of [-1, 1]) {
      const start = side > 0 ? 0.115 : 0.175;
      const dir = side > 0 ? 0.61 : Math.PI - 0.96;
      const speed = p.speed! * k * power;
      const size = p.size! * k * (1 + 0.63 * fx.look.edge);
      fx.sprites({
        name: 'powder', sprite: 'puff', at: start, emit: 0.095, count: p.count! * fx.intensity * 0.5,
        dir, spread: p.spread, speed: [speed * 0.75, speed], drag: 2.9, gravity: -1.5,
        life: [0.45, 0.64], size: [size * 0.64, size], aspect: [1, 1.4],
        sizeOver: keys([0, 0.22], [0.33, 1], [0.69, 1.15], [1, 0]),
        alphaOver: keys([0, 0.6], [0.17, 0.98], [0.55, 0.88], [1, 0]),
        color: ['secondary', 'primary', 'accent'], glow: 0,
      });
      fx.sprites({
        name: 'grit', sprite: 'mote', at: start, count: p.grit! * fx.intensity * 0.5,
        dir, spread: p.spread! + 0.24, speed: [speed * 0.92, speed * 1.48], gravity: 7, drag: 2.6,
        life: [0.34, 0.62], size: [0.036 * k, 0.077 * k], aspect: [1, 1.6],
        sizeOver: keys([0, 0.45], [0.16, 1], [0.62, 0.78], [1, 0]),
        color: ['core', 'accent', 'secondary'], glow: 0.08,
      });
    }
    fx.sprites({
      name: 'haze', sprite: 'puff', at: 0.16, emit: 0.08, count: p.count! * fx.intensity * 0.42,
      dir: 1.48, spread: p.spread! * 0.94, speed: [0.49 * p.speed! * k * power, 0.8 * p.speed! * k * power],
      drag: 2.55, gravity: -1.25, life: [0.46, 0.6],
      size: [0.77 * p.size! * k, 1.55 * p.size! * k], aspect: [1.1, 1.5],
      sizeOver: keys([0, 0.08], [0.47, 1.24], [0.75, 1.12], [1, 0]),
      alphaOver: keys([0, 0.35], [0.4, 0.76], [1, 0]),
      color: ['primary', 'accent', 'core'], glow: 0,
    });
    fx.shape(fastenerSeat, {
      name: 'fastener', dur: 0.91, size: u => p.radius! * k * hold(u),
      color: 'primary', color2: 'secondary', color3: 'core', glow: 0,
      p: {
        slot: p.slot!,
        turn: u => 0.43 - p.turn! * (calm ? 0.26 : 1) * ease.out(Math.min(1, Math.max(0, (u - 0.11) / 0.55))),
      },
    });
    fx.sound('hit', { at: 0.11, volume: 0.24, pitch: 1.32 });
  };
}

export default defineEffect({
  id: 'tech.fastener-dust-puff',
  title: 'Turning fastener dust puff',
  category: 'tech',
  use: 'Play at a screw head as it breaks loose and throws a puff of dust from the joint.',
  find: {
    en: ['turning fastener dust puff', 'dust from a turning screw', 'loosen a dusty bolt', 'screw head sheds grit'],
    zh: ['拧螺丝扬尘', '转动紧固件冒灰', '松开螺栓灰尘飞散'],
  },
  events: ['hit.light'],
  timing: 'once', duration: 1,
  extent: 1.62, extentMax: 2.26, center: [0, 0.26],
  kind: 'vapour', objects: ['fastener', 'shelf'],
  params: {
    radius: { default: 0.51, min: 0.35, max: 0.64, about: 'Size of the screw and the seat that releases the dust.' },
    turn: { default: 2.1, min: 0.65, max: 3.6, about: 'Clockwise travel of the slot in radians.' },
    slot: { default: 0.1, min: 0.06, max: 0.16, about: 'Half width of the screwdriver recess across the head.' },
    count: { default: 14, min: 7, max: 24, about: 'Number of loose rolls of dust in the puff.' },
    size: { default: 0.22, min: 0.13, max: 0.3, about: 'Width of the largest dust curls.' },
    speed: { default: 3.3, min: 1.8, max: 4.5, about: 'Speed of powder expelled from each side of the joint.' },
    spread: { default: 0.58, min: 0.18, max: 0.94, about: 'Angular spread of the two fans of loose powder.' },
    grit: { default: 17, min: 6, max: 29, about: 'Number of coarse grains shaken loose.' },
  },
  variants: {
    shelfPuff: {
      about: 'A small tan dust puff lifts from the edge of a shelf without a visible screw.',
      colors: ['#ba8654', '#764329', '#e1bc86', '#fff0c9'], parts: { fastener: { off: true } },
      params: { count: 10, size: 0.16, speed: 1.8, grit: 8, spread: 0.3 },
    },
    rustFlakes: {
      about: 'A stubborn rusty bolt breaks free in a wide shower of red grit.',
      colors: ['#dc8346', '#843d27', '#f3b354'], speed: 0.8,
      params: { turn: 0.9, radius: 0.61, count: 8, grit: 28, spread: 0.88, speed: 4.2 },
    },
    quickRelease: {
      about: 'A steel fastener spins out quickly in a billow of fine silver powder.',
      colors: ['#a2bec5', '#455569', '#cbe2e1'], speed: 1.45,
      parts: { shelf: { off: true }, grit: { off: true } }, params: { turn: 3.5, size: 0.29, count: 21 },
    },
  },
  build: draw(false),
  reduced: draw(true),
});
