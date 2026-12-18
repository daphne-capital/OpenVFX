import { defineEffect, ease, ramp } from '../../core/index.ts';
import { roomBlinds } from '../../shapes/room-blinds.ts';
import type { Fx } from '../../core/types.ts';

function room(fx: Fx, calm: boolean) {
  const { span, bars, width, tilt, travel, depth, shelves } = fx.p as Record<'span' | 'bars' | 'width' | 'tilt' | 'travel' | 'depth' | 'shelves', number>;
  const size = span * Math.sqrt(fx.intensity);
  const close = { size: ramp(1, 0, ease.outCubic) };
  const furniture = { size, close, glow: 0, dur: 6 };
  fx.shape(roomBlinds, {
    ...furniture, name: 'frame', color: 'secondary', color2: 'accent', color3: 'primary',
    p: { layer: 0, shelves },
  });
  fx.shape(roomBlinds, {
    ...furniture, name: 'covers', color: 'primary', color2: 'core', color3: 'accent',
    p: { layer: 1, shelves },
  });
  fx.shape(roomBlinds, {
    ...furniture, name: 'shadows', color: 'secondary', color2: 'primary', color3: 'accent',
    p: {
      layer: 2, shelves, bars, width, tilt, depth,
      shift: (u) => (calm ? 0.06 : travel) * Math.sin(2 * Math.PI * u - 0.7),
    },
  });
  fx.sprites({
    name: 'dust', sprite: 'mote', rate: 6 * fx.intensity, life: [0.7, 1],
    from: { shape: 'disc', r: size * 0.59 }, size: [0.018, 0.036], speed: [0.02, calm ? 0.03 : 0.09],
    color: ['core', 'accent'], glow: 0.33, alphaOver: (u) => Math.sin(Math.PI * u), close,
  });
  fx.sound('rise', { volume: 0.09, pitch: 0.65 });
}

export default defineEffect({
  id: 'shadow.bed-blinds',
  title: 'Moving blind shadows across a bed',
  category: 'shadow',
  use: 'Place at the middle of a bed to let the shadows of swaying window blinds travel over the pillows and quilt.',
  find: {
    en: ['moving shadow bars across bed', 'window blind shadows on quilt', 'slatted bedroom shade', 'stripes of shadow over pillows'],
    zh: ['床上移动的条形阴影', '百叶窗投影', '被子上的光影', '卧室窗影'],
  },
  events: ['ambient.dust'],
  timing: 'sustained', duration: 6, release: 0.65,
  extent: 2.5, extentMax: 3.6,
  kind: 'shadow', objects: ['frame', 'covers'],
  params: {
    span: { default: 2.5, min: 1.6, max: 3.6, about: 'Half size of the furniture and its pool of shade.' },
    bars: { default: 4, min: 1, max: 7, about: 'Number of shadow bands across two units of the projection.' },
    width: { default: 0.4, min: 0.2, max: 0.7, about: 'Fraction of each slat spacing in shadow.' },
    tilt: { default: 0.42, min: -0.75, max: 0.85, about: 'Slope of the shadows cast from the window.' },
    travel: { default: 0.69, min: 0.2, max: 1.3, about: 'Distance the shade swings in each direction in slat spacings.' },
    depth: { default: 0.76, min: 0.45, max: 1, about: 'Depth of the cast shade on the lit surfaces.' },
    shelves: { default: 0, min: 0, max: 1, about: 'Use a bookcase at 0.5 or above, or a bed below that.' },
  },
  variants: {
    bookshelves: {
      about: 'A single broad shadow sweeps over three shelves of books in a quiet library.',
      params: { shelves: 1, bars: 1, width: 0.32, travel: 0.52, tilt: -0.64 },
      colors: ['#c37c49', '#50406d', '#4ba29a', '#fbe0a6'],
    },
    moonlight: {
      about: 'Narrow blue slats creep down the bed in a still room at night.',
      colors: ['#7c9cda', '#383460', '#b2c1fb', '#e4eeff'], speed: 0.55,
      params: { bars: 6, width: 0.6, tilt: -0.21, travel: 0.36 },
    },
    sunrise: {
      about: 'Warm light pours through wide open blinds at a steep angle as the room wakes up.',
      colors: ['#ffb46e', '#884b64', '#e75251', '#fff1ca'],
      params: { bars: 3, tilt: 0.81, width: 0.24, depth: 0.57, travel: 1.1 },
    },
  },
  build(fx) { room(fx, false); },
  reduced(fx) { room(fx, true); },
});
