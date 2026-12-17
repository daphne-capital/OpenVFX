import { bump, defineEffect, ease, fade, fall, keys, ramp } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';
import { doveFlock } from '../../shapes/ambient-doves.ts';

// A shot cracks (a flash and a ring at the eave), a short beat later the doves erupt and scatter in slow motion,
// shedding feathers that sink after them.
const DURATION = 3.6;
const EAVE: [number, number] = [-0.9, -1.3];

export default defineEffect({
  id: 'ambient.hong-kong-action',
  title: 'Dove burst',
  category: 'ambient',
  kind: 'flock',
  objects: ['doves'],
  source: 'hong-kong-action/dove-burst',
  use: 'A flock of white doves bursts from one spot and scatters in slow motion, shedding feathers, after a shot or a shock. Place it at the eave, ledge or doorway they fly from.',
  find: {
    en: ['dove burst', 'doves', 'birds scatter', 'flock', 'white doves', 'slow motion birds', 'action movie', 'pigeons take off', 'feathers'],
    zh: ['鸽子飞散', '白鸽', '鸟群惊飞', '慢动作', '羽毛', '枪声惊鸟'],
  },
  events: ['scene.change', 'victory'],
  timing: 'once',
  duration: DURATION,
  extent: 3.4,
  // At the longest reach the farthest bird is about 3.4 units from the eave, which sits 1.6 units off the centre.
  extentMax: 4.4,
  params: {
    birdCount: { default: 6, min: 3, max: 8, about: 'How many doves; rounded to a whole number.' },
    burstDelay: { default: 0.2, min: 0.05, max: 0.8, about: 'Seconds between the shot and the doves taking off.' },
    featherSpread: { default: 2, min: 0.8, max: 3.2, about: 'How wide the flock fans out, in radians; larger throws them to both sides.' },
    flightReach: { default: 2.8, min: 1.6, max: 3, about: 'How far the farthest dove gets before it fades, in units.' },
    birdSize: { default: 0.85, min: 0.5, max: 1.2, about: 'Length of each dove, in units.' },
    flapRate: { default: 3, min: 1.5, max: 6, about: 'Wing beats a second; low is a slow-motion drift.' },
    flightTime: { default: 2.4, min: 1.4, max: 3, about: 'How long the scatter lasts, in seconds; longer is slower motion.' },
    feathers: { default: 14, min: 0, max: 36, about: 'How many loose feathers they shed; 0 for none.' },
    shock: { default: 1, min: 0.4, max: 1.8, about: 'Size of the flash and ring at the shot; 2 is twice as wide.' },
  },
  variants: {
    dusk: {
      about: 'Warm amber and rose doves with extra feathers, for a sunset rooftop.',
      colors: ['#ffb066', '#ff6e8a', '#fff0d6'], params: { feathers: 26, flapRate: 2.4 },
    },
    startled: {
      about: 'A fast, wide panic of many beating wings, over almost at once.',
      params: { birdCount: 8, featherSpread: 3, flapRate: 5.5, flightTime: 1.5, flightReach: 3 }, speed: 1.2,
    },
    trio: {
      about: 'Just three large doves drifting upward in a narrow fan, for a calm or solemn beat.',
      params: { birdCount: 3, featherSpread: 1, birdSize: 1.1, flapRate: 2, feathers: 8, shock: 0.5 },
    },
    slowMo: {
      about: 'Very slow, wide, lingering flight with a heavy ring at the shot and a long fall of feathers.',
      params: { flapRate: 1.7, flightTime: 3, burstDelay: 0.45, shock: 1.5, feathers: 30 }, speed: 0.9, volume: 0.8,
    },
    flockOnly: {
      about: 'Only the doves, with no flash, ring or feathers, to lay over a scene that has its own gunshot.',
      parts: { shot: { off: true }, feathers: { off: true } }, params: { birdSize: 1 },
    },
    sunGlint: {
      about: 'Bright gold-white doves beating their wings fast and glowing, with no shot, like sunlight flashing off the wings.',
      colors: ['#fff3c4', '#ffd36a', '#ffffff'], glow: 1.6, parts: { shot: { off: true } },
      params: { flapRate: 5, birdSize: 1, feathers: 6, birdCount: 7 },
    },
  },
  build(fx) {
    const flat = fx.look.solid > 0;
    const delay = fx.p.burstDelay;
    const fly = Math.min(fx.p.flightTime, DURATION - delay - 0.1);
    const reach = fx.p.flightReach;
    const shock = fx.p.shock;
    const flap = fx.p.flapRate;

    // The shot: a flash and a ring at the eave.
    if (flat) {
      fx.shape(solidRing, {
        name: 'shot', dur: 0.32, pos: EAVE, size: 1.3 * shock, color: 'core', color2: 'secondary', glow: 0,
        p: { radius: ramp(0.12, 0.85, ease.outCubic), width: ramp(0.28, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'shot', dur: 0.4, pos: EAVE, size: 1.3 * shock, color: 'core', color2: 'secondary', alpha: fall(0.2), glow: 1,
        p: { radius: ramp(0.12, 0.85, ease.outCubic), width: ramp(0.2, 0.03) },
      });
      fx.sprites({
        name: 'shot', sprite: 'glow', count: 1, life: 0.22, from: { shape: 'point', at: EAVE }, size: 0.9 * shock, sizeOver: ramp(0.5, 1, ease.out),
        color: 'core', alphaOver: fall(0), glow: 1,
      });
    }

    // The flock. flight runs over `fly` seconds, quick at the start and settling, so the birds seem to hang.
    const flightAt = (u: number): number => Math.max(0, Math.min(1, (u * (DURATION - delay) - 0) / fly));
    fx.shape(doveFlock, {
      name: 'doves', at: delay, dur: DURATION - delay, size: 4.4, color: 'core', color2: 'accent', color3: 'secondary',
      alpha: (u) => {
        const end = Math.min(1, fly / (DURATION - delay));
        const k = (u - end * 0.62) / Math.max(0.05, 1 - end * 0.62);
        return k <= 0 ? 1 : Math.max(0, 1 - k * 1.6);
      },
      p: {
        flight: flightAt, birds: Math.round(fx.p.birdCount), spread: fx.p.featherSpread, reach, size: fx.p.birdSize,
        flap, scale: 1, span: 4.4, ex: EAVE[0], ey: EAVE[1], aim: 1.4,
      },
    });

    // Feathers shed along the way; they tumble and sink with the game's gravity.
    fx.sprites({
      name: 'feathers', sprite: 'shard', at: delay + 0.05, dur: DURATION - delay - 0.05, count: fx.p.feathers * fx.intensity, emit: 0.8,
      life: [1.0, 1.7], from: { shape: 'disc', r: 0.4, at: EAVE }, dir: Math.PI / 2, spread: 2.6, speed: [0.6, 0.35 * reach + 1], drag: 2.2, gravity: 0.7,
      size: [0.06, 0.11], aspect: [1.8, 3], rot: [0, 6.28], spin: [-4, 4], sizeOver: flat ? keys([0, 1], [0.6, 0.8], [0.62, 0]) : fade(0.1, 0.5),
      color: ['core', 'primary', 'secondary', 'accent'], glow: 0.5, alphaOver: flat ? 1 : fall(0.4),
    });
    fx.sprites({
      name: 'feathers', sprite: 'mote', at: delay + 0.1, dur: DURATION - delay - 0.1, count: 0.6 * fx.p.feathers * fx.intensity, emit: 0.8,
      life: [0.7, 1.2], from: { shape: 'disc', r: 0.5, at: EAVE }, speed: [0.2, 0.9], drag: 1.5, gravity: -0.2, size: [0.04, 0.07],
      sizeOver: bump(0.3), color: ['secondary', 'primary'], glow: 1, alphaOver: flat ? 1 : bump(0.4),
    });

    fx.sound('pop', { volume: 0.9 });
    fx.sound('whoosh', { at: delay, volume: 0.6 });
    fx.feel({ shake: 0.05 });
  },
});
