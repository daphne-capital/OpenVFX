import { defineShape } from '../core/define.ts';

export const blueHour = defineShape({
  name: 'blue-hour',
  about: 'A bank of last light squeezed downward by evening, or up to the surface by a rising shadow.',
  params: { horizon: 0, night: 0, depth: 1, sun: 0, submerged: 0, drift: 0, cold: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = (uv.x - p_sun) * ASPECT;
  float h = mix(abs(uv.y - p_horizon), 1.0 - uv.y, p_submerged);
  float haze = vnoise(vec2(x * 2.6 + PLAY * 6.0 + p_drift, uv.y * 13.0));
  float lit = exp(-h * (1.5 + 4.8 * p_night)) * (0.62 + 0.38 * exp(-abs(x)));
  float shade = smoothstep(0.0, 1.65, h + p_night * 0.8 + 0.14 * haze);
  float cold = p_cold;
  vec3 day = mix(c0, c2, cold);
  vec3 dusk = mix(c1, day, 0.38 + 0.48 * cold);
  vec3 sky = mix(day, dusk, shade) * (1.0 - 0.77 * shade * p_depth);
  sky = mix(sky, mix(c2, c0, cold), lit * (0.48 - 0.29 * p_night));
  return vec4(sky, 1.0);
}`,
});

export const iceRange = defineShape({
  name: 'ice-range',
  about: 'Two silhouettes of craggy ridges with a pale cut along the exposed shoulders.',
  params: { horizon: 0, height: 0.3, night: 0, sun: 0, cold: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x * ASPECT + 8.0 * PLAY;
  x += 0.23 * vnoise(vec2(3.1 * x, 3.0 + PLAY));
  float y = uv.y - p_horizon;
  float pass = smoothstep(0.0, 0.75, abs(uv.x - p_sun));
  float rear = 0.18 + 0.34 * pass;
  float nearH = 0.04 + 0.21 * pass;
  float freq = 2.4;
  float weight = 0.62;
  for (int i = 0; i < 4; ++i) {
    float a = x * freq;
    float b = a + 13.4;
    rear += weight * mix(hash21(vec2(floor(a), 2.0)), hash21(vec2(floor(a)+1.0, 2.0)), fract(a));
    nearH += weight * mix(hash21(vec2(floor(b), 5.0)), hash21(vec2(floor(b)+1.0, 5.0)), fract(b)) * 0.53;
    weight *= 0.42;
    freq *= 2.3;
  }
  rear *= p_height;
  nearH *= p_height;
  float d = max(-y, y - max(rear, nearH));
  float snow = smoothstep(rear - 0.055, rear, y + 0.045 * sin(x * 28.0 + y * 19.0));
  vec3 cliff = mix(c1, c0, p_cold);
  vec3 rock = mix(mix(c0, cliff, 0.56) * 0.53, c2, snow * 0.73);
  rock = mix(rock, cliff * 0.26, fillw(y - nearH, 0.06));
  return vec4(rock * (1.0 - 0.58 * p_night), fillw(d, 0.07));
}`,
});

export const duskIce = defineShape({
  name: 'dusk-ice',
  about: 'Perspective ice plates with dark fissures, a second lip of frost and a broken lane of reflected light.',
  params: { horizon: 0, sun: 0, night: 0, scale: 3, frost: 1, path: 0.2, depth: 1, drift: 0, cold: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float z = max(0.0, p_horizon - uv.y);
  float x = (uv.x - p_sun) * ASPECT;
  float zoom = 0.32 + z;
  vec2 p = vec2(x / zoom, -1.3 / zoom) * p_scale + PLAY * 7.0;
  p += 0.045 * vnoise(p * 7.0) + 0.014 * vnoise(p * 24.0);
  vec2 cell = floor(p);
  vec2 local = fract(p);
  float first = 5.0;
  float second = 5.0;
  float face = 0.0;
  for (int i = -1; i <= 1; ++i) {
    for (int j = -1; j <= 1; ++j) {
      vec2 off = vec2(float(i), float(j));
      vec2 id = cell + off;
      vec2 point = vec2(hash21(id), hash21(id + 9.7));
      vec2 delta = off + 0.15 + 0.7 * point - local;
      float dist = dot(delta, delta);
      if (dist < first) {
        second = first;
        first = dist;
        face = point.x;
      } else {
        second = min(second, dist);
      }
    }
  }
  float gap = (sqrt(second) - sqrt(first)) * zoom / p_scale;
  float vein = fillw(gap - 0.012 * p_frost, 0.02);
  float lip = fillw(abs(gap - 0.021 * p_frost) - 0.008 * p_frost, 0.02);
  float grain = vnoise(vec2(x * 5.0, z * 31.0) + PLAY * 4.0);
  float reflection = exp(-abs(x + 0.24 * (face - 0.5)) / (p_path * (0.48 + z)));
  float glitter = smoothstep(0.35, 0.86, grain + 0.09 * sin(p_drift + z * 12.0));
  float shade = clamp(z * 0.46 + p_night * 0.54 + face * 0.18, 0.0, 1.0);
  vec3 day = mix(c1, c2, p_cold);
  vec3 dusk = mix(c0, day, p_cold);
  float shadow = smoothstep(0.02, 0.76, shade + 0.22 * (face - 0.5));
  vec3 ice = mix(day, dusk, shadow) * (1.0 - 0.57 * shade * p_depth) * (0.65 + 0.35 * face);
  vec3 sheen = mix(c2, c1, 0.16 + 0.54 * p_cold);
  ice = mix(ice, sheen * 1.18, (0.39 + 0.42 * glitter) * reflection + 0.14 * exp(-z * 7.0));
  float detail = smoothstep(0.08, 0.48 + 2.0 * PIXEL * p_scale, z);
  ice = mix(ice, dusk * 0.12, vein * detail);
  ice = mix(ice, mix(c2, day, 0.56) * 1.18, lip * (0.36 + 0.58 * face) * detail * detail);
  return vec4(ice, fillw(uv.y - p_horizon, 0.03));
}`,
});

export const eveningOrb = defineShape({
  name: 'evening-orb',
  about: 'A low moon and pinprick stars that emerge above it as evening falls.',
  params: { sun: 0, horizon: 0, night: 0, radius: 0.08, stars: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2((uv.x - p_sun) * ASPECT, uv.y - p_horizon - 0.38 - 0.12 * p_night);
  float d = length(q) - p_radius;
  float disk = fillw(d, p_radius);
  float bloom = halo(max(0.0, d), p_radius * 2.8);
  vec2 sky = uv * vec2(ASPECT, 1.0) * 8.0 + PLAY * 7.0;
  vec2 cell = floor(sky);
  vec2 off = fract(sky) - 0.2 - 0.6 * vec2(hash21(cell), hash21(cell + 7.9));
  float star = fillw(length(off) / 8.0 - 0.006, 0.012) * step(hash21(cell + 4.3), p_stars);
  star *= p_night * smoothstep(0.22, 0.58, uv.y - p_horizon);
  vec3 moonlight = max(c0 * 1.24, c1);
  return vec4(mix(c0, moonlight, max(disk, star)), max(star, max(disk, 0.5 * bloom)));
}`,
});

export const polarShafts = defineShape({
  name: 'polar-shafts',
  about: 'Ribbons of scattered light broaden and weaken as they penetrate the shadow.',
  params: { sun: 0, night: 0, drift: 0, submerged: 0, rays: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float depth = 1.0 - uv.y;
  float x = ((uv.x - p_sun) * ASPECT + depth * 0.26) / (1.0 + depth * 0.55);
  float a = vnoise(vec2(x * 9.0 + PLAY * 11.0, p_drift));
  float b = vnoise(vec2(x * 34.0 + p_drift * 0.6, PLAY));
  float beam = pow(0.7 * a + 0.3 * b, 3.0);
  float light = mix(0.22, 1.0, p_submerged) * exp(-depth * (0.65 + p_night));
  return vec4(mix(c0, c1, a), min(1.0, beam * light * p_rays));
}`,
});
