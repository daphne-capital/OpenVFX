import { defineShape } from '../core/index.ts';

// The same profile is sampled on both sides of the waterline. Only the
// reflected sample is displaced, and the slip grows away from the contact.
export const swanProfile = defineShape({
  name: 'swan-profile',
  about: 'A folded wing and curved neck, or their image broken by passing wave crests.',
  params: { mirror: 0, depth: 0.86, chop: 0.05, waves: 6, drift: 0, bob: 0, bend: 0, phase: 0 },
  glsl: `float ovalSwan(vec2 q, vec2 radii) {
  return (length(q / radii) - 1.0) * min(radii.x, radii.y);
}
float plumeSwan(vec2 q, vec2 root, vec2 tip, float breadth) {
  vec2 dir = tip - root;
  float t = clamp(dot(q - root, dir) / dot(dir, dir), 0.0, 1.0);
  return length(q - root - t * dir) - breadth * (1.0 - t * t);
}
vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_drift, 0.0);
  float seam = 1.0;
  float crest = 0.0;
  if (p_mirror > 0.5) {
    q.y = (-q.y - 0.021) / p_depth;
    float swell = q.y * p_waves * 6.283185 + 0.62 * sin(q.x * 5.0 + p_phase) - p_phase * 2.0;
    float deep = smoothstep(0.0, 0.64, q.y);
    float slip = sin(swell) + 0.38 * sin(2.0 * swell + q.x * 3.0 + p_phase);
    q.x += p_chop * (0.29 + 0.62 * deep) * slip;
    q.y += p_chop * 0.2 * cos(swell + q.x * 2.0);
    seam = 0.96 - deep * 0.09 - cos(swell);
    crest = smoothstep(0.22, 0.9, cos(swell - 0.6));
  }
  float surface = -q.y;
  q.y -= p_bob;
  float hull = ovalSwan(q - vec2(-0.107, 0.13), vec2(0.485, 0.212));
  float tail = plumeSwan(q, vec2(-0.38, 0.177), vec2(-0.73, 0.35), 0.123);
  float back = min(hull, tail);
  float h = clamp((q.y - 0.183) / 0.537, 0.0, 1.0);
  float spine = 0.267 + 0.176 * sin(h * 2.96) - 0.065 * sin(h * 5.82) + p_bend * h;
  float neck = length(vec2((q.x - spine) * 0.84, q.y - (0.183 + 0.537 * h))) - (0.052 + 0.081 * pow(1.0 - h, 3.0));
  vec2 face = q - vec2(0.404 + p_bend, 0.728);
  float head = ovalSwan(face, vec2(0.115, 0.086));
  float beak = plumeSwan(face, vec2(0.093, -0.022), vec2(0.286, -0.104), 0.044);
  float wing = plumeSwan(q, vec2(-0.056, 0.204), vec2(-0.583, 0.494), 0.145);
  float fan = plumeSwan(q, vec2(-0.17, 0.213), vec2(-0.606, 0.398), 0.124);
  float feather = min(wing, fan);
  float d = max(surface, min(min(back, feather), min(neck, min(head, beak))));
  vec3 coat = mix(c1, c0, smoothstep(-0.02, 0.26, q.y));
  float vane = plumeSwan(q, vec2(-0.04, 0.216), vec2(-0.473, 0.397), 0.045);
  float lower = plumeSwan(q, vec2(-0.131, 0.164), vec2(-0.491, 0.291), 0.029);
  coat = mix(coat, c2, fillw(feather, 0.13));
  coat = mix(coat, c0, fillw(min(vane, lower), 0.045));
  coat = mix(coat, c1, fillw(beak, 0.04));
  float eye = length(face - vec2(0.042, 0.013)) - max(0.019, PIXEL * 0.66);
  coat = mix(coat, c1, fillw(eye, 0.022));
  if (p_mirror > 0.5) {
    coat = mix(coat, c2, crest * 0.63);
    d = max(d, -seam * 0.052);
  }
  return vec4(inked(coat, d * 2.6), fillw(d, 0.09));
}`,
});

export const swanWake = defineShape({
  name: 'swan-wake',
  about: 'Broken concentric bow waves that widen and taper away from a swimming bird.',
  params: { progress: 0, drift: 0, spread: 0.9, thickness: 0.014, tilt: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_drift, 0.0);
  q.y /= p_tilt;
  float radius = mix(0.4, p_spread, p_progress);
  float side = q.x / max(0.01, radius);
  float wave = length(q) - radius;
  float broken = sin(6.8 * side + 3.4 * p_progress + 6.28 * PLAY + q.y * 2.0);
  float taper = smoothstep(-0.96, -0.3, broken) * (1.0 - smoothstep(0.94, 1.0, abs(side)));
  float w = p_thickness * taper * sin(p_progress * 3.141593);
  float d = abs(wave) * p_tilt - w * (1.0 - 0.53 * side * side);
  float cover = fillw(d, 0.025) * smoothstep(0.0, 0.003, w);
  return vec4(mix(c0, c1, smoothstep(-0.8, 0.82, side)), cover);
}`,
});
