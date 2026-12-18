import { defineShape } from '../core/define.ts';

// A cylinder seen just above the rim. The winding and rim markings share a shaft angle.
export const threadSpool = defineShape({
  name: 'crystal-thread-spool',
  about: 'Wound thread between two bevelled flanges with a turning, hollow hub.',
  params: { angle: 0, waist: 0.48, wraps: 7 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float side = clamp(x / p_waist, -1.0, 1.0);
  float arc = sqrt(max(0.0, 1.0 - side * side));
  float shaft = asin(side) - p_angle;
  float winding = y + 0.14 * arc;
  float barrel = max(abs(x) - p_waist, abs(winding) - 0.62);
  float thread = cos(6.2831853 * p_wraps * winding / 1.2 - shaft);
  float gleam = pow(max(0.0, cos(shaft * 2.0 + 2.7 * winding)), 6.0);
  vec3 silk = mix(c1, c0, (0.16 + 0.74 * arc) * (0.78 + 0.22 * thread));
  silk = mix(silk, c2, 0.74 * gleam * arc);

  float lip = sqrt(max(0.0, 1.0 - x * x / 0.49));
  float foot = max(abs(x) - 0.7, abs(y + 0.63) - 0.19 * lip - 0.075);
  float cap = max(abs(x) - 0.7, abs(y - 0.63) - 0.19 * lip - 0.075);
  float edgeY = y - 0.63 * sign(y) + 0.19 * lip;
  float flutes = cos(5.0 * (asin(clamp(x / 0.7, -1.0, 1.0)) - p_angle));
  vec3 rim = mix(c1, c2, 0.25 + 0.5 * smoothstep(-0.6, 0.6, flutes));
  rim = mix(rim, c0, 0.74 * stroke(edgeY + 0.036, 0.032));
  vec2 top = vec2(x, (y - 0.705) / 0.285);
  float r = length(top);
  float spoke = cos(3.0 * (atan(top.y, top.x + 0.00001) - p_angle));
  vec3 plate = mix(c2, c0, 0.3 + 0.6 * smoothstep(0.2, 0.45, spoke));
  plate = mix(plate, c1, smoothstep(0.58, 0.64, r));
  plate = mix(plate, c0, 1.0 - smoothstep(0.24, 0.32, r));
  plate = mix(plate, c1 * 0.36, 1.0 - smoothstep(0.13, 0.19, r));
  vec3 rgb = mix(rim, silk, fillw(barrel, 0.23));
  rgb = mix(rgb, rim, fillw(cap, 0.23));
  rgb = mix(rgb, plate, fillw((r - 0.68) * 0.285, 0.22));
  float d = min(min(foot, cap), barrel);
  return vec4(inked(rgb, d), fillw(d, 0.32));
}`,
});

export const cutCrystal = defineShape({
  name: 'spool-cut-crystal',
  about: 'A pointed crystal with alternating triangular facets and a bright girdle.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float ridge = 0.28 * sin(p_turn);
  float d = abs(uv.x) + 0.72 * abs(uv.y) - 0.62;
  float facet = step(ridge * (1.0 - abs(uv.y)), uv.x);
  vec3 rgb = mix(c1, c0, facet);
  rgb = mix(rgb, mix(c2, c0, facet), step(0.0, uv.y));
  rgb = mix(rgb, c2, stroke(uv.y, 0.055));
  return vec4(inked(rgb, d), fillw(d, 0.45));
}`,
});

export const spoolStar = defineShape({
  name: 'spool-star',
  about: 'A four-point reflection with a pin-bright centre and long vertical rays.',
  params: { flare: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.26, 1.0);
  float d = max(q.x, q.y) + min(q.x, q.y) * (1.0 + 9.0 * max(q.x, q.y)) - 0.83;
  float a = max(fillw(d, 0.45), EDGE * p_flare * halo(length(q), 0.86));
  return vec4(inked(mix(c0, c1, smoothstep(0.08, 0.59, length(q))), d), a);
}`,
});
