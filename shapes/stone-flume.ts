import { defineShape } from '../core/define.ts';

// A skewed plan view. The two banks share the waterline, but each coping stone
// has a different chamfer, a fractured corner and an exposed vertical face.
export const stoneFlume = defineShape({
  name: 'stone-flume',
  about: 'Cut stone banks, a rippling water bed and a travelling crest in the same oblique projection.',
  params: { layer: 0, span: 0.73, bed: 0.15, wall: 0.11, blocks: 8, beat: 2, surge: 1, curl: 0.06, calm: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y - 0.36 * uv.x;
  float x = uv.x + 0.48 * y;
  float side = sign(y);
  float endD = abs(x) - p_span;
  float tau = 6.2831853;
  float phase = U * p_beat;
  float pulse = pow(0.5 + 0.5 * cos(tau * (phase - 0.43)), 2.0);
  float energy = p_surge * mix(0.35 + 0.65 * pulse, 0.48 + 0.19 * pulse, p_calm);
  float stream = mix(phase, 0.47, p_calm);
  float lane = y / p_bed;
  float roll = sin(9.0 * lane + 5.0 * x + PLAY * tau - stream * tau);
  float bow = x + p_curl * (lane * lane + 0.17 * roll);
  float front = fract((bow / p_span + 1.0) * 0.5 - stream + 0.5) - 0.5;
  float swell = 1.0 - smoothstep(0.01, 0.19, abs(front + 0.055));
  if (p_layer < 0.5) {
    float depth = 0.08;
    float h = clamp(-y - p_bed - p_wall, 0.0, depth);
    float bx = x + 0.48 * h;
    float by = abs(y + h) - p_bed;
    float block = (bx / p_span + 1.0) * 0.5 * p_blocks;
    float index = clamp(floor(block), 0.0, p_blocks - 1.0);
    float grit = hash21(vec2(index + PLAY * 5.0, side * 3.0));
    float edge = (abs(block - index - 0.5) - 0.48) * 2.0 * p_span / p_blocks;
    float outer = by - p_wall + 0.012 * grit;
    float across = max(-by, outer);
    float cut = 0.012 + 0.023 * grit;
    float cap = max(max(edge, across), (edge + across + cut) * 0.707);
    float footing = max(abs(bx) - p_span, max(-by - 0.01, by - p_wall + (y < 0.0 ? -0.02 : 0.016)));
    float face = max(abs(bx) - p_span, -y - p_bed - p_wall - depth);
    float d = h > 0.0001 ? face : min(footing, cap);
    float vein = vnoise(vec2(bx * 34.0, by * 50.0 + grit * 20.0));
    vec3 stone = mix(c0, c1, 0.18 + 0.26 * grit + 0.12 * vein);
    stone *= 0.57 + 0.29 * grit + 0.11 * step(0.57, vein);
    stone = mix(stone, c2, 0.42 * (1.0 - smoothstep(0.0, 0.018, abs(cap + 0.012))));
    if (h > 0.0001) stone = c0 * (0.38 + 0.28 * grit + 0.12 * vein);
    float seam = h > 0.0001 ? edge : cap;
    stone *= 1.0 - 0.68 * smoothstep(-0.008, 0.001, seam);
    stone = mix(stone, c1, 0.45 * swell * energy * (1.0 - smoothstep(0.0, 0.05, abs(by))));
    return vec4(inked(stone, d * 2.8), fillw(d, 0.13));
  }
  float margin = max(endD, abs(y) - p_bed);
  float ripple = sin(16.0 * x - tau * stream + 3.0 * roll);
  if (p_layer < 1.5) {
    float shade = smoothstep(0.52, 1.0, abs(lane));
    float caustic = smoothstep(0.62, 0.95, sin(21.0 * lane + 1.2 * ripple + 4.0 * roll));
    vec3 water = mix(c1, c0, 0.83 + 0.08 * roll + 0.08 * ripple - 0.29 * shade);
    float threads = sin(13.0 * lane + 1.4 * sin(9.0 * x - tau * stream) + 0.55 * roll);
    float reflection = smoothstep(0.86, 0.98, threads) * smoothstep(-0.45, 0.36, ripple);
    water *= 0.55 + 0.32 * energy + 0.13 * caustic;
    water = mix(water, c2, clamp(0.08 + 0.59 * swell * energy + 0.15 * caustic - 0.08 * shade, 0.0, 0.94));
    water = mix(water, c0 * 1.34, 0.73 * reflection);
    return vec4(inked(water, margin * 3.0), fillw(margin, 0.14));
  }
  float crest = abs(front) - (0.012 + 0.024 * energy) * (1.0 + 0.24 * ripple);
  float wake = max(abs(front + 0.075) - 0.011 * energy, 0.028 * (roll - 0.35));
  float foam = max(abs(front + 0.135) - 0.018, 0.036 * (0.47 - ripple));
  float d = max(margin + 0.005, min(crest, min(wake, foam)));
  vec3 froth = mix(c1, c0, smoothstep(-0.13, 0.015, front));
  return vec4(froth, fillw(d, 0.065));
}`,
});
