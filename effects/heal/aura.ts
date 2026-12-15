import { bump, defineEffect, ease, fade, keys, pulse, ramp } from '../../core/index.ts';
import type { Role } from '../../core/index.ts';
import { healCircle } from '../../shapes/aura.ts';
import { glow, ring } from '../../shapes/basic.ts';
import { solidRing } from '../../shapes/solid.ts';

const UP = Math.PI / 2;
/** One breath. 5/3 s is a whole number of frames at both 12 fps (pixel) and 15 fps (toon), so stepped themes loop exactly. */
const PERIOD = 5 / 3;
// Seconds the ending takes after stop().
const RELEASE = 0.55;
// Seconds the circle takes to grow open. Its breathing loop, the ripple, the column of light and the light start
// there, so they breathe together.
const GROW = 0.3;
// Rings that grow to the circle's edge or past it get a quad this much bigger, with their radius and width scaled
// down to match, so their glow is never cut off by the quad's edge into flat sides. A ring's glow ends at
// radius + 2 x width + 0.02 of its quad; the widest here (the ending ring) reaches about 1.12 of the old quad, so
// 1.2 leaves a margin. A bigger quad than needed only costs reach: the gate counts the whole quad.
const ROOM = 1.2;

/**
 * The circle's close, as a share of its standing size over the release (0 at stop, 1 at the end): it breathes out a
 * little, then draws in to nothing under the character, faster and faster. It stays solid all the way, so flat themes
 * show no faint full-size ghost and pixel themes no checker of dots.
 */
function closeIn(e: number): number {
  if (e < 0.15) return 1 + 0.06 * ease.out(e / 0.15);
  return 1.06 * (1 - ease.in(Math.min(1, (e - 0.15) / 0.7)));
}

export default defineEffect({
  id: 'heal.aura',
  title: 'Healing aura',
  category: 'heal',
  use: 'A character is healing over time, from regeneration, a potion or a healer nearby. Play it at their feet and stop it when the healing ends.',
  find: {
    en: ['healing aura', 'heal', 'regeneration', 'regen', 'heal over time', 'restore health', 'health pickup', 'healing circle', 'cure'],
    zh: ['治疗光环', '治疗', '回血', '持续回复', '生命恢复', '治愈'],
  },
  events: ['heal', 'buff.regen', 'pickup.health'],
  timing: 'sustained',
  duration: PERIOD,
  release: RELEASE,
  attack: GROW,
  extent: 2.6,
  // The crosses rise well above the circle, so the square that holds it all sits a little above the feet.
  center: [0, 0.4],
  // The column grows with the circle as well as with rise: at rise 1.6 over radius 1 the crosses climb to 5.1 units,
  // over radius 2 to 10.5 (crossSize 2 and amount 40 as well add almost nothing).
  extentMax: 10.6,
  params: {
    radius: { default: 1, min: 0.5, max: 2, about: 'Radius of the ring on the floor, in units; 1 suits a character one unit wide.' },
    amount: { default: 14, min: 2, max: 40, about: 'Crosses and motes rising per second.' },
    rise: { default: 1, min: 0.5, max: 1.6, about: 'How high the crosses and motes rise, as a share of the usual height.' },
    crossSize: { default: 1, min: 0.5, max: 2, about: 'Size of the rising plus signs.' },
    marks: { default: 8, min: 0, max: 16, about: 'Plus signs round the circle on the floor; 0 leaves a plain ring. Rounded to a whole number.' },
    turn: {
      default: 1, min: -3, max: 3,
      about: 'Plus signs the floor circle turns on by each breath; negative turns it the other way, 0 holds it still. Rounded to a whole number so the loop has no jump.',
    },
    breath: { default: 1, min: 0, max: 2.5, about: 'How deeply the circle, its glow and its light breathe; 0 holds them steady.' },
    rim: { default: 1, min: 0.6, max: 2.5, about: 'Width of the circle\'s rim, as a share of the usual width: 0.6 a fine line, 2.5 a broad band.' },
  },
  variants: {
    holy: {
      about: 'A golden blessing: a ring of twelve plus signs, a broader rim and larger crosses.',
      colors: ['#ffc93c', '#ffa726', '#ffe680'], params: { marks: 12, rim: 1.5, crossSize: 1.3 },
    },
    spring: {
      about: 'A healing spring: blue drops rising from a plain blue circle, with no plus signs.',
      colors: ['#3f9dff', '#86d8ff'], shapes: { mote: 'drop' }, particleSize: 1.8, params: { marks: 0, amount: 30, rise: 1.2 },
      parts: { crosses: { off: true } },
    },
    poison: {
      about: 'A poison pool: sickly bubbles rising slowly from a deeply breathing circle, with no plus signs.',
      colors: ['#a6d916', '#d8ff4a'], shapes: { mote: 'disc' }, particleSize: 2, params: { marks: 0, rise: 0.6, breath: 2, amount: 26 },
      parts: { crosses: { off: true } }, sounds: { heal: 'whoosh', sparkle: 'pop' },
    },
    regen: {
      about: 'Gentle regeneration: a few small crosses drifting up, with no ripple or column of light.',
      params: { amount: 5, rise: 0.7, crossSize: 0.8 }, parts: { ripple: { off: true }, glow: { off: true } },
    },
    mass: {
      about: 'A group heal: a wide circle under a tall, thick column of crosses and motes.',
      params: { radius: 2, amount: 36, rise: 1.2, crossSize: 1.4 },
    },
  },
  build(fx) {
    const R = fx.p.radius;
    const n = fx.intensity;
    // Height of the column: the rise parameter, in proportion to the circle, so the crosses clear a wide circle by as
    // much as a narrow one.
    const rise = fx.p.rise * R;
    const breath = fx.p.breath;
    const marks = Math.round(fx.p.marks);
    // Soft-light themes get pools of glow; flat themes keep to clean shapes and particles.
    const soft = fx.look.edge > 0.2;
    // Flat themes have no see-through paint: a ring fading by alpha shows there as a pale grey ring (toon) or a
    // checker (pixel), so their rings thin away instead. Pixel art also dithers the last of a particle's fade into a
    // hollow checkered mark, so there particles come and go by size alone.
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    // The pool inside the circle is see-through paint, which flat themes cannot draw (a grey ghost disc in toon, a dot
    // grid in pixel), so there the circle is its rim and plus signs alone. Flat themes have no glow to carry the circle,
    // so it breathes less deep there.
    const pool = flat ? 0 : 0.2;
    const dip = (soft ? 0.28 : 0.1) * breath;
    // One slow breath per period: 0 at both ends, 1 in the middle, so every loop joins up.
    const breathe = pulse(1);
    // Hard-edged themes draw bigger marks; the rim and its plus signs follow so they do not break up into pixels.
    const chunk = fx.look.chunk;
    // The highlight: over a dark background, core, the hot near-white (a game's colours reach it: a list's fourth
    // colour, or the main colour pulled toward white). Over a light background every theme turns core deep and saturated,
    // ink on paper (yellow, orange, navy), which would stain a green effect, so there the green itself is it.
    const hot: Role = fx.look.backdrop === 'light' ? 'good' : 'core';
    // Unrecoloured, a heal is the healing green and its highlight, as its meaning asks: the theme's secondary and accent
    // (violet, orange, pink, blue) would not read as healing. Given colours of its own (the whole play, or the part),
    // the motes, the ripple and the column of light take secondary and the crosses and the circle's plus signs accent,
    // so every colour of a game's combination shows. A list is laid on the roles an effect paints as found by building
    // it once with its own colours, where these two are not drawn, so the circle names accent and the ripple secondary
    // as their third colour (`color3`), which their shapes do not draw: it only lets the list's second and third
    // colours reach them.
    const own = (part: string, role: Role): Role => (fx.recoloured(part) ? role : 'good');
    // Rising marks are born light and turn their colour within the first third of their life. Over a light background
    // there is no light highlight, and a blend from the main colour to another would pass through mud (red to blue
    // through maroon), so there they are their colour from birth. Painted by role, so a game that recolours one part
    // recolours these too.
    const rising = (part: string, role: Role): Role | readonly Role[] => {
      const c = own(part, role);
      return hot === 'good' ? c : [hot, c, c, c];
    };
    const motesPaint = rising('motes', 'secondary');
    const crossesPaint = rising('crosses', 'accent');
    const marksPaint: Role = fx.recoloured('circle') ? 'accent' : hot;
    const ripplePaint = own('ripple', 'secondary');
    const glowPaint = own('glow', 'secondary');
    // Rising particles keep their size and light until late in life, so they visibly clear the circle. On pixel
    // themes they shrink to nothing instead of fading.
    const riseSize = pix ? keys([0, 0.3], [0.15, 1], [0.75, 0.8], [1, 0]) : keys([0, 0.3], [0.15, 1], [0.75, 0.8], [1, 0.2]);
    const riseAlpha = pix ? undefined : fade(0.12, 0.35);
    // Soft themes blur thin marks, so their plus signs are drawn larger to keep the same weight.
    const plus = (1 + 0.4 * fx.look.edge) * fx.p.crossSize;
    // Motes and crosses still rising at stop shrink away fast, solid, instead of fading: a fade turns them into a
    // spray of single blocks in pixel themes and faint specks in toon.
    const shrinkOut = { size: keys([0, 1], [0.35, 0]) };

    // ---- the aura, repeating every period

    // A faint column of light around the body, breathing.
    if (soft) {
      fx.shape(glow, {
        name: 'glow', at: GROW, pos: [0, 0.85 * rise], size: [0.9 * R + 0.3, 1.3 * rise], color: glowPaint, color2: hot, glow: 1,
        alpha: (u) => 0.16 + 0.16 * breath * breathe(u), p: { power: 1.6 },
      });
    }

    // The circle on the floor: rim, pool and a slowly turning ring of plus signs. It grows open, solid, rather than
    // fading in (a fade shows as pale grey rings in toon and a checker in pixel), and the opening copy ends exactly
    // where the breathing loop starts: radius 0.8, the breath at its low, the marks unturned. At its very last
    // instant the loop has already begun, so it steps aside there rather than draw the pool twice.
    // Pixel art breaks a line thinner than about two art pixels into dashes, so there the rim keeps at least 0.1 units
    // however small the circle.
    const circle = {
      width: Math.max(0.065 * chunk * fx.p.rim, pix ? 0.1 / (1.2 * R) : 0), fill: pool, marks: Math.max(marks, 1), inner: 0.6, mark: marks > 0 ? 0.08 * Math.sqrt(chunk) : 0,
    };
    fx.shape(healCircle, {
      name: 'circle', loop: false, dur: GROW, space: 'ground', size: (u) => 1.2 * R * (0.25 + 0.75 * ease.outBack(u)),
      color: 'good', color2: marksPaint, color3: 'accent', glow: 0.6, alpha: (u) => (u < 1 ? 1 - dip : 0), p: { ...circle, radius: 0.8, turn: 0 },
    });
    fx.shape(healCircle, {
      name: 'circle', at: GROW, space: 'ground', size: 1.2 * R, color: 'good', color2: marksPaint, color3: 'accent', glow: 0.6,
      alpha: (u) => 1 - dip + dip * breathe(u),
      p: { ...circle, radius: (u) => 0.8 + 0.02 * breath * breathe(u), turn: Math.round(fx.p.turn) },
      // On flat themes the rim keeps its width as the circle draws in, so it closes as a solid ring instead of thinning
      // to a dotted line of ink, and it is gone once under a third of its size rather than end as a scrap of pixels.
      close: flat ? { size: (e) => (closeIn(e) < 0.3 ? 0 : closeIn(e)), p: { width: (e) => 1 / Math.max(closeIn(e), 0.3) } } : { size: closeIn },
    });

    // A ripple leaves the centre once per breath and fades past the rim; on flat themes it is a solid band, as broad
    // as the theme's marks, that thins away instead.
    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', at: GROW, space: 'ground', size: 1.2 * R, color: ripplePaint, color2: hot, color3: 'secondary', glow: 0,
        p: { radius: (u) => 0.25 + 0.75 * ease.out(Math.max(0, (u - 0.3) / 0.7)), width: keys([0, 0], [0.3, 0], [0.36, 0.07 * chunk], [0.9, 0]) },
        close: { size: closeIn },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', at: GROW, space: 'ground', size: 1.2 * R * ROOM, color: ripplePaint, color2: hot, color3: 'secondary', glow: 0.7,
        alpha: keys([0, 0], [0.3, 0], [0.45, 0.45], [1, 0]),
        p: { radius: (u) => (0.25 + 0.75 * ease.out(Math.max(0, (u - 0.3) / 0.7))) / ROOM, width: ramp(0.07 / ROOM, 0.02 / ROOM), bloom: 0.6 },
        close: { size: closeIn },
      });
    }

    // Motes drifting up from the circle, filling the column round the crosses. A stream repeats every longest
    // life, so that is one period. The rise is mostly buoyancy (a negative gravity, which a game's `gravity` option
    // scales: 0 for a top-down game leaves only a gentle drift) on a small launch.
    fx.sprites({
      name: 'motes', sprite: 'mote', rate: fx.p.amount * 0.6 * n, life: [1.1, fx.duration],
      from: { shape: 'box', w: 1.9 * R, h: 0.6 * R, at: [0, -0.1 * R] }, dir: UP, spread: 0.25, speed: [0.8 * rise, 1.3 * rise], gravity: -0.9 * rise, drag: 0.15,
      size: [0.06, 0.11], sizeOver: riseSize, alphaOver: riseAlpha, wobble: { amp: 0.1, freq: 1.1 },
      color: motesPaint, glow: 1, close: shrinkOut,
    });

    // Plus signs rising in a column, upright, swaying a little. They start inside the circle, rise steadily on a launch
    // and a buoyant (negative) gravity, with little drag so they do not bunch up at the top, and keep their size and
    // light until well above the circle, so they read as rising out of it.
    fx.sprites({
      name: 'crosses', sprite: 'cross', rate: fx.p.amount * 0.4 * n, life: [1.3, fx.duration],
      from: { shape: 'box', w: 1.2 * R, h: 0.5 * R, at: [0, -0.15 * R] }, dir: UP, spread: 0.12, speed: [1 * rise, 1.4 * rise], gravity: -1.05 * rise, drag: 0.1,
      size: [0.12 * plus, 0.18 * plus], sizeOver: keys([0, 0.3], [0.12, 1], [0.8, 0.85], [1, pix ? 0 : 0.2]), rot: [-0.12, 0.12],
      alphaOver: pix ? undefined : fade(0.1, 0.25), wobble: { amp: 0.05, freq: 0.8 }, color: crossesPaint, glow: 1, close: shrinkOut,
    });

    fx.light({ name: 'light', at: GROW, pos: [0, 0.8], color: 'good', intensity: (u) => 0.5 + 0.35 * breath * breathe(u), radius: 3 * R + 1 });

    // ---- the opening: the circle draws itself open and a soft fountain lifts out of it

    if (flat) {
      fx.shape(solidRing, {
        name: 'ripple', loop: false, space: 'ground', dur: 0.8, size: 1.2 * R, color: ripplePaint, color2: hot, color3: 'secondary', glow: 0,
        p: { radius: ramp(0.2, 0.86, ease.outCubic), width: ramp(0.08 * chunk, 0) },
      });
    } else {
      fx.shape(ring, {
        name: 'ripple', loop: false, space: 'ground', dur: 0.8, size: 1.2 * R * ROOM, color: ripplePaint, color2: hot, color3: 'secondary', glow: 0.8,
        alpha: keys([0, 0], [0.15, 0.8], [1, 0]),
        p: { radius: ramp(0.2 / ROOM, 0.86 / ROOM, ease.outCubic), width: ramp(0.14 / ROOM, 0.03 / ROOM, ease.out) },
      });
    }
    if (soft) {
      fx.shape(glow, {
        name: 'glow', loop: false, dur: 0.9, pos: [0, 0.8 * rise], size: [1.1 * R + 0.3, 1.4 * rise], color: glowPaint, color2: hot, glow: 1,
        alpha: keys([0, 0], [0.22, 0.4], [1, 0]), p: { power: 1.6 },
      });
    }
    fx.sprites({
      name: 'motes', loop: false, sprite: 'mote', count: 12 * n, emit: 0.15, life: [0.7, 1.1],
      from: { shape: 'box', w: 2 * R, h: 0.4 * R }, dir: UP, spread: 1.2, speed: [1.2 * rise, 2.2 * rise], drag: 2.2,
      size: [0.06, 0.1], sizeOver: bump(0.2), alphaOver: pix ? undefined : fade(0.1, 0.5), color: motesPaint, glow: 1,
    });
    fx.sprites({
      name: 'crosses', loop: false, sprite: 'cross', at: 0.05, count: 4 * n, emit: 0.1, life: [0.8, 1.1],
      from: { shape: 'box', w: R, h: 0.3 * R }, dir: UP, spread: 0.8, speed: [1.4 * rise, 2 * rise], drag: 2,
      size: [0.12 * plus, 0.17 * plus], sizeOver: bump(0.2), rot: [-0.15, 0.15], alphaOver: pix ? undefined : fade(0.1, 0.45), color: crossesPaint, glow: 1,
    });
    fx.light({ name: 'light', loop: false, dur: 0.9, pos: [0, 0.8], color: 'good', intensity: keys([0, 0], [0.22, 1.2], [1, 0]), radius: 3 * R + 1.5 });

    // ---- the ending: the circle draws itself in (its `close` above) while a last lift of light rises off it
    if (soft) {
      fx.shape(glow, {
        name: 'glow', when: 'stop', dur: 0.8 * RELEASE, pos: (u) => [0, 0.7 + 1.2 * rise * ease.outCubic(u)], size: [0.6 * R + 0.2, 0.9], color: glowPaint, color2: hot,
        glow: 1, alpha: (u) => 0.35 * bump(0.2)(u), p: { power: 1.6 },
      });
    }
    // The last lift: quick, from the middle of the circle, and over while the circle is still there, so nothing is
    // left alone at the end (a lone mote is a single stray block in pixel themes). Staggered and from a deep box, so
    // it never starts as one flat band. They only shrink away, keeping full alpha: pixel themes turn a half-faded
    // mark into a checker, and a slow shrink leaves toon a speck of ink outline, so the shrink is late and quick.
    const shrinkAway = keys([0, 1], [0.7, 0.9], [1, 0]);
    fx.sprites({
      name: 'motes', when: 'stop', sprite: 'mote', count: 10 * n, emit: 0.12, life: [0.2, 0.26],
      from: { shape: 'box', w: 1.2 * R, h: 0.6 * R, at: [0, 0.1 * R] }, dir: UP, spread: 0.3, speed: [3.4 * rise, 5 * rise], drag: 1,
      size: [0.06, 0.1], sizeOver: shrinkAway, alphaOver: pix ? undefined : fade(0.05, 0), color: motesPaint, glow: 1,
    });
    fx.sprites({
      name: 'crosses', when: 'stop', sprite: 'cross', count: 5 * n, emit: 0.1, life: [0.24, 0.3],
      from: { shape: 'box', w: 0.8 * R, h: 0.4 * R }, dir: UP, spread: 0.25, speed: [3.4 * rise, 4.4 * rise], drag: 1,
      size: [0.1 * plus, 0.15 * plus], sizeOver: shrinkAway, rot: [-0.12, 0.12], alphaOver: pix ? undefined : fade(0.05, 0), color: crossesPaint, glow: 1,
    });

    fx.sound('heal');
    // A soft chime as the last light lifts off, quieter than the opening chord.
    fx.sound('sparkle', { when: 'stop', volume: 0.4 });
  },
});
