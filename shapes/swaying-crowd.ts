import { defineShape } from '../core/define.ts';

export const footlights = defineShape({
  name: 'crowd-footlights',
  about: 'Light from a low bank of stage lamps spreading through a pool of haze.',
  params: { sweep: 0, height: 1, focus: 0.5, curtain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, (uv.y + 0.31 + 1.94 * (1.0 - p_curtain)) / p_height);
  float dome = length(q * vec2(1.06, 0.84)) - 0.97;
  float d = max(dome, -0.84 - uv.y);
  float t = max(0.0, uv.y + 0.6);
  float x = q.x - p_sweep * t;
  float beam = 0.5 + 0.5 * cos(21.0 * x / (0.72 + 0.46 * t));
  float shaft = pow(beam, 4.0) * (1.0 - smoothstep(0.0, 1.5, t));
  float near = 1.0 - smoothstep(-0.79, -0.02, dome);
  vec3 haze = mix(c1, c0, smoothstep(-0.02, 0.54, -dome) * 0.87);
  vec3 light = mix(haze, c2, clamp(near * p_focus + shaft * 0.62, 0.0, 1.0));
  float a = fillw(d, 0.2) * mix(1.0, 1.0 - smoothstep(-0.32, 0.0, dome), EDGE);
  return vec4(inked(light, d * 3.0), a);
}`,
});

export const concertGoer = defineShape({
  name: 'swaying-concert-goer',
  about: 'A cropped silhouette with a leaning torso, bent elbows and gesturing hands.',
  params: { lean: 0, level: -0.3, reach: 0.68, pump: 0, pose: 0, hair: 0, span: 1, tone: 0.1, curtain: 1 },
  glsl: `float limb(vec2 p, vec2 a, vec2 b, float r, float s) {
  vec2 v = b - a;
  float k = clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0);
  return length(p - a - k * v) - mix(r, s, k);
}
float hand(vec2 p, float gesture) {
  float palm = length(p * vec2(1.0, 0.8)) - 0.064;
  float thumb = limb(p, vec2(-0.033, -0.014), vec2(-0.105, 0.059), 0.028, 0.017);
  float d = min(palm, thumb);
  for (int j = 0; j < 4; ++j) {
    float f = float(j) - 1.5;
    float len = 0.183 - 0.027 * abs(f) - 0.009 * f;
    if (gesture > 0.5 && j > 0) len = 0.075;
    if (gesture > 1.5) len = 0.073;
    d = min(d, limb(p, vec2(f * 0.028, 0.03), vec2(f * (len > 0.1 ? 0.061 : 0.032), len), 0.019, 0.013));
  }
  return d;
}
vec4 shape(vec2 uv) {
  vec2 frame = uv * vec2(1.36, 1.14);
  vec2 p = vec2(frame.x / p_span, frame.y + 2.08 * (1.0 - p_curtain));
  vec2 shoulder = vec2(0.57 * p_lean, p_level);
  vec2 head = shoulder + vec2(0.22 * p_lean, 0.263);
  float d = limb(p, vec2(0.0, -0.84), shoulder - vec2(0.0, 0.147), 0.239, 0.221);
  d = min(d, limb(p, shoulder - vec2(0.166, 0.056), shoulder + vec2(0.166, -0.056), 0.108, 0.108));
  d = min(d, limb(p, shoulder, head, 0.101, 0.064));
  vec2 h = p - head;
  d = min(d, length(h * vec2(1.0, 0.82)) - 0.133);
  d = min(d, length(vec2(h.x, h.y - 0.051)) - (0.133 + 0.021 * p_hair));
  if (p_hair > 0.72) d = min(d, length(h - vec2(0.045, 0.182)) - 0.074);
  if (p_hair < 0.3) d = min(d, limb(h, vec2(0.0, 0.03), vec2(-0.032, -0.237), 0.129, 0.178));
  for (int j = 0; j < 2; ++j) {
    float side = float(j) * 2.0 - 1.0;
    float lift = p_reach + side * p_pump;
    if ((p_pose < 0.23 && j == 0) || (p_pose > 0.73 && j == 1)) lift *= 0.36;
    vec2 root = shoulder + vec2(side * 0.193, -0.057);
    vec2 elbow = shoulder + vec2(side * (0.39 + 0.065 * p_hair) + p_lean * 0.43, lift * 0.48 - 0.063);
    vec2 wrist = shoulder + vec2(side * (0.35 + 0.16 * p_pose) + p_lean, lift);
    float arm = limb(p, root, elbow, 0.091, 0.062);
    arm = min(arm, limb(p, elbow, wrist, 0.064, 0.037));
    vec2 v = normalize(wrist - elbow);
    vec2 w = p - wrist;
    vec2 local = vec2(side * dot(w, vec2(v.y, -v.x)), dot(w, v) - 0.049);
    arm = min(arm, hand(local, floor(fract(p_pose + 0.27 * side) * 3.0)));
    d = min(d, arm);
  }
  d = max(d, -0.84 - frame.y);
  float rim = smoothstep(-0.024, 0.0, d) * smoothstep(-0.55, 0.12, p.y);
  vec3 body = mix(c0, c1, smoothstep(-0.79, 0.48, p.y) * 0.42) * p_tone;
  return vec4(inked(mix(body, c2, 0.38 * rim), d * 5.0), fillw(d, 0.09));
}`,
});
