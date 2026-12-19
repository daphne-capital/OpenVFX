import { defineShape } from '../core/define.ts';

// A bent rachis with two unequal vanes. Cuts follow the barbs rather than the quad edges.
export const driftingQuill = defineShape({
  name: 'drifting-quill',
  about: 'Split flight feather with a bare stem and a travelling reflection.',
  params: { curl: 0.2, sweep: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_curl * (0.65 - 1.55*x*x);
  float t = clamp((x + 0.61) / 1.53, 0.0, 1.0);
  float side = step(0.0, y);
  float w = pow(max(0.0, 4.0*t*(1.0-t)), 0.68) * (0.78 - 0.41*t) * mix(0.83, 1.13, side);
  float f = x - abs(y) * (0.61 + 0.47*t) + side*0.12;
  float cut = max(0.0, 1.0 - abs(f + 0.22)*14.0) + max(0.0, 1.0 - abs(f - 0.22)*20.0);
  cut += max(0.0, 1.0 - abs(f + 0.46)*15.0) * 0.65;
  float grain = pow(0.5 + 0.5*cos(49.0*f), 5.0);
  float vane = max(abs(y) - w * (1.0 - 0.59*cut - 0.065*grain), max(-0.61-x, x-0.92));
  float shaft = max(abs(y) - (0.033 - 0.021*x), abs(x)-0.93);
  float d = min(vane, shaft);
  float shine = 1.0 - smoothstep(0.0, 0.27, abs(f - p_sweep));
  vec3 feather = mix(c1, c0, mix(0.56, 0.94, side) - 0.17*grain);
  feather = mix(feather, c2, 0.77 * fillw(shaft, 0.04));
  feather = mix(feather, c0, shine);
  return vec4(inked(feather, d*2.2), fillw(d, 0.18));
}`,
});

export const marshRush = defineShape({
  name: 'marsh-rush',
  about: 'Slender bowed reed with a velvet seed head and two pointed leaves.',
  params: { bend: 0.15, head: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (uv.y + 0.93) * 0.54;
  float x = uv.x - p_bend*h*h;
  float stem = max(abs(x) - max(0.076, 0.48*PIXEL), abs(uv.y+0.07) - 0.86);
  float a = clamp((h - 0.06) * 1.73, 0.0, 1.0);
  float b = clamp((h - 0.19) * 1.92, 0.0, 1.0);
  float left = max(abs(x + 0.78*a*a) - 0.48*a*(1.0-a), abs(a-0.5)-0.497);
  float right = max(abs(x - 0.66*b*b) - 0.40*b*(1.0-b), abs(b-0.5)-0.497);
  float head = length(vec2(x*0.32, max(abs(uv.y-0.63)-0.135, 0.0))) - 0.057;
  float d = min(min(stem, min(left, right)), head + (1.0-p_head));
  vec3 paint = mix(c0, c1, step(left, stem)*0.78);
  paint = mix(paint, mix(c1, c2, 0.57*step(0.04,x)), p_head*fillw(head, 0.09));
  return vec4(inked(paint, d*3.0), fillw(d, 0.09));
}`,
});

export const reedGleam = defineShape({
  name: 'reed-gleam',
  about: 'Pinpoint reflection pulled into four concave rays.',
  params: { waist: 0.17, sheen: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv) * vec2(1.14, 1.0) * (1.0 + 0.95*p_sheen);
  float r = length(q);
  float d = min(q.x, q.y) - p_waist * pow(max(0.0, 1.0-max(q.x,q.y)), 2.0);
  d = max(min(d, r - 0.72*p_waist), max(q.x,q.y)-0.93);
  vec3 col = mix(c0, c1, smoothstep(0.12, 0.6, r));
  float star = fillw(d, 0.15);
  float pool = length(uv * vec2(1.0, 1.43));
  float sheen = p_sheen * mix(fillw(pool - 0.57, 0.1), 1.0-smoothstep(0.08, 0.98, pool), EDGE);
  vec3 tint = mix(c1, c2, smoothstep(0.08, 0.63, pool));
  return vec4(mix(tint, col, star), max(sheen, max(star, EDGE*0.78*halo(r, 0.56))));
}`,
});
