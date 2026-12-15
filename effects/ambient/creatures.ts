import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import { burst, glow } from '../../shapes/basic.ts';
import { jetHaze } from '../../shapes/ambient-jet-haze.ts';

export default defineEffect({
  id: 'ambient.creatures',
  title: 'Beetle pop',
  category: 'ambient',
  source: 'creatures/beetle-pop',
  use: 'A small creature, such as a bombardier beetle, fires hot pulses of spray from its tail at a threat. Play it at the tail; the jets leave along +x, so turn it with `rot` to face the threat.',
  find: {
    en: ['beetle pop', 'bombardier beetle', 'creature spray', 'insect spray', 'hot gas jet', 'defensive spray', 'tail jet', 'puff of gas', 'bug spray'],
    zh: ['甲虫喷射', '屁步甲', '防御喷雾', '热气喷射', '虫子喷气', '尾部喷射'],
  },
  events: ['attack.melee', 'attack.shoot'],
  timing: 'once',
  duration: 1.5,
  extent: 2.4,
  center: [1.1, 0],
  // At popSpeed 22 the jets fly about 3 units, and at hazeSpread 1.8 the clouds bloom to about 4, over 3 pulses.
  extentMax: 4.4,
  elemental: true,
  needs: ['scene-image'],
  params: {
    jets: { default: 2, min: 1, max: 3, about: 'How many hot pulses the creature fires, one after another.' },
    gap: { default: 0.2, min: 0.1, max: 0.24, about: 'Seconds between one pulse and the next.' },
    popSpeed: { default: 13, min: 7, max: 22, about: 'Speed of each jet in units per second: how far the hot spray reaches before it blooms.' },
    jetSpread: { default: 0.2, min: 0.05, max: 0.6, about: 'Width of each jet in radians: a thin needle of spray at the low end, a fan at the high end.' },
    hazeSpread: { default: 1, min: 0.6, max: 1.8, about: 'How wide each cloud blooms and how far its heat shimmer reaches.' },
    cloud: { default: 12, min: 5, max: 24, about: 'How many puffs make each cloud: few is wispy, many is dense.' },
    droplets: { default: 5, min: 0, max: 14, about: 'How many scalding droplets fall out of each pulse; 0 for none.' },
    flash: { default: 1, min: 0.5, max: 1.6, about: 'Size of the pale flash at the tail when a pulse fires.' },
  },
  variants: {
    mini: {
      about: 'A tiny insect puffing a thin jet: small, quick and sparse, with no droplets.',
      scale: 0.65, params: { jets: 1, popSpeed: 10, hazeSpread: 0.7, cloud: 6, droplets: 0 },
    },
    barrage: {
      about: 'A frantic beetle firing three pulses close together, each a wide fan of spray.',
      params: { jets: 3, gap: 0.1, jetSpread: 0.4, cloud: 10, droplets: 8 },
    },
    toxic: {
      about: 'A toxic green spray from a swamp creature: a thick, lingering cloud with heavy droplets.',
      colors: { primary: '#7dff3a', secondary: '#2f8f2a', accent: '#d8ff7a', core: '#f6ffe0' },
      params: { cloud: 20, hazeSpread: 1.4, droplets: 10, popSpeed: 10 },
    },
    steam: {
      about: 'A hissing jet of pale steam: one long, fast pulse that opens into a wide soft cloud and drops nothing.',
      colors: ['#e8f4ff', '#a9c8e6', '#ffffff'],
      params: { jets: 1, popSpeed: 20, hazeSpread: 1.6, cloud: 22, droplets: 0, flash: 0.6 }, parts: { flash: { opacity: 0.5 } },
    },
  },
  build(fx) {
    const k = Math.sqrt(fx.intensity);
    const n = Math.max(1, Math.round(fx.p.jets));
    const H = fx.p.hazeSpread;
    // Flat themes enlarge small marks to read; the clouds are big already, so keep part of that off them.
    const P = H / Math.sqrt(fx.look.chunk);
    const sway = fx.rand.range(-0.07, 0.07);

    for (let i = 0; i < n; i++) {
      const t = i * fx.p.gap;
      const aim = sway * (i % 2 === 0 ? 1 : -1) * (1 + i * 0.3);

      // The pale flash at the tail as the pulse fires.
      if (fx.look.edge > 0.2) fx.shape(glow, {
        name: 'flash', at: t, dur: 0.1, size: ramp(0.6 * fx.p.flash * k, 1.3 * fx.p.flash * k, ease.outExpo), pos: [0.35, 0],
        color: 'core', color2: 'accent', alpha: fall(0.2), glow: 1, p: { power: 1.4 },
      });
      fx.shape(burst, {
        name: 'flash', at: t, dur: 0.09, size: ramp(0.35 * fx.p.flash * k, 0.8 * fx.p.flash * k, ease.outExpo), pos: [0.35, 0], rot: aim,
        color: 'core', color2: 'primary', alpha: fall(0.3), glow: 0.9, p: { spikes: 6, sharp: 2.4, inner: ramp(0.3, 0.1), jitter: 0.4 },
      });

      // The jet itself: fast pale streaks that stop short as the air drags them down.
      fx.sprites({
        name: 'jet', sprite: 'spark', at: t, count: 10 * fx.intensity, emit: 0.03, life: [0.16, 0.3],
        dir: aim, spread: fx.p.jetSpread, speed: [fx.p.popSpeed * 0.55, fx.p.popSpeed], drag: 4.5,
        size: [0.06, 0.1], aspect: [4, 8], sizeOver: fall(0.3), color: ['core', 'primary', 'secondary'], glow: 1,
      });

      // The bloom: the jet opens into a short cloud that thins and is gone inside a second.
      fx.sprites({
        name: 'cloud', sprite: 'puff', at: t + 0.08, count: fx.p.cloud * fx.intensity, emit: 0.06, life: [0.5, 0.8],
        from: { shape: 'disc', r: 0.3 * H, at: [1.2 + 0.5 * i, 0] }, dir: aim, spread: 1.4 + fx.p.jetSpread,
        speed: [0.5 * H, 1.6 * H], drag: 2.5,
        size: [0.45 * P, 0.75 * P], sizeOver: ramp(0.5, 1.8, ease.outCubic), rot: [0, 6.28], spin: [-0.8, 0.8],
        color: ['primary', 'secondary', 'secondary', 'accent'], alphaOver: keys([0, 0.9], [0.35, 0.7], [1, 0]), glow: 0.55,
      });
      // A hotter heart inside the cloud that cools quickly.
      fx.sprites({
        name: 'cloud', sprite: 'puff', at: t + 0.06, count: fx.p.cloud * 0.4 * fx.intensity, emit: 0.04, life: [0.25, 0.4],
        from: { shape: 'disc', r: 0.15 * H, at: [0.9 + 0.5 * i, 0] }, dir: aim, spread: 0.8 + fx.p.jetSpread,
        speed: [0.3 * H, 1 * H], drag: 3,
        size: [0.28 * P, 0.45 * P], sizeOver: ramp(0.6, 1.3, ease.outCubic), rot: [0, 6.28],
        color: ['core', 'core', 'accent'], alphaOver: fall(0.3), glow: 0.9,
      });

      // Scalding droplets flung out of the pulse, falling as they cool.
      if (fx.p.droplets >= 1) {
        fx.sprites({
          name: 'droplets', sprite: 'mote', at: t + 0.02, count: fx.p.droplets * fx.intensity, emit: 0.05, life: [0.35, 0.6],
          dir: aim, spread: 0.8 + fx.p.jetSpread, speed: [fx.p.popSpeed * 0.15, fx.p.popSpeed * 0.4], drag: 2.5, gravity: 5,
          size: [0.05, 0.09], sizeOver: fall(0.5), color: ['secondary', 'secondary', 'primary'], glow: 0.8,
        });
      }

      // Hot air trembling over the spot the jet has just crossed. Only where the host hands over its picture.
      fx.post(jetHaze, {
        name: 'cloud', anchored: true, at: t + 0.04, dur: 0.6, alpha: keys([0, 0], [0.15, 1], [1, 0]), fallback: 'none',
        p: { width: 1.5 * H * k, height: 0.9 * H * k, reach: (1.2 + 0.5 * H + 0.5 * i) * k, amount: 0.05 * k },
      });

      fx.light({ name: 'light', at: t, dur: 0.3, color: 'accent', radius: 3 * H * k, intensity: keys([0, 1.4], [0.2, 0.7], [1, 0]) });
      fx.sound('pop', { at: t });
    }
    fx.feel({ shake: 0.05 });
  },
});
