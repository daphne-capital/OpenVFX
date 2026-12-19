import { defineShape } from '../core/define.ts';

export const lanternDusk = defineShape({
  name: 'lantern-dusk',
  about: 'A darkening wash with a pool of clear air around the light source.',
  params: { reach: 0.68, band: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - ANCHOR) * vec2(ASPECT, 1.0);
  float r = length(q) / p_reach;
  float edge = smoothstep(0.22, 1.85, r);
  float inner = 1.0 - smoothstep(0.18, 1.22, r);
  if (p_band < 0.5) return vec4(c0 * (0.55 - 0.27 * edge), 0.09 + 0.77 * (1.0 - inner));
  if (p_band < 1.5) {
    float shadow = smoothstep(0.94, 1.85, r);
    return vec4(c0 * (0.95 - 0.60 * shadow), 0.84 * smoothstep(0.45, 1.0, r));
  }
  float spill = inner * smoothstep(0.09, 0.58, r);
  return vec4(c0 * 0.81, 0.48 * spill);
}`,
});

export const lanternRays = defineShape({
  name: 'lantern-rays',
  about: 'A pair of tapered fans of light passing through the two side panes.',
  params: { spread: 0.22 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = abs(uv.y + 0.07);
  float dy = abs(y - x * p_spread);
  float ray = max(dy - max(PIXEL * 0.46, 0.16 * (0.54 - x)), max(0.12 - x, x - 0.51));
  float bar = max(y - max(PIXEL * 0.48, 0.13 * (0.72 - x)), max(0.12 - x, x - 0.69));
  return vec4(mix(c1, c0, x), fillw(min(ray, bar), 0.035));
}`,
});

export const wayLamp = defineShape({
  name: 'way-lamp',
  about: 'A pierced metal hood, bail, bevelled panes and oil reservoir around an exposed wick.',
  params: { heat: 1, pane: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float w = p_pane + 0.10 * y;
  float glass = max(x - w, abs(y + 0.09) - 0.43);
  float frame = max(x - w - 0.052, abs(y + 0.09) - 0.44);
  float brim = max(x - p_pane - 0.143, abs(y - 0.35) - 0.045);
  float roof = max(abs(y - 0.46) - 0.105, x - mix(p_pane + 0.12, 0.15, smoothstep(0.355, 0.565, y)));
  float vent = max(x - 0.144, abs(y - 0.59) - 0.081);
  float cap = max(x - 0.184, abs(y - 0.668) - 0.032);
  float bail = abs(length(vec2(x, y - 0.79)) - 0.124) - 0.029;
  float tank = max(abs(y + 0.613) - 0.102, x - p_pane + 0.03 - 0.055 * cos((y + 0.61) * 19.0));
  float foot = max(abs(y + 0.727) - 0.036, x - p_pane - 0.054);
  float seat = max(abs(y + 0.505) - 0.036, x - p_pane - 0.049);
  float d = min(min(frame, min(tank, min(foot, seat))), min(min(vent, cap), min(bail, min(brim, roof))));
  float bevel = smoothstep(0.46, 0.53, x / w);
  float fire = 1.0 - smoothstep(0.0, 0.58, length(vec2(x * 1.28, y + 0.23)));
  vec3 pane = mix(c1 * 0.31, c0, (0.12 + 0.8 * fire) * p_heat);
  pane = mix(pane, c2, 0.4 * fire * fire * p_heat);
  pane *= 1.0 - 0.35 * bevel;
  float reflection = max(abs(x - 0.75 * w) - 0.012, abs(y - 0.077 + uv.x * 0.39) - 0.16);
  pane = mix(pane, c2, 0.57 * fillw(reflection, 0.025));
  float lip = min(abs(y - 0.362), min(abs(y + 0.488), abs(y + 0.716)));
  float ridge = abs(x - (p_pane + 0.09) * (0.583 - y) * 2.4);
  float shine = max(fillw(lip - 0.011, 0.03), fillw(max(ridge - 0.014, roof), 0.03));
  float cut = max(abs(x - 0.071) - 0.025, abs(y - 0.596) - 0.032);
  vec3 metal = c1 * (0.24 + 0.23 * smoothstep(-0.1, 0.09, uv.x));
  metal = mix(metal, c0, 0.61 * shine + 0.34 * fillw(bail, 0.07));
  metal = mix(metal, c2 * p_heat, fillw(cut, 0.055));
  float inside = max(glass, max(0.026 - abs(y + 0.5), 0.03 - abs(y - 0.34)));
  float burner = max(x - 0.105, abs(y + 0.438) - 0.051);
  vec3 col = mix(metal, pane, fillw(max(inside, -burner), 0.15));
  return vec4(inked(col, d * 2.4), fillw(d, 0.14));
}`,
});

export const lanternTongue = defineShape({
  name: 'lantern-tongue',
  about: 'A fork of hot light curling away from a fixed wick.',
  params: { bend: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(uv.y * 0.5 + 0.5, 0.0, 1.0);
  float x = uv.x - p_bend * t * (t - 0.54) * 2.8;
  float body = length(vec2(x / (1.06 - 0.93 * t), uv.y + 0.025)) - 0.9;
  float heart = length(vec2(2.65 * x, (uv.y + 0.43) * 1.53)) - 0.66;
  vec3 flame = mix(c0, c1, smoothstep(0.0, 0.68, t));
  return vec4(mix(flame, c2, fillw(heart, 0.35)), fillw(body, 0.33));
}`,
});
