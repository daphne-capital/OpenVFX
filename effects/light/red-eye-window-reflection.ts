import { defineEffect, keys } from '../../core/index.ts';
import { nightPane, paneSheen, reflectedGaze } from '../../shapes/red-eye-window-reflection.ts';

export default defineEffect({
  id: 'light.red-eye-window-reflection',
  title: 'Red eye reflections on a window',
  category: 'light',
  use: 'Place at the centre of a window for a pair of red eyes that glance sideways in the glass and blink away.',
  find: {
    en: ['red eye reflections on window', 'glowing eyes reflected in glass', 'creepy eyes in a dark pane', 'watching from the window', 'red eyeshine'],
    zh: ['窗户上的红眼倒影', '玻璃上的眼睛反光', '窗中红瞳', '窗外窥视', '红眼闪光'],
  },
  events: ['hit.heavy'],
  timing: 'once',
  duration: 2.2,
  extent: 2.2,
  extentMax: 2.55,
  kind: 'glow',
  objects: ['window'],
  params: {
    radius: { default: 0.88, min: 0.64, max: 0.98, about: 'Scale of each reflected eye in the glass.' },
    spacing: { default: 0.87, min: 0.8, max: 1.02, about: 'Distance from the middle to either eye.' },
    tilt: { default: 0.2, min: 0.03, max: 0.36, about: 'Upward slant of the outer eye corners.' },
    pupil: { default: 0.105, min: 0.045, max: 0.21, about: 'Half width of the vertical pupils.' },
    split: { default: 0.15, min: 0.08, max: 0.26, about: 'Separation of the second reflection beneath each lid.' },
    glare: { default: 0.081, min: 0.035, max: 0.14, about: 'Width of the diagonal streaks of reflected light.' },
    bevel: { default: 0.024, min: 0.012, max: 0.05, about: 'Thickness of the window trim and transom.' },
    glance: { default: 0.16, min: 0.05, max: 0.27, about: 'How far the pupils slide sideways before looking back.' },
    blink: { default: 0.56, min: 0.4, max: 0.69, about: 'Moment in the stare when the lids briefly narrow.' },
  },
  variants: {
    ambush: { about: 'Narrow slits snap into view at a steep angle for a sudden scare.', speed: 1.65, params: { tilt: 0.36, pupil: 0.045, radius: 0.97, blink: 0.43 } },
    frost: { about: 'Cold blue eyes linger in broad shafts of moonlight on a frosted window.', colors: ['#53dffe', '#193a98', '#90baff'], speed: 0.73, params: { glare: 0.14, tilt: 0.04, pupil: 0.18 } },
    distant: { about: 'A smaller pair peers through a thick double pane with a wide secondary reflection.', params: { radius: 0.65, spacing: 0.81, bevel: 0.046, split: 0.25, glare: 0.04 } },
  },
  build(fx) {
    const { radius, spacing, tilt, pupil, split, glare, bevel, glance, blink } = fx.p as Record<'radius' | 'spacing' | 'tilt' | 'pupil' | 'split' | 'glare' | 'bevel' | 'glance' | 'blink', number>;
    const k = Math.sqrt(fx.intensity);
    const offset = fx.rand.range(-0.09, 0.09);
    const direction = fx.rand.range(-1, 1) > 0 ? 1 : -1;
    const slope = fx.rand.range(0.32, 0.66);
    const flat = fx.look.solid > 0;
    const appear = keys([0, 0], [0.16, 1], [0.7, 1], [0.94, 0], [1, 0]);
    const open = keys([0, 0], [0.14, 0.7], [0.24, 1], [blink - 0.07, 1], [blink, 0.14], [blink + 0.07, 0.95], [0.78, 0.88], [0.94, 0], [1, 0]);
    const gaze = keys([0, 0], [0.23, 0], [0.32, direction * glance], [blink, direction * glance], [blink + 0.09, -direction * glance * 0.32], [1, 0]);
    const paneSize = (u: number) => 2.12 * k * Math.min(1, 3 * appear(u));
    fx.shape(nightPane, {
      name: 'window', size: paneSize, color: 'secondary', color2: 'primary',
      p: { reveal: appear, bevel }, alpha: flat ? 1 : u => 0.86 * appear(u), glow: 0,
    });
    fx.shape(paneSheen, {
      name: 'glare', at: 0.08, dur: 2, size: paneSize, color: 'accent', color2: 'core',
      p: { shift: u => (u - 0.5) * 0.31 + offset, breadth: u => glare * appear(u), slope, reveal: appear },
      alpha: flat ? 1 : u => 0.4 * appear(u), glow: 0.22,
    });
    for (const side of [-1, 1]) {
      fx.shape(reflectedGaze, {
        name: 'eyes', at: 0.12, dur: 1.92, pos: [(side * spacing + offset) * k, -0.14 * k],
        size: u => radius * k * Math.min(1, open(u) * 4),
        color: 'bad', color2: 'secondary', color3: 'core', glow: flat ? 0 : 0.32,
        alpha: flat ? 1 : u => Math.min(1, open(u) * 1.8),
        p: { open, lean: side * tilt, slit: pupil, gaze, split, flare: u => 0.7 + 0.65 * open(u) },
      });
    }
    fx.sound('hit', { at: 0.14, volume: 0.17 });
  },
});
