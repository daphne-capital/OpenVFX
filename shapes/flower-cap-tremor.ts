import { defineShape } from '../core/define.ts';

export const rootRipple = defineShape({
  name: 'root-ripple',
  about: 'A shallow ground wave with an uneven crest and a trailing ridge of soil.',
  params: { radius: 0.8, width: 0.04, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y * 4.0);
  float a = atan(q.y, q.x + 0.00001);
  float r = length(q) + 0.018 * sin(7.0 * a + p_phase) + 0.011 * sin(13.0 * a);
  float d = abs(r - p_radius) - p_width * (0.76 + 0.23 * sin(5.0 * a));
  float echo = abs(r - 0.78 * p_radius) - p_width * (0.31 + 0.26 * cos(3.0 * a));
  vec3 hue = mix(c0, c1, smoothstep(-0.04, 0.04, r - p_radius));
  return vec4(hue, fillw(min(d, echo), 0.07));
}`,
});

/** Fold a single cupped petal around the seed disk; the pleat stops short of its lip. */
export const tremorFlower = defineShape({
  name: 'tremor-flower',
  about: 'A tilted flower cap with scooped petals and a raised, stippled pollen disk.',
  params: { petals: 7, turn: 0, tilt: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y / p_tilt);
  float r = length(q);
  float a = atan(q.y, q.x + 0.00001) + p_turn;
  float sector = 6.2831853 / p_petals;
  float f = mod(a + sector * 0.5, sector) - sector * 0.5;
  float breadth = 0.68 * sin(0.5 * sector);
  vec2 petal = vec2((r * cos(f) - 0.53) / 0.39, r * sin(f) / breadth);
  float edge = (length(petal) - 1.0) * breadth;
  float rim = min(r - 0.32, edge);
  float seam = smoothstep(0.58, 0.97, abs(petal.y));
  float fold = (1.0 - smoothstep(0.0, 0.13, abs(petal.y + 0.07))) * (1.0 - smoothstep(0.48, 0.78, r));
  vec3 body = mix(c1, c0, smoothstep(0.25, 0.7, r) * (1.0 - 0.48 * seam));
  body = mix(body, c2, 0.32 * fold + 0.2 * smoothstep(0.74, 0.91, r));
  vec2 disk = q - vec2(0.0, 0.035);
  float d = length(disk);
  float bead = length(vec2(d - 0.16, 0.04 * sin(4.0 * atan(disk.y, disk.x + 0.00001))));
  vec3 pollen = mix(c2, c1, 0.44 * smoothstep(0.17, 0.26, d) + 0.37 * fillw(bead - 0.026, 0.04));
  body = mix(body, c1, fillw(d - 0.3, 0.22));
  body = mix(body, pollen, fillw(d - 0.255, 0.2));
  return vec4(inked(body, rim), fillw(rim, 0.36));
}`,
});
