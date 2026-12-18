import { defineShape } from '../core/define.ts';

/** All three cuts use the same inverse stretch, including the reflections. */
export const eggStretch = defineShape({
  name: 'egg-stretch',
  about: 'A round bead with a narrowing crown, a coloured rim and two reflected lights.',
  params: { taper: 0, rim: 0.085, shine: 1, angle: 0, cut: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y * 1.16;
  // Ease the taper near the poles so even a long stretch retains a rounded cap.
  float w = 1.0 - p_taper * y * (1.0 - 0.30*y*y);
  vec2 q = vec2(uv.x * 1.22 / w, y);
  float r = length(q);
  float d = (r - 1.0) * w / 1.22;
  if (p_cut < 0.5) {
    // The diffuse light rolls away from the upper left, with a strip of reflected colour below.
    float z = sqrt(max(0.0, 1.0 - r*r));
    float key = dot(q, vec2(-0.48, 0.62)) + 0.60*z;
    float blur = EDGE > 0.2 ? 0.54 : 0.018;
    vec3 paint = mix(c1, c0, smoothstep(0.18-blur, 0.18+blur, key));
    float bounce = -0.8*q.y + 0.6*q.x - 0.23*z;
    paint = mix(paint, c2, smoothstep(0.54-blur*0.5, 0.54+blur*0.5, bounce));
    return vec4(inked(paint, d), fill(d));
  }
  if (p_cut < 1.5) {
    float band = max(d, -d - p_rim);
    vec3 edge = mix(c0, c1, smoothstep(-0.6, 0.7, q.y - q.x));
    return vec4(inked(edge, d), fillw(band, p_rim));
  }
  // Two windows reflected along the same latitude, broken by a narrow gap.
  vec2 axis = vec2(cos(p_angle), sin(p_angle));
  vec2 v = vec2(dot(q, axis), dot(q, vec2(-axis.y, axis.x)));
  float inset = 1.0 - 1.45 * p_rim;
  float arc = length(vec2((r - 0.735*inset) * 2.8, (v.y - 0.07) * 0.94)) - 0.245*p_shine;
  float dotD = length(v - vec2(0.516, -0.53)*inset) - 0.072*p_shine;
  float glint = min(max(arc/2.8, -v.x), dotD);
  return vec4(c0, fillw(glint, 0.105));
}`,
});
