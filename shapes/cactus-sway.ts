import { defineShape } from '../core/define.ts';

const release = `float coverage(vec2 uv) {
  if (EDGE > 0.2) return p_visible;
  float y = uv.y * p_scaleY + p_base;
  return step(y, 7.0 * p_visible - 3.5);
}`;
const wipe = { visible: 1, scaleY: 1, base: 0 };

export const desertLight = defineShape({
  name: 'desert-light',
  about: 'A banded setting sun or the broken edge of its light across sand.',
  params: { ...wipe, ground: 0, radius: 0.57, light: 1 },
  glsl: `${release}
vec4 shape(vec2 uv) {
    if (p_ground < 0.5) {
      float d = length(uv - vec2(0.0, 0.34)) - p_radius;
      float gap = abs(fract(uv.y * 8.0 + 0.2) - 0.5) / 8.0;
      float bands = fillw(max(uv.y - 0.37, gap - 0.019 + 0.038 * uv.y), 0.04);
      d = max(d, 0.04 - uv.y);
      vec3 sky = mix(c0, c2, smoothstep(0.08, 0.8, uv.y));
      sky = mix(sky, c1, 0.42 * bands);
      return vec4(inked(sky * p_light, d * 3.0), coverage(uv) * fillw(d,0.18));
    }
    vec2 q = vec2(uv.x, (uv.y + 0.07 + 0.032 * cos(8.0 * uv.x)) * 2.25);
    float bank = (length(q) - 0.964) * 0.5;
    float crest = 0.137 + 0.037 * sin(7.0 * uv.x + 0.5) + 0.013 * cos(17.0 * uv.x);
    float d = max(bank, uv.y - crest);
    float ripple = uv.y + 0.085 * sin(3.8 * uv.x + 0.3) + 0.08 * uv.x;
    float ridge = smoothstep(-0.016, 0.0, ripple + 0.14);
    vec3 sand = mix(mix(c1, c0, 0.53), c0, 0.63 * ridge);
    float seam = abs(ripple + 0.24) - 0.007;
    sand = mix(sand, c2, 0.72 * fillw(seam, 0.04));
    sand = mix(sand, c2, 0.55 * smoothstep(-0.038, -0.01, uv.y - crest));
    return vec4(inked(sand * p_light, d * 4.0), coverage(uv) * fillw(d,0.15));
  }`,
});

export const saguaro = defineShape({
  name: 'saguaro-silhouette',
  about: 'Forked desert columns with round elbows and a sunward rib.',
  params: { ...wipe,height: 0.9, fork: 0.17, side: 1 },
  glsl: `${release}
float stem(vec2 q, float top, float r) {
    return length(vec2(q.x, q.y - clamp(q.y, r, top - r))) - r;
  }
  float elbow(vec2 q, float span, float tip, float r) {
    float bend = span * 0.52;
    vec2 a = vec2(span - bend, bend);
    vec2 v = q - a;
    float arc = v.x >= 0.0 && v.y <= 0.0 ? abs(length(v) - bend) : 1.0;
    float foot = length(vec2(q.x - clamp(q.x, 0.0, a.x), q.y));
    float arm = length(vec2(q.x - span, q.y - clamp(q.y, bend, tip)));
    return min(min(arm, foot), arc) - r;
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * 0.27 * p_side, uv.y) / p_height;
    float trunk = stem(q, 1.0, 0.057);
    float nearArm = elbow(q - vec2(0.0, 0.4), p_fork, 0.33, 0.042);
    float farArm = elbow(vec2(-q.x, q.y - 0.23), p_fork * 0.83, 0.31, 0.036);
    float d = min(trunk, min(nearArm, farArm));
    float rib = abs(q.x - 0.022) - 0.006;
    vec3 shade = mix(c1, c0, 0.2 * smoothstep(-0.04, 0.065, q.x));
    shade = mix(shade * 0.39, c0, 0.54 * fillw(rib, 0.045) * step(trunk, -0.02));
    shade = mix(shade, c2, 0.86 * smoothstep(-0.024, -0.006, d) * smoothstep(-0.05, 0.03, q.x));
    return vec4(inked(shade, d * 6.0), coverage(uv) * fillw(d,0.075));
  }`,
});

export const swayFigure = defineShape({
  name: 'sway-figure',
  about: 'One weighted stance shared by an upright silhouette and its foreshortened floor projection.',
  params: { ...wipe,lean: 0, lag: 0, cast: 0, reach: 0.44, slant: 0.16, breadth: 1 },
  glsl: `${release}
float limb(vec2 q, vec2 a, vec2 b, float ra, float rb) {
    vec2 axis = b - a;
    float t = clamp(dot(q - a, axis) / dot(axis, axis), 0.0, 1.0);
    return length(q - a - axis * t) - mix(ra, rb, t);
  }
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * 0.58, uv.y);
    if (p_cast > 0.5) {
      q.y = -q.y / p_reach;
      q.x -= q.y * p_slant;
    }
    float w = p_breadth;
    vec2 hip = vec2(0.34 * p_lean, 0.443);
    vec2 shoulder = vec2(0.82 * p_lean, 0.744 - 0.52 * p_lean * p_lean);
    vec2 head = shoulder + vec2(0.18 * p_lean, 0.145);
    vec2 face = (q - head) * vec2(1.0, 0.8);
    float d = length(face) - 0.071 * w;
    d = min(d, limb(q, shoulder, head, 0.044 * w, 0.032 * w));
    d = min(d, limb(q, hip, shoulder - vec2(0.0, 0.046), 0.08 * w, 0.105 * w));
    for (int i = 0; i < 2; i++) {
      float side = float(i) * 2.0 - 1.0;
      vec2 foot = vec2(side * 0.103, 0.025);
      vec2 knee = mix(foot, hip, 0.48) + vec2(side * 0.026 + 0.09 * p_lean, 0.0);
      d = min(d, limb(q, hip + vec2(side * 0.042, 0.0), knee, 0.055 * w, 0.036 * w));
      d = min(d, limb(q, knee, foot, 0.042 * w, 0.031 * w));
      d = min(d, limb(q, foot, foot + vec2(side * 0.044, -0.009), 0.03, 0.021));
      vec2 joint = shoulder + vec2(side * 0.083 * w, -side * 0.17 * p_lean - 0.015);
      vec2 elbow = joint + vec2(side * 0.091 - p_lean * 0.27, -0.153);
      vec2 hand = elbow + vec2(side * 0.055 + 0.44 * p_lag, -0.115 + side * 0.5 * p_lag);
      d = min(d, limb(q, joint, elbow, 0.048 * w, 0.033 * w));
      d = min(d, limb(q, elbow, hand, 0.032 * w, 0.023 * w));
      d = min(d, length(q - hand) - 0.029 * w);
    }
    if (p_cast > 0.5) {
      vec3 umbra = mix(c1, c0, 0.28 * q.y) * (0.19 + 0.25 * q.y);
      return vec4(umbra, coverage(uv) * fillw(d,0.13));
    }
    float rim = smoothstep(-0.023, -0.005, d);
    vec3 body = mix(c1, c0, 0.29 * q.y) * 0.18;
    body = mix(body, mix(c0, c2, q.y), rim * 0.74);
    float collar = abs(q.y - shoulder.y + 0.2 * (q.x - shoulder.x) + 0.012) - 0.014;
    body = mix(body, c2, fillw(collar, 0.046) * (1.0 - smoothstep(0.074, 0.11, abs(q.x - shoulder.x))));
    return vec4(inked(body, d * 7.0), coverage(uv) * fillw(d,0.06));
  }`,
});
