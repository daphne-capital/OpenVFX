import { defineShape } from '../core/define.ts';

export const husk = defineShape({
  name: 'chiming-seed-husk',
  about: 'A plump seed with a pointed tip, a curved cleft and a pale germ at its heel.',
  params: { turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x - 0.12*y*y;
  float d = length(vec2(x*(1.42 + 0.62*y), y)) - 0.83;
  float seam = x + 0.21*(1.0-y*y)*p_turn - 0.06*y;
  vec3 paint = mix(c1, c0, smoothstep(-0.04, 0.06, seam));
  float stripe = abs(seam) - 0.047*(1.0-y*y);
  float germ = length((uv-vec2(0.18,-0.42))*vec2(1.4,1.0)) - 0.16;
  paint = mix(paint, c2, fillw(min(stripe,germ),0.12));
  return vec4(inked(paint,d),fill(d));
}`,
});

export const pond = defineShape({
  name: 'chiming-seed-pond',
  about: 'A scalloped waterline with short bands of reflected sky.',
  params: { phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y + 0.04*sin(x*11.0 + p_phase) + 0.025*sin(x*23.0 - p_phase);
  float r = length(vec2(x, y));
  float d = r - 0.9;
  float row = y*4.2 + 0.08*sin(x*14.0 + p_phase);
  float glint = max(abs(fract(row)-0.5)-0.09, 0.48-sin(10.0*x + 4.0*floor(row) + p_phase));
  vec3 base = mix(c0,c1,0.26 + 0.18*y + 0.25*smoothstep(0.61,0.88,r)) * (0.44 + 0.2*y + 0.16*r);
  base = mix(base,mix(c1,c2,0.35),0.64*fillw(glint,0.09));
  base = mix(base,c2,stroke(r-0.84,0.055)*smoothstep(-0.35,0.4,sin(8.0*x + y*3.0)));
  return vec4(inked(base,d),fillw(d,0.22));
}`,
});

export const quaver = defineShape({
  name: 'chiming-seed-quaver',
  about: 'A single bell note with a sloped head and a swept flag.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(-0.22,-0.48);
  float head = length(vec2(q.x*0.78, q.y-0.22*q.x))-0.31;
  float stem = max(abs(uv.x-0.054)-0.114,abs(uv.y-0.135)-0.606);
  float t = clamp((uv.x-0.045)*1.84,0.0,1.0);
  float flag = max(abs(uv.y - 0.6 + 0.4*t*t) - 0.15*(1.0-0.65*t),abs(uv.x-0.315)-0.27);
  float d = min(head,min(stem,flag));
  return vec4(inked(mix(c0,c1,smoothstep(-0.65,0.78,uv.y)),d),fillw(d,0.2));
}`,
});
