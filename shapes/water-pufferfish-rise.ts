import { defineShape } from '../core/define.ts';

// The flank stretches with the skin. The eye and the beak ride it without stretching.
export const pufferfish = defineShape({
  name: 'pufferfish',
  about: 'A spotted blowfish with a folding fan tail, a paddling fin and retractile spines.',
  params: { puff: 1, beat: 0, quill: 0.21, gape: 1, spots: 1 },
  glsl: `float ovalFish(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  float puff = p_puff;
  vec2 r = vec2(0.38 + 0.22 * puff, 0.21 + 0.39 * puff);
  vec2 p = uv - vec2(0.065, 0.0);
  vec2 q = p / r;
  float rho = length(q);
  vec3 shade = c1 * 0.21;
  float a = atan(q.y, q.x + 0.00001);
  float tooth = max(0.0, 1.0 - 3.0 * abs(fract(a * 2.864789 + 0.5) - 0.5));
  float crown = smoothstep(0.28, 0.49, abs(sin(a)));
  float tip = tooth * crown * p_quill * puff;
  float skin = (rho - 1.0 - tip) * r.y;

  // A ribbed fan narrows at its hinge as the flank rounds out.
  vec2 tail = vec2(-p.x - r.x * 0.82, p.y - 0.04);
  tail.y -= p_beat * tail.x * 0.30;
  float reach = 0.44 - 0.075 * puff;
  float edge = length(tail * vec2(1.0, 0.72)) - reach + 0.047 * exp(-65.0 * tail.y * tail.y);
  float fan = max(max(-tail.x, abs(tail.y) - 0.045 - tail.x * (0.53 + 0.12 * p_beat)), edge);
  float rib = abs(sin(10.0 * atan(tail.y, max(0.001, tail.x + 0.07))));
  vec3 fin = mix(c1 * 0.6, c2, 0.86 * smoothstep(0.16, 0.60, rib));
  fin = mix(fin, c0, fillw(-edge - 0.057, 0.09));

  float flank = q.y + 0.31 - 0.33 * q.x * q.x - 0.12 * q.x;
  float belly = fillw(flank * r.y, 0.15);
  vec3 back = mix(c0, c1, smoothstep(0.30, 1.04, q.y - 0.25 * q.x));
  vec3 body = mix(back, c2, belly);
  float rim = smoothstep(0.64, 1.0, rho - q.y * 0.15 + q.x * 0.07);
  body = mix(body, c1, 0.35 * rim);
  body = mix(body, c2, smoothstep(0.97, 1.1, rho));

  // Stagger the scale rows and leave the cheek clear.
  vec2 grid = vec2(q.x + 0.18, q.y - 0.12) / vec2(0.39, 0.32);
  grid.x += mod(floor(grid.y + 0.5), 2.0) * 0.5;
  vec2 spot = fract(grid + 0.5) - 0.5;
  float fleck = length(spot * vec2(1.0, 0.83)) - 0.198 * p_spots;
  float mask = smoothstep(0.19, 0.39, flank) * (1.0 - smoothstep(0.12, 0.30, q.x)) * (1.0 - smoothstep(0.84, 0.98, rho));
  mask *= smoothstep(0.125, 0.19, length(p - vec2(-0.16, -0.033)));
  body = mix(body, shade, mask * fillw(fleck, 0.14) * 0.81);
  float shine = abs(length(q - vec2(0.06, -0.04)) - 0.86) - 0.032;
  body = mix(body, c2, fillw(shine, 0.06) * smoothstep(0.65, 0.84, q.y));

  // Paddle a small scalloped fin across the near side.
  vec2 wing = vec2(-p.x - 0.032, p.y + 0.016);
  wing.y -= (0.44 * p_beat - 0.21) * wing.x;
  float vane = max(length(wing * vec2(1.0, 0.86)) - 0.269, abs(wing.y) - 0.023 - wing.x * 0.42);
  vane = max(-wing.x, vane);
  vec3 web = mix(c1, c2, 0.70 * smoothstep(0.018, 0.052, abs(wing.y)));
  body = mix(body, mix(shade, web, fillw(vane + 0.017, 0.08)), fillw(vane, 0.12));

  vec2 eye = p - r * vec2(0.53, 0.29);
  float iris = length(eye) - (0.104 + 0.029 * puff);
  body = mix(body, shade, fillw(iris, 0.1));
  body = mix(body, c2, fillw(iris + 0.019, 0.09));
  vec2 pupil = eye - vec2(0.021, 0.012);
  body = mix(body, shade * 0.38, fillw(length(pupil) - 0.066 - 0.012 * puff, 0.08));
  body = mix(body, c2, fillw(length(pupil - vec2(0.023, 0.028)) - 0.026, 0.045));
  vec2 lip = p - vec2(r.x, 0.006);
  float beak = ovalFish(lip, vec2(0.077, 0.059 * p_gape));
  vec3 lips = mix(c2, shade, fillw(ovalFish(lip - vec2(0.025, 0.0), vec2(0.034, 0.035 * p_gape)), 0.05));
  body = mix(body, lips, fillw(beak, 0.07));
  float head = min(skin, beak);
  float d = min(head, fan);
  vec3 paint = mix(fin, body, fillw(head, 0.10));
  return vec4(inked(paint, d * 1.65), fillw(d, 0.18));
}`,
});
