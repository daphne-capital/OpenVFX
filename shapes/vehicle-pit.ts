// Shapes for a pit stop seen from above: the car, its four wheels and the signal light over it.
import { defineShape } from '../core/define.ts';

const OVER = `vec4 over(vec4 top, vec4 bot) {
  float a = top.a + bot.a * (1.0 - top.a);
  return vec4((top.rgb * top.a + bot.rgb * bot.a * (1.0 - top.a)) / max(a, 0.0001), a);
}
`;

/**
 * A single-seat race car from above, nose up the picture: a tapering body with a centre stripe and a cockpit, and a
 * wing at each end. The wheels are not part of it (see `pitWheels`). c0 is the livery, c1 the stripe and wings, c2 the cockpit
 * and wings.
 */
export const pitCar = defineShape({
  name: 'pit-car',
  about: 'A race car seen from above, nose up, without its wheels: body, stripe, cockpit and two wings (c0 livery, c1 stripe and wings, c2 cockpit).',
  params: { lit: 1 },
  glsl: `${OVER}vec4 shape(vec2 uv) {
  vec2 q = uv;
  float bw = 0.3;
  float bl = 0.78;
  float t = clamp(q.y / bl, -1.0, 1.0);
  float w = bw * mix(mix(0.75, 1.2, smoothstep(-0.9, -0.3, t)), 0.28, smoothstep(0.25, 0.85, t));
  float dBody = max(abs(q.x) - w, max(q.y - bl, -q.y - bl * 0.88));
  float dCock = max(abs(q.x) - 0.1, abs(q.y + 0.08) - 0.22);
  dCock = min(dCock, length(vec2(q.x * 1.3, q.y - 0.14)) - 0.1);
  float dFront = max(abs(q.x) - 0.66, abs(q.y - 0.82) - 0.045);
  float dRear = max(abs(q.x) - 0.5, abs(q.y + 0.8) - 0.065);
  float dStripe = max(abs(q.x) - 0.075, max(q.y - bl, -q.y - bl * 0.88));
  float aWings = max(fillw(dFront, 0.05), fillw(dRear, 0.06));
  float dWing = min(dFront, dRear);
  vec4 acc = vec4(inked(c1, dWing), aWings);
  vec3 bodyCol = inked(mix(c0, c2, 0.85 * smoothstep(-0.11, -0.06, dBody)), dBody);
  acc = over(vec4(bodyCol, fillw(dBody, 0.35)), acc);
  acc = over(vec4(c1, fillw(dStripe, 0.1) * fillw(dBody, 0.35)), acc);
  acc = over(vec4(inked(c2, dCock), fillw(dCock, 0.1)), acc);
  return acc;
}`,
});

/**
 * The car's wheels, up to four (front left, front right, rear left, rear right), each in its own place: `o0` to `o3`
 * are how far each has flown off its hub along the corner's diagonal (0 on the hub, 1 gone `far` away), `rot` the angle
 * the nuts and spokes have turned, `blur` how much of that turning is smeared, `trail` how much ghost trail a wheel
 * in flight drags behind it. c0 is the tyre, c1 the rim, c2 the nuts.
 */
export const pitWheels = defineShape({
  name: 'pit-wheels',
  about: 'Up to four wheels at the corners of a car: tyre, rim with spokes and five lug nuts, flying off along their diagonals with an optional ghost trail and spin blur.',
  params: { count: 4, hx: 0.34, hy: 0.28, rw: 0.1, lug: 0.5, far: 0.4, o0: 0, o1: 0, o2: 0, o3: 0, rot: 0, blur: 0, trail: 0 },
  glsl: `${OVER}vec4 shape(vec2 uv) {
  vec4 acc = vec4(0.0);
  float cell = 6.2831853 / 5.0;
  for (int k = 0; k < 4; k++) {
    float fk = float(k);
    float on = step(fk + 0.5, p_count);
    float sx = (k == 1 || k == 3) ? 1.0 : -1.0;
    float sy = k < 2 ? 1.0 : -1.0;
    float o = k == 0 ? p_o0 : (k == 1 ? p_o1 : (k == 2 ? p_o2 : p_o3));
    vec2 hub = vec2(sx * p_hx, sy * p_hy);
    vec2 dir = normalize(vec2(sx, sy * 0.7));
    for (int gi = 0; gi < 3; gi++) {
      float g = 2.0 - float(gi);
      float ghost = g > 0.5 ? step(0.02, p_trail) * step(0.04, o) : 1.0;
      float level = g > 0.5 ? 0.55 / g : 1.0;
      vec2 cc = hub + dir * p_far * o * (1.0 - min(0.9, p_trail * 0.3 * g));
      vec2 d0 = uv - cc;
      float r = length(d0);
      float a = atan(d0.y, d0.x);
      float dTyre = abs(r - p_rw * 0.82) - p_rw * 0.18;
      float dRim = r - p_rw * 0.66;
      float sp = abs(sin(2.5 * (a - p_rot)));
      float solid = mix(smoothstep(0.3, 0.55, sp), 0.8, p_blur);
      float sector = floor((a - p_rot) / cell + 0.5);
      float ca = sector * cell + p_rot;
      vec2 nut = vec2(cos(ca), sin(ca)) * p_rw * p_lug;
      float dNut = length(d0 - nut) - p_rw * 0.085;
      float dSmear = abs(r - p_rw * p_lug) - p_rw * 0.05;
      float w = on * ghost * level;
      vec4 wheel = vec4(inked(c0, dTyre), fillw(dTyre, p_rw * 2.0));
      wheel = over(vec4(inked(c1, dRim), fillw(dRim, p_rw * 2.0) * (0.3 + 0.7 * solid)), wheel);
      wheel = over(vec4(c2, fillw(dSmear, p_rw * 0.6) * p_blur * 0.6), wheel);
      wheel = over(vec4(c2, fillw(dNut, p_rw * 0.5) * (1.0 - p_blur)), wheel);
      wheel.a *= w;
      acc = over(wheel, acc);
    }
  }
  return acc;
}`,
});

/**
 * A pit-exit signal: three lamps side by side in a housing. `l0` (c0), `l1` (c1) and `l2` (c2) are how brightly each is lit,
 * 0 to 1; an unlit lamp is a dim glass.
 */
export const pitSignal = defineShape({
  name: 'pit-signal',
  about: 'A housing with three round lamps, each lit by its own level in its own colour.',
  params: { l0: 0, l1: 0, l2: 0 },
  glsl: `${OVER}vec4 shape(vec2 uv) {
  vec2 q = uv;
  float dHouse = max(abs(q.x) - 0.92, abs(q.y) - 0.34) - 0.06;
  float d0 = length(q - vec2(-0.6, 0.0)) - 0.24;
  float d1 = length(q - vec2(0.0, 0.0)) - 0.24;
  float d2 = length(q - vec2(0.6, 0.0)) - 0.24;
  vec4 acc = vec4(inked(INK * 1.3, dHouse), fill(dHouse));
  acc = over(vec4(mix(c0 * 0.25, c0, p_l0), fillw(d0, 0.25)), acc);
  acc = over(vec4(mix(c1 * 0.25, c1, p_l1), fillw(d1, 0.25)), acc);
  acc = over(vec4(mix(c2 * 0.25, c2, p_l2), fillw(d2, 0.25)), acc);
  float lamp = min(d0, min(d1, d2));
  float bloom = EDGE * 0.5 * halo(max(lamp, 0.0), 0.3) * max(p_l0, max(p_l1, p_l2));
  float lit = max(p_l0, max(p_l1, p_l2));
  vec3 glowCol = (c0 * p_l0 + c1 * p_l1 + c2 * p_l2) / max(p_l0 + p_l1 + p_l2, 0.001);
  acc = over(acc, vec4(glowCol, bloom * lit));
  return acc;
}`,
});
