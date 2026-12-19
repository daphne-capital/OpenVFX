import { defineShape } from '../core/define.ts';

// Rotate the theme's chroma around the grey axis, keeping its brightness and saturation.
const disperse = `vec3 dispersed(vec3 rgb, float angle) {
  vec3 mid = vec3(dot(rgb, vec3(1.0 / 3.0)));
  vec3 delta = rgb - mid;
  return clamp(mid + delta * cos(angle) + (delta.zxy - delta.yzx) * (sin(angle) / sqrt(3.0)), 0.0, 1.0);
}`;

export const duskBow = defineShape({
  name: 'dusk-solar-bow',
  about: 'Radially dispersed light with a fading lower limb and a faint internal reflection.',
  params: { radius: 0.68, breadth: 0.15, strength: 1, low: 0, tint: 1, echo: 0, phase: 0 },
  glsl: `${disperse}
vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 n = uv / max(r, 0.001);
  float light = smoothstep(p_low - 0.54, p_low + 0.54, n.y + 0.09 * n.x);
  float ripples = 0.5 + 0.5 * sin(7.0*n.x + 3.0*n.y + p_phase + 1.6*U);
  float intensity = p_strength * light * (0.84 + 0.16*ripples);
  float width = max(1.15 * PIXEL, p_breadth * mix(intensity, 1.0, smoothstep(0.2, 0.4, EDGE)));
  float x = (r - p_radius) / max(0.001, width);
  float t = clamp(0.5 + x, 0.0, 1.0);
  float d = abs(r - p_radius) - 0.5*width;
  vec3 ramp = mix(mix(c1, c0, smoothstep(0.0, 0.48, t)), c2, smoothstep(0.48, 1.0, t));
  vec3 col = mix(ramp, dispersed(c0, 1.68 - t*4.88), p_tint*0.93);
  float body = fillw(d, 0.16) * (1.0 - EDGE * 0.57 * smoothstep(0.16, 0.55, abs(x)));
  float aura = EDGE * 0.38 * halo(max(d, 0.0), p_breadth*0.68);
  float cover = max(body, aura) * (PIXEL > 0.0 ? step(0.12, intensity) : smoothstep(0.0, 0.09, intensity));
  if (EDGE > 0.2) cover *= intensity * (1.0 - p_echo * 0.52);
  return vec4(col, cover);
}`,
});

export const duskSun = defineShape({
  name: 'dusk-setting-sun', about: 'A warm disc cut by a level horizon and tinted by low air.',
  params: { tint: 1, horizon: -0.5 },
  glsl: `${disperse}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = max(r - 0.59, p_horizon - uv.y);
  float turn = smoothstep(0.2, 0.42, EDGE);
  vec3 low = mix(c1, dispersed(c0, mix(-0.36, -2.88, turn)), p_tint);
  vec3 high = mix(c0, dispersed(c0, mix(0.46, -2.08, turn)), p_tint);
  vec3 col = mix(low, high, smoothstep(-0.45, 0.25, uv.y));
  col = mix(col, c2, 0.82 * smoothstep(-0.12, 0.6, uv.y));
  return vec4(inked(col, d), max(fill(d), EDGE * 0.6 * halo(max(0.0, d), 0.34)));
}`,
});

export const duskCirrus = defineShape({
  name: 'dusk-lit-cirrus', about: 'A wind-stretched cloud bank with a silver lining and tapered ends.',
  params: { phase: 1, tint: 1 },
  glsl: `${disperse}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float crest = 0.42 + 0.14*sin(x*7.0 + p_phase) + 0.09*sin(x*13.0 - p_phase);
  float top = crest * (1.0 - x*x);
  float d = max(uv.y - top, -uv.y - 0.24*(1.0 - x*x));
  vec3 rim = mix(c2, dispersed(c0, -2.58), p_tint);
  vec3 col = mix(c1*0.58, c0, 0.45 + 0.36*x);
  col = mix(col, rim, smoothstep(-0.21, -0.08, uv.y-top));
  return vec4(col, fillw(d, 0.7));
}`,
});
