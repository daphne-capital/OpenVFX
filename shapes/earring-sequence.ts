import { defineShape } from '../core/define.ts';

// The wire curls back into an eyelet at the point of the stone. The free end stays open.
export const earWire = defineShape({
  name: 'earring-wire',
  about: 'An open shepherd hook with a beaded neck and a small jump ring.',
  params: { gauge: 0.05, lit: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.02, 0.34);
  float w = max(p_gauge, PIXEL * 0.54);
  float crown = abs(length(vec2(q.x, max(q.y, 0.0))) - 0.39);
  float wire = max(crown, -q.y);
  vec2 end = vec2(0.12, -0.68);
  vec2 tail = q - vec2(0.39, 0.0);
  wire = min(wire, length(tail - end * clamp(dot(tail, end) / dot(end, end), 0.0, 1.0)));
  vec2 bend = uv - vec2(0.0, 0.34);
  float curl = length(vec2(min(0.0, bend.x), min(0.0, bend.y * 0.60)));
  wire = min(wire, max(abs(curl - 0.37), max(bend.x, bend.y)));
  wire = min(wire, length(vec2(uv.x, uv.y - clamp(uv.y, -0.51, -0.27))));
  float eye = abs(length(uv - vec2(0.0, -0.67)) - 0.162);
  float bead = length((uv - vec2(0.0, -0.36)) * vec2(1.0, 0.93));
  float d = min(min(wire, eye) - w, bead - 2.42 * w);
  float sheen = smoothstep(0.42, 0.94, abs(sin(7.0 * uv.y + 3.1 * uv.x + 0.6)));
  vec3 metal = mix(c0, c1, 0.2 + 0.8 * sheen);
  metal = mix(metal, c2, 0.65 * p_lit * (1.0 - sheen));
  return vec4(inked(metal, d * 2.8), fillw(d, 0.14));
}`,
});

export const pearCut = defineShape({
  name: 'earring-pear-cut',
  about: 'Pear-cut crystal in a narrow bezel with triangular pavilion facets and a moving reflection.',
  params: { lit: 0, sweep: -1, cut: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = vec2(abs(uv.x), uv.y);
  float d = max(0.89 * a.x + 0.46 * a.y - 0.404, 0.99 * a.x + 0.15 * a.y - 0.495);
  d = max(d, max(a.x - 0.18 * a.y - 0.582, 0.76 * a.x - 0.65 * a.y - 0.71));
  d = max(d, max(0.29 * a.x - 0.96 * a.y - 0.79, -a.y - 0.87));
  vec2 v = uv - vec2(p_cut, -0.16);
  float sector = floor((atan(v.y, v.x) + 3.1416) * 1.91);
  float plane = 0.5 + 0.5 * cos(sector * 2.55 + p_cut * 12.0);
  float table = max(abs(v.x) + 0.45 * v.y - 0.22, 0.77 * abs(v.x) - 0.64 * v.y - 0.225);
  float tone = mix(0.12 + 0.7 * plane, 0.7 + v.y * 0.52, 1.0 - smoothstep(-0.01, 0.01, table));
  float streak = 1.0 - smoothstep(0.035, 0.18, abs(uv.x - 0.42 * uv.y - p_sweep));
  vec3 jewel = mix(c1, c0, tone);
  jewel = mix(jewel * 0.48, mix(jewel, c2, 0.14 + 0.54 * tone), p_lit);
  jewel = mix(jewel, c2, streak * p_lit);
  float rim = smoothstep(-0.1, -0.08, d);
  vec3 edge = mix(c0, c2, 0.45 + 0.42 * sin(uv.y * 8.0 + uv.x * 4.0));
  return vec4(inked(mix(jewel, edge, rim), d * 1.45), fillw(d, 0.45));
}`,
});

export const jewelFlare = defineShape({
  name: 'earring-flare',
  about: 'A four-point specular reflection with fine secondary rays.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float d = min(v.x, v.y) + 0.16 * max(v.x, v.y) - 0.146;
  d = min(d, abs(v.x - v.y) * 0.71 + 0.2 * length(v) - 0.094);
  float r = length(v);
  vec3 ray = mix(c0, c1, smoothstep(0.18, 0.88, r));
  return vec4(inked(ray, d * 1.45), max(fillw(d, 0.15), EDGE * halo(r, 0.48)));
}`,
});
