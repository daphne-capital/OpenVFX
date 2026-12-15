import { defineEffect, ease, fade, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { swordBlade, swordLight, swordShelf } from '../../shapes/wind-sword.ts';

type Params = 'polish' | 'lightAngle' | 'nickDepth' | 'nickAt' | 'stripe' | 'length' | 'steam' | 'motes';

// One slow stripe of morning light crosses the blade every PERIOD; 6 s is a whole number of drawings at both 12 fps
// (pixel) and 15 fps (toon). The steam and the motes live at most half of that, so a stream closes on the period.
const PERIOD = 6;
const RELEASE = 0.6;
// The scene's square is centred this far below the sword, so the plank and the steam fit evenly.
const CY = -0.05;
// Where the sun's light starts from, for hosts that light the scene.
const SUN: [number, number] = [-2.3, 1.7];
// The counter plank's top and the cup on it (see shapes/wind-sword.ts).
const CUP_TOP = -0.95 + 0.09 + 0.2;
const GUARD_OFFSET = 0.45;

/** Both versions share one builder; `calm` is the reduced-motion one: the stripe rests on the notch and the steam is thin. */
function make(fx: Fx<Params>, calm: boolean): void {
  const L = fx.p.length;
  const q = L / 2 + 0.6;
  const flat = fx.look.solid > 0;
  const pix = fx.look.theme.pixel > 0;
  const chunk = fx.look.chunk;
  const cup = 0.15 * L;
  const angle = (fx.p.lightAngle * Math.PI) / 180;
  // The stripe's place runs from before the hilt to past the tip; the notch is where the shape puts it.
  const guard = -L / 2 + GUARD_OFFSET;
  const notchX = guard + 0.15 + fx.p.nickAt * (L / 2 - guard - 0.75);
  const atNotch = (notchX - (guard - 0.5)) / (L + 0.7);
  const geo = { q, oy: CY, len: L, polish: fx.p.polish, angle, stripe: fx.p.stripe, nick: fx.p.nickDepth, nickAt: fx.p.nickAt, mark: chunk, cup };
  // The whole scene closes by drawing in on itself, solid: a flat theme has no fade to hide behind.
  const draw = { size: keys([0, 1], [0.55, 1], [1, 0]) };
  const pos: [number, number] = [0, CY];

  // ---- the hooks, the counter and the cup
  fx.shape(swordShelf, { name: 'counter', size: q, pos, color: 'secondary', color2: 'accent', color3: 'core', glow: 0, p: { ...geo, at: 0 }, close: draw });
  // ---- the sword
  fx.shape(swordBlade, { name: 'blade', size: q, pos, color: 'primary', color2: 'accent', color3: 'core', glow: 0.2, p: { ...geo, at: 0 }, close: draw });
  // ---- the morning light: a stripe slides the length of the blade, slowly, and flares at the notch
  const sweep = (u: number): number => ease.smooth(Math.min(1, Math.max(0, (u - 0.06) / 0.88)));
  fx.shape(swordLight, {
    name: 'sunlight', size: q, pos, color: 'core', color2: 'gold', color3: 'accent', glow: 1,
    p: { ...geo, at: calm ? atNotch : sweep }, close: draw,
  });
  fx.light({ name: 'sunlight', pos: SUN, color: 'gold', intensity: 0.7, radius: 5 });

  // ---- steam curling up from the cup; it is only a breath of air, so the game's wind carries it
  const shrinkEnd = keys([0, 0.5], [0.3, 1], [0.8, 1.1], [1, 0]);
  fx.sprites({
    name: 'steam', sprite: 'puff', rate: fx.p.steam * fx.intensity * (calm ? 0.5 : 1), life: [1.2, PERIOD / 2],
    from: { shape: 'point', at: [cup, CUP_TOP + 0.05] }, dir: Math.PI / 2, spread: 0.4, speed: [0.2, 0.4], gravity: -0.25, drag: 0.3,
    size: [0.07, 0.12], sizeOver: flat ? shrinkEnd : keys([0, 0.4], [1, 1.7]), alphaOver: pix ? undefined : flat ? undefined : fade(0.15, 0.7),
    wobble: { amp: 0.06, freq: 0.9 }, alpha: flat ? 1 : 0.6, color: ['core', 'accent'], glow: 0.5, close: { size: keys([0, 1], [0.35, 0]) },
  });
  // ---- specks of dust hanging in the sunlight over the blade
  fx.sprites({
    name: 'motes', sprite: 'mote', rate: fx.p.motes * fx.intensity * (calm ? 0.5 : 1), life: [1, PERIOD / 2],
    from: { shape: 'box', w: L, h: 0.8, at: [0, 0.12] }, dir: 0.4, spread: 1.2, speed: [0.03, 0.15], gravity: -0.03,
    size: [0.03, 0.055], sizeOver: keys([0, 0.3], [0.25, 1], [0.8, 1], [1, 0.2]), alphaOver: pix ? undefined : keys([0, 0], [0.25, 1], [0.8, 1], [1, 0]),
    wobble: { amp: 0.03, freq: 0.6 }, color: ['core', 'gold', 'accent'], glow: 1, close: { size: keys([0, 1], [0.35, 0]) },
  });

  fx.sound('sparkle', { volume: 0.25, pitch: 0.8 });
  fx.sound('sweep', { when: 'stop', volume: 0.2, pitch: 0.8 });
}

export default defineEffect({
  id: 'wind.cozy-fantasy',
  title: 'Sword above the counter',
  category: 'wind',
  use: 'A cosy tea-shop set-piece: an old sword hung over a counter while morning sun slides along its dull edge and glints in a notch. Play it where the sword hangs.',
  find: {
    en: ['sword above the counter', 'hanging sword', 'sunlit sword', 'tea shop', 'cozy fantasy', 'retired adventurer', 'blade glint', 'morning light', 'old sword'],
    zh: ['悬挂的剑', '晨光', '茶馆', '剑刃反光', '温馨奇幻', '退休冒险者'],
  },
  events: ['ambient.dust'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: 0.3,
  extent: 2.2,
  center: [0, CY],
  extentMax: 2.75,
  params: {
    polish: { default: 0.5, min: 0, max: 1, about: 'How clean the steel is: 0 a dull, dim blade, 1 a bright, polished one.' },
    lightAngle: { default: 25, min: -45, max: 45, about: 'Slant of the stripe of light from upright, in degrees; negative leans the other way.' },
    nickDepth: { default: 0.7, min: 0, max: 1, about: 'Depth of the notch in the cutting edge, and of the star it flares; 0 for no notch.' },
    nickAt: { default: 0.6, min: 0.2, max: 0.9, about: 'Where along the blade the notch is: 0.2 near the hilt, 0.9 near the tip.' },
    stripe: { default: 0.2, min: 0.1, max: 0.4, about: 'Half-width of the stripe of light, in units.' },
    length: { default: 3.2, min: 2.2, max: 4.2, about: 'Length of the sword from pommel to tip, in units.' },
    steam: { default: 6, min: 0, max: 16, about: 'Wisps of steam rising from the cup each second; 0 for none.' },
    motes: { default: 7, min: 0, max: 16, about: 'Specks of dust drifting in the sunlight each second; 0 for none.' },
  },
  variants: {
    rusty: {
      about: 'A pitted old blade, dull and brown with a deep notch, for a sword nobody has cleaned in years.',
      colors: ['#a8845a', '#6b4a2e', '#b5683a', '#ffe2b0'], params: { polish: 0, nickDepth: 1, stripe: 0.3 },
    },
    mirror: {
      about: 'A polished blade with no notch and a narrow bright stripe, for a sword that is kept ready.',
      params: { polish: 1, nickDepth: 0, stripe: 0.12, motes: 12 },
    },
    dusk: {
      about: 'Low amber light slanting the other way across the blade, with plenty of drifting dust.',
      colors: ['#ffb066', '#a8472e', '#ff8a4d', '#fff0c8'], params: { lightAngle: -35, motes: 14, steam: 9 },
    },
    greatsword: {
      about: 'A long, broad-striped blade with its notch near the tip and no steam.',
      params: { length: 4.2, stripe: 0.35, nickAt: 0.85, steam: 0 },
    },
    dagger: {
      about: 'A short blade with the notch near the hilt and a thin stripe.',
      params: { length: 2.2, nickAt: 0.25, stripe: 0.12, polish: 0.8 },
    },
  },
  build(fx) {
    make(fx, false);
  },
  reduced(fx) {
    make(fx, true);
  },
});
