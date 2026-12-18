import { defineShape } from '../core/index.ts';

// Coordinates follow the strand. The same cross-section locates the yarn, the
// roots of the nap and the longer crimped guard hairs, even as the cord flexes.
export const woolPile = defineShape({
  name: 'wool-pile',
  about: 'Two spun plies with a brushed nap and longer, kinked wool fibers.',
  params: { layer: 0, radius: 0.135, bend: 0.22, turns: 9, count: 48, length: 0.12, sway: 0.06, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float t = p_phase + 6.2831853 * PLAY;
    float wave = 4.85 * x + p_sway * sin(t);
    float y = uv.y - 0.38 * x - p_bend * sin(wave) - p_sway * sin(t - 3.6 * x);
    float slope = 0.38 + 4.85 * p_bend * cos(wave) - 3.6 * p_sway * cos(t - 3.6 * x);
    float norm = inversesqrt(1.0 + slope * slope);
    float h = y * norm / p_radius;
    // A partial tangent projection keeps the outer hairs from folding back
    // where their reach exceeds the local radius of curvature.
    float along = x + 0.48 * y * slope * norm * norm;
    float end = abs(along) - 0.68;
    float whorl = p_turns * along + 0.32 * h + 0.07 * h * h + PLAY;
    float ply = cos(6.2831853 * whorl);
    float nap = vnoise(vec2(63.0 * along, h * 4.0 + PLAY * 12.0));
    float rim = 0.92 + 0.066 * ply + 0.085 * (nap - 0.5);
    float d = length(vec2(max(end, 0.0), y * norm)) - p_radius * rim;
    if (p_layer < 0.5) {
      float strands = sin(whorl * 37.699 + 2.8 * nap);
      float face = 0.5 + 0.5 * ply;
      float lint = 0.21 * (nap - 0.5) + 0.065 * strands;
      float key = 0.72 * face + 0.33 * (1.0 - abs(h - 0.28)) + lint;
      vec3 yarn = mix(c1, c0, smoothstep(0.05, 0.64, key));
      yarn = mix(yarn, c2, 0.78 * smoothstep(0.65, 1.02, key));
      return vec4(inked(yarn, d), fillw(d, 0.075));
    }
    float side = sign(y);
    float longHair = step(1.5, p_layer);
    float freq = max(5.0, p_count * mix(1.25, 0.52, longHair));
    float root = mix(0.67, 0.81, longHair);
    float v = (abs(y) * norm - root * p_radius) / p_length;
    float comb = along * freq - v * (0.75 + 0.43 * sin(t - 4.8 * x)) * side;
    float cell = floor(comb);
    float cover = 0.0;
    vec3 fiber = c0;
    for (int j = -1; j <= 1; j++) {
      float id = cell + float(j);
      vec2 key = vec2(id, 21.0 * PLAY + 5.0 * side + p_layer);
      float a = hash21(key);
      float b = hash21(key + 3.7);
      float len = mix(0.47, 0.98, a) * mix(1.0, 1.48, longHair);
      float s = clamp(v / len, 0.0, 1.0);
      float curl = (0.48 + 0.37 * longHair) * sin(5.7 * s + 6.283 * b + 0.42 * sin(t + id)) * s;
      float dx = (comb - id - b - curl) / freq;
      float dy = (v - s * len) * p_length;
      float w = mix(0.012, 0.010, longHair) * (1.0 - 0.62 * s);
      float line = fillw(length(vec2(dx, dy)) - max(0.32 * PIXEL, w), 0.018);
      float endReach = 0.68 + p_radius * mix(0.72, 0.43, longHair);
      line *= 1.0 - smoothstep(0.655, endReach, abs((id + b) / freq));
      if (line > cover) {
        cover = line;
        fiber = mix(mix(c1, c0, b), c2, a * s);
      }
    }
    return vec4(fiber, cover);
  }`,
});
