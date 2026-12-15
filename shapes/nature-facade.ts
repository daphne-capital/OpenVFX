// A weathered building front for plants to climb.
import { defineShape } from '../core/define.ts';

/**
 * A building front seen square on: a plain wall of c0 with a row of three windows on every storey (a storey is 0.9
 * units tall, the quad's half-height is half the whole wall) and a ledge of c1 along the foot of each storey. The
 * windows are the wall's own colour darkened, so a recolour reaches them too. `wear` takes mortar lines and chipped
 * corners into the wall: 0 is clean render, 1 is old brick.
 */
export const facade = defineShape({
  name: 'facade',
  about: 'A building front with three windows per storey and a ledge at each storey. Size the quad [half width, half the storeys x 0.45].',
  params: { wear: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 u = vec2(uv.x * SIZE.x, (uv.y + 1.0) * SIZE.y);
  float storey = 0.9;
  float py = mod(u.y, storey);
  // Three windows a storey, 1.2 units apart.
  float k = clamp(floor(u.x / 1.2 + 0.5), -1.0, 1.0);
  vec2 w = vec2(u.x - k * 1.2, py - 0.52);
  vec2 q = abs(w) - vec2(0.2, 0.25);
  float dWin = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  float dWall = max(abs(uv.x) - 1.0, abs(uv.y) - 1.0);
  float d = dWall * min(SIZE.x, SIZE.y);
  float ledge = 1.0 - smoothstep(0.0, 0.05, abs(py - 0.04));
  float row = step(storey, u.y);
  float mortar = (1.0 - smoothstep(0.0, 0.012, abs(mod(u.y, 0.15) - 0.075) - 0.004)) * p_wear * 0.35;
  vec3 base = c0 * 0.5;
  vec3 col = base * (1.0 - mortar);
  float frame = 1.0 - smoothstep(0.0, 0.04, abs(dWin - 0.03));
  col = mix(col, c1 * 0.6, max(frame, ledge * row));
  col = mix(col, c0 * 0.12, 1.0 - smoothstep(-0.01, 0.0, dWin - 0.0));
  float a = fill(d / min(SIZE.x, SIZE.y));
  return vec4(inked(col, d / min(SIZE.x, SIZE.y)), a);
}`,
});
