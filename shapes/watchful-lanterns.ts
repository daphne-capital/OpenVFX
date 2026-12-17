import { defineShape } from '../core/define.ts';

// A lantern cut from folded silk. The cap, cord, ferrule and fringe share its silhouette.
export const watchLamp = defineShape({
  name: 'watch-lamp',
  about: 'Ribbed paper lantern with an arched handle and a swinging silk brush.',
  params: { swing: 0, heat: 1, braid: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv - vec2(0.0, 0.05);
  float x = abs(v.x);
  float y = abs(v.y);
  float fold = cos(v.y * 48.0);
  float shell = max(length(vec2(x, v.y * 0.87)) - 0.53 - fold * 0.009, y - 0.47);
  float collar = max(x - 0.296 + (y - 0.48) * 0.38, abs(y - 0.49) - 0.065);
  float loopD = max(abs(length(v - vec2(0.,0.50)) - 0.185) - max(0.044, PIXEL * 0.54), 0.48 - v.y);
  float t = (-v.y - 0.53) / p_braid;
  float hair = v.x - p_swing * t * t * 2.4;
  float fringe = max(abs(hair) - 0.048 - t * 0.24,
                     abs(t - 0.192) - 0.13 + 0.012 * cos(hair * 154.));
  float knot = length(vec2(hair,t - 0.07)) - 0.084;
  float frame = min(min(collar, loopD), min(fringe,knot));
  float d = min(shell, frame);
  float light = clamp(1.0 - x * x * 2.65 - y * y * 1.7, 0., 1.);
  float side = smoothstep(0.27, 0.34, x + y * y * 0.68);
  vec3 silk = mix(c0, c1, side) * p_heat;
  silk *= 0.8 + 0.11 * fold + 0.12 * light;
  silk += c2 * 0.26 * light * smoothstep(0.18, 0.34, y);
  float rib = abs(x - 0.31 + y * y * 0.68) - 0.015;
  silk *= 1.0 - 0.54 * fillw(rib, 0.04);
  vec3 trim = mix(c1 * 0.81, c2, 0.86 * fillw(abs(y - 0.478) - 0.018, 0.06));
  if (t > 0.06) trim = mix(c0, c1, 0.42 + 0.32 * cos(hair * 105.));
  if (knot < 0.) trim = c2 * (0.7 - 2.8 * hair);
  vec3 rgb = mix(silk, trim, fillw(frame, 0.13));
  return vec4(inked(rgb, d * 1.5), fillw(d, 0.32));
}`,
});

export const watchEyes = defineShape({
  name: 'watch-eyes',
  about: 'Two bright oval eyes with deep sockets, luminous rims and a moving gaze.',
  params: { open: 1, glance: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv - vec2(0., 0.05);
  vec2 e = vec2(abs(v.x) - 0.188, v.y);
  float socket = length(e * vec2(1.,0.81)) - 0.161;
  float eye = length(e * vec2(1., 0.68 / p_open)) - 0.106;
  float pupil = length((e - vec2(sign(v.x) * p_glance, 0.)) * vec2(1., 0.57 / p_open)) - 0.045;
  vec3 rgb = mix(c2 * 0.09, c0, 0.63 * halo(max(0.,eye), 0.09));
  rgb = mix(rgb, mix(c0, c1, 0.6 * smoothstep(0.0, 0.13, -v.y)), fillw(eye, 0.09));
  rgb = mix(rgb, c2 * 0.11, fillw(pupil, 0.055));
  float point = length(e - vec2(-sign(v.x) * 0.032, 0.062 * p_open)) - 0.034 * p_open;
  rgb = mix(rgb, c1, fillw(point, 0.04));
  return vec4(rgb, fillw(socket, 0.12));
}`,
});
