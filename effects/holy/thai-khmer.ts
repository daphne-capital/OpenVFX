import { bump, defineEffect, ease, fall, keys, ramp } from '../../core/index.ts';
import type { Vec2 } from '../../core/index.ts';
import { burst, glow, ring } from '../../shapes/basic.ts';

/** Seconds the whole play takes. The gold leaf is shown from the first moment and ends in the last 0.4 s. */
const DURATION = 2;
/** When the glint leaves the tip, after the first sun has touched it. */
const START = 0.3;
/** Where the finial's own curve ends and the lip of the eave begins, as a share of the whole path (tip 0, drip 1). */
const EAVE = 0.8;
/** Radius of the quarter turn the lip of the eave makes, in units. */
const LIP = 0.45;
/** Where the tip stands, in units before `reach`. */
const TIP: Vec2 = [1, 0.8];
/** Where the finial meets the eave. */
const FOOT: Vec2 = [-1, -0.6];

export default defineEffect({
  id: 'holy.thai-khmer',
  title: 'Chofa tip glint',
  category: 'holy',
  kind: 'sweep',
  objects: ['finial', 'inlay'],
  use: 'The first sun touches a gilded temple finial and one bright glint runs down its curve and drops off the eave. Place it on the roof corner or the shrine you want to light up, at dawn, on a reveal or on a blessing.',
  find: {
    en: ['chofa', 'temple roof glint', 'gold leaf', 'finial', 'dawn glint', 'sunrise on a roof', 'thai temple', 'khmer temple', 'gilded sparkle', 'shine along a curve'],
    zh: ['天花', '寺庙屋脊', '金箔', '泰式寺庙', '日出反光', '高棉寺庙', '屋脊闪光', '金色光芒'],
  },
  events: ['checkpoint', 'level.start', 'ui.ready'],
  timing: 'once',
  duration: DURATION,
  extent: 1.85,
  center: [0, -0.2],
  extentMax: 3.4,
  elemental: true,
  params: {
    tipAngle: { default: 62, min: 25, max: 88, about: 'How far the tip turns up, in degrees from level: 25 a low flat horn, 88 a tip that points straight at the sky.' },
    glintWidth: { default: 0.22, min: 0.08, max: 0.5, about: 'Thickness of the bright glint as it runs down the curve, in units.' },
    glintLength: { default: 0.16, min: 0.06, max: 0.4, about: 'How much of the curve the glint covers at once, as a share of its length: 0.06 a dot, 0.4 a long streak.' },
    run: { default: 0.6, min: 0.3, max: 1, about: 'Seconds the glint takes to race from the tip to the eave.' },
    thickness: { default: 1, min: 0.5, max: 1.8, about: 'Thickness of the gilded finial and of its inlay, as a share of the usual.' },
    swoop: { default: 1, min: 0.4, max: 1.5, about: 'How long the upturned end is before it meets the roof: 0.4 a stub, 1.5 a long sweeping neck.' },
    drips: { default: 8, min: 2, max: 24, about: 'Gold drops that fall off the eave as the glint leaves it.' },
    flare: { default: 1, min: 0.5, max: 2, about: 'Size of the star of light and the sparks where the sun first touches the tip.' },
    afterglow: { default: 0.5, min: 0.15, max: 1, about: 'How much of the curve stays warm behind the glint, as a share of its length, before the leaf goes dim again.' },
    reach: { default: 1, min: 0.7, max: 1.8, about: 'Size of the whole finial: the curve, the roof lip and the drop, in proportion.' },
  },
  variants: {
    jade: {
      about: 'A jade-green temple: emerald leaf with a straight-up tip and a long thin glint.',
      colors: ['#34d399', '#0b7a5a', '#c8ffe8', '#fff3a8'], params: { tipAngle: 80, glintLength: 0.3, glintWidth: 0.14 },
    },
    khmer: {
      about: 'A sandstone dawn over a tower: a low warm orange horn and a wide, heavy glint that sheds only a few drops.',
      colors: ['#ff9a3d', '#b2431a', '#ffe3b0'], params: { tipAngle: 35, glintWidth: 0.4, drips: 3, swoop: 0.6 },
    },
    swift: {
      about: 'A flash of morning light: the glint is over in a third of a second.',
      speed: 1.4, params: { run: 0.3, glintLength: 0.3, afterglow: 0.2 },
    },
    moon: {
      about: 'Moonlight on silver leaf: a cool pale glint with no sun glow and a slow, long afterglow.',
      colors: ['#bcd3ff', '#5a74c9', '#ffffff', '#9fe8ff'], params: { afterglow: 1, run: 0.9 }, parts: { sun: { off: true } },
    },
    mini: {
      about: 'A small finial on a shrine or a toy: half the size with a few drops.',
      scale: 0.6, params: { drips: 3, flare: 0.7 },
    },
    brimGlint: {
      about: 'A sharp white star skims the curved edge of a hat brim with a short silver streak behind it.',
      colors: ['#d3ebff', '#7594b7', '#e6faff', '#ffffff'], glow: 0.85,
      params: { tipAngle: 42, swoop: 1.4, thickness: 0.84, glintWidth: 0.12, glintLength: 0.21, run: 0.69, afterglow: 0.15 },
      parts: {
        finial: { colors: ['#587899', '#243850'], rotation: -0.62 },
        inlay: { colors: ['#b2d1ea'], size: 0.54, rotation: -0.62 },
        glint: { size: 1.55, rotation: -0.62 }, sheen: { rotation: -0.62 },
        sun: { off: true }, flare: { off: true }, drops: { off: true },
      },
    },
    cableSurge: {
      about: 'A cyan pulse races down a curved blue cable and leaves a short electric glow behind it.',
      colors: ['#00bcff', '#1262fa', '#59efff', '#e4ffff'],
      params: { tipAngle: 61, swoop: 1.28, thickness: 0.52, glintWidth: 0.19, glintLength: 0.23, run: 0.98, afterglow: 0.3 },
      parts: {
        finial: { colors: ['#638fbd', '#3b6190'] }, inlay: { off: true }, glint: { size: 0.76 },
        sun: { off: true }, flare: { off: true }, drops: { off: true },
      },
    },
  },
  source: 'thai-khmer/chofa-tip-glint',
  build(fx) {
    const { reach, run, glintWidth, thickness, afterglow, flare } = fx.p;
    const length = fx.p.glintLength;
    const soft = fx.look.edge > 0.2;
    const flat = fx.look.solid > 0;
    const pix = fx.look.theme.pixel > 0;
    const k = reach;
    const angle = (fx.p.tipAngle * Math.PI) / 180;
    const dir: Vec2 = [Math.cos(angle), Math.sin(angle)];
    const neck = 0.9 * fx.p.swoop;
    const tip: Vec2 = [TIP[0] * k, TIP[1] * k];
    const foot: Vec2 = [FOOT[0] * k, FOOT[1] * k];
    // The finial runs from its tip (s = 0) back to the eave (s = 0.8) as a cubic curve that leaves the tip along the
    // way it points, then continues past the foot over a quarter-turn lip that drops down (s = 1).
    const c1: Vec2 = [tip[0] - dir[0] * neck * k, tip[1] - dir[1] * neck * k];
    const c2: Vec2 = [foot[0] + 1.4 * k, foot[1] + 0.05 * k];
    const bez = (t: number): Vec2 => {
      const a = (1 - t) ** 3;
      const b = 3 * (1 - t) ** 2 * t;
      const c = 3 * (1 - t) * t * t;
      const d = t ** 3;
      return [a * tip[0] + b * c1[0] + c * c2[0] + d * foot[0], a * tip[1] + b * c1[1] + c * c2[1] + d * foot[1]];
    };
    const path = (s: number): Vec2 => {
      if (s <= EAVE) return bez(s / EAVE);
      const phi = ((s - EAVE) / (1 - EAVE)) * (Math.PI / 2);
      return [foot[0] - LIP * k * Math.sin(phi), foot[1] - LIP * k * (1 - Math.cos(phi))];
    };
    const drip = path(1);

    // The gold leaf: shown at once, a dull body that swells from the tip, and it thins away in the last 0.4 s. Flat
    // themes cannot fade, so it ends by narrowing.
    const body = 0.3 * thickness * k;
    const bodyWidth = keys([0, 0], [0.12, body], [0.78, body], [0.93, 0]);
    // From its tip the leaf thickens to the eave, where it curls over the lip and narrows to a point.
    const taper = (s: number): number => (s <= EAVE ? Math.min(1, 0.1 + (s / 0.55) ** 0.8) : 1 - 0.7 * ((s - EAVE) / (1 - EAVE)));
    const own = fx.recoloured();
    // Both close up from the tip over the last tenth, so nothing is left at the end.
    const gone = keys([0, 0], [0.9, 0], [1, 1]);
    const soften = soft ? 0.7 : 1;
    fx.ribbon({
      name: 'finial', dur: DURATION, path, head: 1, tail: gone, width: bodyWidth, taper,
      color: own ? ['gold', 'gold', 'secondary'] : 'gold', alpha: soften, glow: 0.2, segments: 36,
    });
    // A thin inlay of coloured glass down the middle of the finial.
    fx.ribbon({
      name: 'inlay', dur: DURATION, path: (s) => path(0.12 + s * (EAVE - 0.2)), head: 1, tail: gone,
      width: keys([0, 0], [0.18, 0.1 * thickness * k], [0.75, 0.1 * thickness * k], [0.9, 0]), taper: (s) => Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.6,
      color: 'accent', alpha: soften, glow: 0.4, segments: 24,
    });

    // The glint rides the whole path, tip to drip. It leads with a bright head and its tail closes up on the head at
    // the end, so it leaves nothing behind. `pos` is how far the leading end has gone along the path, plus its length.
    const gl = START;
    const gw = glintWidth * k * (flat ? 1.35 : 1);
    const glDur = run * (1 + length);
    const lead = (u: number): number => ease.in(u) ** 0.8 * (1 + length);
    const head = (u: number): number => Math.min(1, lead(u));
    const trail = (u: number): number => Math.max(0, Math.min(1, lead(u) - length));
    fx.ribbon({
      name: 'glint', at: gl, dur: glDur, path: (s) => path(s), head, tail: trail,
      width: keys([0, 0], [0.1, gw], [0.85, gw], [1, gw * 0.4]), taper: (s) => s ** 0.7,
      color: flat ? 'core' : ['gold', 'core', 'core'], alpha: 1, glow: 1, segments: 30,
    });
    fx.shape(burst, {
      name: 'glint', at: gl, dur: glDur, pos: (u) => path(head(u)),
      size: keys([0, 0.1], [0.12, 0.3 * k * (0.6 + glintWidth) * (flat ? 1.4 : 1)], [0.9, 0.3 * k * (0.6 + glintWidth) * (flat ? 1.4 : 1)], [1, 0.05]),
      rot: ramp(0, 1.2), color: own ? 'accent' : 'gold', color2: 'core', glow: 1,
      p: { radius: 0.9, spikes: 4, sharp: 2.2, inner: 0.06, jitter: 0 },
    });
    // The warm sheen on the leaf the glint has just crossed: it lights the finial up behind the glint, then lets go.
    const sheenTail = (u: number): number => Math.max(0, Math.min(1, lead(u) - length - afterglow * 0.9));
    fx.ribbon({
      name: 'sheen', at: gl, dur: glDur * 1.1, path: (s) => path(Math.min(EAVE, s)), head: (u) => Math.min(EAVE, head(u / 1.1)), tail: (u) => Math.min(EAVE, sheenTail(u / 1.1)),
      width: keys([0, 0], [0.1, 0.62 * body], [0.8, 0.5 * body], [1, 0]), taper: (s) => 0.4 + 0.6 * s,
      color: own ? ['secondary', 'gold', 'gold'] : ['gold', 'gold', 'core'], alpha: fall(0.9), glow: 0.8, segments: 30,
    });

    // The first sun: a soft light at the tip in soft themes, a ring of light in flat ones, and the star with its sparks.
    if (soft) {
      fx.shape(glow, {
        name: 'sun', dur: 0.7, pos: tip, size: ramp(0.5 * k, 1.1 * k, ease.outCubic), color: 'gold', color2: 'core', alpha: bump(0.35),
        p: { radius: 0.95, power: 1.6 },
      });
    } else {
      fx.shape(ring, {
        name: 'sun', dur: 0.6, pos: tip, size: 0.9 * k, color: 'gold', color2: 'core', alpha: fall(0.2, ease.out),
        p: { radius: ramp(0.2, 0.95, ease.outCubic), width: ramp(0.2, 0.03, ease.out) },
      });
    }
    fx.shape(burst, {
      name: 'flare', at: 0.05, dur: 0.55, pos: tip, size: keys([0, 0.1], [0.2, 0.55 * k * flare], [0.6, 0.4 * k * flare], [1, 0]),
      rot: ramp(0.3, 0.9), color: own ? 'accent' : 'gold', color2: 'core', glow: 1,
      p: { radius: 0.95, spikes: 4, sharp: 2.4, inner: 0.05, jitter: 0 },
    });
    fx.sprites({
      name: 'flare', sprite: 'spark', count: 9 * fx.intensity, at: 0.1, emit: 0.1, life: [0.25, 0.5], from: { shape: 'point', at: tip },
      speed: [0.8 * k, 2.2 * k], drag: 3.5, size: pix ? [0.04, 0.07] : flat ? [0.06, 0.1] : [0.04, 0.08], aspect: [1.6, 3.2],
      sizeOver: fall(0.3), color: own ? ['core', 'accent', 'gold'] : ['core', 'gold', 'gold'], glow: 1,
    });

    // The drops that fall from the eave as the glint leaves it: real gravity, so the game's gravity and wind reach them.
    const off = gl + run;
    fx.sprites({
      name: 'drops', sprite: 'mote', count: fx.p.drips * fx.intensity, at: off - 0.04, emit: 0.18, life: [0.3, 0.55], from: { shape: 'point', at: drip },
      dir: -Math.PI / 2 - 0.5, spread: 1.2, speed: [0.4 * k, 1.4 * k], gravity: 5, drag: 0.8, size: pix ? [0.06, 0.1] : [0.06, 0.11], sizeOver: fall(0.5),
      color: own ? ['core', 'gold', 'secondary'] : ['core', 'gold', 'gold'], glow: 0.8,
    });
    fx.light({ name: 'sun', at: 0, dur: 0.9, pos: tip, color: 'gold', intensity: (u) => 1.2 * bump(0.35)(u), radius: 3 * k });

    fx.sound('sparkle', { at: 0.05, volume: 0.7 });
    fx.sound('sweep', { at: gl, pitch: 1.4, volume: 0.5 });
    fx.sound('coin', { at: off, volume: 0.4 });
  },
});
