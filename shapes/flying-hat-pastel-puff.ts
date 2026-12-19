import { defineShape } from '../core/define.ts';

// A rolled brim seen from just above, with the crown and ribbon following its curve.
export const picnicHat = defineShape({
  name: 'picnic-hat',
  about: 'A broad sun hat with a dipped satin band and a side bow.',
  params: { crown: 0.57, brim: 0.88 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.19;
  float xx = x * x;
  float roll = y - 0.10 * xx;
  float brim = length(vec2(x * 0.235 / p_brim, roll)) - 0.235;
  float rim = length(vec2(x * 0.21 / p_brim, roll - 0.045)) - 0.21;
  float base = y + 0.068 - 0.41 * xx;
  float side = abs(x) - 0.505 + 0.13 * y;
  float top = y - p_crown + 0.37 * xx;
  vec2 corner = vec2(side, top) + 0.135;
  float crown = max(-base, length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - 0.135);
  float edge = min(min(brim, rim), crown);
  float shade = smoothstep(-0.18, 0.49, x);
  vec3 straw = mix(c0, c1, 0.16 + shade * 0.54);
  vec3 col = mix(c1 * 0.58, straw, fillw(rim, 0.13));
  col = mix(col, c1 * 0.62, fillw(crown - 0.045, 0.12));
  vec3 dome = mix(straw, c0, 0.55 * smoothstep(0.21, p_crown, y));
  float fold = abs(top + 0.115) - 0.037 + 0.43 * (x + 0.17) * (x + 0.17);
  dome = mix(dome, mix(c0, c2, 0.38) * 1.18, fillw(fold, 0.09));
  dome = mix(dome, c2 * (0.92 - shade * 0.23), fillw(base - 0.175, 0.15));
  dome = mix(dome, c2 * 1.17, fillw(abs(base - 0.14) - 0.021, 0.07));
  col = mix(col, dome, fillw(crown, 0.24));
  vec2 b = vec2(x - 0.34, y - 0.084);
  b.y -= b.x * 0.23;
  float bow = length(vec2((abs(b.x) - 0.116) * 1.18, b.y)) - 0.09 - 0.21 * abs(b.x);
  float knot = length(b) - 0.075;
  col = mix(col, c1 * 0.55, fillw(bow - 0.022, 0.09));
  col = mix(col, c2 * (0.84 + 2.0 * abs(b.x)), fillw(bow, 0.10));
  col = mix(col, c0, fillw(knot, 0.06));
  edge = min(edge, bow);
  return vec4(inked(col, edge * 1.6), fillw(edge, 0.18));
}`,
});

export const sugarPuff = defineShape({
  name: 'sugar-puff',
  about: 'Scalloped powder tuft with a shaded foot and a curved glint.',
  params: { curl: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.04 + p_curl, 0.19);
  float cap = length(q) - 0.47;
  float left = length(uv + vec2(0.43, 0.045)) - 0.37;
  float right = length(uv - vec2(0.45, -0.10)) - 0.34;
  float foot = length(uv * vec2(0.68, 1.0) + vec2(0.018, 0.19)) - 0.38;
  float d = min(min(cap, foot), min(left, right));
  float wash = smoothstep(-0.43, 0.48, uv.y - 0.28 * uv.x);
  vec3 tint = mix(c1, c0, wash);
  vec3 col = mix(tint, c2, 0.26 + 0.43 * wash);
  col = mix(col, tint, 0.43 * fillw(uv.y + 0.31 - 0.25 * uv.x, 0.25));
  float shine = abs(cap + 0.13) - 0.039 + 0.58 * (q.x + 0.17) * (q.x + 0.17);
  col = mix(col, c2, fillw(max(shine, -q.y), 0.10));
  return vec4(inked(col, d), fillw(d, 0.52));
}`,
});
