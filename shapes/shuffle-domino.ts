import { defineShape } from '../core/index.ts';

export const shuffleDomino = defineShape({
  name: 'shuffle-domino',
  about: 'A bevelled domino with two recessed pip fields and a brass spinner at its waist.',
  params: { face: 0, pip: 0.078, shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - 0.032);
  vec2 halfBox = vec2(0.45, 0.87);
  vec2 corner = abs(q) - halfBox + 0.092;
  float edge = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - 0.092;
  vec2 base = vec2(abs(q.x), max(q.y, -q.y - 0.09)) - halfBox + 0.092;
  float body = length(max(base, 0.0)) + min(max(base.x, base.y), 0.0) - 0.092;
  float id = mod(p_face + floor(PLAY * 6.0), 6.0);
  float n = 1.0 + (q.y > 0.0 ? id : mod(4.0 - id + 2.0 * p_face, 6.0));
  vec2 cell = vec2(q.x, abs(q.y) - 0.432);
  vec2 grid = vec2(0.213, 0.214);
  float dotDist = 2.0;
  if (mod(n, 2.0) > 0.5) dotDist = length(cell);
  if (n >= 2.0) dotDist = min(dotDist, min(length(cell - grid), length(cell + grid)));
  if (n >= 4.0) dotDist = min(dotDist, length(abs(cell) - grid));
  if (n > 5.5) dotDist = min(dotDist, length(vec2(abs(cell.x) - grid.x, cell.y)));
  float radius = max(p_pip, PIXEL * 0.53);
  float groove = max(abs(q.y) - max(0.022, PIXEL * 0.51), abs(q.x) - 0.385);
  vec3 enamel = mix(c0, c1, 0.13 + 0.1 * q.y + 0.24 * p_shine);
  vec3 recess = c2 * 0.085;
  if (length(c1) - length(c0) > 0.9) recess = c1;
  vec3 face = mix(enamel, c1, 0.55 * stroke(edge + 0.051, 0.026));
  face = mix(face, recess, fillw(min(groove, dotDist - radius), 0.07));
  face = mix(face, c2, fillw(length(q) - 0.058, 0.06));
  face = mix(face, c1, fillw(length(q - vec2(-0.012, 0.014)) - 0.026, 0.03));
  vec3 paint = mix(c2 * 0.62, face, fillw(edge, 0.12));
  return vec4(inked(paint, body), fillw(body, 0.28));
}`,
});
