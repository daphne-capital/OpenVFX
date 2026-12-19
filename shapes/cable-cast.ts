import { defineShape } from '../core/define.ts';

/** A wall lit from two positions. Each projection follows the same spliced line. */
export const cableCast = defineShape({
  name: 'cable-cast',
  about: 'A lamp pool or one of the two shadows of a hanging cable crossing it.',
  params: { pass: 0, sag: 0.4, slope: 0.2, gauge: 0.03, joint: -0.22, spacing: 0.2,
    depth: 0.6, power: 1, sway: 0, blur: 0.02 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 wall = vec2(uv.x, (uv.y - 0.12 * uv.x) / p_depth);
  float r = length(wall);
  float pool = EDGE > 0.2 ? 1.0 - smoothstep(0.37, 0.99, r) : fillw(r - 0.89, 0.17);
  if (p_pass < 0.5) {
    float beam = length((wall - vec2(0.12, 0.17)) * vec2(0.89, 1.2));
    float hot = 1.0 - smoothstep(0.04, 0.94, beam);
    float rim = smoothstep(0.44, 0.98, r);
    vec3 lit = mix(mix(c0, c2, 0.46 * hot), c1, 0.79 * rim);
    return vec4(lit * (0.63 + 0.37 * p_power), pool * (EDGE > 0.2 ? 0.67 : 1.0));
  }

  // Parallax offsets the splice as well as the wire, unlike a change in sag.
  float x = uv.x - 0.34 * p_spacing;
  float y = uv.y - p_spacing - p_slope * x - p_sag * (x*x - 0.32) - p_sway * (1.0 - x*x);
  float m = p_slope + 2.0 * (p_sag - p_sway) * x;
  y *= inversesqrt(1.0 + m*m);
  float w = p_gauge * (0.48 + 0.52 * p_power);
  float d = abs(y) - w;
  float sleeve = abs(x - p_joint);
  d = min(d, max(sleeve - 0.092, abs(y) - 1.72*w));
  d = min(d, max(abs(sleeve - 0.067) - 0.012, abs(y) - 2.14*w));
  float tie = x - p_joint - 0.48;
  d = min(d, max(abs(tie) - 0.023, abs(y) - 1.55*w));
  d = min(d, max(abs(tie + 0.37*y) - 0.015, abs(y + 1.95*w) - 1.85*w));
  float soft = EDGE > 0.2 ? 1.0 - smoothstep(-p_blur, p_blur, d) : fillw(d, w);
  vec3 shade = mix(c0, c1, 0.18 + 0.28*smoothstep(-w, 0.01, d));
  if (EDGE <= 0.2 && p_pass < 1.5) {
    shade = mix(shade, c1 * 0.66, 1.0 - p_power);
    soft *= step(0.12, p_power);
  }
  return vec4(shade, pool * soft * (EDGE > 0.2 ? p_power : 1.0));
}`,
});
