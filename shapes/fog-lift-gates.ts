import { defineShape } from '../core/define.ts';

// All three planes use the same sill, horizon and moving lower edge of the cloud.
const front = `
float border(vec2 q) {
  float x = q.x * 4.0 + p_phase + p_drift;
  return p_level + p_curl * (0.58 * sin(x * 1.7) + 0.28 * sin(x * 3.1 + 1.3) + 0.14 * sin(x * 6.3));
}
`;

export const liftingBank = defineShape({
  name: 'lifting-gate-bank',
  about: 'A wind-combed shelf of fog curling back on its lower edge.',
  params: { phase: 0, drift: 0, level: -0.85, curl: 0.12, veil: 1, depth: 1 },
  glsl: `${front}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float edge = border(q);
  float low = q.y - edge;
  vec2 flow = vec2(q.x * 3.4 + p_phase + p_drift * 0.6, q.y * 5.0 - p_level * 1.8);
  float swell = fbm(flow);
  float wisp = vnoise(flow * vec2(1.6, 3.2) + 2.8 * swell);
  float density = 0.65 * swell + 0.35 * wisp;
  float dome = length(vec2(q.x * 0.94, (q.y - 0.18 * p_level) * 1.17)) - 0.795;
  float left = length((q - vec2(-0.51, 0.22 * p_level - 0.03)) * vec2(1.12, 0.82)) - 0.40;
  float right = length((q - vec2(0.43, 0.24 * p_level + 0.05)) * vec2(0.92, 0.76)) - 0.43;
  float shelves = min(dome, min(left, right));
  float d = max(-low - 0.085, shelves) + (0.52 - density) * 0.35;
  float lace = 1.0 - smoothstep(0.0, 0.23, abs(low - 0.09));
  float light = clamp(0.22 + 0.74 * density + 0.27 * lace - 0.2 * q.y, 0.0, 1.0);
  vec3 mist = mix(c1, c0, light);
  mist = mix(mist, c2, smoothstep(0.46, 0.83, density + 0.16 * lace) * 0.78);
  float fog = (1.0 - smoothstep(-0.28, 0.09, d)) * (0.34 + 0.64 * density) * p_depth;
  if (EDGE < 0.2) {
    float bands = floor(light * 4.0) / 4.0;
    mist = mix(mix(c1, c0, bands), c2, step(0.62, density + 0.12 * lace) * 0.55);
    fog = fillw(d + 0.24 * (1.0 - p_depth), 0.18);
  }
  return vec4(mist, fog * p_veil);
}`,
});

export const gateLeaves = defineShape({
  name: 'fog-lift-ironwork',
  about: 'Mirrored spearhead leaves and carved gateposts emerging below the mist line.',
  params: { phase: 0, drift: 0, level: -0.85, curl: 0.12, bars: 5, arch: 0.25, piers: 0, weight: 1, leave: -1 },
  glsl: `${front}
float slab(vec2 q, vec2 halfSize) {
  vec2 b = abs(q) - halfSize;
  return max(b.x, b.y);
}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float line = max(0.014 * p_weight, 0.53 * PIXEL);
  float d;
  vec3 metal;
  if (p_piers > 0.5) {
    float ax = x - 0.695;
    float col = slab(vec2(ax, y + 0.074), vec2(0.084, 0.506));
    float foot = slab(vec2(ax, y + 0.566), vec2(0.124, 0.067));
    float cap = slab(vec2(ax, y - 0.423), vec2(0.127, 0.037));
    float ledge = slab(vec2(ax, y - 0.36), vec2(0.103, 0.022));
    float lamp = abs(ax) + abs(y - 0.545) * 0.68 - 0.075;
    d = min(min(col, foot), min(min(cap, ledge), lamp));
    float inner = step(-0.04, ax) * (1.0 - step(0.045, ax));
    float stones = smoothstep(0.45, 0.5, abs(fract((y + 0.48) * 6.0) - 0.5));
    metal = mix(c0, c1, 0.18 + 0.52 * inner - 0.14 * stones);
    if (min(cap, foot) < 0.0) metal = mix(c0, c1, step(0.0, y - 0.423) * 0.45);
    if (min(ledge, lamp) < 0.0 || abs(ax + 0.06) < 0.012) metal = mix(c2, c1, step(0.0, ax) * 0.45);
  } else {
    float spacing = 0.59 / p_bars;
    float bx = clamp(floor((x - 0.031) / spacing + 0.5), 0.0, p_bars) * spacing + 0.031;
    float crown = 0.197 + p_arch * (0.5 + 0.5 * cos(5.06 * x));
    float tip = 0.197 + p_arch * (0.5 + 0.5 * cos(5.06 * bx)) + 0.081;
    float rod = max(abs(x - bx) - line, max(-0.56 - y, y - tip));
    float spear = abs(x - bx) + abs(y - tip) * 0.47 - min(0.034 * p_weight, 0.38 * spacing);
    float rail = min(abs(y - crown) - 1.48 * line, abs(y - crown + 0.108) - line);
    rail = min(rail, min(abs(y + 0.506) - 1.7 * line, abs(y + 0.383) - line));
    rail = max(rail, max(x - 0.642, 0.018 - x));
    float seal = abs(length(vec2(x, y + 0.086)) - 0.137) - 1.3 * line;
    float jewel = x + 0.73 * abs(y + 0.086) - 0.064;
    d = min(min(rod, spear), min(rail, min(seal, jewel)));
    metal = mix(c0, c1, 0.24 + 0.6 * smoothstep(-line, line, bx - x));
    if (rail < rod) metal = mix(c0, c1, 0.73);
    if (min(spear, min(jewel, seal)) < min(rod, rail)) metal = c2;
  }
  float clear = border(uv) - y;
  float wake = y - p_leave + 0.077 * sin(13.0 * x + p_phase);
  float a = fillw(d, 0.09);
  if (EDGE < 0.2) a *= step(0.0, min(clear, wake));
  else a *= smoothstep(-0.1, 0.15, clear) * smoothstep(-0.04, 0.16, wake);
  return vec4(inked(metal, d * 4.0), a);
}`,
});
