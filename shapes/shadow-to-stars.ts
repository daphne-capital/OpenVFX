import { defineShape } from '../core/index.ts';

// A curved twilight front, measured in screen heights rather than world units.
const shadowFront = `
float behind(vec2 point) {
  float x = point.x;
  float arc = 0.19 * x * x + p_slant * x;
  return p_reach + point.y - arc;
}`;

export const starShadow = defineShape({
  name: 'star-shadow',
  about: 'A descending penumbra whose last band of twilight gives way to deep shadow.',
  params: { reach: 0, slant: 0, softness: 0.5, veil: 0, tint: 0 },
  glsl: `${shadowFront}
vec4 shape(vec2 uv) {
  float depth = behind(uv);
  float shade = smoothstep(-p_softness, p_softness, depth);
  float dusk = 1.0 - smoothstep(0.0, 1.35, depth);
  vec3 horizon = mix(c1, c0, smoothstep(-0.6, 0.62, uv.x));
  vec3 night = mix(c1, c2, smoothstep(-1.0, 1.0, uv.y));
  if (p_veil > 0.5) {
    float fold = depth + 0.08 * sin(uv.x * 4.0 + PLAY * 5.0);
    float band = halo(abs(fold - 0.13), p_softness * 0.64);
    vec3 tint = mix(horizon, c2, smoothstep(0.02, 0.5, fold));
    return vec4(tint, band * dusk * shade);
  }
  vec3 midnight = night * 0.052 + horizon * (0.29 * dusk);
  float latitude = depth - p_reach + 0.22 * dusk;
  vec3 painted = mix(c1, c0, smoothstep(-0.70, -0.08, latitude));
  painted = mix(painted, c2, smoothstep(0.10, 0.72, latitude));
  return vec4(mix(midnight, painted, p_tint), shade);
}`,
});

export const nightPins = defineShape({
  name: 'night-pins',
  about: 'Seeded pinpricks of starlight with four long rays on the brightest stars.',
  params: { reach: 0, slant: 0, cells: 10, radius: 1, shimmer: 1, fine: 0 },
  glsl: `${shadowFront}
vec4 shape(vec2 uv) {
  vec2 grid = vec2(ASPECT, 1.0) * p_cells;
  vec2 pos = uv * grid + PLAY * 7.0;
  vec2 cell = floor(pos);
  float rank = hash21(cell + 5.1);
  vec2 site = 0.19 + 0.62 * vec2(hash21(cell + 1.8), hash21(cell + 8.7));
  vec2 offset = fract(pos) - site;
  vec2 centre = uv - offset / grid;
  float seen = smoothstep(0.08, 0.81 + 0.4 * rank, behind(centre));
  float pulse = 0.84 + 0.16 * sin(T * p_shimmer * (2.0 + rank) + rank * 50.0);
  float bright = smoothstep(0.58, 0.91, rank) * (1.0 - p_fine);
  float radius = (0.042 + 0.066 * rank) * p_radius * pulse * (1.0 - 0.24 * p_fine);
  radius = max(radius, min(0.11, PIXEL * p_cells * 0.49));
  vec2 d = abs(offset);
  float pin = fillw(length(d) - radius, radius);
  float ray = min(d.x, d.y) + max(d.x, d.y) * 0.18;
  float shine = fillw(ray - radius * 0.54, radius * 0.4) * bright;
  float mist = halo(length(d), 2.6 * radius) * EDGE * 0.44;
  vec3 tint = mix(c0, c1, smoothstep(0.18, 0.76, hash21(cell + 3.3)));
  vec3 light = mix(tint, c2, pin * (0.32 + 0.65 * bright));
  float mask = 1.0 - smoothstep(0.16, 0.19, max(d.x, d.y));
  return vec4(light, seen * mask * max(max(pin, shine), mist) * pulse);
}`,
});
