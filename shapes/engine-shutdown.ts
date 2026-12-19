import { defineShape } from '../core/define.ts';

// Overhead bodywork. The near and far sides share one folded coordinate.
export const parkedCoupe = defineShape({
  name: 'parked-coupe',
  about: 'A parked coupe with swept glass, wheel arches and recessed lamps, facing right.',
  params: { charge: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = abs(uv.y);
  float waist = 0.74 + 0.055 * smoothstep(0.18, 0.56, abs(x));
  vec2 q = vec2(abs(x) - 0.67, y * 0.58 - (waist * 0.58 - 0.2));
  float shell = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.2;
  float wheel = max(abs(abs(x) - 0.56) - 0.154, abs(y - 0.777) * 0.58 - 0.055);
  float mirror = length(vec2(x - 0.235, (y - 0.798) * 0.58)) - 0.074;
  float pipe = max(abs(x + 0.886) - 0.078, abs(uv.y + 0.48) * 0.58 - 0.056);
  float d = min(min(shell, wheel), min(pipe, mirror));
  float crown = smoothstep(0.76, 0.82, y + 0.58 * x * x);
  vec3 paint = mix(c0, c1, 0.18 + 0.53 * crown);
  float bonnet = abs(y - 0.36 - 0.15 * x) + max(0.47 - x, 0.0) * 2.0;
  paint = mix(paint, c2, 0.48 * fillw(bonnet - 0.026, 0.07));
  float canopy = max(abs(x + 0.07) + 0.28 * y * y - 0.537, (y - 0.64) * 0.58);
  float roof = max(abs(x + 0.119) + 0.085 * y * y - 0.276, (y - 0.453) * 0.58);
  float post = abs(x + 0.075 + 0.03 * y) - 0.028;
  float glass = max(canopy, max(-roof, -post));
  vec3 tint = mix(c1 * 0.33, c1, smoothstep(-0.5, 0.64, uv.y));
  tint = mix(tint, c2, 0.56 * fillw(abs(x - 0.338 + 0.24 * uv.y) - 0.033, 0.065));
  paint = mix(paint, tint, fillw(glass, 0.21));
  paint = mix(paint, mix(c2, c0, 0.18), fillw(roof, 0.16));
  paint = mix(paint, c1, 0.55 * fillw(abs(roof) - 0.016, 0.045));
  float sockets = max(abs(x - 0.782) - 0.056, abs(y - 0.497) * 0.58 - 0.104);
  float grille = max(abs(x - 0.819) - 0.031, (y - 0.24) * 0.58);
  paint = mix(paint, c1 * 0.42, fillw(min(sockets, grille), 0.11));
  float tail = max(abs(x + 0.79) - 0.036, abs(y - 0.44) * 0.58 - 0.117);
  paint = mix(paint, mix(c1, c2, p_charge), fillw(tail, 0.1));
  paint = mix(c1 * 0.46, paint, fillw(shell, 0.18));
  paint *= 0.68 + 0.32 * p_charge;
  return vec4(inked(paint, 1.48 * d), fillw(d, 0.26));
}`,
});

export const dippedBeam = defineShape({
  name: 'dipped-beam',
  about: 'A dipped cone with a curved cutoff and a narrow central throw.',
  params: { throat: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  float s = (uv.x + 0.80) / 1.80;
  float w = mix(p_throat, 0.87, max(s, 0.0));
  float a = abs(uv.y) / w;
  float cap = s + 0.175 * a * a;
  float d = max(max(abs(uv.y) - w, 1.8 * (cap - 0.91)), -1.8 * s + 0.08 * a * a);
  float hot = 1.0 - smoothstep(0.05, 0.84, a + 0.45 * s);
  vec3 col = mix(c0, c1, smoothstep(0.03, 0.96, s));
  col = mix(col, c2, 0.68 * hot);
  float ramp = (1.0 - smoothstep(0.03, 0.97, cap)) * (1.0 - smoothstep(0.18, 1.0, a));
  if (EDGE < 0.2) {
    col = mix(c0, c1, smoothstep(0.60, 0.64, cap));
    col = mix(col, c2, fillw(a + 0.59 * s - 0.7, 0.06));
    return vec4(col, fillw(d, 0.29));
  }
  return vec4(col, ramp * fillw(d, 0.29));
}`,
});
