import { defineShape } from '../core/index.ts';

// A section through a curling sheet of vapour. The flanks travel at different
// speeds so the folds peel away from the column as they reach the top.
export const twinSteam = defineShape({
  name: 'twin-steam',
  about: 'A tapering steam column, its lit folds and the wisps rolling off its edges.',
  params: {
    side: 1, layer: 0, gap: 0.45, lean: 1, width: 0.16, curl: 0.08,
    twist: 0, billows: 4, phase: 0, drift: 1, open: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
    float h = (uv.y + 0.85) / 1.73;
    float s = clamp(h, 0.0, 1.0);
    float t = p_phase;
    float seed = PLAY * 6.283185 + p_side * 1.69;
    float roll = s * p_billows * 6.283185 - t * 2.0 + seed;
    float eddy = sin(roll + 0.54 * sin(roll * 0.5 + seed)) + 0.38 * sin(roll * 1.5 - t + seed);
    float bend = smoothstep(-0.1, 0.94, s);
    float pair = p_gap * (1.0 - bend * p_lean);
    float turn = 10.7 * s + s * (0.58 * sin(t - s * 6.0) + 0.39 * sin(s * 13.0 + PLAY * 6.28));
    float braid = (1.0 - 0.52 * s) * p_gap * cos(turn);
    float axis = p_side * mix(pair, braid, p_twist);
    axis += p_curl * s * (sin(s * 11.0 - t + seed) + 0.34 * eddy) * p_drift;
    float x = uv.x - axis;
    float depth = 1.0 + 0.21 * p_twist * p_side * sin(turn);
    float w = p_width * (0.34 + 1.18 * s) * depth;
    float cap = 0.81 + 0.045 * sin(t + seed);
    float taper = smoothstep(0.0, 0.05, s) * sqrt(max(0.0, 1.0 - pow(max(0.0, (s - cap + 0.16) / 0.16), 2.0)));
    float f = sin(roll * 0.5 + x * 12.0) + 0.36 * sin(roll + x * 21.0 + seed);
    float ridge = (0.92 + 0.23 * eddy + 0.14 * f);
    float offset = 0.0;
    float weight = 1.0;
    if (p_layer > 1.5) {
      offset = p_side * (1.01 + 0.37 * sin(roll * 0.5) + 0.32 * s);
      weight = 0.35 * smoothstep(-0.65, 0.76, f) * smoothstep(0.06, 0.38, s);
    } else if (p_layer > 0.5) {
      offset = -p_side * (0.23 + 0.28 * sin(roll * 0.5 + 0.6));
      weight = 0.49 + 0.21 * sin(roll + 0.8);
    }
    float radius = w * taper * ridge * weight * p_open;
    float d = max(abs(x - offset * w) - radius, max(-h, h - 1.0));
    float coverage = fillw(d, 0.22) * smoothstep(0.0, 0.012, radius);
    // Rounded lobes ride up the outer flank, swelling and then thinning away.
    if (p_layer > 1.5) {
      for (int i = 0; i < 5; i++) {
        float a = fract((float(i) + t / 3.141593 + seed * 0.3) / 5.0);
        float y = 0.27 + a * 0.72;
        float lobe = p_width * (0.4 + 0.43 * a) * sin(a * 3.141593) * p_open;
        float dx = x - p_side * p_width * (0.41 + 0.63 * a + 0.25 * sin(a * 15.0 + seed));
        float cloud = length(vec2(dx, (h - y) * 1.73)) - lobe;
        coverage = max(coverage, fillw(cloud, 0.22) * smoothstep(0.0, 0.015, lobe));
        d = min(d, cloud);
      }
    }
    float shade = clamp(0.48 + 0.32 * f - 0.23 * x / w, 0.0, 1.0);
    vec3 pigment = mix(c0, c1, shade);
    pigment = mix(pigment, c2, 0.55 * smoothstep(0.42, 1.0, s + 0.16 * eddy));
    if (p_layer < 0.5) pigment = inked(pigment, d * 2.4);
    if (EDGE > 0.2) coverage *= (1.0 - smoothstep(0.47, 1.0, s)) * (0.72 + 0.16 * f);
    return vec4(pigment, coverage);
  }`,
});
