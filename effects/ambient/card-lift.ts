import { clamp01, defineEffect, ease } from '../../core/index.ts';
import type { Fx } from '../../core/index.ts';
import { airCard, cardCorners, liftShadow, playingBoard } from '../../shapes/card-lift.ts';

type Control = 'distance' | 'height' | 'flight' | 'bank' | 'cardSize' | 'pip' | 'columns' | 'depth';
const duration = 1.65;

function build(fx: Fx<Control>) {
  const { distance, height, flight, bank, cardSize, pip, columns, depth } = fx.p as Record<Control, number>;
  const calm = fx.reduced;
  const lean = fx.rand.range(-0.085, 0.085);
  const sweep = fx.rand.range(0.91, 1.08);
  const reach = distance * (calm ? 0.19 : 0.5);
  const lift = height * (calm ? 0.22 : 1);
  const scale = Math.sqrt(fx.intensity);
  const boardY = -0.66;
  const size = (u: number) => scale * ease.smooth(clamp01((0.966 - u) / 0.17));
  const phase = (u: number) => clamp01((u - 0.08) / flight);
  // Peel away first, cross with the face up, then flatten against the board.
  const air = (u: number) => Math.sin(Math.PI * phase(u)) ** 0.85;
  const x = (u: number) => reach * (2 * ease.smooth(clamp01((phase(u) - 0.09) / 0.82)) - 1);
  const turn = (u: number) => lean * (1 - phase(u)) + (calm ? 0 : bank * sweep * air(u) * Math.cos(Math.PI * phase(u) * 1.32));
  const wide = (u: number) => size(u) * cardSize * (1 + (calm ? 0.03 : 0.19) * air(u));
  const flat = (u: number) => size(u) * cardSize * 0.64;
  const landing = (0.08 + flight) * duration;

  fx.shape(playingBoard, {
    name: 'board', dur: duration, pos: u => [0, boardY * size(u)], size: [u => 3.32 * size(u), u => depth * size(u)],
    color: 'primary', color2: 'secondary', color3: 'accent', glow: 0, p: { columns: Math.round(columns) },
  });
  fx.shape(cardCorners, {
    name: 'target', dur: duration, pos: u => [reach * size(u), boardY * size(u)],
    size: [u => cardSize * size(u) * 1.14, u => flat(u) * 1.24],
    color: 'accent', color2: 'core', glow: 0.12,
    p: { weight: u => 0.057 + (calm ? 0 : 0.047 * ease.smooth(clamp01(1 - Math.abs(u - landing / duration) * 11))) },
  });
  fx.shape(liftShadow, {
    name: 'shadow', dur: duration, pos: u => [(x(u) + 0.11 * lift * air(u)) * size(u), (boardY - 0.07 - 0.07 * lift * air(u)) * size(u)],
    size: [u => size(u) * cardSize, flat], rot: u => turn(u) * 0.5, color: 'dark', color2: 'secondary', glow: 0, p: { air },
  });
  fx.shape(airCard, {
    name: 'card', dur: duration, pos: u => [x(u) * size(u), (boardY + lift * air(u)) * size(u)], rot: turn,
    size: [wide, u => wide(u) * (0.64 + (calm ? 0.07 : 0.36) * air(u))],
    color: 'core', color2: 'accent', color3: 'secondary', glow: 0,
    p: { pip, curl: u => (calm ? 0 : 0.12 * air(u)), glint: u => calm ? -2 : 4 * phase(u) - 2 },
  });
  fx.sound('whoosh', { at: duration * 0.08, pitch: 1.32, volume: 0.23 });
  fx.sound('hit', { at: landing, pitch: 1.72, volume: 0.19 });
  fx.signal('land', landing);
}

export default defineEffect({
  id: 'ambient.card-lift', title: 'Card lifting across a board', category: 'ambient',
  use: 'Play at the centre of a move to lift a heart card from one space and set it down in a marked space across the board.',
  find: {
    en: ['card lifting across board', 'pick up and place a card', 'playing card hovering over a checkerboard', 'move a card between spaces'],
    zh: ['卡牌抬起越过棋盘', '拿起并放下扑克牌', '红桃牌悬空移动', '卡牌落位'],
  },
  timing: 'once', duration, extent: 3.32, extentMax: 3.8, events: ['ui.select'], kind: 'sweep', objects: ['board', 'card'],
  params: {
    distance: { default: 3.1, min: 1.75, max: 3.55, about: 'Distance between the source and destination on the board.' },
    height: { default: 1.77, min: 0.9, max: 2.35, about: 'Height of the card above its own shadow at the crest.' },
    flight: { default: 0.58, min: 0.38, max: 0.67, about: 'Fraction of the play from first lift to touchdown.' },
    bank: { default: 0.42, min: 0.08, max: 0.76, about: 'Angle in radians the card leans through as it travels.' },
    cardSize: { default: 1.07, min: 0.8, max: 1.25, about: 'Half-height of the card before perspective and lift.' },
    pip: { default: 0.36, min: 0.23, max: 0.445, about: 'Size of the heart relative to the face of the card.' },
    columns: { default: 7, min: 4, max: 11, about: 'Number of checkerboard columns, rounded to a whole number.' },
    depth: { default: 1.33, min: 1.15, max: 1.85, about: 'Half-depth of the projected board in effect units.' },
  },
  variants: {
    quickPlay: { about: 'Flick a small card just above the next space for a quick turn.', speed: 1.25,
      params: { height: 0.93, flight: 0.4, distance: 1.87, cardSize: 0.83, bank: 0.2, columns: 9 } },
    showcase: { about: 'Raise an oversized heart high and hold it in view during a slow, sweeping play.', speed: 0.83,
      params: { height: 2.3, flight: 0.66, bank: 0.66, cardSize: 1.22, pip: 0.43, depth: 1.62 } },
    felt: { about: 'Carry an ivory card with a red heart across a broad green board.',
      colors: { primary: '#48ae8a', secondary: '#103848', core: '#fff3d4', accent: '#f33957' },
      params: { columns: 5, depth: 1.8, distance: 3.55, bank: 0.13, pip: 0.4 } },
  },
  build, reduced: build,
});
