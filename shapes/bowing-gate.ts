import { defineShape } from '../core/index.ts';

// All three passes use the same joinery. Undo the light's shear before looking up
// a board, so the notches between its neighbours travel with its shadow.
export const bowingGate = defineShape({
  name: 'bowing-gate',
  about: 'A pair of sagging timber leaves, the ironwork on them and their raking cast silhouette.',
  params: { layer: 0, tint: 0, boards: 8, span: 0.62, bow: 0.1, reach: 1, rake: 0.23, brace: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    bool isShadow = p_layer < 0.5;
    float h = isShadow ? -uv.y / p_reach : uv.y;
    float x = uv.x + 0.073 - (isShadow ? h * p_rake : 0.0);
    float a = abs(x);
    // Most of each quad is empty: the gate and its projection lie on opposite
    // sides of the baseline, and the ironwork never extends onto the posts.
    if (h < -0.025 || h > 0.93 || a > p_span + 0.18) return vec4(0.0);
    if (p_layer > 1.5 && (h > 0.69 || a > p_span + 0.05)) return vec4(0.0);
    float q = a / p_span;
    float sag = p_bow * max(0.0, 1.0 - q*q);
    // The upper edge yields more than the sill, which must stay above the ground.
    float y = (h + 0.21 * sag) / (1.0 - 1.14 * sag);
    float pitch = 2.0 * p_span / p_boards;
    float index = floor(x / pitch);
    float local = x - (index + 0.5) * pitch;
    float seed = fract((index + 7.0) * 0.618 + PLAY);
    float offset = min(1.0, abs((index + 0.5) * pitch / p_span));
    float top = 0.81 - 0.11 * offset * offset + 0.035 * seed;
    float end = top - max(0.0, abs(local) - pitch * 0.18) * 0.87;
    float plank = max(max(abs(local) - pitch * 0.423, a - p_span), max(0.14 - y, y - end));
    float postX = a - p_span - 0.073;
    float post = max(abs(postX) - 0.064, max(-h, h - 0.823));
    float cap = max(abs(postX) - 0.084, max(0.77 - h, h - 0.901 + abs(postX) * 0.84));
    float timber = min(plank, min(post, cap));
    float railY = min(abs(y - 0.236), abs(y - 0.603));
    float rail = max(railY - p_brace, max(0.013 - a, a - p_span - 0.024));
    float diagonal = max(abs(y - 0.603 + 0.367*q) * 0.8 - p_brace * 0.86, max(0.04 - a, a - p_span));
    float crossbar = min(rail, diagonal);
    float lockY = y - 0.425;
    float latch = max(a - 0.13, abs(lockY) - 0.03);
    float plate = max(abs(a - 0.084) - 0.027, abs(lockY) - 0.061);
    float metal = min(crossbar, min(latch, plate));
    if (isShadow) {
      float d = min(timber, metal);
      vec3 shade = mix(c0, c1, 0.12 + 0.23 * h);
      shade = mix(shade, c2, 0.17 * smoothstep(0.58, 0.9, h));
      return vec4(inked(shade * (1.0 - 0.62 * p_tint), d * 2.4), fillw(d, 0.19));
    }
    if (p_layer < 1.5) {
      float along = (a > p_span ? postX : local) / pitch;
      float knot = length(vec2(along + 0.14 - seed * 0.29, (y - 0.33 - 0.22*seed) * 2.9));
      float fibre = along * 24.0 + 1.7 * sin(y * 13.0 + seed * 17.0) + 2.6 * exp(-21.0*knot*knot);
      float vein = smoothstep(0.68, 1.0, sin(fibre)) + 0.8 * (1.0 - smoothstep(0.085, 0.14, knot));
      vec3 wood = mix(c0, c1, clamp(0.13 + 0.47*seed + 0.26*vein + 0.14*along, 0.0, 1.0));
      wood = mix(wood, c2, 0.48 * (1.0 - smoothstep(0.0, 0.018, end - y)) * step(a, p_span));
      if (a > p_span) wood = mix(c1, c0, 0.25 + 0.45 * step(postX, -0.023));
      if (cap < 0.0) wood = mix(c0, c2, 0.28 + 0.32 * step(postX, 0.0));
      return vec4(inked(wood, timber * 3.6), fillw(timber, 0.13));
    }
    float bolt = length(vec2(a - p_span + 0.048, railY)) - 0.017;
    vec3 paint = mix(c0, c1, 0.28 * step(rail, diagonal));
    if (min(latch, plate) < 0.0) paint = c1;
    paint = mix(paint, c2, max(fillw(bolt, 0.06), fillw(latch + 0.014, 0.05)));
    return vec4(inked(paint, metal * 3.8), fillw(metal, 0.12));
  }`,
});
