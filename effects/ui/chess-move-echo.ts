import { defineEffect } from '../../core/index.ts';
import { ring } from '../../shapes/basic.ts';
import { echoBoard, echoPawn } from '../../shapes/chess-move-echo.ts';

function smooth(t: number) {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

export default defineEffect({
  id: 'ui.chess-move-echo',
  title: 'Chess move echo',
  category: 'ui',
  use: 'Center on the middle square of a pawn opening to replay its two-square advance with a delayed outline.',
  find: {
    en: ['delayed echo of chess move', 'pawn move afterimage', 'ghost chess piece replay', 'chessboard double step'],
    zh: ['国际象棋走棋回声', '棋子移动残影', '兵走两格', '走棋延迟重放'],
  },
  events: ['ui.confirm'],
  timing: 'once', duration: 1.6, extent: 1.86, extentMax: 2.52, center: [0, 0.44],
  kind: 'echo', objects: ['board', 'pawn'],
  params: {
    square: { default: 1, min: 0.78, max: 1.32, about: 'Width of each square and half the travel distance.' },
    size: { default: 0.76, min: 0.57, max: 0.86, about: 'Half-height of the pawn in square widths.' },
    lag: { default: 0.48, min: 0.3, max: 0.63, about: 'Seconds before the hollow pawn repeats the move.' },
    slide: { default: 0.45, min: 0.32, max: 0.55, about: 'Time in seconds for each advance.' },
    arc: { default: 0.24, min: 0.06, max: 0.43, about: 'Height of the lifted move above the board in squares.' },
    rim: { default: 0.112, min: 0.085, max: 0.16, about: 'Thickness of the echo outline relative to the pawn.' },
    depth: { default: 0.34, min: 0.22, max: 0.5, about: 'Apparent depth of the checkerboard rows.' },
    marks: { default: 4, min: 2, max: 7, about: 'Number of bright dashes along the replay path.' },
  },
  variants: {
    blitz: { about: 'A fast low slide with a close, heavy echo for blitz play.', speed: 1.38, params: { lag: 0.31, arc: 0.08, rim: 0.15, marks: 2 } },
    study: { about: 'A deliberate high lift with a late fine outline for studying a move.', speed: 0.8, params: { lag: 0.62, slide: 0.54, arc: 0.41, marks: 7, depth: 0.46 } },
    overlay: { about: 'Only the ghost move and landing cues for a board that already shows its own pawn.', parts: { board: { off: true }, pawn: { off: true } }, params: { rim: 0.145, size: 0.84 } },
  },
  build(fx) {
    const { square, size, lag, slide, arc, rim, depth, marks } = fx.p as Record<'square' | 'size' | 'lag' | 'slide' | 'arc' | 'rim' | 'depth' | 'marks', number>;
    const tile = square * Math.sqrt(fx.intensity);
    const h = tile * size;
    const glint = fx.rand.range(-0.165, -0.054);
    const first = 0.14;
    const last = first + lag + slide;
    const end = 1.53;
    const flat = fx.look.solid > 0;
    const rise = fx.reduced ? 0 : tile * arc;
    const startX = fx.reduced ? 0 : -tile;
    const travel = tile - startX;
    const open = (t: number) => smooth(t / 0.11) * smooth((end - t) / 0.21);
    const boardSize = (u: number) => 1.8 * tile * open(u * end);
    fx.shape(echoBoard, {
      name: 'board', dur: end, pos: [0, -0.05 * tile * depth],
      size: [boardSize, u => depth * boardSize(u)], color: 'primary', color2: 'secondary', color3: 'accent',
      glow: 0, alpha: flat ? 1 : 0.76,
    });

    // The dashes light in order on the first pass and retract under the echo.
    const count = Math.round(marks);
    for (let i = 0; i < count; i++) {
      const s = (i + 0.5) / count;
      const x = startX + s * travel;
      const width = travel * 0.65 / count;
      const y = -tile * depth * 0.21;
      const weight = tile * fx.rand.range(0.048, 0.088);
      fx.ribbon({
        name: 'route', at: first + s * slide, dur: lag + 0.12,
        path: k => [x + width * (k - 0.5), y],
        width: u => weight * smooth(u * 6) * smooth((1 - u) * 4),
        color: ['accent', 'core'], glow: 0.48,
      });
    }

    for (const echo of [false, true]) {
      const at = echo ? lag : 0;
      const land = first + at + slide;
      const dur = echo ? last + 0.13 - at : end - 0.045;
      const progress = (u: number) => smooth((u * dur - first) / slide);
      const height = (u: number) => h * smooth(u * dur / 0.105) * smooth((1 - u) * dur / (echo ? 0.115 : 0.21));
      const pulse = Math.min(0.32, end - land + 0.035);
      const footing = (u: number) => tile * open(land - 0.035 + u * pulse);
      fx.shape(ring, {
        name: 'landing', at: land - 0.035, dur: pulse,
        pos: u => [footing(u), 0], color: echo ? 'accent' : 'core', color2: 'primary',
        size: [u => footing(u) * 0.95, u => footing(u) * depth * 1.02], glow: 0.36,
        p: { radius: u => 0.345 + 0.4 * (1 - (1 - u) ** 3), width: u => 0.14 * (1 - u) },
        alpha: u => 1 - u * u,
      });
      fx.shape(echoPawn, {
        name: echo ? 'echo' : 'pawn', at, dur,
        pos: u => {
          const s = progress(u);
          const boardScale = open(at + u * dur);
          return [(startX + travel * s) * boardScale, 0.857 * height(u) + rise * 4 * s * (1 - s)];
        },
        size: height, color: echo ? 'accent' : 'primary', color2: 'secondary', color3: 'core',
        p: { gleam: glint, rim, hollow: echo ? 1 : 0 }, glow: echo ? 0.52 : 0.06,
        alpha: echo && !flat ? 0.83 : 1,
      });
      fx.sound('hit', { at: land, volume: echo ? 0.16 : 0.37, pitch: echo ? 1.84 : 1.48 });
    }
  },
});
