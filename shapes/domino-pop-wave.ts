import { defineShape } from '../core/define.ts';

// Fold the whole row into one cell per tile, leaving space past the outer two footprints.
export const dominoFootprints = defineShape({
  name: 'domino-footprints',
  about: 'One row of oval contact marks that narrow under the airborne pieces.',
  params: { count: 6, spacing: 1.29, sweep: 0.83, age: 0, flight: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
  float halfRow = (p_count - 1.0) * 0.5;
  float x = uv.x * (halfRow * p_spacing + 0.85);
  float slot = clamp(floor(x / p_spacing + halfRow + 0.5), 0.0, p_count - 1.0);
  float phase = slot / (p_count - 1.0);
  float t = clamp((p_age - 0.11 - phase * p_sweep) / p_flight, 0.0, 1.0);
  float visible = smoothstep(0.0, 0.12, p_age) * (1.0 - smoothstep(1.48, 1.7, p_age - phase * 0.1));
  vec2 q = vec2((x - (slot - halfRow) * p_spacing) / (0.53 * (1.0 - 1.2 * t * (1.0 - t))), uv.y * 1.7);
  float r = length(q);
  return vec4(mix(c1, c0, smoothstep(0.0, 1.0, r)), fillw(r - visible, 0.25) * smoothstep(0.0, 0.12, visible));
}`,
});

// One local coordinate system keeps the two pip fields, bevel and waist registered during the pop.
export const popDomino = defineShape({
  name: 'pop-domino',
  about: 'A bevelled double-square tile with two recessed pip patterns and a centre pin.',
  params: { upper: 5, lower: 2, pip: 0.088, glint: 0 },
  glsl: `float tileBox(vec2 point, vec2 halfSide, float corner) {
  vec2 d = abs(point) - halfSide + corner;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - corner;
}
float pipField(vec2 q, float n) {
  float r = 2.0;
  if (mod(n, 2.0) > 0.5) r = length(q);
  if (n > 1.5) {
    vec2 diag = vec2(0.238, 0.238);
    r = min(r, min(length(q + diag), length(q - diag)));
  }
  if (n > 3.5) r = min(r, length(abs(q) - vec2(0.238)));
  if (n > 5.5) r = min(r, length(vec2(abs(q.x) - 0.238, q.y)));
  return r;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * 0.53 + 0.025, uv.y - 0.045);
  vec2 sides = vec2(0.452, 0.884);
  float face = tileBox(q, sides, 0.088);
  float foot = tileBox(q - vec2(0.047, -0.085), sides, 0.088);
  float edge = min(face, foot);
  vec3 side = mix(c1, c0, 0.23) * 0.63;
  vec3 enamel = mix(c0, c2, 0.14 + 0.12 * q.y + p_glint * 0.25);
  float lip = fillw(abs(face + 0.045) - 0.017, 0.045);
  enamel = mix(enamel, c2, lip * 0.72);
  float n = q.y > 0.0 ? p_upper : p_lower;
  vec2 field = vec2(q.x, q.y - sign(q.y) * 0.434);
  float pips = pipField(field, n) - p_pip;
  float groove = max(abs(q.y) - max(0.043, PIXEL * 0.47), abs(q.x) - 0.397);
  float recess = min(pips, groove);
  enamel = mix(enamel, c2, fillw(recess - 0.014, 0.08));
  enamel = mix(enamel, c1 * 0.28, fillw(recess, 0.08));
  enamel = mix(enamel, c2, fillw(length(q) - 0.047, 0.04));
  return vec4(inked(mix(side, enamel, fillw(face, 0.12)), edge), fillw(edge, 0.16));
}`,
});
