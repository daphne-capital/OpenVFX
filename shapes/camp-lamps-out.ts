import { defineShape } from '../core/define.ts';

// Two neighbouring lamps share a quad. Work in lamp-local coordinates so the
// handles and tongues of light keep their proportions as the ring spreads.
const pair = {
  dx: 0, dy: 0, w: 1, h: 1, sa: 1, sb: 1, heatA: 1, heatB: 1, valueA: 1, valueB: 1,
};
const drawPair = `
vec4 shape(vec2 uv) {
  vec2 point = uv * vec2(p_w, p_h);
  vec2 delta = vec2(p_dx, p_dy);
  vec4 a = lamp((point + delta) / p_sa, p_heatA, p_valueA);
  vec4 b = lamp((point - delta) / max(p_sb, 0.001), p_heatB, p_valueB);
  if (p_sb <= 0.0) return a;
  return mix(a, b, step(a.a, b.a));
}`;

export const campLantern = defineShape({
  name: 'camp-lantern',
  about: 'A loop handle, vented hood and flared oil reservoir around a dark glass chimney.',
  params: { ...pair },
  glsl: `vec4 lamp(vec2 point, float heat, float clear) {
  if (clear < 0.01) return vec4(0.0);
  vec2 uv = (point + vec2(0.0, 0.69 * (1.0 - clear))) / clear;
  float x = abs(uv.x);
  float y = uv.y;
  float arch = abs(length(vec2(x, max(y - 0.47, 0.0))) - 0.32) - max(0.038, PIXEL * 0.52);
  arch = max(arch, 0.23 - y);
  float cap = max(x - 0.37 + (y - 0.32) * 0.82, abs(y - 0.42) - 0.125);
  float vent = max(x - 0.145, abs(y - 0.55) - 0.068);
  float lip = max(x - 0.425, abs(y - 0.295) - 0.047);
  float foot = max(x - 0.38 + (y + 0.6) * 0.5, abs(y + 0.552) - 0.137);
  float rim = max(x - 0.414, abs(y + 0.671) - 0.054);
  float glass = max(x - 0.302 + 0.40 * (y + 0.15) * (y + 0.15), abs(y + 0.08) - 0.38);
  float guard = max(abs(x - 0.344 + 0.48 * (y + 0.1) * (y + 0.1)) - 0.04, abs(y + 0.086) - 0.39);
  float metal = min(min(arch, guard), min(min(foot, rim), min(vent, min(cap, lip))));
  float d = min(metal, glass);
  float line = min(abs(y - 0.31), abs(y + 0.495));
  float shine = max(stroke(line, 0.046), stroke(guard + 0.032, 0.038) * step(0.0, uv.x));
  vec3 frame = mix(c0, c1, shine * 0.8) * (0.53 + 0.39 * heat);
  vec3 pane = mix(c0 * 0.18, mix(c2, c1, 0.45), heat * (0.85 - 0.85 * x));
  vec3 paint = mix(pane, frame, fillw(metal, 0.18));
  return vec4(inked(paint, d * 1.9), fillw(d, 0.25));
}${drawPair}`,
});

export const campWick = defineShape({
  name: 'camp-wick',
  about: 'A swaying pointed tongue of light with a white-hot seed at the wick.',
  params: { ...pair },
  glsl: `vec4 lamp(vec2 point, float heat, float sway) {
  if (heat < 0.01) return vec4(0.0);
  vec2 uv = (point + vec2(0.0, 0.39 * (1.0 - sqrt(heat)))) / vec2(0.64 * sqrt(heat), 0.48 * heat);
  float h = uv.y + 0.18;
  float x = uv.x - sway * h * h;
  float d = length(vec2(x * (1.65 + h * 0.85), h * 0.84)) - 0.55;
  float seed = length(vec2(x * 2.3, uv.y + 0.34));
  vec3 rgb = mix(c0, c1, smoothstep(0.16, 0.5, seed));
  return vec4(mix(rgb, c2, smoothstep(-0.18, 0.0, d)), fillw(d, 0.44));
}${drawPair}`,
});

export const campSpill = defineShape({
  name: 'camp-spill',
  about: 'Airglow above a shallow elliptical patch of lamplight with a bright inner reflection.',
  params: { ...pair, spread: 1 },
  glsl: `vec4 lamp(vec2 point, float heat, float power) {
  if (heat < 0.01) return vec4(0.0);
  vec2 uv = (point + vec2(0.0, 0.69)) / (1.66 * sqrt(heat)) - vec2(0.0, 0.42);
  float r = length(uv);
  float puddle = length(vec2(uv.x / p_spread, (uv.y + 0.42) * 3.8));
  float pool = fillw(puddle - 0.74, 0.55);
  float gleam = fillw(puddle - 0.43, 0.35);
  float mist = halo(r, 0.52) * (1.0 - smoothstep(0.68, 0.97, r));
  vec3 tint = mix(c0, c1, gleam);
  if (EDGE > 0.2) {
    float haze = mist * 0.84;
    return vec4(mix(c2, tint, pool), min(1.0, power * heat) * max(haze, pool * (0.36 + 0.44 * gleam)));
  }
  float dash = max(abs(r - 0.45) - 0.1, abs(uv.y - 0.024) - 0.038);
  return vec4(mix(tint, c2, step(0.0, uv.y + 0.15)), max(pool, fillw(dash, 0.15)));
}${drawPair}`,
});
