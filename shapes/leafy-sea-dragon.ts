import { defineShape } from '../core/define.ts';

// Each blade has its own delayed tip, folded edge and narrow foot. The two
// planes use the same tide, but the shorter leaves lean further toward us.
export const eelgrassFan = defineShape({
  name: 'eelgrass-fan',
  about: 'A rooted fan of tapering, two-sided blades in a rolling current.',
  params: { phase: 0, tide: 0.12, count: 6, breadth: 0.06, near: 0, height: 1, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float d = 2.0;
  vec3 rgb = c0;
  for (int i = 0; i < 8; ++i) {
    float f = float(i);
    if (f < p_count) {
      float side = f * 2.0 / (p_count - 1.0) - 1.0;
      float r = fract(p_seed + f * 0.618);
      float foot = -0.86 + 0.12 * side * side + 0.04 * r;
      float h = mix(1.03 + 0.37 * abs(side) + 0.18 * r, 0.34 + 0.24 * abs(side) + 0.16 * r + 0.19 * side, p_near) * p_height;
      float t = clamp((uv.y - foot) / h, 0.0, 1.0);
      float a = p_phase + side * 1.5 - t * 3.3 + r * 0.8;
      float x = side * (0.51 + 0.18 * t) + 0.078 * sin(6.0 * t + f) * t + p_tide * t * sin(a);
      float w = p_breadth * (0.8 + 0.4 * r) * (0.14 * (1.0 - t) + pow(max(0.0, sin(3.14159 * t)), 0.72));
      float across = uv.x - x;
      float edge = max(abs(across) - w, max(foot - uv.y, uv.y - foot - h));
      if (edge < d) {
        d = edge;
        float fold = across - w * 0.55 * cos(a + t * 2.0);
        rgb = mix(c0, c1, 0.20 * t + 0.6 * smoothstep(-0.005, 0.005, fold));
        rgb = mix(rgb, c2, 0.75 * smoothstep(0.57, 1.0, t) + 0.22 * fillw(abs(fold) - 0.004, 0.01));
      }
    }
  }
  return vec4(inked(rgb, d * 4.0), fillw(d, 0.11));
}`,
});

export const leafDragon = defineShape({
  name: 'leaf-dragon',
  about: 'A pipe-snouted fish with a coiled tail, a plated flank and fluttering leaf lobes.',
  params: { phase: 0, sway: 0.1, lobes: 1, snout: 0.36, spot: 0 },
  glsl: `float stem(vec2 q, vec2 a, vec2 b, float r, float endR) {
  vec2 v = b - a;
  float t = clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0);
  return length(q - a - t * v) - mix(r, endR, t);
}
float lobe(vec2 q, vec2 root, vec2 reach, float w) {
  vec2 v = reach * p_lobes;
  vec2 off = q - root;
  float t = clamp(dot(off, v) / dot(v, v), 0.0, 1.0);
  float curve = sin(t * 3.14159);
  vec2 bend = vec2(-v.y, v.x) * curve * (0.13 + p_sway * sin(p_phase * 2.0 + 9.0 * root.x));
  float blade = length(off - t * v - bend) - w * (0.17 + 1.6 * t * curve);
  return min(blade, stem(q, root - 0.055 * normalize(v), root + 0.14 * v, 0.021, 0.017));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= p_sway * sin(p_phase - 1.7 * uv.y) * (0.55 + 0.42 * uv.y);
  q.y -= p_sway * (0.35 * cos(p_phase + uv.x * 2.5) + 0.48 * min(uv.x, 0.0) * sin(p_phase * 2.0));
  vec2 nose = vec2(0.36 + p_snout, 0.30);
  float head = length((q - vec2(0.32, 0.415)) * vec2(0.76, 1.0)) - 0.123;
  head = min(head, stem(q, vec2(0.38, 0.40), nose, 0.068, 0.031));
  head = min(head, length((q - nose) * vec2(1.4, 0.9)) - 0.047);
  float spine = stem(q, vec2(0.26, 0.425), vec2(0.09, 0.34), 0.102, 0.088);
  spine = min(spine, stem(q, vec2(0.09, 0.34), vec2(0.04, 0.21), 0.088, 0.077));
  spine = min(spine, stem(q, vec2(0.04, 0.21), vec2(0.12, 0.06), 0.077, 0.112));
  vec2 flank = vec2(0.86 * q.x + 0.51 * q.y, 0.86 * q.y - 0.51 * q.x);
  float belly = length((flank + vec2(0.067, 0.012)) * vec2(0.52, 1.0)) - 0.166;
  spine = min(spine, belly);
  spine = min(spine, stem(q, vec2(-0.22, -0.145), vec2(-0.475, -0.20), 0.102, 0.060));
  // The radius winds down from the back to the tip over one and a quarter turns.
  vec2 last = vec2(-0.475, -0.20);
  for (int i = 1; i <= 8; ++i) {
    float t = float(i) / 8.0;
    float a = 1.571 + 7.45 * t;
    vec2 next = vec2(-0.475, -0.42) + (0.22 - 0.177 * t) * vec2(cos(a), sin(a));
    float mid = t - 0.0625;
    float b = 1.571 + 7.45 * mid;
    vec2 bend = vec2(-0.475, -0.42) + (0.22 - 0.177 * mid) * vec2(cos(b), sin(b));
    float radius = 0.060 - 0.048 * t;
    spine = min(spine, stem(q, last, bend, radius + 0.006, radius + 0.003));
    spine = min(spine, stem(q, bend, next, radius + 0.003, radius));
    last = next;
  }
  float fins = lobe(q, vec2(0.27, 0.49), vec2(-0.18, 0.24), 0.064);
  fins = min(fins, lobe(q, vec2(0.17, 0.45), vec2(-0.265, 0.125), 0.051));
  fins = min(fins, lobe(q, vec2(-0.04, 0.09), vec2(-0.25, 0.30), 0.086));
  fins = min(fins, lobe(q, vec2(-0.18, -0.02), vec2(-0.29, 0.21), 0.077));
  fins = min(fins, lobe(q, vec2(-0.37, -0.18), vec2(-0.29, 0.22), 0.062));
  fins = min(fins, lobe(q, vec2(0.09, -0.05), vec2(0.155, -0.26), 0.076));
  fins = min(fins, lobe(q, vec2(-0.10, -0.16), vec2(0.04, -0.26), 0.060));
  fins = min(fins, lobe(q, vec2(-0.27, -0.19), vec2(-0.02, -0.16), 0.046));
  float body = min(head, spine);
  float d = min(body, fins);
  float band = sin(38.0 * flank.x + 3.5 * sin(10.0 * flank.y) + p_spot);
  vec3 hide = mix(c0, c1, 0.46 * smoothstep(-0.2, 0.2, band) + 0.38 * smoothstep(0.02, 0.13, -flank.y));
  hide = mix(hide, c2, 0.82 * fillw(abs(flank.y + 0.015) - 0.011, 0.03) * (1.0 - smoothstep(0.16, 0.25, abs(flank.x))));
  hide = mix(hide, c0, fillw(head, 0.12));
  vec3 leaf = mix(c1, c2, 0.26 + 0.74 * smoothstep(-0.055, -0.008, fins));
  vec3 rgb = mix(leaf, hide, fillw(body, 0.11));
  vec2 eye = q - vec2(0.355, 0.444);
  rgb = mix(rgb, c2, fillw(length(eye) - 0.062, 0.04));
  rgb = mix(rgb, c1 * 0.18, fillw(length(eye) - 0.041, 0.03));
  rgb = mix(rgb, c2, fillw(length(eye - vec2(0.012, 0.012)) - 0.014, 0.015));
  return vec4(inked(rgb, d * 3.6), fillw(d, 0.095));
}`,
});
