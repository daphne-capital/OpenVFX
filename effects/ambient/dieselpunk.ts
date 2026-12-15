import { defineEffect, ease, fade, keys, ramp } from '../../core/index.ts';
import type { Fx, Particle, Role } from '../../core/index.ts';
import { glow } from '../../shapes/basic.ts';

type Param = 'density' | 'rise' | 'billow' | 'lean' | 'darkness' | 'sunlight' | 'specks' | 'embers';

const UP = Math.PI / 2;
/** One breath of the engine. 2 s is a whole number of drawings at 12 and 15 a second, so stepped themes loop exactly. */
const PERIOD = 2;
const RELEASE = 0.8;
const ATTACK = 0.3;

/**
 * Darken a puff's own painted colour by `k` (1 leaves it, 0 is black) and pull it a little toward grey. The plume's
 * colours are roles a game's colours reach; this only shades what the core put there.
 */
const shade = (p: Particle, k: number): void => {
  const l = 0.2126 * p.rgb[0] + 0.7152 * p.rgb[1] + 0.0722 * p.rgb[2];
  p.rgb[0] = (p.rgb[0] + (l - p.rgb[0]) * 0.35) * k;
  p.rgb[1] = (p.rgb[1] + (l - p.rgb[1]) * 0.35) * k;
  p.rgb[2] = (p.rgb[2] + (l - p.rgb[2]) * 0.35) * k;
};

/**
 * An idling diesel stack. Thick black smoke leaves the pipe in heavy puffs, swells as it climbs and thins at the top;
 * the sunlit upper edge of the cloud is a dull brown; now and then a speck of soot and a dying ember come out with it.
 * `calm` is the reduced-motion version: the same plume rising slowly and steadily, with no embers.
 */
function stack(fx: Fx<Param>, calm: boolean): void {
  const n = fx.intensity;
  const rise = fx.p.rise * (calm ? 0.6 : 1);
  const B = fx.p.billow;
  const lean = fx.p.lean;
  const dir = UP - lean;
  const soft = fx.look.edge > 0.2;
  const pix = fx.look.theme.pixel > 0;
  // Every puff is already large; the theme's chunk would make a flat theme's cloud far wider than it is tall.
  const P = B / Math.sqrt(fx.look.chunk);
  const hot: Role = fx.look.backdrop === 'light' ? 'primary' : 'core';
  const own = (part: string): boolean => fx.recoloured(part);
  // Smoke is the colour of smoke unless the game gave the play colours of its own: then the body takes secondary
  // and accent, the lit edge primary, so every colour of a list shows.
  const night = fx.look.backdrop === 'dark';
  const smoke: readonly Role[] = night ? ['dark', 'dark', 'secondary'] : ['ink', 'dark', 'dark'];
  // Given colours, half the puffs are the second colour and half the contrast colour, so both show on most of the cloud.
  const bodies: readonly (readonly [Role | readonly Role[], number])[] = own('plume') ? [['secondary', 10], ['accent', 5]] : [[smoke, 15]];
  // Over a dark backdrop black smoke would vanish, so it is held a little paler there.
  // A game's own colours are shaded only a little: a heavy shade would turn every colour to the same black.
  const k = 1 - (own('plume') ? 0.25 : night ? 0.3 : 0.55) * fx.p.darkness;

  // Smoke hangs on as the pipe's own pulse: heavy puffs, a steady stream, repeating every period.
  for (const [paint, share] of bodies) {
    fx.sprites({
    name: 'plume', sprite: 'puff', rate: share * fx.p.density * n, life: [1.5, PERIOD], from: { shape: 'disc', r: 0.18 },
    dir, spread: 0.3, speed: [1.6 * rise, 2.4 * rise], drag: 0.5, gravity: -1 * rise,
    size: [0.4 * P, 0.6 * P], sizeOver: pix ? keys([0, 0.45], [0.3, 1], [0.8, 2.2], [1, 0]) : ramp(0.45, 2.6, ease.outCubic),
    aspect: [1, 1.2], rot: [0, 6.28], spin: [-0.5, 0.5], wobble: { amp: 0.12, freq: 1.1 },
    color: paint, alpha: 0.95, alphaOver: pix ? undefined : keys([0, 0], [0.08, 1], [0.6, 0.9], [1, 0]), glow: 0.05,
    each: (p) => shade(p, k * (0.7 + 0.3 * p.u)),
    close: { size: keys([0, 1], [0.7, 0]) },
    });
  }

  // The sunlit top of the cloud: pale puffs born with the rest but visible only in the upper half of the climb,
  // shaded down to a dull brown unless recoloured, so the lit edge reads on the dark body below it.
  if (fx.p.sunlight > 0) {
    const lit: readonly Role[] = own('sunlight') ? ['primary', 'secondary', 'accent'] : ['gold', 'gold', hot];
    const dull = own('sunlight') ? 0.95 : night ? 0.6 : 0.5;
    fx.sprites({
      name: 'sunlight', sprite: 'puff', rate: 9 * fx.p.density * n, life: [1.3, PERIOD], from: { shape: 'disc', r: 0.15, at: [0, 0.05] },
      dir, spread: 0.3, speed: [1.7 * rise, 2.5 * rise], drag: 0.5, gravity: -1.2 * rise,
      size: [0.3 * P, 0.45 * P], sizeOver: pix ? keys([0, 0.5], [0.4, 1.2], [0.85, 2.3], [1, 0]) : ramp(0.5, 2.6, ease.outCubic),
      rot: [0, 6.28], spin: [-0.5, 0.5], wobble: { amp: 0.12, freq: 1.1 },
      color: lit, alpha: 0.45 * fx.p.sunlight, alphaOver: pix ? keys([0, 0], [0.5, 0], [0.6, 1], [1, 1]) : keys([0, 0], [0.45, 0], [0.7, 1], [1, 0]),
      glow: 0.25, each: (p) => shade(p, dull * (0.85 + 0.15 * p.u)),
      close: { size: keys([0, 1], [0.6, 0]) },
    });
  }

  // Specks of soot flung up out of the pipe.
  if (fx.p.specks > 0) {
    fx.sprites({
      name: 'soot', sprite: 'mote', rate: fx.p.specks * n, life: [0.9, 1.5], from: { shape: 'disc', r: 0.15 },
      dir, spread: 0.7, speed: [1.5 * rise, 3.2 * rise], drag: 0.8, gravity: -0.2 * rise, size: [0.05, 0.1],
      sizeOver: keys([0, 1], [0.7, 0.8], [1, 0]), color: own('soot') ? ['secondary', 'accent'] : ['dark', 'ink'], glow: 0.05,
      close: { size: keys([0, 1], [0.5, 0]) },
    });
  }

  // Embers: a few hot sparks that rise with the smoke and go out.
  if (fx.p.embers > 0 && !calm) {
    fx.sprites({
      name: 'embers', sprite: 'spark', rate: fx.p.embers * n, life: [0.5, 1.0], from: { shape: 'disc', r: 0.12 },
      dir, spread: 0.9, speed: [1.5 * rise, 3.5 * rise], drag: 1.3, gravity: -0.5 * rise, size: [0.04, 0.08], aspect: [1.8, 3],
      sizeOver: fade(0, 0.7), alphaOver: pix ? undefined : fade(0, 0.5), color: own('embers') ? ['primary', 'core', 'accent'] : ['gold', hot, 'accent'], glow: 1,
      close: { size: keys([0, 1], [0.4, 0]) },
    });
  }

  // The heat at the pipe's mouth: a dull glow that pulses with the engine, for soft-light themes.
  if (soft) {
    fx.shape(glow, {
      name: 'mouth', pos: [0, 0.1], size: [0.9, 0.7], color: own('mouth') ? 'primary' : 'gold', color2: hot, glow: 1,
      alpha: (u) => 0.12 + 0.1 * (0.5 + 0.5 * Math.sin(u * 6.2831853 * 4)), p: { power: 1.6 },
      close: { alpha: keys([0, 1], [1, 0]) },
    });
  }
  fx.sound('rise', { volume: 0.4 });
}

export default defineEffect({
  id: 'ambient.dieselpunk',
  title: 'Idling stack plume',
  category: 'ambient',
  use: 'A diesel engine, truck or factory stack is idling: play it at the mouth of the exhaust pipe and stop it when the engine cuts out.',
  find: {
    en: ['diesel', 'dieselpunk', 'exhaust', 'smoke plume', 'smokestack', 'chimney smoke', 'idling truck', 'black smoke', 'engine smoke'],
    zh: ['柴油', '柴油朋克', '排气烟', '烟柱', '烟囱', '黑烟', '发动机'],
  },
  events: ['ambient.dust', 'fire.burn'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: ATTACK,
  extent: 3,
  center: [0, 2.6],
  extentMax: 6,
  params: {
    density: { default: 1, min: 0.4, max: 2.2, about: 'How thick the plume is: few puffs make a thin wisp, many make a dense black column.' },
    rise: { default: 1, min: 0.5, max: 1.7, about: 'How fast the smoke climbs, so how tall the plume stands.' },
    billow: { default: 1, min: 0.5, max: 1.8, about: 'How big the puffs are, and so how wide the plume swells as it rises.' },
    lean: { default: 0.1, min: -0.7, max: 0.7, about: 'Which way the plume leans in radians: 0 straight up, positive to the right, negative to the left.' },
    darkness: { default: 1, min: 0, max: 1, about: 'How black the smoke is: 0 is pale grey steam, 1 is soot-black.' },
    sunlight: { default: 1, min: 0, max: 1.6, about: 'How much light catches the top of the cloud; 0 for none.' },
    specks: { default: 5, min: 0, max: 16, about: 'Specks of soot thrown out per second; 0 for none.' },
    embers: { default: 3, min: 0, max: 12, about: 'Glowing embers thrown out per second; 0 for none.' },
  },
  variants: {
    smog: {
      about: 'A heavy industrial smog: a broad, dense, slow cloud with a lot of soot.',
      params: { density: 2, billow: 1.6, rise: 0.7, specks: 12 }, scale: 1.2,
    },
    steam: {
      about: 'A white steam vent: pale, light puffs that climb quickly, with no soot or embers.',
      colors: ['#e8f2f7', '#b9d0da', '#ffffff'], params: { darkness: 0, rise: 1.4, specks: 0, embers: 0, sunlight: 0.5 },
    },
    toxic: {
      about: 'A chemical works plume: sickly green smoke with a brighter green edge.',
      colors: ['#6bd13a', '#2f7a2a', '#d8ff7a'], params: { density: 1.4, billow: 1.3 },
    },
    wisp: {
      about: 'A thin wisp from a small engine, leaning in the wind.',
      params: { density: 0.8, billow: 0.8, lean: 0.55, specks: 1, embers: 0 }, scale: 0.9,
    },
  },
  source: 'dieselpunk/idling-truck-plume',
  build(fx) {
    stack(fx, false);
  },
  reduced(fx) {
    stack(fx, true);
  },
});
