import { defineShape } from '../core/define.ts';

export const stretchingBird = defineShape({
  name: 'stretching-bird',
  about: 'A bird viewed from behind, with its head turned and pinions fanned.',
  params: { spread: 1, side: 1, shear: 0, face: 1 },
  glsl: `float feather(vec2 q, vec2 a, vec2 b, float base, float tip) {
  vec2 v = b - a;
  float h = clamp(dot(q - a, v) / dot(v, v), 0., 1.);
  return length(q - a - h * v) - mix(base, tip, h);
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x * (p_side < 0. ? 1.2 : 1.), uv.y * p_side);
  q.x -= (q.y + .91) * p_shear;
  vec2 r = vec2(abs(q.x), q.y);
  float bird = length((q - vec2(0., -.31)) * vec2(1., .44)) - .157;
  bird = min(bird, feather(q, vec2(0.,-.20), vec2(.015*p_face,.32), .103,.070));
  bird = min(bird, length((q - vec2(.022*p_face, .315)) * vec2(1., .74)) - .108);
  bird = min(bird, feather(vec2(q.x * p_face, q.y), vec2(.10,.33), vec2(.286,.29), .044, .003));
  bird = min(bird, feather(r, vec2(.042,-.50), vec2(.066,-.90), .026,.021));
  bird = min(bird, feather(r, vec2(.063,-.884), vec2(.125,-.915), .028,.009));
  float s = p_spread;
  vec2 root = vec2(.08,-.19);
  vec2 elbow = vec2(.22 + s*.16, -.14 + s*.39);
  vec2 wrist = vec2(.22 + s*.39, -.27 + s*.61);
  float wing = feather(r, root, elbow, .147, .15);
  wing = min(wing, feather(r, elbow, wrist, .15, .135));
  wing = min(wing, feather(r, vec2(.13,-.345), wrist - vec2(.04,.16), .14,.16));
  for(int i=0;i<6;i++) {
    float j = float(i)/5.;
    vec2 end = vec2(.19 + .10*j + s*(.48 + .45*j - .37*j*j), -.57 + s*1.43 - j*(.23+.67*s));
    wing = min(wing, feather(r, wrist - vec2(.064*j,.22*j), end, .113, .019));
  }
  float d = min(bird, wing);
  float rim = smoothstep(-.055,.0,d) * smoothstep(-.14,.38,r.y);
  vec3 col = mix(c0, c1, rim * .64);
  return vec4(inked(col, d*2.4), fillw(d,.12));
}`,
});

export const sinkingSun = defineShape({
  name: 'sinking-sun',
  about: 'Sun with narrow breaks for distant clouds, dipping below the horizon.',
  params: { horizon: -0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float d = max(length(uv)-.89, p_horizon-uv.y);
  d = max(d, .029-abs(uv.y+.25));
  d = max(d, .016-abs(uv.y+.43));
  vec3 col = mix(c0, c1, smoothstep(-.68,.57,uv.y));
  return vec4(inked(col,d*2.), fillw(d,.39));
}`,
});

export const eveningWater = defineShape({
  name: 'evening-water',
  about: 'Shimmering horizontal streaks along the path of reflected sunlight.',
  params: { rows: 12, drift: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float band = (uv.y + .9) / 1.8 * p_rows;
  float i = floor(band);
  float a = hash21(vec2(i,PLAY));
  float x = uv.x + (.13 - .26*a) * sin(p_drift+37.*a);
  float span = .59 + .13 * a + .06*uv.y;
  float d = max(abs(x)-span, (abs(fract(band)-.5)-.435)/p_rows*1.8);
  d = max(d,abs(uv.y)-.9);
  float glint = smoothstep(.33,.68,abs(x)+a*.16);
  vec3 col = mix(mix(c0,c1,glint),c2,.34*a);
  return vec4(inked(col,d*5.),fillw(d,.09));
}`,
});
