// A rocking Moon: a lit sphere whose face passes through a month of phases while it librates, so craters near its
// edge tip into view and slip out again. Everything is drawn on the sphere's own coordinates (longitude and latitude
// of the surface point after undoing the rocking), so a crater really foreshortens and a mare really slides.
//
// One shape draws three parts, chosen by `part`: 0 the body (face, maria, small craters, limb), 1 one named crater
// near the edge with its rim and rays, 2 the twilight glow along the terminator. Every animated term reads U and
// repeats a whole number of times per layer period, never T or SEED, so a loop shows no jump at the seam.
import { defineShape } from '../core/define.ts';

export const cosmicMoon = defineShape({
  name: 'cosmic-moon',
  about:
    'A rocking Moon with phases. part 0: face (c0 lit ground, c1 highlights, c2 maria and the dark side); part 1: one ' +
    'named crater near the limb (c0 its rays, c1 its rim, c2 its floor); part 2: twilight along the terminator (c0). ' +
    'radius is the sphere as a fraction of the quad half-size.',
  params: {
    radius: 0.8,
    /** Phases passed per period (rounded): 1 is one whole month. */
    months: 1,
    /** Where in the month it starts, in turns. */
    phase: 0.1,
    /** Largest rocking angle, in degrees. */
    lib: 22,
    /** Rocking cycles per period (rounded). */
    rate: 2,
    /** Roughness of the edge, 0 is a clean circle. */
    relief: 1,
    /** Size of the named crater and of every crater. */
    crater: 1,
    /** Amount of small craters, 0 for none. */
    craters: 1,
    /** Strength of the dark maria. */
    mare: 1,
    /** How much of the unlit side shows (earthshine). */
    earth: 1,
    /** 1 draws with no see-through paint, for flat themes. */
    solid: 0,
    /** 0 body, 1 the named crater, 2 the twilight band. */
    part: 0,
  },
  glsl: `
// view space to the Moon's own coordinates: undo the turn about the vertical axis, then the nod.
vec3 moonBody(vec3 v, float yaw, float tilt) {
  float cy = cos(yaw), sy = sin(yaw);
  v = vec3(v.x * cy - v.z * sy, v.y, v.x * sy + v.z * cy);
  float ct = cos(tilt), st = sin(tilt);
  return vec3(v.x, v.y * ct + v.z * st, -v.y * st + v.z * ct);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float lr = max(1.0, floor(p_rate + 0.5));
  float mo = max(1.0, floor(p_months + 0.5));
  float yaw = radians(p_lib) * sin(TURN * U * lr);
  float tilt = radians(p_lib) * 0.6 * sin(TURN * U * lr + 1.3);
  float a = TURN * (U * mo + p_phase);
  vec3 sd = vec3(sin(a), 0.0, -cos(a));                    // the sun: behind at 0 (new), in front at half (full)

  // The edge is rough where the limb passes over mountains: noise on the surface point that sits on the edge.
  float len = length(uv);
  float th = atan(uv.y, uv.x);
  vec3 lb = moonBody(vec3(cos(th), sin(th), 0.0), yaw, tilt);
  float bump = vnoise(vec2(atan(lb.x, lb.z) * 3.0, lb.y * 5.0) + PLAY * 9.0) - 0.5;
  float R = p_radius * (1.0 + 0.03 * p_relief * bump * 2.0);
  float d = len - R;
  vec2 s = uv / R;
  float r2 = min(dot(s, s), 1.0);
  vec3 n = vec3(s, sqrt(1.0 - r2));
  vec3 b = moonBody(n, yaw, tilt);
  vec3 sb = moonBody(sd, yaw, tilt);
  float lon = atan(b.x, b.z);
  float lat = asin(clamp(b.y, -1.0, 1.0));
  float body = fill(d);
  float lit = dot(n, sd);
  float w = 0.03 + 0.2 * EDGE;
  float L = smoothstep(-w, w, lit);

  if (p_part > 1.5) {
    // Twilight: a warm band on the lit side of the terminator.
    float x = (lit - 0.06) / 0.17;
    float soft = exp(-x * x) * smoothstep(-0.14, -0.02, lit);
    float hard = step(abs(lit - 0.05), 0.03);
    float a2 = body * mix(soft * 0.6, hard, S);
    return vec4(mix(c0, c1, 0.2), a2);
  }

  if (p_part > 0.5) {
    // The named crater near the limb, at 76 degrees east and 14 north, its size in radians of arc.
    vec3 C = vec3(cos(0.244) * sin(1.326), sin(0.244), cos(0.244) * cos(1.326));
    float rho = 0.32 * p_crater;
    float facing = step(0.02, dot(b, C));
    vec3 pole = vec3(0.0);
    pole.y = 1.0;
    vec3 e1 = normalize(cross(pole, C));
    vec3 e2 = cross(C, e1);
    vec2 loc = vec2(dot(b, e1), dot(b, e2)) / rho;
    float q = length(loc);
    vec2 sl = normalize(vec2(dot(sb, e1), dot(sb, e2)) + 1e-4);
    float vis = body * facing * mix(mix(0.45, 1.0, L), 1.0, S);
    float floorM = 1.0 - smoothstep(0.86, 1.0, q);
    float rim = smoothstep(0.8, 0.96, q) * (1.0 - smoothstep(1.0, 1.2, q));
    float wall = -dot(loc / max(q, 1e-3), sl) * smoothstep(0.3, 0.95, q);
    float peak = 1.0 - smoothstep(0.0, 0.2, q);
    // Rays thrown out of the crater, long and thin.
    float ph = atan(loc.y, loc.x);
    float rays = pow(0.5 + 0.5 * cos(ph * 9.0 + PLAY * 6.0), 5.0) * smoothstep(1.1, 1.7, q) * (1.0 - smoothstep(1.9, 3.6, q));
    vec4 o = vec4(c0, rays * 0.55 * vis * (1.0 - S * 0.4));
    float fa = floorM * vis * mix(0.55, 0.8, S) * (0.55 + 0.25 * wall);
    o = vec4(mix(o.rgb, c2, fa / max(o.a + fa - o.a * fa, 1e-3)), o.a + fa - o.a * fa);
    float ra = clamp(rim * (0.55 + 0.4 * wall) + peak * 0.5 * floorM, 0.0, 1.0) * vis;
    o = vec4(mix(o.rgb, c1, ra / max(o.a + ra - o.a * ra, 1e-3)), o.a + ra - o.a * ra);
    return vec4(inked(o.rgb, d), o.a);
  }

  // Ground: from the deep colour on the dark side to the pale one in full light.
  float br = mix(mix(0.1 * p_earth, 0.2, S), 0.7 + 0.3 * clamp(lit, 0.0, 1.0), L);
  vec3 col = mix(c2, c0, clamp(br, 0.0, 1.0));
  // Maria: broad dark seas fixed to the surface.
  float sea = smoothstep(0.5, 0.58, fbm(vec2(lon, lat * 1.5) * 1.5 + PLAY * 20.0));
  col = mix(col, c2, clamp(sea * p_mare * 0.55, 0.0, 1.0) * mix(0.5 + 0.5 * L, 1.0, S));
  // Small craters in cells of longitude and latitude; each a dark floor with a bright lit rim.
  vec2 g = vec2(lon, lat) * 2.4 + PLAY * 13.0;
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  float have = step(hash21(cell + 1.7), 0.18 + 0.35 * clamp(p_craters, 0.0, 2.0)) * step(0.02, p_craters);
  vec2 jit = (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5) * 0.36;
  float rad = (0.12 + 0.16 * hash21(cell + 11.3)) * p_crater;
  vec2 dv = f - jit;
  float q = length(dv) / rad;
  vec2 sl = normalize(sd.xy + vec2(1e-4, 0.0));
  float cw = -dot(dv / max(length(dv), 1e-3), sl) * smoothstep(0.3, 0.95, q);
  float cf = (1.0 - smoothstep(0.82, 1.0, q)) * have;
  float cr = smoothstep(0.78, 0.95, q) * (1.0 - smoothstep(1.0, 1.25, q)) * have;
  float lim = smoothstep(0.0, 0.25, 1.0 - sqrt(r2));     // fade the craters out toward the very edge
  col = mix(col, c2, cf * lim * mix(0.5 + 0.4 * L, 0.9, S));
  col = mix(col, c1, cr * lim * L * clamp(0.25 + 0.4 * cw, 0.0, 1.0));
  // Where the sun stands high the ground warms toward c1.
  col = mix(col, c1, 0.32 * smoothstep(0.5, 1.0, lit) * L);
  // The lit limb gleams a little.
  col = mix(col, c1, smoothstep(0.86, 1.0, sqrt(r2)) * L * 0.4);

  // A thin bright line round the unlit edge, so the whole disc reads in a glowing style as well as its crescent.
  float limbLine = stroke(d + 0.015, 0.01) * 0.6;
  col = mix(col, c1, limbLine * (1.0 - L) * (1.0 - S));
  float aSoft = max(body * mix(clamp(0.4 * p_earth, 0.0, 1.0), 1.0, L), body * limbLine);
  float aSolid = body * (p_earth > 0.05 ? 1.0 : L);
  return vec4(inked(col, d), mix(aSoft, aSolid, S));
}`,
});
