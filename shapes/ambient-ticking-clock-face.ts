import { defineShape } from '../core/define.ts';

export const clockCase = defineShape({
  name: 'ticking-clock-case',
  about: 'A turned metal bezel with two polished edges and an inset lip.',
  params: { lip: 0.78 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.945;
  float sun = dot(uv, vec2(-0.53, 0.85));
  float band = (r - p_lip) / (0.945 - p_lip);
  vec3 metal = c1 * (0.72 + 0.28 * sun);
  metal = mix(metal, c2, stroke(band - 0.72, 0.16) * (0.52 + 0.45 * sun));
  metal = mix(metal, c0 * 0.42, stroke(band - 0.42, 0.11));
  metal = mix(metal, c2, stroke(band - 0.17, 0.12) * (0.62 - 0.35 * sun));
  metal = mix(c0 * 0.27, metal, smoothstep(0.0, 0.12, band));
  return vec4(inked(metal, d * 1.7), fillw(d, 0.15));
}`,
});

export const clockLight = defineShape({
  name: 'ticking-clock-light',
  about: 'A face backlight that catches first around the spindle and dies away at the rim.',
  params: { pulse: 1, lip: 0.78 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / p_lip;
  float r = length(q);
  float pool = 1.0 - smoothstep(0.1, 1.15, length(q - vec2(-0.12, 0.16)));
  float power = clamp(p_pulse * (0.66 + 0.5 * pool), 0.0, 1.0);
  vec3 paint = mix(c0 * 0.86, c1, 0.24 + pool * 0.2 + power * 0.41);
  paint = mix(paint, c2, 0.12 + 0.09 * pool + power * 0.39);
  // A raised chapter ring keeps its deeper enamel colour even in the flash.
  float track = smoothstep(0.748, 0.76, r);
  paint = mix(paint, c0 * (0.87 + 0.13 * power), 0.86 * track);
  paint = mix(paint, c1, 0.78 * stroke(r - 0.754, 0.012));
  // On light backdrops the theme can supply a dark core. Brighten the enamel itself too.
  float headroom = 1.0 - max(paint.r, max(paint.g, paint.b));
  paint *= 0.87 + power * (0.29 + 1.35 * headroom);
  paint *= 1.0 - 0.32 * smoothstep(0.88, 1.0, r);
  return vec4(paint, fillw(length(uv) - p_lip, 0.1));
}`,
});

export const clockPrint = defineShape({
  name: 'ticking-clock-print',
  about: 'Minute graduations, twelve applied hour batons and geometric quarter-hour numerals.',
  params: { lip: 0.78, divisions: 60 },
  glsl: `float clockBar(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(v - a - ab * clamp(dot(v - a, ab) / dot(ab, ab), 0.0, 1.0));
}
float clockSix(vec2 v) {
  float bowl = abs(length(v + vec2(0.0, 0.033)) - 0.042);
  return min(bowl, clockBar(v, vec2(-0.037,-0.012), vec2(0.017,0.076)));
}
vec4 shape(vec2 uv) {
  vec2 q = uv / p_lip;
  float r = length(q);
  float a = atan(q.x, q.y + 0.00001);
  float minor = abs(fract(a * p_divisions / 6.2831853 + 0.5) - 0.5) * 6.2831853 / p_divisions;
  float major = abs(fract(a * 1.9098593 + 0.5) - 0.5) * 0.5235988;
  float ticks = max(minor - max(0.011, PIXEL * 0.64), abs(r - 0.913) - 0.031);
  float batons = max(major - 0.037, abs(r - 0.869) - 0.075);
  vec2 v = q - vec2(0.0, 0.645);
  float upper = clockBar(v, vec2(-0.077,-0.074), vec2(-0.077,0.074));
  upper = min(upper, clockBar(v, vec2(-0.106,0.047), vec2(-0.077,0.074)));
  vec2 z = v - vec2(0.047, 0.029);
  float two = max(abs(length(z) - 0.046), -z.y);
  two = min(two, clockBar(z, vec2(0.046,0.0), vec2(-0.047,-0.103)));
  two = min(two, clockBar(z, vec2(-0.047,-0.103), vec2(0.048,-0.103)));
  vec2 right = vec2(q.x - 0.64, abs(q.y) - 0.038);
  float three = max(abs(length(right) - 0.038), -right.x);
  three = min(three, length(vec2(max(abs(right.x + 0.021) - 0.021, 0.0), abs(right.y) - 0.038)));
  float nums = min(min(upper, two), min(three, min(clockSix(q + vec2(0.0, 0.645)), clockSix(-q - vec2(0.645, 0.0)))));
  float digits = nums - max(0.022, PIXEL * 0.64);
  float d = min(digits, min(ticks, batons));
  vec3 paint = mix(c0 * 0.23, c1, fillw(batons + 0.012, 0.018));
  paint = mix(paint, c2, fillw(batons + 0.023, 0.01) * step(0.884, r));
  return vec4(paint, fillw(d, 0.024));
}`,
});

export const clockHands = defineShape({
  name: 'ticking-clock-hands',
  about: 'Two faceted lance hands, a counterweighted ticking needle and the rivet through them.',
  params: { lip: 0.78, hour: -1, angle: 0, reach: 0.85, weight: 1, shade: 0 },
  glsl: `vec2 clockLocal(vec2 v, float a) {
  vec2 axis = vec2(sin(a), cos(a));
  return vec2(dot(v, vec2(axis.y, -axis.x)), dot(v, axis));
}
float clockLance(vec2 v, float reach, float w) {
  float tip = smoothstep(reach * 0.68, reach, v.y);
  return max(abs(v.x) - w * (1.0 - tip * 0.92), max(-0.10 - v.y, v.y - reach));
}
vec4 shape(vec2 uv) {
  vec2 q = uv / p_lip - p_shade * vec2(0.48, -0.87);
  vec2 h = clockLocal(q, p_hour);
  vec2 m = clockLocal(q, 1.047198);
  vec2 n = clockLocal(q, p_angle);
  float hour = clockLance(h, 0.48, 0.052 * p_weight);
  float minute = clockLance(m, 0.74, 0.037 * p_weight);
  float needle = max(abs(n.x) - max(0.015 * p_weight, PIXEL * 0.58), max(-n.y - 0.235, n.y - p_reach));
  needle = min(needle, length(n + vec2(0.0,0.224)) - 0.046 * p_weight);
  float hub = length(q) - 0.092 * p_weight;
  float d = min(min(hour, minute), min(needle, hub));
  vec3 paint = mix(c0 * 0.19, c0 * 0.54, step(0.0, mix(h.x, m.x, step(minute, hour))));
  paint = mix(paint, c1, fillw(needle, 0.018));
  paint = mix(paint, c0 * 0.24, fillw(hub, 0.04));
  paint = mix(paint, c1, fillw(hub + 0.026, 0.03));
  paint = mix(paint, c2, fillw(length(q - vec2(-0.012,0.012)) - 0.025, 0.02));
  if (p_shade > 0.0) {
    paint = mix(c0, c1, 0.42);
    d = max(d, length(uv) / p_lip - 0.977);
  }
  return vec4(paint, fillw(d - 0.009, 0.026 + p_shade));
}`,
});
