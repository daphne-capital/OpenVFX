import { defineShape } from '../core/index.ts';

// Local x is measured along one board; y is measured in shelf spacings above its top.
export const shelfLight = defineShape({
  name: 'breathing-shelf-light',
  about: 'Shallow display boards, clustered book spines and the pools of light on each tier.',
  params: { layer: 0, rows: 3, span: 1.8, gap: 1.06, reach: 0.74, spread: 0.78, lag: 0.08, depth: 0.78, lip: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv;
    float x = q.x / p_span;
    float level = q.y / p_gap + 0.5 * (p_rows - 1.0) + 0.32;
    float row = floor(level + 0.20);
    float y = level - row;
    if (row < 0.0 || row >= p_rows) return vec4(0.0);
    float t = U - row * p_lag + 0.05 * PLAY;
    float wave = 0.5 - 0.5 * cos(6.2831853 * t);
    float breath = 1.0 - p_depth * (1.0 - wave * wave * (3.0 - 2.0 * wave));
    float side = mod(row, 2.0) < 0.5 ? 1.0 : -1.0;
    float centre = side * (0.08 + 0.1 * PLAY);
    float dx = abs(x - centre);
    float px = PIXEL / p_gap;
    if (p_layer < 0.5) {
      float face = max(abs(x) - 0.98, abs(y + 0.5 * p_lip) - 0.5 * p_lip);
      float top = max(abs(x) - 0.98 + 0.95 * y, abs(y - 0.038) - 0.038);
      float d = min(face, top);
      vec3 board = mix(c0, c1, 0.15 + 0.4 * (1.0 - abs(x)));
      if (y > 0.0) board = mix(c1, c2, 0.26 * breath);
      return vec4(board, fillw(d, 0.09));
    }
    if (p_layer < 1.5) {
      float s = side * x;
      float offset = s < 0.0 ? s + 0.86 : 0.86 - s;
      float pitch = s < 0.0 ? 0.093 : 0.115;
      float n = s < 0.0 ? 5.0 : 2.0;
      // The last volume leans against the upright ones, its foot set further out.
      float slot = offset / pitch;
      if (slot >= n - 1.0) slot -= max(0.0, 0.52 - y) * 1.65;
      if (offset >= (n - 1.0) * pitch && slot < n - 1.0) return vec4(0.0);
      float i = floor(slot);
      if (i < 0.0 || i >= n) return vec4(0.0);
      float h = hash21(vec2(i + 6.0 * row, PLAY + side + sign(s)));
      float height = 0.33 + 0.33 * h;
      float a = abs(fract(slot) - 0.5);
      float b = y - 0.047;
      float d = max((a - 0.45) * 0.15, abs(b - 0.5 * height) - 0.5 * height);
      vec3 cloth = mix(c0, c1, 0.12 + 0.65 * h);
      if (a > 0.31) cloth = mix(cloth, c0, 0.65);
      if (abs(b - height + 0.09) < 0.024 || abs(b - 0.07) < 0.014) cloth = mix(cloth, c2, 0.73);
      return vec4(cloth, fillw(d, 0.055));
    }
    if (p_layer < 2.5) {
      float radius = p_spread * (0.65 + 0.35 * breath);
      float v = max(y - 0.025, 0.0) / (p_reach * (0.52 + 0.48 * breath));
      float dist = length(vec2(dx / radius, v));
      float base = fillw(0.018 - y, 0.06);
      if (EDGE <= 0.2) {
        float rim = abs(x - centre) / radius;
        float d = max(rim - 0.84, v - 0.28 * (1.0 - rim * rim * rim * rim));
        return vec4(mix(c0, c1, smoothstep(0.06, 0.24, v)), base * fillw(d, 0.1));
      }
      float pool = (1.0 - smoothstep(0.0, 1.0, dist)) * base;
      return vec4(mix(c0, c1, smoothstep(0.05, 0.82, dist)), pool * (0.14 + 0.46 * breath));
    }
    float lengthLit = p_spread * (0.43 + 0.55 * breath);
    float band = max(0.5 * px, 0.024 + 0.032 * breath);
    float d = max(dx - lengthLit, abs(y - 0.03) - band);
    vec3 glint = mix(c0, c1, smoothstep(0.0, lengthLit, dx));
    float light = fillw(d, 0.035);
    if (EDGE > 0.2) {
      float taper = 1.0 - smoothstep(0.58, 1.08, dx / lengthLit);
      light = max(light, halo(max(d, 0.0), 0.11) * 0.5) * (0.42 + 0.51 * breath) * taper;
    }
    return vec4(glint, light);
  }`,
});
