import { defineShape } from '../core/index.ts';

export const petalCup = defineShape({
  name: 'dew-petal-cup',
  about: 'Overlapping fluted petals with a shallow cleft and fine radial veins.',
  params: { lobes: 5, turn: 0, widthFactor: 1, curl: 0.06, pearl: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float stepA = 6.2831853 / p_lobes;
  float ang = atan(uv.y, uv.x + 0.00001) - p_turn;
  float sector = floor(ang / stepA + 0.5);
  float a = ang - stepA * sector;
  float r = length(uv);
  float x = r * cos(a);
  float y = r * sin(a) / (sin(stepA * 0.5) * p_widthFactor);
  float tip = 0.93 + 0.029 * sin(3.0 * sector * stepA + p_turn);
  float cleft = p_curl * exp(-95.0 * y*y) * smoothstep(0.55, 0.86, x);
  vec2 v = vec2((x + cleft) / tip * 2.0 - 1.0, y / (0.36 + 0.52*x));
  float d = (length(v) - 1.0) * 0.34;
  float fan = y / (0.18 + x);
  float fold = smoothstep(0.11, 0.77, abs(fan));
  float vein = pow(0.5 + 0.5*cos(36.0*fan + 3.0*x), 9.0);
  float throat = 1.0 - smoothstep(0.08, 0.63, x);
  float edge = 1.0 - smoothstep(0.005, 0.04, -d);
  float sheen = max(max(c0.r, c0.g), c0.b);
  vec3 pearl = mix(c0, vec3(sheen), 0.82 * p_pearl);
  float wash = 1.0 - p_pearl;
  vec3 silk = mix(pearl, c2, 0.045 + 0.22*fold + 0.44*throat + wash * (0.22 + 0.18*vein));
  float fluting = 0.11*vein*(1.0-x) + 0.22*fold*fold + 0.26*throat + 0.28*edge;
  silk = mix(silk, c1, min(0.92, fluting + wash*(0.13 + 0.24*fold)));
  silk *= 1.0 - 0.13*fold - 0.09*throat;
  return vec4(inked(silk, d), fillw(d, 0.24));
}`,
});

export const dewHeart = defineShape({
  name: 'dew-flower-heart',
  about: 'A cushion of pollen with a scalloped ring of anthers.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001) + p_turn;
  float r = length(uv);
  float k = floor(a * 1.909859 + 0.5);
  float t = a - k * 0.523599;
  vec2 local = r * vec2(cos(t), sin(t));
  float grain = length(local - vec2(0.69 + 0.065*cos(k*2.618), 0.0)) - 0.144;
  float disk = r - 0.59 - 0.035*cos(12.0*a);
  float d = min(grain, disk);
  vec3 col = mix(c0, c1, 0.22 + 0.46*smoothstep(0.14, 0.63, r));
  col = mix(col, c0, fillw(grain, 0.13));
  col = mix(col, c2, 0.67 * fillw(grain + 0.076, 0.1) + 0.31 * (1.0 - smoothstep(0.0, 0.42, r)));
  return vec4(inked(col, d), fillw(d, 0.32));
}`,
});

export const petalBead = defineShape({
  name: 'dew-petal-bead',
  about: 'A convex droplet with a rolling reflection, a caustic crescent and a contact shadow.',
  params: { roll: 0, stretch: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(p_stretch, 1.0 / p_stretch);
  float d = length(q) - 0.72;
  float shade = length(q - vec2(0.093, -0.134)) - 0.75;
  vec2 axis = vec2(-0.46 + 0.13*sin(p_roll), 0.73);
  float v = dot(q, axis);
  float rim = smoothstep(0.49, 0.71, length(q));
  vec3 body = mix(c0, c1 * 0.53, clamp(0.26 + 0.65*v + 0.42*rim, 0.0, 1.0));
  float lens = length(q + axis*0.28) - 0.32;
  float crescent = max(length(q) - 0.604, -lens);
  body = mix(body, c2, 0.68 * fillw(crescent, 0.12) * smoothstep(0.08, 0.34, -v));
  vec2 g = q - axis*0.45;
  float gleam = min(length(g*vec2(0.83, 1.17)) - 0.19, length(g-vec2(0.32,0.04)) - 0.088);
  body = mix(body, vec3(max(c2.r, max(c2.g, c2.b))), fillw(gleam, 0.14));
  vec3 col = mix(c1 * 0.39, inked(body, d), fillw(d, 0.24));
  return vec4(col, fillw(min(d, shade), 0.33));
}`,
});
