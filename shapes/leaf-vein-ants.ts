import { defineShape } from '../core/define.ts';

// The axial coordinate and the signed fraction of a half-blade also locate walkers on the leaf.
const bladeSpace = `
  float t = (uv.x + 0.78) / 1.72;
  float a = clamp(t, 0.0, 1.0);
  float arch = max(0.0, sin(3.141593 * a));
  float h = p_breadth * pow(arch, 0.82) * (1.1 - 0.31 * a);
  float y = uv.y - p_bow * arch;
  float v = abs(y) / max(h, 0.001);
  float side = step(y, 0.0);
  float s = v / 0.96;
  float run = 0.23 * s * (1.22 - 0.22 * s);
  float origin = (t - run) / max(0.4, 1.0 - 0.63 * run);
  float rib = (origin - 0.085 - side * 0.034) / 0.17;
`;

export const antLeaf = defineShape({
  name: 'ant-leaf-blade',
  about: 'A folded, toothed leaf with scallops between the raised ribs.',
  params: { breadth: 0.52, bow: 0.08 },
  glsl: `vec4 shape(vec2 uv) {${bladeSpace}
  float tooth = fract(3.0 * rib);
  float edge = h * (0.975 + 0.04 * abs(tooth * 2.0 - 1.0));
  float d = max(abs(y) - edge, max(-t, t - 1.0));
  float fold = cos(6.283185 * rib);
  float grain = vnoise(uv * vec2(24.0, 36.0) + PLAY);
  float lift = 0.35 + 0.27 * side + 0.042 * fold + 0.14 * grain - 0.16 * v;
  vec3 paint = mix(c1, c0, clamp(lift, 0.0, 1.0));
  paint *= 0.76 + 0.2 * side + 0.037 * fold;
  float rim = smoothstep(0.69, 0.99, v);
  float ridge = smoothstep(-0.2, 1.0, fold) * (0.13 + 0.14 * side);
  paint = mix(paint, c2, 0.55 * rim + ridge);
  return vec4(inked(paint, d * 2.6), fillw(d, 0.07));
}`,
});

export const antVeins = defineShape({
  name: 'ant-leaf-ribs',
  about: 'A tapering petiole, central rib and two offset sets of curving branches.',
  params: { breadth: 0.52, bow: 0.08, gauge: 0.022 },
  glsl: `vec4 shape(vec2 uv) {${bladeSpace}
  float stalk = abs(y - min(t, 0.0) * p_bow * 3.14);
  float mid = max(stalk - p_gauge * (1.35 - a), max(-0.96 - uv.x, uv.x - 0.94));
  float n = clamp(floor(rib + 0.5), 0.0, 4.0);
  float dist = abs(rib - n) * 0.20;
  float branch = max(dist - p_gauge * (0.67 - 0.43 * s), abs(y) - 0.96 * h);
  float d = min(mid, branch);
  vec3 sap = mix(c0, c1, 0.25 + 0.48 * a);
  sap = mix(sap, c2, 0.64 * fillw(mid + p_gauge * 0.55, 0.012));
  return vec4(sap, fillw(d, 0.024));
}`,
});

export const veinWalker = defineShape({
  name: 'ant-vein-walker',
  about: 'A narrow-waisted worker with a polished abdomen, alternating tripods and bent feelers.',
  params: { stride: 0, reach: 1 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(q - a - ab * clamp(dot(q - a, ab) / dot(ab, ab), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float signY = uv.y < 0.0 ? -1.0 : 1.0;
  vec2 q = vec2(uv.x, abs(uv.y));
  float gait = p_stride * signY;
  float foot = 1.0;
  for (int j = 0; j < 3; ++j) {
    float i = float(j) - 1.0;
    float swing = (2.0 * abs(i) - 1.0) * gait;
    vec2 hip = vec2(0.07 + i * 0.12, 0.06);
    vec2 knee = vec2(0.045 + i * 0.29 + swing * 0.09, 0.34 * p_reach);
    vec2 toe = vec2(i * 0.48 + swing * 0.16 - 0.06, (0.59 - abs(i) * 0.08) * p_reach);
    foot = min(foot, min(limb(q, hip, knee), limb(q, knee, toe)));
  }
  vec2 elbow = vec2(0.65, 0.28 + 0.05 * gait);
  float feeler = min(limb(q, vec2(0.47, 0.09), elbow), limb(q, elbow, vec2(0.88, 0.19 + 0.10 * gait)));
  float legs = min(foot - max(0.054, 0.45 * PIXEL), feeler - max(0.035, 0.32 * PIXEL));
  float belly = length((uv + vec2(0.46, 0.0)) * vec2(0.77, 1.0)) - 0.264;
  float chest = length((uv - vec2(0.065, 0.0)) * vec2(0.83, 1.0)) - 0.148;
  float head = length(uv - vec2(0.44, 0.0)) - 0.19;
  float shell = min(min(belly, chest), min(head, length(uv * vec2(0.15, 1.0)) - 0.073));
  float d = min(shell, legs);
  vec3 body = mix(c0, c1, smoothstep(-0.23, -0.08, uv.x)) * (0.19 + 0.21 * smoothstep(-0.09, 0.21, uv.y));
  float glint = length((uv + vec2(0.51, -0.12)) * vec2(0.5, 1.0)) - 0.054;
  body = mix(body, c2, 0.78 * fillw(min(glint, length(q - vec2(0.49, 0.11)) - 0.038), 0.05));
  return vec4(inked(body, d), fillw(d, 0.09));
}`,
});
