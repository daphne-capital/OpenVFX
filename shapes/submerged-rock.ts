import { defineShape } from '../core/define.ts';

// Stone coordinates are across the foot and up from it. Projecting the very same
// profile onto the bed keeps the broken shoulder opposite the lit ridge.
const profile = `
float outcrop(vec2 q, float lean) {
  float x = q.x - lean*q.y;
  float y = q.y;
  float sides = max(-x - 0.88 + 0.18*y, x - 0.87 + 0.29*y);
  float crown = max(y - 1.03 - 0.14*x, y - 1.13 + 0.53*x);
  float bevel = max(y - 1.47 - 1.05*x, y - 1.66 + 1.35*x);
  float base = max(-y - 0.11 + 0.09*x, -y - 0.19 - 0.32*x);
  return max(max(sides, crown), max(bevel, base));
}
float lattice(vec2 q, float t) {
  vec2 a = q * vec2(4.5, 8.5);
  a += 0.78 * sin(a.yx + vec2(t, -t)) + 0.35 * sin(1.8*a.yx - t);
  float f = sin(a.x + t) + sin(a.y - t) + 0.63*cos(a.x + a.y + t);
  return 1.0 - smoothstep(0.045, 0.27, abs(f - 0.35));
}`;

export const shoal = defineShape({
  name: 'submerged-rock-shoal',
  about: 'A broken patch of light refracted onto the bed, with an uneven water line.',
  params: { phase: 0, wash: 1, ripple: 1 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  vec2 bedUV = (uv * vec2(2.98, 1.86) - vec2(0.45, -0.23)) / vec2(2.48, 1.57);
  vec2 q = bedUV * vec2(2.4, 1.55);
  float t = p_phase;
  float d = length(bedUV) - 0.85 + 0.065*sin(8.0*bedUV.x + 2.0*bedUV.y + t)*p_ripple
    + 0.036*cos(15.0*bedUV.y - 3.0*bedUV.x - t) + 0.025*sin(21.0*bedUV.x + t);
  float lit = clamp(0.42 - 0.25*uv.x + 0.18*uv.y + 0.12*sin(q.y*5.0+t), 0.0, 1.0);
  vec3 bed = mix(c1, c0, 0.53 + 0.43*lit) * (0.62 + 0.32*lit);
  float web = lattice(q, t)*p_wash;
  if (PIXEL > 0.0) web = smoothstep(0.08, 0.65, web);
  vec3 rgb = mix(bed, c2, web*0.72 + 0.13*smoothstep(-0.12, -0.05, d));
  float coverage = fillw(d, 0.42);
  if (EDGE > 0.2) coverage *= (0.83 + 0.17*web)*(1.0 - smoothstep(-0.32, 0.04, d));
  return vec4(rgb, coverage);
}`,
});

export const projectedRock = defineShape({
  name: 'submerged-rock-cast',
  about: 'A low sheared projection with refraction increasing away from the foot.',
  params: { reach: 1.55, depth: 0.86, lean: 0, phase: 0, ripple: 1, shade: 1 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(3.25, 1.7);
  float h = -q.y / p_depth;
  float wave = sin(q.x*6.5 + p_phase) + 0.47*sin(q.x*11.0 - p_phase*2.0);
  h += p_ripple * clamp(h, 0.0, 1.0)*wave*0.065;
  float foot = length(q*vec2(1.09, 4.6)) - 0.98;
  float d = min(foot, outcrop(vec2(q.x - h*p_reach, h), p_lean));
  float penumbra = smoothstep(-0.16, 0.02, d);
  float tint = 0.045 + 0.09*clamp(h, 0.0, 1.0) + 0.12*penumbra;
  vec3 shade = mix(c0, c1, tint) * (0.58 + 0.23*penumbra);
  float mask = fillw(d, 0.6);
  if (EDGE > 0.2) mask = mix(mask, 1.0 - smoothstep(-0.15, 0.11, d), 0.68);
  return vec4(shade, mask*p_shade);
}`,
});

export const reefStone = defineShape({
  name: 'submerged-rock-facet',
  about: 'A split slab with a sunlit bevel and a moving caustic over its planes.',
  params: { phase: 0, lean: 0, wash: 1 },
  glsl: `${profile}
vec4 shape(vec2 uv) {
  vec2 q = uv*vec2(1.08, 1.28);
  float d = outcrop(q, p_lean);
  float x = q.x - p_lean*q.y;
  float y = q.y;
  float ridge = max(0.67 - y + 0.16*x, 0.48 - y - 0.44*x);
  float side = x - 0.16 - 0.33*abs(y - 0.7) + 0.34*min(y-0.7, 0.0);
  vec3 face = mix(c0, c1, 0.42 + 0.32*step(0.0, side));
  if (x < -0.41 + 0.27*y) face = mix(c0, c2, 0.23);
  if (ridge < 0.0) face = mix(c0, c2, 0.63);
  if (y < 0.14 + abs(x - 0.18)*0.13) face = c1;
  float seam = abs(x + 0.23 - 0.35*abs(y - 0.51) + 0.17*y);
  if (seam < 0.023 && y > 0.39 && y < 0.93) face = c1;
  float web = lattice(q*0.67, p_phase)*p_wash;
  face = mix(face, c2, web*(0.25 + 0.4*smoothstep(0.1, 0.9, y)));
  face *= 0.46 + 0.54*smoothstep(-0.02, 0.83, y - 0.34*x);
  return vec4(inked(face, d), fillw(d, 0.32));
}`,
});
