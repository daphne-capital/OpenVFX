import { defineShape } from '../core/define.ts';

// The pinch point is (-0.74, 0) before mirroring. Keep the finger pads separate
// so the thread can be seen between them until the loop is cinched.
export const fiberGrip = defineShape({
  name: 'fiber-grip',
  about: 'A cuffed hand with curved forefinger, opposing thumb and three folded fingers.',
  params: { side: 1, open: 0 },
  glsl: `float gripBone(vec2 q, vec2 a, vec2 b, float r) {
  vec2 v = b - a;
  vec2 w = q - a;
  return length(w - v * clamp(dot(w, v) / dot(v, v), 0.0, 1.0)) - r;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float gap = p_open * 0.19;
  float palm = length((q - vec2(0.21, 0.015)) * vec2(0.86, 1.0)) - 0.416;
  float wrist = gripBone(q, vec2(0.33, 0.04), vec2(0.62, 0.08), 0.292);
  float indexBase = gripBone(q, vec2(0.16, 0.25), vec2(-0.39, 0.39 + gap), 0.15);
  float indexTip = gripBone(q, vec2(-0.39, 0.39 + gap), vec2(-0.73, 0.135 + gap), 0.143);
  float d = min(min(palm, wrist), min(indexBase, indexTip));
  vec3 col = mix(c1, c0, smoothstep(-0.38, 0.15, q.y));
  for (int i = 0; i < 3; i++) {
    float j = float(i);
    vec2 base = vec2(0.35 - 0.212 * j, -0.09 + 0.036 * j);
    float finger = gripBone(q, base, base + vec2(-0.065, -0.395), 0.116 + 0.009 * j);
    col = mix(col, mix(c0, c2, 0.15 + 0.08 * j), fillw(finger + 0.025, 0.08));
    col = mix(col, c1, stroke(finger, 0.056));
    d = min(d, finger);
  }
  float thumb = min(gripBone(q, vec2(0.01, -0.24), vec2(-0.39, -0.34 - gap), 0.176),
                    gripBone(q, vec2(-0.39, -0.34 - gap), vec2(-0.718, -0.14 - gap), 0.155));
  col = mix(col, c1, fillw(thumb - 0.034, 0.10));
  col = mix(col, c0, fillw(thumb, 0.14));
  d = min(d, thumb);
  float nail = gripBone(q, vec2(-0.712, -0.133 - gap), vec2(-0.604, -0.19 - gap), 0.068);
  float ridge = gripBone(q, vec2(-0.44, 0.455 + gap), vec2(-0.16, 0.394 + gap), 0.035);
  col = mix(col, c2, fillw(min(nail, ridge), 0.08));
  vec2 band = abs(vec2(q.x + 0.10 * q.y - 0.732, q.y - 0.075)) - vec2(0.118, 0.30);
  float cuff = length(max(band, 0.0)) + min(max(band.x, band.y), 0.0) - 0.068;
  col = mix(col, c1, fillw(cuff, 0.15));
  col = mix(col, c2, fillw(max(cuff + 0.04, abs(q.x + 0.1 * q.y - 0.636) - 0.036), 0.06));
  d = min(d, cuff);
  return vec4(inked(col, d), fillw(d, 0.19));
}`,
});
