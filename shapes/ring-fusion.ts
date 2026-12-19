import { defineShape } from '../core/define.ts';

/** Offset a single joined distance field, not the two outlines separately. This removes
 * the inner walls at contact and lets the opening widen continuously into a circle. */
export const fusionLoop = defineShape({
  name: 'fusion-loop',
  about: 'Two hollow rims with a rounded neck, counter-running glints and a common outer edge.',
  params: { radius: 0.3, offset: 0.4, width: 0.06, neck: 0.1, phase: 0, lining: 0, joined: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = vec2(abs(uv.x) - p_offset, uv.y);
  float nearD = length(v);
  float farD = length(vec2(abs(uv.x) + p_offset, uv.y));
  float bridge = max(0.0, p_neck - (farD - nearD));
  float wall = nearD - p_radius - 0.25 * bridge * bridge / max(p_neck, 0.0001);
  float w = max(p_width, PIXEL * 1.1);
  float d = abs(wall) - 0.5 * w;
  float side = smoothstep(-p_radius * 0.55, p_radius * 0.55, uv.x);
  vec2 normal = v / max(nearD, 0.001);
  vec2 aim = vec2(cos(p_phase), sin(p_phase));
  float ray = pow(abs(dot(normal, aim)), 6.0);
  float sweep = dot(uv, aim) / p_radius;
  float tint = mix(side, smoothstep(-0.38, 0.38, sweep), p_joined);
  vec3 base = mix(c0, c1, tint);
  if (p_lining > 0.5) {
    float line = abs(wall + 0.055 * w) - w * (0.14 + 0.11 * ray);
    return vec4(mix(base, c2, 0.14 + 0.86 * ray), fillw(line, w));
  }
  // Carry the second tone across the inner bevel, clear of the flat theme's ink outline.
  float bevel = 1.0 - smoothstep(-0.36, -0.08, wall / w);
  vec3 rim = mix(base, c2, max(bevel, smoothstep(0.30, 0.50, wall / w)));
  float glow = EDGE * 0.63 * halo(max(d, 0.0), 1.25 * w);
  return vec4(inked(rim, d * max(1.0, 0.24 / w)), max(fillw(d, w), glow));
}`,
});
