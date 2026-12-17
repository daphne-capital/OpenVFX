import { defineShape } from '../core/define.ts';

/** Each thread follows a flattened figure eight in cross section. At a crossing
 * one thread is on the front lobe while the other is on the back lobe. */
export const plait = defineShape({
  name: 'streaming-plait',
  about: 'A tapered silk strand with a raised edge, drawn behind or in front of its neighbours.',
  params: {
    phase: 0, turns: 2, angle: 0, sway: 0.2, wave: 0,
    radius: 0.42, width: 0.17, plane: 1, loose: 0.1, reach: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float s = clamp(0.5 - uv.x * 0.54, 0.0, 1.0);
  float theta = s * p_turns * 6.2831853 + p_phase + p_angle;
  float z = sin(theta * 2.0);
  float arc = smoothstep(0.0, 0.19, s);
  float tip = smoothstep(0.67, 1.0, s);
  float a = arc * (1.0 - 0.19 * s);
  float wave = p_sway * s * sin(6.2831853 * s + p_wave);
  float y = wave + a * p_radius * sin(theta) + tip * p_loose;
  float slope = a * p_radius * cos(theta) * p_turns * 3.393 / ASPECT;
  float t = min(1.0, s / max(0.001, p_reach));
  float taper = (1.0 - t * t) * (1.0 + 0.28 * t * t);
  float h = p_width * taper * (0.9 + 0.1 * z);
  h = max(h, min(0.62 * PIXEL, 2.0 * p_width) * (1.0 - smoothstep(0.8, 1.0, t)));
  float offset = (uv.y - y) * inversesqrt(1.0 + slope * slope);
  float d = abs(offset) - h;
  d = max(d, uv.x - 0.926 + abs(uv.y) / ASPECT);
  float cover = fillw(d, 0.13) * (1.0 - step(p_reach, s));
  float front = step(0.0, z);
  float side = offset / max(h, 0.001);
  float silk = 1.0 - smoothstep(0.0, 0.38, abs(side - 0.36));
  vec3 pigment = mix(c0, c1, silk * (0.36 + 0.21 * z));
  pigment *= 0.84 + 0.16 * z;
  float inkDistance = d * max(1.8, 0.16 / max(h, 0.001));
  return vec4(inked(pigment, inkDistance), cover * abs(front + p_plane - 1.0));
}`,
});
