import { defineShape } from '../core/define.ts';

export const ventShelf = defineShape({
  name: 'vent-shelf',
  about: 'Cutaway of an ice sheet with a split lip, a frosted cap and hanging prisms.',
  params: { gap: 0.14, glint: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float side = step(0.0, uv.x);
    float x = abs(uv.x);
    float y = uv.y;
    float s = (x - p_gap) / (0.95 - p_gap);
    float q = s + 0.087 * side + p_grain * 0.05;
    float top = 0.55 + 0.09 * abs(fract(q * 3.1) * 2.0 - 1.0) - 0.19 * max(0.0, 1.0 - 7.0 * s);
    float face = top - 0.31 + 0.13 * (abs(fract(q * 4.2) - 0.5) - 0.28);
    float ridge = q * (4.2 + side * 0.6) + 0.15 * sin(q * 16.0 + 3.0 * side);
    float teeth = max(0.0, 1.0 - 3.15 * abs(fract(ridge) - 0.5));
    float tip = teeth * (0.13 + 0.46 * hash21(vec2(floor(ridge), side + p_grain)));
    float bottom = -0.23 - 0.12 * abs(2.0 * fract(q * 3.0) - 1.0) - tip;
    float inside = p_gap - x + 0.053 * abs(fract(y * 1.65 + side * 0.5) - 0.5) + 0.045 * abs(y);
    float outside = x - 0.965 + 0.12 * abs(y - 0.08);
    float d = max(max(inside, outside), max(y - top, bottom - y) / ASPECT);
    float cut = fract(q * 4.0 + y * 0.21);
    float facet = step(0.52 + 0.39 * y, cut);
    float light = clamp(0.44 + 0.45 * y + 0.22 * facet - 0.14 * step(0.88, cut), 0.0, 1.0);
    vec3 ice = mix(c1, c0, light);
    ice = mix(ice, c2, 0.32 * step(0.72, cut) * step(0.05, y));
    float crack = abs(s - (0.41 + 0.24 * side) + 0.21 * y - 0.32 * max(0.0, y - 0.09) + 0.24 * max(0.0, y - 0.34));
    float branch = abs(s - (0.41 + 0.24 * side) - 0.32 * y + 0.048);
    float vein = max(stroke(crack, 0.028) * smoothstep(-0.28, 0.08, y), stroke(branch, 0.018) * step(0.09, y) * step(y, 0.37));
    ice = mix(ice, mix(c0, c2, 0.64 + 0.23 * facet), fillw((face - y) / ASPECT, 0.08));
    float bevel = max(fillw(-inside - 0.029, 0.04), stroke((face - y) / ASPECT, 0.016));
    ice = mix(ice, c2, max(vein, bevel));
    ice = mix(ice, c2, 0.54 * (1.0 - smoothstep(0.0, 0.18, abs(s - p_glint))) * step(face, y));
    return vec4(inked(ice, d * 2.4), fillw(d, 0.14));
  }`,
});

export const ventPearl = defineShape({
  name: 'vent-pearl',
  about: 'Clear bead of air with a thick lower meniscus and two reflected points of light.',
  params: { rim: 0.14, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = rot2(p_tilt) * uv;
    float r = length(v);
    float w = max(PIXEL * 1.1, p_rim * (1.0 - 0.47 * v.y));
    float shell = max(r - 0.85, 0.85 - w - r);
    float shine = max(abs(length(v) - 0.54) - 0.13, 0.61 + v.x - v.y);
    float dotD = length(v - vec2(0.19, 0.57)) - 0.11;
    float gleam = min(shine, dotD);
    vec3 film = mix(c1, c0, smoothstep(-0.94, 0.33, v.y + 0.3 * v.x));
    float bounce = smoothstep(0.47, 0.78, -v.y + 0.29 * v.x) * 0.66;
    film = mix(film, c2, max(bounce, max(fillw(gleam, 0.4), smoothstep(0.60, 0.86, v.y - 0.22 * v.x))));
    float a = max(fillw(min(shell, gleam), 0.46), EDGE * (0.24 + 0.48 * smoothstep(0.35, 0.81, r)) * fillw(r - 0.85, 0.54));
    return vec4(inked(film, 1.35 * (r - 0.85)), a);
  }`,
});
