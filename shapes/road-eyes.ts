import { defineShape } from '../core/define.ts';

// The road and the cast share a horizon, so the light can run down the tarmac
// without moving the vanishing point. Positive depth is towards the viewer.
export const nightRoad = defineShape({
  name: 'night-road-verge',
  about: 'Foreshortened road with paired verge lines, reflectors and broken centre paint.',
  params: { spread: 0.84, depth: 1, stripes: 4, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (0.22 - uv.y) / p_depth;
  float w = mix(0.16, p_spread, clamp(t, 0.0, 1.0));
  float x = abs(uv.x);
  float d = max(x - w, max(-t, t - p_reach));
  float paint = max(0.014 + 0.026 * t, PIXEL * 0.64);
  float line = stroke(x - w * 0.89, paint);
  float phase = (1.5 * t / max(0.5 + t, 0.25)) * p_stripes;
  float dash = fillw(max(x - paint * 0.8, (abs(fract(phase + 0.13) - 0.5) - 0.265) * 0.28), 0.06);
  float stud = fillw(max(abs(x - w * 0.97) - paint * 0.52, (abs(fract(phase) - 0.5) - 0.085) * 0.3), 0.04);
  float fleck = vnoise(vec2(x * 41.0, t * 135.0) + PLAY * 9.0);
  vec3 asphalt = c0 * (0.22 + fleck * 0.15 + 0.16 * smoothstep(0.0, 1.0, t));
  vec3 rgb = mix(asphalt, c1, line);
  rgb = mix(rgb, c2, max(stud, dash));
  return vec4(inked(rgb, d * 3.0), fillw(d, 0.13));
}`,
});

export const roadCast = defineShape({
  name: 'road-eye-cast',
  about: 'Diverging cones that land in two elliptical patches of reflected light.',
  params: { gap: 0.32, depth: 1, reach: 1, fan: 0.27, aim: 0, flat: 0, pools: 0, spread: 0.86, wet: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float drop = 0.54 - uv.y;
  float lengthY = 0.32 + 0.73 * p_depth;
  float endY = lengthY * p_reach;
  float t = clamp(drop / max(endY, 0.001), 0.0, 1.0);
  float lane = 0.16 + (p_spread - 0.16) * clamp((endY - 0.32) / p_depth, 0.0, 1.0);
  float x = abs(uv.x - p_aim * t * lane);
  float offset = x - mix(p_gap, 0.46 * lane, t);
  float last = max(0.001, 1.19 * p_fan * lane * p_wet);
  float w = mix(0.045, last, t);
  float footprint = length(vec2(offset / last, (drop - endY) / (last * 0.48))) - 1.0;
  if (p_pools > 0.5) {
    float ripple = vnoise(vec2(x * 19.0, uv.y * 112.0) + PLAY * 11.0);
    float shore = footprint + 0.21 * (ripple - 0.5);
    float a = fillw(shore * last, 0.13);
    float wet = smoothstep(0.43, 0.8, ripple);
    vec3 rgb = mix(c0, c1, clamp(-shore + wet * 0.42, 0.0, 1.0));
    rgb = mix(rgb, c2, wet * smoothstep(0.0, 0.6, -shore));
    return vec4(rgb, a * mix(0.46 + 0.41 * wet, 1.0, p_flat));
  }
  float dx = abs(offset);
  float band = dx / w;
  float side = dx - w;
  float d = max(side, max(-drop, drop - endY));
  float ray = 1.0 - smoothstep(0.0, 0.12, abs(offset / w + 0.57));
  float centre = 1.0 - smoothstep(0.0, 1.0, band);
  vec3 rgb = mix(c0, c1, t * 0.83);
  rgb = mix(rgb, c2, 0.48 * ray + 0.31 * (1.0 - t));
  float a = fillw(d, 0.19) * (0.10 + 0.37 * centre + 0.23 * ray + 0.19 * (1.0 - t));
  if (p_flat > 0.5) {
    a = fillw(max(min(dx - w * 0.46, abs(offset + w * 0.8) - 0.018), max(-drop, drop - endY)), 0.06);
    rgb = mix(c0, c1, step(0.35, t) * 0.6 + 0.34 * step(0.65, t));
  }
  return vec4(rgb, a);
}`,
});

export const roadEye = defineShape({
  name: 'road-eye-lid',
  about: 'A pointed lid around a luminous iris, with a split pupil and a pin of reflected light.',
  params: { side: 1, open: 1, gaze: 0, slit: 0.11 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * p_side, uv.y);
  float arch = 1.0 - pow(abs(q.x) / 0.91, 1.65);
  float h = q.y - 0.29 * q.x;
  float d = max(h - 0.51 * p_open * arch, -h - 0.68 * p_open * arch);
  d = max(d, abs(q.x) - 0.91);
  vec2 pupil = vec2(uv.x - p_gaze, uv.y + 0.07);
  float r = length(pupil * vec2(1.0, 0.65));
  vec3 rgb = mix(c0, c1, smoothstep(0.0, 0.29, -d));
  rgb = mix(rgb, c2, smoothstep(0.32, 0.37, r) * smoothstep(0.0, 0.18, -d));
  rgb = mix(rgb, c0 * 0.10, fillw(abs(pupil.x) + 0.19 * abs(pupil.y) - p_slit, 0.09));
  float pin = length((pupil - vec2(-0.11, 0.22)) * vec2(1.0, 0.66));
  rgb = mix(rgb, c2, fillw(pin - 0.085, 0.07));
  return vec4(inked(rgb, d), fillw(d, 0.25));
}`,
});
