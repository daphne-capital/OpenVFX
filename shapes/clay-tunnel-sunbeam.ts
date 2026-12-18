import { defineShape } from '../core/define.ts';

/** One bank in cross section. The inner lip stays put as the bank recedes. */
export const clayBank = defineShape({
  name: 'clay-bank',
  about: 'A scalloped clay bank with compressed sediment bands and small exposed inclusions.',
  params: { side: 1, phase: 0, wear: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y * p_side;
  float t = x * 4.0 + p_phase;
  float fold = sin(2.4*t) + 0.45*sin(5.1*t + 1.3) + 0.23*sin(11.0*t);
  float lip = -0.73 + p_wear * (0.062*fold + 0.07*(vnoise(vec2(t*9.0, p_phase))-0.5));
  float crown = 0.56 + 0.19*sin(1.7*t) + 0.14*fold + 0.14*vnoise(vec2(t*6.0,2.1));
  float endCap = (abs(x) - 0.91 + 0.044*y + 0.014*fold) * 6.0;
  float d = max(max(lip-y, y-crown), endCap + 0.21*y*y);
  float depth = y-lip;
  float seam = depth - 0.10*sin(2.1*t+y) + 0.09*fold;
  float clay = 0.32 + 0.24*step(0.36,seam) - 0.31*step(0.78,seam) + 0.18*step(1.06,seam);
  vec2 cell = vec2(14.0*t, 9.0*seam);
  float fleck = step(0.77, hash21(floor(cell))) * (1.0-smoothstep(0.20,0.34,length(fract(cell)-0.5)));
  vec3 earth = mix(c1, c0, clay + 0.27*fleck) * (0.68 - 0.23*smoothstep(0.0,1.4,depth));
  float rim = 1.0-smoothstep(0.17,0.21,depth + 0.035*sin(t*7.0));
  vec3 face = mix(earth, mix(c0,c2,0.72), rim);
  return vec4(inked(face,d),fillw(d,0.23));
}`,
});

/** An elongated reflection and its scattered light share the same footprint. */
export const sunPatch = defineShape({
  name: 'clay-sun-patch',
  about: 'A hot strip of reflected sunlight with a broader pool of scattered light.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float d = length(uv * vec2(1.0, 2.4)) - 0.51;
  float spot = fillw(d,0.25);
  float spill = EDGE * 0.68 * halo(length(uv),0.43);
  vec3 strip = mix(c1,c0,smoothstep(-0.36,0.0,d));
  return vec4(mix(c2,inked(strip,d),spot), max(spot,spill));
}`,
});
