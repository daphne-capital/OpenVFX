import { defineShape } from '../core/define.ts';

// A walking cycle anchored at the hips. The leading heel plants while the trailing toe lifts.
export const winterWalker = defineShape({
  name: 'winter-walker',
  about: 'Side view of a bundled walker with a knit hat, scarf, mittens and swinging boots.',
  params: { step: 0, swing: 0, bob: 0, scarf: 0 },
  glsl: `float gaitLine(vec2 v, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(v - a - ab * clamp(dot(v - a, ab) / dot(ab, ab), 0., 1.));
}
vec4 shape(vec2 uv) {
  vec2 v = uv - vec2(0., p_bob);
  float d = 2.;
  vec3 paint = c0;
  for (int i = 0; i < 2; i++) {
    float side = float(i) * 2. - 1.;
    float bend = max(0., side * p_swing);
    vec2 hip = vec2(-.035 + side * .05, -.17);
    vec2 foot = vec2(-.045 + side * (.055 + .315 * p_step), -.77 - p_bob + .145 * bend);
    vec2 knee = mix(hip, foot, .5) + vec2(.045 + .123 * bend, .02);
    float leg = min(gaitLine(v, hip, knee) - .092, gaitLine(v, knee, foot) - .072);
    float boot = gaitLine(v, foot, foot + vec2(.128, -.022 - .046 * bend)) - .081;
    if (min(boot, leg) < 0.) paint = mix(c0, c1, .37 * float(i));
    d = min(d, min(leg, boot));
  }
  vec2 neck = vec2(.042, .321);
  vec2 tail = vec2(-.468, .215 + p_scarf);
  vec2 fold = vec2(-.284, .324 - p_scarf * .57);
  float wool = min(gaitLine(v, neck, fold) - .061, gaitLine(v, fold, tail) - .046);
  if (wool < 0.) paint = c2;
  d = min(d, wool);
  float coat = gaitLine(v, vec2(-.042, -.134), vec2(.025, .19)) - .205 + v.y * .116;
  if (coat < 0.) paint = mix(c0, c1, smoothstep(-.13, .22, v.x + .08 * v.y));
  d = min(d, coat);
  vec2 elbow = vec2(-.08 - .156 * p_step, -.021 + .04 * p_swing);
  vec2 fist = elbow + vec2(.129 - .085 * p_step, -.115 - .058 * p_step);
  float sleeve = min(gaitLine(v, vec2(.01, .185), elbow), gaitLine(v, elbow, fist)) - .084;
  if (sleeve < 0.) paint = mix(c0, c1, .83);
  d = min(d, sleeve);
  float glove = length(v - fist) - .086;
  if (glove < 0.) paint = c2;
  d = min(d, glove);
  vec2 h = v - vec2(.077, .516);
  float face = min(length(h) - .195, length(h - vec2(.18, -.027)) - .052);
  if (face < 0.) paint = mix(c1, c2, .67);
  if (length(h - vec2(.124, .0)) < .024) paint = c0;
  d = min(d, face);
  float hat = min(max(length(h - vec2(-.029, .072)) - .224, .058 - h.y), length(h - vec2(-.094, .31)) - .066);
  if (hat < 0.) paint = c0;
  d = min(d, hat);
  float brim = gaitLine(h, vec2(-.209, .055), vec2(.175, .091)) - .055;
  float collar = gaitLine(v, vec2(-.139, .335), vec2(.195, .316)) - .072;
  if (min(brim, collar) < 0.) paint = c2;
  d = min(d, min(brim, collar));
  return vec4(inked(paint, d), fillw(d, .26));
}`,
});

export const breathWisp = defineShape({
  name: 'walking-breath-wisp',
  about: 'A tapered drift of condensation with a rolled upper lip and eroding edges.',
  params: { age: 0, curl: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = uv;
  v.y -= .15 * v.x + p_curl * (1. - .65 * abs(v.x)) * sin(3.35 * v.x - 4.5 * p_age + p_phase);
  vec2 field = v * vec2(2.9, 2.) + vec2(p_phase - 1.7 * p_age, p_phase + p_age);
  float n = fbm(field);
  float d = length(v * vec2(.96, 1.12 - .27 * v.x)) - .69;
  d += (.58 + .4 * p_age) * (.49 - n) + .25 * p_age * p_age;
  float rim = smoothstep(-.36, .24, v.y + .46 * (n - .5));
  vec3 tint = mix(c2, c1, rim);
  tint = mix(tint, c0, smoothstep(.41, .76, n + .25 * v.y));
  float cover = EDGE > .2 ? fill(d) * smoothstep(-.12, .77, n - .44 * d) : fill(d);
  return vec4(inked(tint, d), cover);
}`,
});
