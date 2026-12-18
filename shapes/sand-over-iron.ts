import { defineShape } from '../core/define.ts';

/** A foreshortened plate with a sheared top, clipped corners and a rolled front edge. */
export const ironBed = defineShape({
  name: 'sand-iron-bed',
  about: 'Brushed iron with four domed rivets and a bright chamfer along the front lip.',
  params: { depth: 0.16, neutral: 1, gleam: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = max(uv.y, -0.63);
  vec2 q = vec2(uv.x - 0.14 * y, y);
  vec2 b = abs(q) - vec2(0.84, 0.63);
  float face = max(max(b.x, b.y), b.x + 0.54*b.y + 0.065);
  float top = max(uv.y - 0.63, -0.63 - uv.y - p_depth);
  float d = max(max(b.x, top), b.x + 0.54*top + 0.065);
  float brush = vnoise(vec2(5.0*q.x, 105.0*y + 11.0*PLAY));
  float reflection = max(0.0, 1.0 - abs(q.x + 0.27*y - p_gleam)*2.3);
  float shine = 0.21 + 0.24*reflection + 0.11*brush + 0.06*y;
  shine += 0.37*fillw(abs(face + 0.038)-0.011, 0.025);
  shine -= 0.13*fillw(abs(face + 0.075)-0.009, 0.02);
  if (uv.y < -0.63) shine = 0.09 + 0.09*reflection + 0.21*step(-0.657,uv.y);
  vec2 stud = (abs(q) - vec2(0.7,0.405))*vec2(1.0,0.6);
  float r = length(stud);
  float cap = 0.29 + 0.38*clamp(0.5 + sign(q.y)*stud.y*14.0 - sign(q.x)*stud.x*7.0, 0.0, 1.0);
  shine = mix(shine, 0.055, fillw(r-0.066,0.09));
  shine = mix(shine, cap, fillw(r-0.048,0.07));
  vec3 bright = max(c1,c2);
  vec3 metal = mix(0.24*c0, bright, clamp(shine,0.0,1.0));
  float grey = 0.3*metal.r + 0.59*metal.g + 0.11*metal.b;
  vec3 brushed = mix(metal, vec3(grey), 0.82);
  // On painted iron the base, reflection and bevel take separate enamel colours.
  vec3 enamel = mix(c0, c2, smoothstep(0.19,0.4,shine));
  enamel = mix(enamel, c1, smoothstep(0.34,0.54,shine));
  metal = mix(enamel * (0.62 + 0.45*shine), brushed, p_neutral);
  return vec4(inked(metal,d*1.9),fillw(d,0.14));
}`,
});

/** Packets travelling along neighbouring lanes leave narrow streaks of bare iron between them. */
export const sandSheet = defineShape({
  name: 'sand-iron-drift',
  about: 'Wind-combed banks of fine grains with a porous edge and flecks of mineral colour.',
  params: { travel: 0, bank: 0.45, curl: 0.1, seed: 0, grit: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.14*uv.y;
  float a = x - p_travel;
  float y = uv.y + p_curl * (sin(4.6*x - 2.1*p_travel + p_seed) + 0.45*sin(7.0*a + p_seed));
  float lane = vnoise(vec2(2.1*a, 10.0*y+p_seed));
  float stream = vnoise(vec2(3.5*a, 36.0*y+p_seed));
  float grain = hash21(floor(vec2(a,y*0.6)*p_grit*82.0));
  float ripple = 0.15*sin(10.0*y+p_seed) + 0.19*(lane-0.5) + 0.11*sin(17.0*y-1.7*p_seed);
  float front = abs(a - ripple - 0.07) - 0.55;
  float margin = max(abs(x)-0.83, abs(y) - p_bank*(0.72 + 0.6*lane));
  float d = max(abs(uv.y) - 0.616 + 0.065*(0.5-grain),
                max(margin, front) + 0.21*(0.52-stream) + 0.17*(0.5-grain) + 0.07*(0.5-lane));
  d = max(d, abs(x) - 0.835 + 0.045*(0.5-grain));
  float lightness = clamp(0.65*lane + 0.35*stream + 0.5*grain - 0.18,0.0,1.0);
  vec3 sand = mix(c1*0.52, c0, smoothstep(0.0,0.62,lightness));
  sand = mix(sand,c2,0.73*smoothstep(0.75,1.0,lightness));
  return vec4(inked(sand, d*5.0),fillw(d,0.035));
}`,
});
