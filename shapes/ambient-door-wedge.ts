// A wedge of light thrown across a floor from a door that is ajar. The door is at the left edge of the quad
// (x = 0 in units from there), the light runs along +x and widens. One shape draws three things, chosen by `mode`:
// the lit wedge, the lines of the tiles it falls on, and the bright slit of the doorway itself.
import { defineShape } from '../core/define.ts';

export const doorWedge = defineShape({
  name: 'door-wedge',
  about:
    'Light from a door ajar. Units are real: open is the half gap at the door, slope how fast it fans out, reach how far it runs, tile one floor tile. '
    + 'mode 0 is the wedge (c0 far light, c2 the middle shade, c1 hot near the door), mode 1 the tile lines inside it (c0), mode 2 the slit of the doorway (c0).',
  params: { mode: 0, open: 0.3, slope: 0.3, reach: 3.5, tile: 0.5, line: 0.04, cool: 0.6, pad: 0.3 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  vec2 pos = vec2((uv.x + 1.0) * SIZE.x, uv.y * SIZE.y);
  float k = 1.0 / SIZE.y;
  float ox = pos.x - p_pad;
  float hw = p_open + ox * p_slope;
  // Wedge distance in units: its two slanted sides, the door at x = 0 and the far end.
  float dSide = (abs(pos.y) - hw) / sqrt(1.0 + p_slope * p_slope);
  float dFar = ox - p_reach;
  float dWedge = max(max(dSide, dFar), -ox);
  if (p_mode > 1.5) {
    float hh = p_open * 1.25 + 0.06;
    vec2 e = vec2(abs(ox - 0.03) - 0.04, abs(pos.y) - hh);
    float ds = max(e.x, e.y);
    return vec4(c0, fillw(ds * k, 0.05) * step(0.001, p_open));
  }
  if (p_mode > 0.5) {
    vec2 g = abs(fract(pos / p_tile + 0.5) - 0.5) * p_tile;
    float dl = min(g.x, g.y);
    float cover = stroke(dl * k, p_line * k * 0.5);
    float m = fillw(max(dWedge + 0.04, -(ox - 0.06)) * k, 0.1);
    return vec4(c0, cover * m * step(0.001, p_open));
  }
  float t = clamp(ox / max(p_reach, 0.001), 0.0, 1.0);
  float g = smoothstep(0.0, p_cool + 0.2, t);
  vec3 col = g < 0.5 ? mix(c1, c2, g * 2.0) : mix(c2, c0, g * 2.0 - 1.0);
  float a = fillw(dWedge * k, 0.4);
  float soft = EDGE * 0.35 * halo(max(dWedge, 0.0) * k, 0.1);
  return vec4(inked(col, dWedge * k), max(a, soft));
}`,
});
