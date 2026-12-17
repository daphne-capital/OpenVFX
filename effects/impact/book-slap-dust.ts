import { defineEffect, keys } from '../../core/index.ts';
import { slapBook } from '../../shapes/slap-book.ts';

export default defineEffect({
  id: 'impact.book-slap-dust',
  title: 'Book slap puff of dust',
  category: 'impact',
  use: 'Play at the centre of an old book as its cover slams shut and blows dust out between the pages.',
  find: {
    en: ['book slap puff of dust', 'slam a dusty book shut', 'old tome closing', 'dust bursting from pages', 'hardback cover clap'],
    zh: ['拍书扬尘', '猛地合上旧书', '书页扬起灰尘', '合书时喷出一团灰'],
  },
  events: ['hit.heavy'],
  timing: 'once', duration: 1.32, extent: 2.35, extentMax: 3.1,
  kind: 'vapour', objects: ['book'],
  params: {
    angle: { default: 0.86, min: 0.4, max: 1.18, about: 'Opening angle of the hard cover in radians before it snaps down.' },
    thickness: { default: 0.32, min: 0.19, max: 0.48, about: 'Depth of the stack of pages between the boards.' },
    shut: { default: 0.23, min: 0.15, max: 0.32, about: 'Seconds from the raised cover to the slap.' },
    count: { default: 9, min: 5, max: 16, about: 'Number of dust billows pushed from each edge.' },
    radius: { default: 0.28, min: 0.18, max: 0.4, about: 'Size of the individual rolling dust puffs.' },
    speed: { default: 5.5, min: 3.6, max: 7.4, about: 'Speed of the air squeezed out through the page edges.' },
    spread: { default: 0.41, min: 0.17, max: 0.75, about: 'Angle of the opening fan of dust on either side.' },
    flecks: { default: 13, min: 6, max: 22, about: 'Loose paper fibres and grains of grit thrown from each side.' },
  },
  variants: {
    attic: { about: 'A thick forgotten volume exhales a broad cloud of ochre dust.', colors: ['#c99454', '#744335', '#ead5a1', '#fff2c8'], params: { thickness: 0.46, count: 16, radius: 0.37, spread: 0.67 } },
    pocket: { about: 'A little notebook snaps closed with two short wisps.', scale: 0.75, speed: 1.22, params: { thickness: 0.19, speed: 3.8, count: 5, radius: 0.2, angle: 0.48 } },
    spellbook: { about: 'A violet grimoire sends a narrow spray of bright dust far across the desk.', colors: ['#7850db', '#452970', '#65e5df', '#ffdfa0'], params: { angle: 1.12, shut: 0.3, speed: 7.2, spread: 0.22, flecks: 22 } },
  },
  build(fx) {
    const { shut, angle, thickness, count, speed, radius, spread, flecks } = fx.p;
    const k = Math.sqrt(fx.intensity);
    const solid = fx.look.solid;
    const billow = radius * (1.8 - solid * 0.58);
    const bookLife = shut + 0.74;
    const thrust = speed * 1.68;
    for (const side of [-1, 1]) {
      const dir = side === 1 ? 0 : Math.PI;
      // More air escapes from the free edge than from the binding.
      const jet = side === 1 ? thrust : thrust * 0.87;
      fx.sprites({
        name: 'grit', at: shut + 0.018, sprite: 'mote', count: flecks * fx.intensity, emit: 0.074,
        dir: side === 1 ? 0.46 : Math.PI - 0.46, spread: spread + 0.25,
        speed: [jet * 0.58, jet * 1.12], drag: 4.4, gravity: 5.4, life: [0.34, 0.82],
        size: [0.028, 0.064 - 0.018 * solid], aspect: [1, 1.6], sizeOver: keys([0, 1], [0.46, 0.9], [1, 0]),
        color: ['accent', 'core', 'primary'], glow: 0.12,
      });
      // The closed boards mask the burst until it clears the page edges.
      fx.sprites({
        name: 'billows', at: shut, sprite: 'puff', count: count * fx.intensity, emit: 0.065,
        dir: dir + side * 0.08, spread, speed: [jet * 0.57, jet], drag: 4.6, gravity: -1.6,
        life: [0.48, 0.81], size: [billow * 0.62, billow * 1.14], aspect: [1, 1.25],
        sizeOver: keys([0, 0.14], [0.2, 0.78], [0.52, 1.15], [1, 0.64]),
        alpha: 0.63, alphaOver: keys([0, 1], [0.26, 0.92], [0.72, 0.28], [1, 0]),
        color: ['secondary', 'primary', 'accent'], glow: 0,
      });
      fx.sprites({
        name: 'jets', at: shut, sprite: 'puff', count: Math.ceil(count * 0.5) * fx.intensity,
        dir: dir - side * 0.12, spread: spread * 0.42, speed: [thrust * 0.83, thrust * 1.24], drag: 5.1, gravity: 0.65,
        life: [0.2, 0.37], size: [radius * 0.23, radius * 0.44], aspect: [1.7, 2.7],
        sizeOver: keys([0, 0.36], [0.32, 1], [1, 0.3]), alphaOver: keys([0, 1], [0.25, 1], [1, 0]),
        color: ['core', 'accent', 'primary'], glow: 0,
      });
    }
    fx.shape(slapBook, {
      name: 'book', dur: bookLife, color: 'primary', color2: 'secondary', color3: 'accent', glow: 0,
      size: u => 1.85 * k * (1 - Math.pow(Math.max(0, (u - 0.73) / 0.27), 2)),
      alpha: keys([0, 1], [0.74, 1], [1, 0]),
      p: {
        angle: u => {
          const t = u * bookLife;
          if (t < shut) return angle * (1 - (t / shut) ** 2.6);
          const bounce = Math.min(1, (t - shut) / 0.14);
          return angle * 0.075 * Math.sin(bounce * Math.PI);
        },
        thickness: u => thickness * (1 - 0.28 * Math.max(0, 1 - Math.abs(u * bookLife - shut) / 0.085)),
      },
    });
    fx.signal('slap', shut);
    fx.sound('hit', { at: shut });
    fx.feel({ at: shut, shake: 0.09 });
  },
});
