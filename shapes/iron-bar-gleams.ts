import { defineShape } from '../core/define.ts';

export const ironGrille = defineShape({
  name: 'iron-grille',
  about: 'Fluted iron rods pinned through two bevelled straps with round rivets.',
  params: { bars: 5, pitch: 0.39, radius: 0.055, height: 0.93, strap: 0.78 },
  glsl: `vec4 shape(vec2 uv) {
    float halfRow = (p_bars - 1.0) * 0.5;
    float i = clamp(floor(uv.x / p_pitch + halfRow + 0.5), 0.0, p_bars - 1.0);
    float x = uv.x - (i - halfRow) * p_pitch;
    float y = abs(uv.y) - p_strap * p_height;
    float r = p_radius;
    float rod = max(abs(x) - r, abs(uv.y) - p_height);
    float end = abs(uv.x) - halfRow * p_pitch - 1.68 * r;
    float rail = max(max(end, abs(y) - r * 1.22), end + abs(y) - r * 0.9);
    float d = min(rod, rail);
    float t = x / r;
    float stripe = 1.0 - smoothstep(0.02, 0.46, abs(t + 0.39));
    float polish = 0.5 + 0.5 * cos(uv.y * 10.0 + i * 1.25);
    float bevel = smoothstep(0.02, 0.15, t) * (1.0 - smoothstep(0.52, 0.7, t));
    vec3 metal = mix(c1 * 0.72, c0 * 0.25, smoothstep(-0.58, 0.01, t));
    metal = mix(metal, c0, bevel);
    metal = mix(metal, c2, stripe * (0.68 + 0.32 * polish));
    metal = mix(metal, c1 * 0.85, smoothstep(0.64, 0.82, t));
    metal *= 0.54 + 0.46 * smoothstep(r, 2.1 * r, abs(y));
    if (rail < 0.0) {
      float h = y * sign(uv.y) / r;
      metal = mix(c0, c1 * 0.83, smoothstep(-0.26, 0.24, h));
      if (h > 0.66) metal = c2;
      if (h < -0.7) metal *= 0.42;
      vec2 local = vec2(x, y * sign(uv.y)) / r;
      float pin = length(local);
      if (pin < 0.86) metal = c0 * 0.14;
      if (pin < 0.64) metal = mix(c1 * 0.38, c2, 1.0 - smoothstep(0.06, 0.63, length(local - vec2(-0.18, 0.22))));
    }
    return vec4(inked(metal, d * 3.2), fillw(d, r * 0.48));
  }`,
});

export const ironCatch = defineShape({
  name: 'iron-catch',
  about: 'Slanting sliver of reflected light with a second broken edge.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y - 0.14 * uv.x;
    float span = 1.0 - smoothstep(0.0, 0.91, abs(y));
    float band = abs(uv.x + 0.37 - 0.18 * y) - 0.37 * span;
    float rim = abs(uv.x - 0.58) - 0.15 * span;
    float d = min(max(band, abs(y) - 0.84), max(rim, abs(y + 0.13) - 0.33));
    vec3 tint = mix(c0, c1, span);
    tint = mix(tint, c2, smoothstep(0.68, 1.0, span) * p_power);
    return vec4(tint, fillw(d, 0.16));
  }`,
});

export const ironStar = defineShape({
  name: 'iron-star',
  about: 'A needle-point glint with curved prongs and a small soft corona.',
  params: { haze: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 a = abs(uv);
    float d = (a.x + a.y + 8.0 * a.x * a.y - 0.68) / (1.0 + 8.0 * length(a));
    float body = fillw(d, 0.14) * (1.0 - smoothstep(0.66, 0.82, length(a)));
    float bloom = p_haze * halo(length(uv), 0.48) * (1.0 - smoothstep(0.42, 0.8, length(uv)));
    return vec4(mix(c1, c0, body), max(bloom, body));
  }`,
});
