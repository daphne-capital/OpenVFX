import { defineShape } from '../core/define.ts';

/** Oblique projection in riser heights. The near face runs from (0,0) to (span,1). */
export const stairTimber = defineShape({
  name: 'stair-timber',
  about: 'A bevelled timber with a knot, flowing long grain and growth rings on the sawn end.',
  params: { span: 4, depth: 1, knot: 0.5, phase: 0, grain: 1, catchLight: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float w = p_span;
  float b = p_depth;
  float h = b * 0.54;
  vec2 q = (uv * 0.54 + 0.5) * vec2(w + b, 1.0 + h) - vec2(b, 0.0);
  float x = q.x, y = q.y;
  float slope = y + 0.54 * x;
  float d = max(max(-b - x, x - w), max(-y, y - 1.0 - h));
  d = max(d, max(-slope, slope - 1.0 - 0.54 * w) * 0.88);
  float a = p_phase;
  float seam = min(abs(x), abs(y - 1.0));
  vec3 wood;
  if (y > 1.0 && slope > 1.0) {
    float t = (y - 1.0) / h;
    float z = x + t * b;
    float bands = sin(22.0 * t + a + 1.1 * sin(1.7 * z + a));
    wood = mix(c0, c2, 0.54 + 0.20 * t + 0.09 * p_grain * bands);
    wood *= 0.89 + 0.11 * smoothstep(0.0, 0.18, t);
    seam = min(y - 1.0, slope - 1.0);
  } else if (x < 0.0) {
    vec2 v = vec2(-x / b - 0.39, slope - 0.36 - 0.12 * cos(a));
    float radius = length(v) + 0.019 * sin(12.0 * v.y + a) * sin(8.0 * v.x);
    float ring = smoothstep(0.42, 0.97, cos(radius * 29.0));
    wood = mix(c1, c0, 0.36 + 0.13 * slope) * (0.81 - 0.22 * ring * p_grain);
    seam = min(-x, 1.0 - slope);
  } else {
    vec2 v = vec2((x - p_knot * w) * 0.57, y - 0.48 - 0.15 * sin(a));
    float knot = length(v);
    float curl = v.y * 1.8 * exp(-6.3 * knot * knot);
    float fibre = 22.0 * (y + curl) + a + 0.78 * sin(2.5 * x + a) + 0.3 * sin(5.0 * x);
    float vein = smoothstep(0.51, 1.0, sin(fibre)) * (0.59 + 0.39 * sin(x + 0.3 * fibre));
    vein += 0.71 * (1.0 - smoothstep(0.086, 0.13, knot)) + 0.45 * stroke(knot - 0.20, 0.04);
    wood = mix(c1, c0, 0.63 + 0.33 * y) * (0.96 - 0.36 * p_grain * vein);
    wood *= 0.72 + 0.28 * smoothstep(0.0, 0.13, y);
    wood = mix(wood, c2, 0.62 * smoothstep(0.88, 0.97, y));
  }
  wood *= 0.68 + 0.32 * smoothstep(0.0, 0.036, seam);
  wood = mix(wood, c2, p_catchLight * (1.0 - smoothstep(0.0, 0.16, seam)));
  float edge = (d + 0.017) * 1.55;
  return vec4(inked(wood, edge), fillw(edge, 0.24));
}`,
});
