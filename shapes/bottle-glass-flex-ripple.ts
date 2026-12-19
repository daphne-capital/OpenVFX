import { defineShape } from '../core/define.ts';

/** All three passes sample the same displaced cross-section, including the reflections. */
export const flexBottle = defineShape({
  name: 'flex-bottle',
  about: 'Hollow blown glass with a rolled lip, a heavy foot and a travelling fold in its wall.',
  params: { pass: 0, breadth: 0.42, neck: 0.145, front: 0, strength: 1, depth: 0.12, span: 0.65, bias: 0.16, bevel: 0.045, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float shoulder = smoothstep(0.16, 0.56, y);
  float body = mix(p_breadth, p_neck, shoulder);
  float wave = (y - p_front) / p_span;
  float envelope = exp(-4.8 * wave * wave) * p_strength;
  float fold = cos(6.283185 * wave) * envelope;
  float freeWall = smoothstep(-0.84, -0.60, y) * (1.0 - smoothstep(0.23, 0.56, y));
  float displacement = p_depth * fold * freeWall;
  float x = uv.x - displacement * p_bias;
  float ax = abs(x);
  float r = body + displacement;
  vec2 collar = abs(vec2(x, y - 0.795)) - vec2(p_neck + 0.014, 0.032);
  float lip = length(max(collar, 0.0)) + min(0.0, max(collar.x, collar.y)) - 0.043;
  vec2 corner = vec2(ax - r + 0.105, -y - 0.765);
  float heel = length(max(corner, 0.0)) + min(0.0, max(corner.x, corner.y)) - 0.105;
  float glass = min(max(heel, y - 0.80), lip);
  float edge = ax - r;
  float a = x / r;
  float foot = y + 0.785 + 0.037 * a * a;
  float mouth = length(vec2(x, (y - 0.834) * 4.5)) - p_neck - 0.018;
  if (p_pass < 0.5) {
    float rim = fillw(glass + p_bevel, 0.25);
    float base = fillw(foot, 0.18);
    float shell = 1.0 - rim;
    float side = smoothstep(0.40, 0.92, abs(a));
    float shade = clamp(0.20 + 0.44 * side - 0.19 * a + 0.22 * fold, 0.0, 1.0);
    vec3 color = mix(c1, c0, shade);
    float facet = fillw(abs(a - 0.51 + 0.08 * fold - p_bias * 0.12) * r - 0.042 * p_shine, 0.14) * (1.0 - smoothstep(0.3, 0.5, y));
    color = mix(color, c2, min(1.0, 0.72 * base + 0.24 * side + 0.54 * facet));
    color = mix(color, mix(c0, c2, smoothstep(-0.4, 0.65, a)), shell);
    color = mix(color, c1, fillw(mouth, 0.12));
    float opacity = EDGE > 0.2 ? 0.21 + 0.48 * side : 1.0;
    opacity = max(opacity, max(shell, max(base, smoothstep(0.71, 0.73, y))));
    return vec4(inked(color, glass * 1.85), opacity * fillw(glass, 0.23));
  }
  if (p_pass < 1.5) {
    float turn = 0.055 * fold + 0.04 * y;
    float left = abs(a + 0.69 - turn) * r;
    float longCut = max(left - 0.024 * p_shine, abs(y + 0.018) - 0.36);
    float shortCut = max(left - 0.019 * p_shine, abs(y + 0.52) - 0.068);
    float neckCut = max(abs(x + p_neck * 0.49) - 0.014 * p_shine, abs(y - 0.622) - 0.073);
    float lipCut = max(abs(y - 0.787) - 0.014 * p_shine, abs(x + 0.055) - p_neck * 0.56);
    float right = max(abs(a - 0.52 + 0.08 * fold - p_bias * 0.12) * r - 0.018 * p_shine, abs(y + 0.36) - 0.26);
    float heelCut = max(abs(foot + 0.008) - 0.015 * p_shine, ax - r * 0.70);
    float d = min(min(longCut, shortCut), min(neckCut, lipCut));
    float gap = (0.085 * p_strength - abs(y - p_front + 0.067));
    float g = min(max(right, gap), heelCut);
    return vec4(mix(c0, c1, fillw(g, 0.12)), fillw(max(glass, min(d, g)), 0.12));
  }
  // A curved caustic wraps the near face of the displaced ridge. The thin return sits behind it.
  float bow = 0.092 * (1.0 - a * a);
  float nearArc = abs(y - p_front + bow) - p_bevel * (0.44 + 0.24 * a);
  float farArc = max(abs(y - p_front - bow * 0.55) - 0.012, (0.48 - abs(a + 0.1)) * r);
  float line = min(nearArc, farArc);
  float arc = fillw(max(glass, line), 0.14);
  float swept = max(0.0, 1.0 - abs(y - p_front) / (0.55 * p_span));
  float gleam = fillw(max(abs(edge + p_bevel * 0.65) - p_bevel * 0.63, abs(y - p_front) - 0.16), 0.20);
  float mask = max(arc, gleam * swept) * p_strength * freeWall;
  if (EDGE < 0.2) mask = step(0.38, mask);
  return vec4(mix(c0, c1, max(gleam, fillw(nearArc, 0.12) * (0.6 - 0.35 * a))), mask);
}`,
});
