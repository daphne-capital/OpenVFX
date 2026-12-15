// A row of typed characters that land one after another, for typewriter and dialogue effects.
import { defineShape } from '../core/define.ts';

/**
 * A line of type: a row of blocky characters standing on a baseline, each one a block of its own width and height,
 * some cells left blank. `reveal` (0 to 1) is how far along the line has been struck; the newest characters are hot
 * (`c1`), the rest `c0`. `gone` (0 to 1) takes characters away in random order, so a line leaves solid, never faded.
 * Use it with a wide quad: size [halfWidth, halfHeight].
 */
export const typeLine = defineShape({
  name: 'type-line',
  about: 'A row of struck blocky characters: reveal runs the strike along the line, gone removes them again; c0 ink, c1 the freshly struck ones.',
  params: { cells: 20, row: 0, ink: 0.8, reveal: 1, gone: 0, hot: 4 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 P = uv * SIZE;
  float cw = 2.0 * SIZE.x / max(p_cells, 1.0);
  float cx = floor((P.x + SIZE.x) / cw);
  float x0 = (cx + 0.5) * cw - SIZE.x;
  float rowKey = fract(p_row * 0.137 + PLAY * 13.0) * 19.0;
  float hInk = hash21(vec2(cx, rowKey));
  float hW = hash21(vec2(cx + 31.0, rowKey + 3.0));
  float hH = hash21(vec2(cx * 1.7 + 5.0, rowKey + 1.0));
  float hGone = hash21(vec2(cx + 71.0, rowKey + 2.0));
  float present = step(hInk, p_ink) * step((cx + 0.5) / max(p_cells, 1.0), p_reveal) * step(p_gone, hGone);
  float halfW = mix(0.5, 0.86, hW) * cw * 0.5;
  float H = mix(0.45, 1.0, hH) * 1.6 * SIZE.y;
  vec2 ctr = vec2(x0, -0.8 * SIZE.y + 0.5 * H);
  vec2 q = abs(P - ctr) - vec2(halfW, 0.5 * H);
  float d = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)) / max(SIZE.y, 0.001);
  d = mix(1.0, d, present);
  float age = p_reveal * p_cells - (cx + 0.5);
  float hot = clamp(1.0 - age / max(p_hot, 0.1), 0.0, 1.0) * step(p_reveal, 0.999);
  return vec4(inked(mix(c0, c1, hot), d), fill(d));
}`,
});
