import { defineShape } from '../core/index.ts';

// Work in fractions of the ring radius, leaving room for the flare outside the rim.
export const spinningFilament = defineShape({
  name: 'spinning-filament',
  about: 'A light filament, its swept crests and the star at the leading edge.',
  params: { width: 0.1, reach: 0.59, flare: 0.24, count: 2, layer: 0, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = rot2(PLAY * 6.2831853 - p_turn) * uv * 1.65;
    float r = length(q);
    float h = max(p_width * 0.5, PIXEL * 1.25);
    float d = r - 1.0;
    float a = atan(q.y, q.x + 0.000001);
    float sector = 6.2831853 / p_count;
    float behind = mod(-a + 0.09, sector) - 0.09;
    float wake = 1.0 - smoothstep(0.0, p_reach * sector, behind);
    wake *= smoothstep(-0.09, 0.035, behind);
    float lead = 0.5 + 0.5 * cos(a);
    float weight = wake * (0.55 + 0.45 * lead);
    if (p_layer < 0.5) {
      float edge = abs(d) - h * (0.78 + 0.58 * weight);
      float body = fillw(edge / 1.65, h);
      float line = 1.0 - smoothstep(0.18 * h, 0.94 * h, abs(d + h * 0.12));
      vec3 tint = mix(c1, c0, 0.5 + 0.45 * cos(a * 3.0 - 0.7));
      vec3 col = mix(tint, c2, line * 0.92);
      float bloom = EDGE > 0.2 ? halo(abs(d), h * (2.6 + weight * 2.0)) * 0.56 : 0.0;
      return vec4(mix(tint, col, body), max(body, bloom));
    }
    if (p_layer < 1.5) {
      // Peel away on the outside, then fold into the filament at the nose.
      float bend = sin(3.14159265 * clamp(behind / (p_reach * sector), 0.0, 1.0));
      float spine = d - h * (0.45 + 1.8 * bend);
      float outer = abs(spine) - h * 1.32 * weight;
      float inner = abs(d + h * (0.5 + 1.48 * bend)) - h * 0.65 * weight;
      float dist = min(outer, inner);
      float coverage = fillw(dist / 1.65, h) * smoothstep(0.0, 0.06, weight);
      vec3 col = mix(c1, c0, smoothstep(0.05, 0.5, weight));
      col = mix(col, c2, smoothstep(0.42, 0.92, weight));
      return vec4(col, coverage);
    }
    vec2 f = abs(q - vec2(1.0, 0.0));
    float star = sqrt(f.x) + sqrt(f.y * 0.72);
    float point = (star * star - p_flare) / 3.3;
    float shine = fillw(point, 0.06);
    float gleam = EDGE > 0.2 ? halo(length(f), p_flare * 0.82) * 0.88 : 0.0;
    return vec4(mix(c1, c0, shine), max(shine, gleam));
  }`,
});
