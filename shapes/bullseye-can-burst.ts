import { defineShape } from '../core/define.ts';

export const pullTabCan = defineShape({
  name: 'pull-tab-can',
  about: 'A drawn aluminium can with a rolled seam, pull tab and a diagonal label that buckles on impact.',
  params: { dent: 0, glint: -0.45 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float fold = sin(14.0 * y + 2.0 * x) * p_dent;
  float side = abs(x) + 0.14 * fold;
  float neck = smoothstep(0.59, 0.77, abs(y));
  float wall = side - 0.88 + 0.145 * neck;
  float bow = 0.098 * (1.0 - x*x * 1.55);
  float edge = max(wall, max(y - 0.76, -y - 0.77 - bow));
  float rim = length(vec2(x, (y - 0.758) * 5.35)) - 0.81;
  float foot = max(abs(x) - 0.8, abs(y + 0.746 + bow) - 0.061);
  float d = min(edge, min(foot, rim * 0.25));
  float stripe = y + bow - x * 0.38 + 0.13 * fold;
  vec3 paint = mix(c0, c1, fillw(abs(stripe) - 0.245, 0.18));
  paint = mix(paint, c2, fillw(abs(stripe + 0.33) - 0.037, 0.05));
  float badge = length(vec2(x * 0.62, y + bow + 0.03)) - 0.204;
  paint = mix(paint, c2, fillw(badge, 0.19));
  float gloss = 1.0 - smoothstep(0.015, 0.19, abs(x - p_glint + 0.04 * fold));
  paint = mix(paint, c1, 0.52 * smoothstep(0.44, 0.86, x) + 0.16 * abs(fold));
  paint = mix(paint, c2, 0.41 * gloss);
  vec3 metal = mix(c1, c2, 0.42 + 0.46 * cos(5.3 * x + 1.2));
  paint = mix(paint, metal, fillw(foot, 0.06));
  vec3 lid = mix(c2, c1, fillw(rim + 0.13, 0.12));
  float tab = length(vec2((x + 0.13) * 0.64, (y - 0.759) * 3.45));
  lid = mix(lid, c2, fillw(abs(tab - 0.119) - 0.054, 0.05));
  paint = mix(paint, lid, fillw(rim, 0.12));
  return vec4(inked(paint, d * 1.6), fillw(d, 0.29));
}`,
});

export const landingTarget = defineShape({
  name: 'can-landing-target',
  about: 'Alternating painted bands around a solid bullseye on a thin raised plate.',
  params: { pulse: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float foot = length(uv + vec2(0.0, 0.085));
  float d = min(r, foot) - 0.88;
  float bands = max(fillw(abs(r - 0.294) - 0.09, 0.14), fillw(abs(r - 0.649) - 0.09, 0.14));
  vec3 face = mix(c0, c2, bands);
  face = mix(face, c1, fillw(r - 0.198, 0.14));
  face = mix(face, c2, p_pulse * (1.0 - smoothstep(0.08, 0.87, r)));
  vec3 plate = mix(c1, face, fillw(r - 0.869, 0.12));
  return vec4(inked(plate, d), fillw(d, 0.25));
}`,
});
