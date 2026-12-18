import { defineShape } from '../core/index.ts';

// Signed distance to the toe and heel separately, so the arch stays open.
export const frostSole = defineShape({
  name: 'frost-track-sole',
  about: 'A split boot impression with icy bevels, cut tread and a retreating frost line.',
  params: { side: 1, width: 1, crust: 0.06, melt: 0, roll: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side / p_width, uv.y);
  q.x += 0.075 * q.y;
  float arch = max(0.0, 0.21 - abs(q.y + 0.10));
  vec2 toe = vec2(q.x - arch * 0.38, q.y - 0.33);
  float front = max((length(toe * vec2(1.0, 0.64)) - 0.335), -q.y - 0.105);
  vec2 h = abs(vec2(q.x - 0.04, q.y + 0.52)) - vec2(0.133, 0.137);
  float heel = length(max(h, vec2(0.0))) + min(max(h.x,h.y),0.0) - 0.152;
  float d = min(front, heel);
  float grain = vnoise(q * 19.0 + PLAY * 9.0);
  float frost = d - p_crust * (0.3 + 1.2 * grain);
  float cut = max(q.y - p_roll, p_melt - 1.02 - q.y + (grain - 0.5) * 0.24);
  float edge = max(frost, cut);
  float row = q.y + 0.36 * abs(q.x) + 0.045;
  float grooves = abs(fract(row * 4.8) - 0.5) / 4.8 - 0.032;
  float tread = max(grooves, d + 0.045);
  vec3 ice = mix(c0, c1, fillw(tread, 0.09));
  ice = mix(ice, c1, fillw(abs(d + 0.027) - 0.026, 0.08));
  ice = mix(ice, c2, fillw(d * -1.0, 0.09));
  float ridge = abs(q.y - 0.50 * q.x + 1.1 - U * 3.7) - 0.067;
  ice = mix(ice, c2, fillw(ridge, 0.12) * 0.85);
  return vec4(inked(ice, edge), fillw(edge, 0.24));
}`,
});

export const frostFringe = defineShape({
  name: 'frost-track-fringe',
  about: 'Six small branching ice crystals grow out around a compressed heel.',
  params: { reach: 1, growth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float d = 2.0;
  for (int i = 0; i < 6; ++i) {
    float f = float(i);
    float a = 0.46 - f * 0.80 + 0.18 * PLAY;
    vec2 axis = vec2(cos(a), sin(a));
    vec2 v = vec2(dot(q,axis), dot(q,vec2(-axis.y,axis.x)));
    float len = p_reach * p_growth * (0.24 + 0.10 * sin(7.4 * f + PLAY * 8.0));
    v.x -= 0.42;
    v.y = abs(v.y);
    float stem = max(v.y - 0.034, abs(v.x - len * 0.5) - len * 0.5);
    float fork = max(abs(v.y - v.x + len * 0.32) - 0.039, v.y - len * 0.34);
    d = min(d, min(stem, fork));
  }
  return vec4(mix(c0, c1, smoothstep(0.45, 0.77, length(q))), fillw(d, 0.12));
}`,
});

export const frostStar = defineShape({
  name: 'frost-track-star',
  about: 'A four-point ice glint with a bright heart and tapered points.',
  params: { waist: 0.09 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float d = (v.x + 0.09) * (v.y + 0.09) - p_waist;
  float edge = max(d * 2.3, v.x + v.y - 0.91);
  return vec4(mix(c0, c1, fillw(length(v) - 0.22, 0.4)), fillw(edge, 0.27));
}`,
});
