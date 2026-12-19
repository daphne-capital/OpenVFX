import { defineShape } from '../core/define.ts';

// The inward face of each roll is local +x, pointing back at the buried light.
export const litRoll = defineShape({
  name: 'flare-lit-roll',
  about: 'A turning smoke lobe with relief and scattered light on its inner face.',
  params: { turn: 0, heat: 0.5, erosion: 0, curl: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = rot2(p_turn * (1.3 - dot(uv, uv))) * uv;
  vec2 drift = vec2(SEED * 23.0, 4.0 + p_turn * 0.42);
  vec2 warp = vec2(vnoise(q * 2.6 + drift), vnoise(q * 2.6 - drift)) - 0.5;
  vec2 cell = 3.2 * (q + warp * p_curl) + drift;
  float n = fbm(cell);
  float fibre = vnoise(cell * 2.8 + warp * 2.0);
  float relief = n - 0.5 + (fibre - 0.5) * 0.17;
  float d = length(uv) - 0.65 - relief * 0.48 + p_erosion * (0.64 - relief);
  float interior = smoothstep(-0.54, 0.74, uv.x - relief * 0.8);
  float rim = smoothstep(-0.24, -0.025, d);
  float light = clamp(0.16 + relief * 0.76 + interior * (0.19 + 0.58 * p_heat) + rim * interior * 0.35, 0.0, 1.0);
  if (EDGE < 0.2) light = floor(light * 4.0 + 0.5) * 0.25;
  vec3 soot = mix(c0, c1, smoothstep(0.06, 0.74, light));
  float scatter = interior * (0.28 + 0.22 * p_heat);
  vec3 lit = mix(soot, c2, max(scatter, smoothstep(0.42, 0.88, light)));
  float veil = EDGE < 0.2 ? 1.0 : 0.72 + 0.28 * smoothstep(-0.2, 0.16, relief);
  return vec4(inked(lit, d), fill(d) * veil);
}`,
});

export const flareSlit = defineShape({
  name: 'smoke-flare-slit',
  about: 'A hot knot with tapered shafts spreading through a break in the smoke.',
  params: { heat: 0.5, streak: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 a = abs(uv);
  float r = length(uv);
  float span = p_streak * (0.55 + 0.42 * p_heat);
  float ray = a.y - 0.13 * pow(max(0.0, 1.0 - a.x / span), 1.65);
  float crossRay = a.x - 0.052 * pow(max(0.0, 1.0 - a.y / 0.51), 3.0);
  float d = min(r - 0.119, min(max(ray, a.x - span), max(crossRay, a.y - 0.51)));
  float spark = fillw(d, 0.1);
  float bloom = halo(r, 0.26 + 0.19 * p_heat);
  vec3 color = mix(c0, c1, smoothstep(0.05, 0.83, bloom));
  color = mix(color, c2, spark);
  float haze = EDGE < 0.2 ? fillw(r - 0.19, 0.3) : bloom;
  return vec4(color, max(haze, spark));
}`,
});
