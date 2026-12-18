import { defineShape } from '../core/index.ts';

// All four layers share the same coordinates: the waterline is at the origin.
export const pail = defineShape({
  name: 'water-pail',
  about: 'A tapered bucket with a rolled lip, pressed ribs and a wire bail.',
  params: { pitch: 0.54, depth: 0.63, arch: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float rise = (y + 0.08) / p_arch;
    float wire = abs(length(vec2(x / 0.758, rise)) - 1.0) * 0.74;
    float grip = 1.0 - smoothstep(0.18, 0.22, x);
    float bail = max(wire - mix(0.025, 0.063, grip), -y - 0.09);
    vec3 col = mix(c2, c1, 0.74 * grip);
    col = mix(col, c0, grip * smoothstep(0.97, 1.0, rise));
    float dist = bail;

    float h = clamp(-y / p_depth, 0.0, 1.0);
    float side = 0.74 - 0.15 * h;
    float foot = length(vec2(x, min(y + p_depth, 0.0) / (0.7 * p_pitch))) - side;
    float shell = max(foot, y);
    float rim = length(vec2(x, y / p_pitch));
    float lip = rim - 0.79;
    float body = min(shell, lip);
    if (body < dist) {
      float a = uv.x / side;
      float shine = 1.0 - smoothstep(0.07, 0.24, abs(a + 0.48));
      float slope = 0.48 - 0.3 * a - 0.24 * a * a;
      vec3 paint = mix(c1, c0, clamp(slope + 0.32 * shine, 0.0, 1.0));
      paint *= 0.58 + 0.28 * smoothstep(-0.7, -0.22, y);
      paint = mix(paint, c2, 0.39 * (1.0 - smoothstep(0.018, 0.055, abs(a + 0.56))));
      float curve = sqrt(max(0.0, 1.0 - a * a));
      float seam = y + p_depth + curve * 0.41 * p_pitch;
      float rib = min(abs(seam - 0.067), abs(seam - 0.154));
      paint = mix(paint, c1 * 0.48, fillw(rib - 0.022, 0.12));
      paint = mix(paint, c0, fillw(abs(rib - 0.024) - 0.007, 0.08) * 0.57);
      paint *= 0.66 + 0.34 * smoothstep(0.79, 0.9, rim);
      float bead = fillw(lip, 0.17);
      vec3 metal = mix(c0, c2, 0.64 - 0.28 * uv.x);
      metal = mix(metal, c1 * 0.44, 1.0 - smoothstep(0.708, 0.745, rim));
      paint = mix(paint, metal, bead);
      col = paint;
      dist = body;
    }
    float knob = length(vec2(x - 0.732, y + 0.085));
    col = mix(col, mix(c2, c1, smoothstep(0.025, 0.042, knob)), fillw(knob - 0.069, 0.12));
    dist = min(dist, knob - 0.07);
    return vec4(inked(col, dist * 1.9), fillw(dist, 0.18));
  }`,
});

export const pailWater = defineShape({
  name: 'pail-water',
  about: 'Still water with a shadow under the lip and broken sky reflections.',
  params: { pitch: 0.54 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_pitch);
    float r = length(q);
    float drift = sin(U * 5.0 + PLAY * 6.28) * 0.028;
    vec3 pool = mix(c0, c1, 0.39 + q.y * 0.56 + 0.18 * q.x);
    pool *= 0.79 - 0.27 * smoothstep(0.54, 0.69, r);
    float streak = abs(q.y - 0.32 + q.x * 0.22 + drift);
    float glint = max(streak - 0.042, abs(q.x + 0.29) - 0.16);
    float dash = max(abs(q.y + 0.33 + q.x * 0.22 - drift) - 0.028, abs(q.x - 0.34) - 0.11);
    pool = mix(pool, c2, 0.45 * fillw(min(glint, dash), 0.1));
    pool = mix(pool, c0, 0.66 * stroke(r - 0.646, 0.018));
    return vec4(pool, fillw(r - 0.686, 0.15));
  }`,
});

export const pailWave = defineShape({
  name: 'pail-wave',
  about: 'A bright elliptical wave crest with a darker trough and an optional ragged film edge.',
  params: { pitch: 0.54, radius: 0.35, band: 0.04, film: 0.0, origin: 0.0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y / p_pitch);
    vec2 v = q - vec2(p_origin, 0.025) * (1.0 - p_radius / 0.66);
    float r = length(v);
    vec2 n = v / max(r, 0.001);
    float fleck = vnoise(n * 4.3 + vec2(PLAY * 9.0, U));
    float d = r - p_radius + (fleck - 0.5) * 0.043 * p_film;
    float band = p_band * (1.0 + 0.54 * p_film * (fleck - 0.45));
    float crest = abs(d) - band * 0.5;
    float trough = abs(d + band * 0.73) - band * 0.32;
    float gleam = smoothstep(0.19, 0.94, abs(dot(n, vec2(-0.7, 0.715))));
    vec3 col = mix(c0, c2, 0.08 + 0.47 * gleam);
    col = mix(col, c0 * (0.66 + fleck * 0.42), p_film * 0.86);
    col = mix(c1 * 0.49, col, fillw(crest, 0.09));
    float edge = max(min(crest, trough), length(q) - 0.667);
    return vec4(col, fillw(edge, 0.075) * smoothstep(0.0, 0.014, p_band));
  }`,
});

export const pailSparkle = defineShape({
  name: 'pail-sparkle',
  about: 'A pinprick of light caught on a ripple.',
  params: { reach: 0.085, x: 0, y: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = abs(uv - vec2(p_x, p_y)) * vec2(1.22, 0.84);
    float d = length(v) + 2.7 * min(v.x, v.y) - p_reach;
    return vec4(mix(c0, c1, smoothstep(0.0, max(0.001, p_reach), length(v))), fillw(d, 0.1) * smoothstep(0.0, 0.014, p_reach));
  }`,
});
