import { defineShape } from '../core/define.ts';

export const iceHalo = defineShape({
  name: 'ice-halo',
  about: 'A diffuse lunar aureole with a narrow inner edge and uneven illumination through ice clouds.',
  params: { breadth: 0.05, phase: 0, fog: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.67;
  vec2 flow = vec2(cos(p_phase), sin(p_phase));
  float veil = fbm(uv * vec2(3.5, 6.0) + flow * 0.58 + PLAY * 13.0);
  float light = smoothstep(0.22, 0.73, veil);
  float w = p_breadth * (0.76 + 0.48 * light);
  float rim = stroke(d, w);
  float fringe = halo(abs(d), w * 2.7 + 0.045);
  float inner = halo(r, 0.47);
  float a = max(rim * (1.0 - p_fog * (1.0 - light)), max(fringe * (0.28 + 0.43 * light), inner * 0.68));
  vec3 col = mix(c1, c0, 0.26 + 0.68 * fringe);
  col = mix(col, c2, 0.68 * rim + 0.3 * inner);
  if (EDGE < 0.2) {
    float edge = abs(d) - max(PIXEL * 0.7, p_breadth * (0.87 + 0.48 * light));
    a = fillw(edge, w);
    col = mix(c0, c2, rim);
    col = mix(c1, col, 0.38 + 0.62 * light);
  }
  return vec4(col, a * (1.0 - smoothstep(0.89, 0.99, r)));
}`,
});

export const lunarHighlands = defineShape({
  name: 'lunar-highlands',
  about: 'Pale lunar highlands, dark seas and a lit limb around a shadowed disc.',
  params: { shadow: 0, relief: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.86;
  float r = length(q);
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec2 land = q * (1.35 - 0.44 * z) + PLAY * 8.0;
  float n = fbm(land * 3.3) + 0.16 * vnoise(land * 15.0);
  float seas = smoothstep(0.56, 0.68, n) * p_relief;
  float limb = smoothstep(0.85, 0.99, r);
  float shade = clamp(0.17 + 0.28 * (q.y - q.x) + z * 0.61, 0.0, 1.0);
  vec3 rock = mix(c1, c0, 0.45 + shade * 0.55);
  rock = mix(rock, c2, 0.56 + 0.39 * shade - 0.64 * seas);
  rock *= 1.0 - p_shadow * (0.98 - 0.24 * limb);
  float d = length(uv) - 0.86;
  return vec4(inked(rock, d), fillw(d, 0.24));
}`,
});

export const cirrusVeil = defineShape({
  name: 'cirrus-veil',
  about: 'Two banks of long wind-combed ice clouds crossing the halo at different heights.',
  params: { phase: 0, fog: 0.5, height: 0.2, tilt: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y - uv.x * p_tilt);
  vec2 flow = vec2(cos(p_phase), sin(p_phase));
  vec2 sky = q * vec2(2.7, 9.5) + PLAY * 9.0;
  float folds = fbm(sky + flow * vec2(0.7, 0.38));
  float grain = vnoise(sky * 3.7 - flow * 0.6);
  float y = q.y + (folds - 0.5) * 0.24;
  float low = length(vec2((q.x + 0.18) * 0.29, (y + 0.29) * 1.15));
  float high = length(vec2((q.x - 0.32) * 0.34, (y - 0.37) * 1.55));
  float d = min(low, high) - p_height * (0.33 + folds + 0.28 * grain) * (1.0 - smoothstep(0.67, 0.99, length(uv)));
  float edge = max(d, length(uv) - 0.94);
  float lit = clamp(folds * 1.35 + 0.22 * grain - 0.36 * length(uv), 0.0, 1.0);
  vec3 col = mix(c1, c2, 0.16 + 0.58 * lit);
  col = mix(col, c0, 0.48 * smoothstep(0.54, 0.97, lit));
  float a = p_fog * (0.2 + 0.67 * lit) * (1.0 - smoothstep(-0.14, 0.09, edge));
  if (EDGE < 0.2) {
    a = fillw(edge + 0.07 * (1.0 - p_fog) + 0.01, 0.08);
    col = mix(c1, c2, 0.25 + 0.6 * smoothstep(0.48, 0.52, lit));
    col = mix(col, c0, smoothstep(0.74, 0.8, lit));
  }
  return vec4(col, a * (1.0 - smoothstep(0.94, 1.0, length(uv))));
}`,
});
