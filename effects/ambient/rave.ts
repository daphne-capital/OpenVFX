import { defineEffect, ease, keys } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { cover } from '../../shapes/screen.ts';
import { raveBeam, raveBreath, raveBulb, raveCover } from '../../shapes/ambient-rave.ts';

type Param = 'cut' | 'hold' | 'lift' | 'bulb' | 'height' | 'rays' | 'flare' | 'reach' | 'spread' | 'breath' | 'dust' | 'glare' | 'soft' | 'sway' | 'tint';

const EXTENT = 4;
const DURATION = 2.4;
/** The bulb's lit stretch ends this long before the effect does, at the latest, so its fade always has room. */
const TAIL = 0.04;

/**
 * Blackout before the drop. Every light dies at once (`cut`), the room holds its breath in the dark (`hold`) while a
 * thin ring of pressure draws in on a spot high above the origin, then the kick lands: one white bulb ignites there,
 * throws a cone of light down, and its light floods out through the cover (`lift`) until the room is whole again; the
 * bulb burns a little longer and goes out. The game swaps what is behind it on 'covered', in the middle of the dark,
 * and 'drop' says when the kick lands.
 *
 * Timing is in shares of the duration. The cover is the room's dark: the theme's own ink, tinted a little toward the
 * effect's deep colour, or (recoloured) a very dark shade of the second colour. The bulb is the hot `core`, its halo and
 * cone `primary`, and its ray tips and the front of the spreading light `accent`; the ring that draws in is `secondary`.
 * `calm` is the reduced-motion version: the same blackout and the same bulb, as a slow fade in and out with nothing
 * flashing, spinning or swinging.
 */
function rave(fx: Fx<Param>, calm: boolean): void {
  const D = fx.duration;
  const k = Math.sqrt(fx.intensity);
  const cut = fx.p.cut;
  const kick = cut + fx.p.hold;
  const lift = Math.min(fx.p.lift, 1 - TAIL - kick);
  const end = kick + lift;
  const kickAt = D * kick;
  const lamp = fx.p.bulb;
  const rays = Math.round(fx.p.rays);
  const place = { height: fx.p.height };

  // How dark the room is: the lights die over `cut`, stay dead through the hold, and the cover goes once the light
  // has filled the screen (a calm play lets it go slowly over the whole lift instead).
  const dark = calm
    ? keys([0, 0], [cut, 1], [kick, 1], [end, 0], [1, 0])
    : keys([0, 0], [cut, 1], [kick + 0.8 * lift, 1], [end, 0], [1, 0]);
  // The hole of light round the bulb: a small bright hole at the kick that slams open and settles.
  const lit = (u: number): number => (calm || u < kick ? 0 : 0.03 + 0.97 * ease.out(Math.min(1, (u - kick) / lift)));
  // The bulb swings a little after the kick, settling: x in effect units, the same for the cover, the bulb and its
  // cone, so the light always opens from the lamp.
  const swing = (u: number): number => (calm || u < kick ? 0 : fx.p.sway * Math.exp(-(u - kick) * D * 1.7) * Math.sin((u - kick) * D * 3.4));
  const swung = { ...place, sx: swing };
  // The bulb ignites in a few drawings (about 0.08 s), holds while the room fills, then fades out over the tail.
  const glow = calm ? keys([0, 0], [kick, 0], [kick + 0.1, 1], [1, 1]) : keys([0, 0], [kick, 0.3], [kick + 0.035, 1], [1, 1]);
  const on = keys([0, 0], [kick, 0], [kick + 0.005, 1], [end, 1], [1, 0]);
  const onCalm = keys([0, 0], [kick, 0], [kick + 0.1, 1], [end, 1], [1, 0]);

  fx.post(raveCover, {
    name: 'blackout', color: 'primary', color2: 'secondary', color3: 'accent', anchored: true,
    p: { dark, lit, soft: fx.p.soft, tint: fx.p.tint, whole: fx.recoloured('blackout') ? 1 : 0, ...swung },
  });
  if (!calm) {
    // The sub-bass pulling in: one thin ring from past the screen's edge down to the bulb's spot, brightening as it
    // goes and gone the moment the kick lands.
    fx.post(raveBreath, {
      name: 'breath', color: 'secondary', color2: 'accent', anchored: true,
      alpha: keys([0, 0], [cut, 0], [cut + 0.25 * fx.p.hold, 0.2 * fx.p.breath], [kick - 0.02, 0.85 * fx.p.breath], [kick, 0], [1, 0]),
      p: {
        r: keys([0, 0], [cut, 9.5], [kick, 0]),
        width: keys([0, 0.03], [kick - 0.1, 0.045], [kick, 0.08]), height: fx.p.height, sx: 0,
      },
    });
  }
  fx.post(raveBeam, {
    name: 'beam', color: 'core', color2: 'secondary', color3: 'accent', anchored: true,
    alpha: calm ? onCalm : keys([0, 0], [kick, 0], [kick + 0.005, 0.9], [end, 0.7], [1, 0]),
    p: { glow: glow, spread: fx.p.spread, len: fx.p.reach, rad: lamp, ...swung },
  });
  fx.post(raveBulb, {
    name: 'bulb', color: 'core', color2: 'primary', color3: 'accent', anchored: true,
    alpha: calm ? onCalm : on,
    p: { glow, rad: lamp * k, rays, flare: fx.p.flare, turn: calm ? 0 : (u: number): number => (u - kick) * 1.2, ...swung },
  });
  fx.light({
    name: 'bulb', color: 'core', at: kickAt, dur: D - kickAt, pos: [0, fx.p.height], radius: 7,
    intensity: keys([0, 0], [0.04, 2.6], [(end - kick) / (1 - kick), 1.6], [1, 0]),
  });
  if (!calm) {
    // A single hard white flash at the kick, a few drawings long. Marked for the flash limiter; reduced motion drops it.
    fx.post(cover, {
      name: 'flash', color: 'core', flash: true, at: kickAt, dur: 0.3,
      alpha: keys([0, 0], [0.08, fx.p.glare], [1, 0]),
    });
    fx.sprites({
      name: 'dust', sprite: 'mote', count: fx.p.dust * fx.intensity, emit: 0.12, at: kickAt + 0.02, life: [0.4, 0.8],
      from: { shape: 'box', w: 2.4, h: 3.6, at: [0, fx.p.height - 2.4] }, dir: Math.PI / 2, spread: 3.14, speed: [0.1, 0.5],
      gravity: 0.5, drag: 1.2, size: [0.05, 0.1], alphaOver: (u: number): number => Math.min(u / 0.15, (1 - u) / 0.45, 1),
      color: ['core', 'primary', 'secondary', 'accent'], glow: 1,
    });
    fx.feel({ at: kickAt, shake: 0.28, zoom: 0.02 });
  }
  fx.signal('covered', D * (cut + kick) / 2);
  fx.signal('drop', kickAt);
  fx.sound('charge', { at: D * cut, volume: 0.35, pitch: 0.7 });
  fx.sound('heavy', { at: kickAt, pitch: 0.65 });
  fx.sound('sparkle', { at: kickAt + 0.04, volume: 0.5 });
}

export default defineEffect({
  id: 'ambient.rave',
  title: 'Blackout before the drop',
  category: 'ambient',
  use: 'The beat of silence before the drop, in a club, a rave level or a boss intro: play it on the stage; every light dies, the room holds its breath, then the kick lands and one bulb ignites high above and floods the room.',
  find: {
    en: ['blackout', 'rave', 'the drop', 'lights out', 'club', 'edm drop', 'bass drop', 'light bulb', 'power cut', 'warehouse party'],
    zh: ['熄灯', '停电', '电音', '夜店', '低音炸裂', '灯泡亮起', '黑场'],
  },
  events: ['scene.change', 'level.start', 'charge.release'],
  timing: 'transition',
  duration: DURATION,
  extent: EXTENT,
  params: {
    cut: { default: 0.05, min: 0.03, max: 0.12, about: 'Share of the time the lights take to die: 0.03 is a hard cut, 0.12 a quick dim.' },
    hold: { default: 0.4, min: 0.2, max: 0.45, about: 'Share of the time the room stays dark before the kick: the held breath. 0.2 is half a beat, 0.45 a long, tense dark.' },
    lift: { default: 0.3, min: 0.2, max: 0.35, about: 'Share of the time the light takes to flood out and fill the room after the kick: a short one slams, a long one rolls out.' },
    bulb: { default: 0.32, min: 0.15, max: 0.55, about: 'Radius of the bulb in effect units, which also sets the width of its cone at the lamp.' },
    height: { default: 2.4, min: 1.2, max: 3, about: 'How high above the origin the bulb hangs, in effect units; the light opens from there.' },
    rays: { default: 8, min: 4, max: 14, about: 'How many thin rays the bulb throws, evenly round it.' },
    flare: { default: 1.1, min: 0.5, max: 1.8, about: 'Length of the bulb\'s rays beyond the lamp, in effect units.' },
    reach: { default: 5.5, min: 3, max: 7, about: 'How far the cone of light hangs below the bulb, in effect units.' },
    spread: { default: 0.38, min: 0.2, max: 0.6, about: 'Half-angle of the cone of light in radians: 0.2 is a narrow spot, 0.6 a wide floodlight.' },
    breath: { default: 0.6, min: 0.15, max: 1, about: 'How strong the ring that draws in on the bulb during the dark is: 0.15 a faint hint, 1 a clear pulse.' },
    dust: { default: 24, min: 6, max: 50, about: 'How many motes of dust hang in the light after the kick.' },
    glare: { default: 0.4, min: 0.1, max: 0.7, about: 'Strength of the brief white flash at the kick: 0.1 a glint, 0.7 a hard whiteout.' },
    soft: { default: 1, min: 0.3, max: 3, about: 'Softness of the front of the spreading light in soft themes: 0.3 is a tight edge, 3 a wide feather. Flat themes keep a hard edge.' },
    sway: { default: 0.25, min: 0, max: 0.6, about: 'How far in effect units the bulb swings sideways after it ignites, settling: 0 holds it still.' },
    tint: { default: 0.25, min: 0, max: 1, about: 'Colour of the dark in the theme\'s own colours: 0 is the plain ink, 1 a deep shade of the effect\'s second colour. A recolour paints the dark itself.' },
  },
  variants: {
    ultraviolet: { about: 'A violet blacklight rave: a purple bulb with many rays and a wide cyan-edged cone.', colors: ['#a24bff', '#2a0a6e', '#38f0ff'], params: { rays: 12, spread: 0.55, dust: 40 } },
    workLight: { about: 'A bare amber work-light in an empty warehouse: a bigger bulb that swings on its cable under a narrow cone.', colors: ['#ffc15a', '#7a3a00', '#fff2c4'], params: { sway: 0.55, bulb: 0.45, rays: 4, spread: 0.26 } },
    slam: { about: 'A hard drop: a long dark, then a whiteout and a heavy shake as the light slams open.', params: { hold: 0.45, lift: 0.2, glare: 0.7 }, shake: 1.6 },
    afterhours: { about: 'A quiet after-hours drop: a small warm bulb with few rays, little dust and a soft glint instead of a flash.', colors: ['#ff9d5c', '#5a1a30', '#ffd9a8'], params: { bulb: 0.2, rays: 5, reach: 3.5, glare: 0.1, dust: 8, breath: 1 }, speed: 0.8 },
    quick: { about: 'A brisk drop at almost twice the speed, for a fast room change.', speed: 1.7, params: { hold: 0.25 } },
  },
  source: 'rave/blackout-before-the-drop',
  build(fx) {
    rave(fx, false);
  },
  reduced(fx) {
    rave(fx, true);
  },
});
