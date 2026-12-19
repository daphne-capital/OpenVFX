import { defineShape } from '../core/define.ts';

export const wallAtlas = defineShape({
  name: 'swaying-wall-map',
  about: 'A hanging roller chart or a slatted rocker, its projected silhouette and the light catching the wall.',
  params: { pass: 0, breadth: 1, swing: 0.14, offset: 0.22, softness: 0.052, depth: 0.86, cycles: 1, chair: 0, phase: 0 },
  glsl: `float atlasBar(vec2 v, vec2 a, vec2 b) {
  vec2 e = b - a;
  return length(v - a - e * clamp(dot(v - a, e) / dot(e, e), 0.0, 1.0));
}
float atlasBox(vec2 v, vec2 h) {
  vec2 q = abs(v) - h;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0));
}
float atlasIsland(vec2 v, vec2 a, vec2 h) {
  return (length((v - a) / h) - 1.0) * min(h.x, h.y);
}
float atlasCoast(vec2 v) {
  // Two tapering western continents, an eastern land bridge and islands.
  float d = atlasIsland(v, vec2(-0.298, 0.129), vec2(0.12, 0.076));
  d = min(d, atlasBar(v, vec2(-0.344, 0.126), vec2(-0.235, 0.001)) - 0.041);
  d = min(d, atlasIsland(v, vec2(-0.192, -0.075), vec2(0.067, 0.086)));
  d = min(d, atlasBar(v, vec2(-0.169, -0.108), vec2(-0.195, -0.217)) - 0.027);
  d = min(d, atlasIsland(v, vec2(-0.123, 0.2), vec2(0.048, 0.042)));
  d = min(d, atlasIsland(v, vec2(0.181, 0.125), vec2(0.204, 0.086)));
  d = min(d, atlasIsland(v, vec2(0.05, -0.012), vec2(0.094, 0.09)));
  d = min(d, atlasBar(v, vec2(0.074, -0.053), vec2(0.061, -0.166)) - 0.036);
  d = min(d, atlasBar(v, vec2(0.187, 0.08), vec2(0.234, -0.012)) - 0.034);
  d = min(d, atlasIsland(v, vec2(0.327, -0.162), vec2(0.068, 0.047)));
  return d + 0.011 * sin(v.x * 82.0 + sin(45.0 * v.y)) + 0.009 * sin(v.y * 94.0 - v.x * 33.0);
}
float rocker(vec2 v) {
  float d = atlasBar(v, vec2(-0.31, 0.519), vec2(-0.16, -0.414)) - 0.038;
  d = min(d, atlasBar(v, vec2(0.122, 0.451), vec2(0.267, -0.41)) - 0.033);
  d = min(d, atlasBar(v, vec2(-0.298, 0.463), vec2(0.125, 0.396)) - 0.057);
  for (int i = 0; i < 3; ++i) {
    float x = float(i) * 0.104 - 0.19;
    d = min(d, atlasBar(v, vec2(x, 0.437 - 0.16 * x), vec2(x + 0.077, -0.056)) - 0.018);
  }
  vec2 seatPlane = vec2(v.x - 0.08, v.y + 0.127 + 0.145 * (v.x - 0.08));
  seatPlane.x += 3.6 * seatPlane.y;
  float cushion = atlasBox(seatPlane, vec2(0.209, 0.029)) - 0.034;
  d = min(d, max(cushion, abs(v.x - 0.08) - 0.31));
  d = min(d, atlasBar(v, vec2(-0.225, -0.063), vec2(0.195, -0.132)) - 0.055);
  d = min(d, atlasBar(v, vec2(-0.062, -0.134), vec2(0.389, -0.192)) - 0.047);
  d = min(d, atlasBar(v, vec2(-0.238, -0.074), vec2(-0.059, -0.14)) - 0.039);
  d = min(d, atlasBar(v, vec2(0.19, -0.128), vec2(0.39, -0.18)) - 0.04);
  d = min(d, atlasBar(v, vec2(-0.049, -0.145), vec2(-0.021, -0.51)) - 0.032);
  d = min(d, atlasBar(v, vec2(0.37, -0.18), vec2(0.43, -0.489)) - 0.036);
  vec2 rail = vec2(v.x - 0.185, v.y + 0.54);
  d = min(d, max(abs(rail.y - 0.81 * rail.x * rail.x) - 0.026, abs(rail.x) - 0.399));
  d = min(d, max(abs(v.y + 0.446 - 0.75 * v.x * v.x) - 0.024, abs(v.x) - 0.367));
  return d;
}
vec4 shape(vec2 uv) {
  float t = 6.2831853 * U * p_cycles + p_phase;
  float wave = sin(t) + 0.075 * sin(2.0 * t + 0.6);
  float beam = length(vec2(uv.x + 0.09 * uv.y, uv.y * 1.06));
  float wall = fillw(beam - 0.921, 0.7);
  float slat = uv.x - 0.48 * uv.y;
  float light = 0.94 - 0.54 * beam + 0.1 * uv.y - 0.12 * fillw(abs(slat + 0.51) - 0.062, 0.2);
  vec3 spill = mix(c0, c1, 0.86 * smoothstep(0.32, 0.84, beam));
  vec3 plaster = mix(spill, c2, clamp(light - 0.17 * beam, 0.0, 1.0));
  plaster *= 1.0 - 0.32 * smoothstep(0.62, 0.93, beam);
  if (p_pass < 0.5) {
    float fade = mix(1.0, 1.0 - smoothstep(0.68, 0.945, beam), step(0.2, EDGE));
    return vec4(plaster, wall * fade);
  }
  bool projected = p_pass < 2.5;
  bool seat = p_chair > 0.5;
  float angle = p_swing * wave * (projected ? 1.09 : 0.69);
  vec2 pivot = seat ? vec2(0.0, -0.49) : vec2(0.0, 0.62);
  float reach = 0.55 * p_breadth + 0.88 * p_offset + 1.12 * p_swing;
  float framing = seat ? 1.0 : 1.0 + 0.73 * max(0.0, reach - 0.91);
  vec2 v = uv * framing - (seat ? vec2(-0.106, 0.057) : vec2(-0.114, 0.023));
  if (projected) {
    float spread = p_offset * (1.0 + 0.39 * p_swing * sin(t - 0.93));
    float gap = 1.0 - smoothstep(0.04, 0.62, v.y);
    v -= spread * (seat ? vec2(0.17, -0.11) : gap * vec2(0.88, -0.62));
  }
  v -= pivot;
  v = vec2(dot(v, vec2(cos(angle), sin(angle))), dot(v, vec2(-sin(angle), cos(angle)))) + pivot;
  v.x /= p_breadth;
  if (!seat) v.x += 0.016 * p_swing * sin(2.0 * t - 10.0 * v.y);
  float sheet = atlasBox(v + vec2(0.0, 0.056), vec2(0.474, 0.344));
  vec2 rod = vec2(v.x, abs(v.y + 0.056) - 0.352);
  float dowel = atlasBar(rod, vec2(-0.516, 0.0), vec2(0.516, 0.0)) - 0.032;
  float cord = atlasBar(vec2(abs(v.x), v.y), vec2(0.0, 0.62), vec2(0.414, 0.304)) - max(0.014, 0.68 * PIXEL);
  float pin = length(v - vec2(0.0, 0.62)) - 0.031;
  float d = min(min(sheet, dowel), min(pin, cord));
  if (seat) d = rocker(v);
  if (projected) {
    float blur = p_softness * clamp(0.94 - 0.66 * v.y, 0.42, 1.45);
    vec3 shade = mix(plaster, 0.117 * c1 + 0.02 * c0, sqrt(p_depth));
    if (p_pass < 1.5) {
      float edge = 1.0 - smoothstep(0.0, blur, abs(d));
      if (EDGE < 0.2) edge = fillw(abs(d) - 0.49 * blur, 0.17);
      return vec4(mix(plaster, shade, EDGE < 0.2 ? 0.41 : 0.65), wall * edge);
    }
    float a = EDGE < 0.2 ? fillw(d, 0.13) : 1.0 - smoothstep(-0.48 * blur, 0.31 * blur, d);
    return vec4(shade, wall * a);
  }
  vec3 timber = mix(c1, c0, 0.26) * 0.35;
  if (seat) return vec4(inked(timber, d * 2.8), fillw(d, 0.14));
  vec2 chart = v + vec2(0.0, 0.056);
  float neatline = atlasBox(chart, vec2(0.435, 0.283));
  vec2 grid = abs(fract(chart * vec2(7.0, 8.0) + 0.5) - 0.5);
  float lat = fillw(min(grid.x, grid.y) - 0.025, 0.25);
  vec3 sea = mix(c2, c0, 0.25 + 0.2 * chart.y);
  vec3 page = mix(c2, sea * (0.95 - 0.15 * lat), fillw(neatline, 0.15));
  float coast = atlasCoast(chart);
  page = mix(page, mix(c1, c0, 0.25) * 0.53, fillw(coast, 0.11));
  page = mix(page, timber, fillw(abs(neatline) - 0.006, 0.08));
  vec2 compass = abs(chart - vec2(-0.347, -0.168));
  float rose = min(compass.x + 0.24 * compass.y, compass.y + 0.34 * compass.x) - 0.019;
  page = mix(page, timber, fillw(min(rose, abs(length(compass) - 0.047) - 0.005), 0.08));
  page *= 0.97 + 0.03 * cos(41.0 * v.x) - 0.22 * smoothstep(0.27, 0.34, abs(chart.y));
  vec3 wood = mix(timber, c0, 0.43 * fillw(abs(rod.y - 0.011) - 0.007, 0.08));
  vec3 rgb = mix(timber, page, fillw(sheet, 0.11));
  rgb = mix(rgb, wood, fillw(dowel, 0.13));
  rgb = mix(rgb, c2, fillw(pin + 0.014, 0.08));
  return vec4(inked(rgb, d * 5.0), fillw(d, 0.12));
}`,
});
