import { defineShape } from '../core/define.ts';

// Local coordinates are in paint units, with the cap line at .76 and feet at -.76.
// Both coats use the same bite line so an exposed edge never floats off the paint.
export const acidType = defineShape({
  name: 'acid-type',
  about: 'Four slanted brush capitals eaten from the cap line down, with a wet lip and pendant runs.',
  params: { letter: 0, weight: 0.15, grain: 0.04, bite: 0, reach: 1, seed: 0, coat: 0 },
  glsl: `float brushStroke(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(q - a - v * clamp(dot(q - a, v) / dot(v, v), 0.0, 1.0));
}
float paintRun(vec2 q, float x, float reach, float w) {
  float t = clamp((-q.y - 0.56) / max(0.01, reach), 0.0, 1.0);
  float tip = -0.56 - reach;
  float r = w * (0.52 + 0.88 * (1.0 - t) * (1.0 - t));
  float stem = length(vec2(q.x - x, q.y - clamp(q.y, tip, -0.56))) - r;
  float bead = length((q - vec2(x, tip)) * vec2(1.0, 0.77)) - w;
  return min(stem, bead);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.8, 1.68) - vec2(0.0, 0.44);
  vec2 p = vec2(q.x - 0.115 * q.y, q.y);
  float salt = p_seed * 11.0;
  float brush = vnoise(vec2(p.x * 35.0 + salt, p.y * 5.0));
  float grit = vnoise(p * 21.0 + salt);
  float fingers = vnoise(vec2(q.x * 6.0 + salt, 3.4));
  float front = 1.15 - p_bite * 2.56 + (fingers - 0.5) * 0.42 + (grit - 0.5) * 0.08;
  float level = q.y - front;
  float sag = smoothstep(0.12, 0.68, p_bite) * (0.12 + 0.35 * fingers);
  p.y += sag * (1.0 - smoothstep(-0.8, 0.61, q.y));
  float d = 1.0;
  if (p_letter < 0.5) {
    d = min(brushStroke(p, vec2(-0.425,-0.64), vec2(-0.045,0.61)),
            brushStroke(p, vec2(0.405,-0.64), vec2(0.04,0.61)));
    d = min(d, brushStroke(p, vec2(-0.31,-0.19), vec2(0.31,-0.17)));
  } else if (p_letter < 1.5) {
    vec2 b = abs(p) - vec2(0.055,0.27);
    d = abs(length(max(b, vec2(0.0))) + min(max(b.x,b.y),0.0) - 0.34);
    d = max(d, min(p.x - 0.14, 0.36 - abs(p.y)) + 0.08);
  } else if (p_letter < 2.5) {
    d = min(brushStroke(p, vec2(0.0,-0.59), vec2(0.0,0.59)),
            brushStroke(vec2(p.x,abs(p.y)), vec2(-0.32,0.61), vec2(0.32,0.61)));
  } else {
    vec2 b = vec2(p.x + 0.06, abs(p.y) - 0.15);
    d = abs(length(max(b,vec2(0.0))) + min(max(b.x,b.y),0.0) - 0.46);
    d = min(max(d, -p.x - 0.345), brushStroke(p, vec2(-0.345,-0.61), vec2(-0.345,0.61)));
  }
  d += (brush + grit - 1.0) * p_grain - p_weight;
  float face = max(d, level);
  float fizz = smoothstep(0.025,0.17,p_bite) * (1.0 - smoothstep(0.74,0.97,p_bite));
  if (p_coat < 0.5) {
    float ridge = smoothstep(-0.084, -0.028, d + 0.018 * brush);
    vec3 body = mix(c0, c1, 0.12 + 0.83 * ridge);
    body = mix(body, c2, smoothstep(0.52, 0.87, brush) * 0.85 + 0.11 * grit);
    return vec4(inked(body, face * 2.8), fillw(face, 0.15));
  }
  float wet = max(d - 0.034, max(level - 0.03, -level - 0.22 - 0.11 * brush));
  float width = fizz * p_weight * 0.81;
  float stretch = smoothstep(0.06, 0.77, p_bite) * p_reach;
  float left = p_letter < 0.5 ? -0.48 : -0.31;
  float right = p_letter < 0.5 ? 0.32 : 0.13;
  float run = paintRun(q, left, stretch * (0.68 + 0.55 * p_seed), width);
  run = min(run, paintRun(q, right, stretch * (1.21 - 0.54 * p_seed), width * 0.79));
  run = max(run, q.y + 0.53 + smoothstep(0.66, 0.99, p_bite) * 1.5);
  float fluid = min(wet, max(run, 0.08 - 0.42 * p_bite));
  float rim = smoothstep(-0.054, -0.009, fluid);
  vec3 acid = mix(c0, c1, 0.78 * rim);
  acid = mix(acid, c2, 0.8 * smoothstep(0.62, 0.87, grit) * (1.0 - rim));
  return vec4(inked(acid, fluid * 4.0), fillw(fluid, 0.1));
}`,
});
