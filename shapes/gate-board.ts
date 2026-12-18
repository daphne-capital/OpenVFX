import { defineShape } from '../core/index.ts';

// The four stencil cuts share a baseline and stay registered to the lamp rails.
export const gateBoard = defineShape({
  name: 'gate-board',
  about: 'A chamfered signal board with a cut GATE stencil, inward arrows and paired lamp rails.',
  params: { layer: 0, height: 0.43, weight: 0.032, count: 11, beam: 1, chase: 0, arrow: 0.12, power: 1 },
  glsl: `float boxD(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
float gateCut(vec2 p, float w) {
  vec2 g = p + vec2(0.438, 0.0);
  float gd = abs(boxD(g, vec2(0.075, 0.133)) - 0.019) - w;
  gd = max(gd, -boxD(g - vec2(0.103, 0.059), vec2(0.064, 0.064)));
  gd = min(gd, boxD(g - vec2(0.057, -0.012), vec2(0.037 + w, w)));
  vec2 a = p + vec2(0.14, 0.0);
  float ad = max(abs(abs(a.x) - (0.066 - a.y * 0.213)) - w, abs(a.y) - 0.152 - w);
  ad = min(ad, boxD(a - vec2(0.0, 0.152), vec2(0.034, w)));
  ad = min(ad, boxD(a + vec2(0.0, 0.028), vec2(0.076, w)));
  vec2 t = p - vec2(0.14, 0.0);
  float td = min(boxD(t, vec2(w, 0.152 + w)), boxD(t - vec2(0.0, 0.152), vec2(0.101 + w, w)));
  vec2 e = p - vec2(0.42, 0.0);
  float ed = min(boxD(e + vec2(0.089, 0.0), vec2(w, 0.152 + w)),
                 boxD(vec2(e.x, abs(e.y) - 0.152), vec2(0.089 + w, w)));
  ed = min(ed, boxD(e + vec2(0.017, 0.0), vec2(0.074 + w, w)));
  return min(min(gd, ad), min(td, ed));
}
vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float h = p_height;
  vec2 face = q - vec2(0.908, h);
  float d = max(max(face.x, face.y), (face.x + face.y + 0.09) * 0.7071);
  if (p_layer < 0.5) {
    float upper = smoothstep(-h, h, uv.y);
    vec3 metal = mix(c0, c1, upper);
    vec3 panel = mix(c0, metal, 0.24 * upper);
    float inset = max(q.x - 0.585, q.y - h * 0.54);
    panel = mix(panel, c0 * 0.28, fillw(inset, 0.05));
    panel = mix(panel, c2, fillw(abs(d + 0.052) - 0.035, 0.07));
    panel = mix(panel, c1, fillw(abs(d + 0.024) - 0.013, 0.035));
    float bolt = length(q - vec2(0.808, h - 0.104)) - 0.019;
    panel = mix(panel, c2, fillw(bolt, 0.04));
    return vec4(inked(panel, d), fillw(d, 0.13));
  }
  vec2 p = vec2(uv.x, uv.y * 0.43 / h);
  if (p_layer < 1.5) {
    float glyph = gateCut(p, p_weight);
    vec3 filament = mix(c0, vec3(max(c0.r, max(c0.g, c0.b))) * 2.8, p_power);
    vec3 lit = mix(c1, filament, p_beam);
    float spill = halo(max(0.0, glyph), 0.075) * p_beam * EDGE;
    return vec4(mix(c2, lit, fillw(glyph, 0.045)), max(fillw(glyph, 0.045), spill * 0.46));
  }
  if (p_layer < 2.5) {
    vec2 v = vec2(q.x - 0.69, abs(p.y));
    float arrow = max(abs(v.x - (v.y / p_arrow - 0.5) * 0.105) - 0.042, v.y - p_arrow);
    return vec4(mix(c1, c0, p_beam), fillw(arrow, 0.072));
  }
  float stepX = 1.38 / p_count;
  float slot = clamp(floor((uv.x + 0.69) / stepX), 0.0, p_count - 1.0);
  float x = (slot + 0.5) * stepX - 0.69;
  float bulb = boxD(vec2(uv.x - x, q.y - h + 0.114), vec2(0.34 * stepX, 0.024));
  float wave = smoothstep(0.52, 0.96, cos(6.2831853 * (abs(x) * 0.74 + p_chase * U + 0.12 * PLAY - 0.29)));
  vec3 bulbLight = mix(c0, vec3(max(c0.r, max(c0.g, c0.b))) * 2.0, p_power);
  vec3 lit = mix(c1, bulbLight, max(wave, p_beam));
  float bloom = halo(max(bulb, 0.0), 0.086) * EDGE * max(wave, p_beam);
  return vec4(lit, max(fillw(bulb, 0.045), bloom * 0.52));
}`,
});
