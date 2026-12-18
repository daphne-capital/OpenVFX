import { defineShape } from '../core/index.ts';

export const rainlitHalo = defineShape({
  name: 'rainlit-halo',
  about: 'A soft pool of light with a bright lens and short tapered rays in the haze.',
  params: { lens: 0.13, shimmer: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float lens = p_lens;
  float bloom = halo(max(0.0, r - lens), 0.76) * (1.0 - smoothstep(0.70, 0.99, r));
  vec2 q = abs(uv);
  float flare = min(q.x * 1.7 + q.y * q.y * 0.48, q.y + q.x * q.x * 0.19);
  float rays = halo(flare, 0.04 * p_shimmer) * (1.0 - smoothstep(0.2, 0.78, r));
  float hot = fillw(r - lens, lens);
  float corona = halo(max(0.0, r - lens), 0.24);
  vec3 color = mix(c1, c0, smoothstep(0.04, 0.74, bloom));
  color = mix(color, c2, max(max(hot, corona * 0.68), rays * 0.85));
  if (EDGE <= 0.2) {
    float spoke = min(q.x * 1.2 + q.y * 0.15, q.y + q.x * 0.12);
    float edgeRay = fillw(spoke - 0.104 * p_shimmer, 0.08) * fill(r - 0.79);
    float band = fill(r + 0.22 * min(q.x, q.y) - 0.47 * p_shimmer);
    float inner = fill(r - lens - 0.1);
    color = mix(c1, c0, max(inner, edgeRay));
    color = mix(color, c2, max(hot, fillw(spoke - 0.062, 0.05)));
    return vec4(color, max(band, edgeRay));
  }
  return vec4(color, max(max(bloom * 0.86, rays), hot));
}`,
});

export const rainlitReflection = defineShape({
  name: 'rainlit-reflection',
  about: 'Broken slivers of reflected light run across a rippling wet surface.',
  params: { ripple: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float row = floor(uv.y * 6.0);
  float phase = row * 4.21 + PLAY * 6.283185 + U * 6.283185;
  float offset = 0.12 * sin(phase) * p_ripple;
  float width = (0.42 + 0.20 * cos(phase * 2.0)) * (1.0 - uv.y * uv.y);
  float x = abs(uv.x - offset);
  float y = abs(fract(uv.y * 6.0) - 0.5) / 6.0;
  float d = max(x - width, y - (0.044 + 0.016 * cos(phase)));
  float shine = fillw(max(d, abs(uv.y) - 0.82), 0.036);
  vec3 color = mix(c0, c1, smoothstep(0.05, 0.48, x));
  return vec4(color, shine);
}`,
});
