import { defineShape } from '../core/define.ts';

// Trace the colour backwards through two counter-rotating eddies. The narrow stream
// at the top then folds back on itself at the shoulders of the spreading front.
export const infusion = defineShape({
  name: 'tea-infusion',
  about: 'A narrow steeping plume rolling out into folded lobes of diluted colour.',
  params: { age: 0, phase: 0, curl: 1, breadth: 1, fade: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float z = 0.64 - uv.y;
  float a = p_age;
  vec2 q = vec2(uv.x, z);
  float bend = sin(4.8*z + p_phase - a*3.4);
  q.x -= 0.085 * bend * min(1.0, z*2.3);
  q.x /= p_breadth;
  vec2 drift = vec2(p_phase, -a*1.8);
  vec2 ripple = vec2(vnoise(q*4.2 + drift), vnoise(q*5.0 - drift.yx)) - 0.5;
  q += ripple * (0.045 + 0.16*smoothstep(0.0, 1.1, z));
  for (int i = 0; i < 2; i++) {
    float side = float(i)*2.0 - 1.0;
    vec2 hub = vec2(side*(0.24 + 0.15*a), 0.94 + 0.08*side*sin(p_phase));
    vec2 r = q - hub;
    float turn = side * p_curl * (1.1 + a*4.2) * exp(-dot(r,r)*10.5);
    q = hub + rot2(turn)*r;
  }
  float fleck = vnoise(q*12.0 + drift*1.8) - 0.5;
  float neck = smoothstep(0.0, 0.44, z);
  float stream = abs(q.x + 0.045*neck*sin(10.0*q.y + p_phase - 4.0*a)) - (0.082 + 0.088*q.y);
  stream = max(stream, max(-q.y - 0.058, q.y - 1.12));
  float bulb = length((q - vec2(0.0, 1.0))*vec2(0.79, 1.15)) - 0.36 - 0.063*a;
  float join = max(0.0, 0.16 - abs(stream - bulb));
  float d = min(stream, bulb) - join*join/0.64 + 0.046*fleck;
  float fold = 0.5 + 0.5*sin(34.0*d + 3.0*ripple.y + 4.0*a);
  float dye = smoothstep(-0.25, 0.06, d + 0.075*fold);
  vec3 col = mix(c1, c0, dye);
  col = mix(col, c2, smoothstep(0.48, 0.97, fold)*0.62 + 0.16*dye);
  float erosion = p_fade * (0.39 + 0.28*fleck + 0.10*ripple.x + 0.05*fold);
  float edge = d + erosion;
  float solidMask = fillw(edge, 0.38);
  float wash = (1.0 - smoothstep(-0.23, 0.14, edge)) * (0.71 + 0.23*fold);
  float coverage = EDGE > 0.2 ? wash : solidMask;
  return vec4(inked(col, edge*2.8), coverage);
}`,
});

export const sachet = defineShape({
  name: 'tea-sachet',
  about: 'A folded porous sachet with a pressed seam and a short curved thread.',
  params: { wet: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y + 0.26);
  float x = abs(q.x);
  float bag = max(max(x - 0.48, abs(q.y) - 0.58), (x + q.y - 0.81)*0.707);
  float line = abs(uv.x - 0.09*sin(5.2*(uv.y-0.29))) - max(0.048, 0.54*PIXEL);
  line = max(line, max(0.28-uv.y, uv.y-0.94));
  float tea = vnoise(q*17.0 + vec2(p_phase, 0.0));
  float level = -0.31 + 0.4*p_wet + 0.08*sin(6.4*q.x + p_phase);
  vec3 paper = mix(c0, c2, 0.24 + 0.48*tea);
  paper = mix(paper, mix(c1, c0, tea*0.52), 1.0 - smoothstep(level-0.08, level+0.06, q.y));
  float seam = min(abs(bag + 0.073), abs(q.y - 0.38));
  paper = mix(paper, c1, 0.74*stroke(seam, 0.027));
  float staple = max(x-0.10, abs(q.y-0.48)-0.034);
  paper = mix(paper, c1, fillw(staple, 0.08));
  return vec4(mix(c2, inked(paper, bag*1.6), fillw(bag, 0.3)), max(fillw(bag, 0.3), fillw(line, 0.05)));
}`,
});
