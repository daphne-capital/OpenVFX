import { defineEffect, keys } from '../../core/index.ts';
import { lastLight, highCloud, basaltShelf, twigBowl, valleyDust } from '../../shapes/cliffside-nest-dusk.ts';

export default defineEffect({
  id: 'nature.cliffside-nest-dusk',
  title: 'Dark cliffside nest at dusk',
  category: 'nature',
  use: 'Centre this evening vignette on a high nesting site as the player discovers eggs on a rock shelf.',
  find: {
    en: ['dark cliffside nest at dusk', 'bird nest on a rocky ledge', 'eyrie silhouetted at sunset', 'eggs on a high cliff', 'twilight crag with drifting dust'],
    zh: ['黄昏悬崖上的鸟巢剪影', '峭壁岩台上的鸟蛋', '落日鹰巢', '暮色山崖浮尘'],
  },
  events: ['ambient.dust'],
  timing: 'loop', duration: 6, release: 0.7, extent: 3.1,
  kind: 'glow', objects: ['cliff', 'nest'],
  params: {
    radius: { default: 0.21, min: 0.13, max: 0.27, about: 'Radius of the setting sun relative to the sky.' },
    altitude: { default: 0.29, min: 0.12, max: 0.46, about: 'Height of the sun above the valley.' },
    drift: { default: 0.19, min: 0.05, max: 0.38, about: 'Distance the high clouds travel in a breeze.' },
    shelf: { default: 0.41, min: 0.32, max: 0.55, about: 'Reach of the rock shelf over the drop.' },
    width: { default: 0.36, min: 0.29, max: 0.41, about: 'Half span of the woven bowl on the ledge.' },
    eggs: { default: 3, min: 1, max: 3, about: 'Number of eggs peeking over the near rim.' },
    depth: { default: 0.25, min: 0.19, max: 0.31, about: 'Height of the nest from the stone to its lip.' },
    dust: { default: 6, min: 2, max: 8, about: 'Number of sunlit flecks circling on the updraft.' },
  },
  variants: {
    loneEgg: { about: 'A single egg rests in a narrow nest just above the precipice.', params: { eggs: 1, width: 0.29, shelf: 0.32, depth: 0.21 }, scale: 0.8 },
    redHorizon: { about: 'A large red sun grazes the rim of a deep nest in the last light.', colors: ['#ff9148', '#402552', '#ef4b56', '#fff5c6'], params: { radius: 0.27, altitude: 0.12, depth: 0.3 } },
    moonrise: { about: 'A small pale moon hangs high in the blue above a quiet pair of eggs.', colors: ['#9edcff', '#302764', '#547cb5', '#efffff'], params: { altitude: 0.46, radius: 0.14, drift: 0.08, eggs: 2, dust: 3 }, speed: 0.65 },
  },
  build(fx) {
    const { radius, altitude, drift, shelf, width, eggs, depth, dust } = fx.p as Record<
      'radius' | 'altitude' | 'drift' | 'shelf' | 'width' | 'eggs' | 'depth' | 'dust', number>;
    const phase = fx.rand.next();
    const motion = fx.reduced ? 0.14 : 1;
    // Keep the planes registered all the way through the closing iris.
    const frame = { size: 3 * Math.sqrt(fx.intensity), glow: 0, close: { size: keys([0, 1], [0.22, 0.91], [0.66, 0.12], [0.82, 0]) } };
    fx.shape(lastLight, { ...frame, name: 'afterglow', color: 'gold', color2: 'secondary', color3: 'accent',
      p: { radius, altitude, phase, motion } });
    fx.shape(highCloud, { ...frame, name: 'clouds', color: 'accent', color2: 'primary', color3: 'secondary',
      p: { phase, drift: drift * motion } });
    fx.shape(valleyDust, { ...frame, name: 'dust', color: 'core', color2: 'primary',
      p: { phase, motion, count: Math.min(8, Math.max(1, Math.round(dust * fx.intensity))) } });
    fx.shape(basaltShelf, { ...frame, name: 'cliff', color: 'secondary', color2: 'accent', color3: 'primary',
      p: { shelf, phase } });
    fx.shape(twigBowl, { ...frame, name: 'nest', color: 'secondary', color2: 'gold', color3: 'core',
      p: { span: width, depth, eggs: Math.round(eggs), phase, motion } });
    fx.sound('wind', { loop: true, volume: 0.18 });
  },
});
