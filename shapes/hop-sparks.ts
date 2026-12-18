import { defineShape } from '../core/define.ts';

// Local coordinates run from the feet at -0.72 to the crown at +0.7.
export const hopFinch = defineShape({
  name: 'hop-finch',
  about: 'A round songbird with a lifted wing, a split tail and a bright cheek.',
  params: { lift: 0 },
  glsl: `float quill(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b-a;
  float k = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
  return length(q-a-v*k)-mix(r,tip,k);
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float feet = 1.0;
  for (int i=0; i<2; ++i) {
    vec2 leg = q-vec2(-0.13+float(i)*0.28,0.0);
    feet = min(feet, quill(leg,vec2(0.0,-0.32),vec2(-0.06,-0.68),0.045,0.036));
    feet = min(feet, quill(leg,vec2(-0.09,-0.68),vec2(0.10,-0.68),0.045,0.026));
  }
  float tail = min(quill(q,vec2(-0.35,-0.12),vec2(-0.91,0.19),0.17,0.038),
                   quill(q,vec2(-0.36,-0.16),vec2(-0.86,-0.04),0.13,0.025));
  float body = length((q-vec2(-0.06,-0.02))*vec2(0.88,1.0))-0.47;
  float head = length(q-vec2(0.27,0.32))-0.383;
  float bill = quill(q,vec2(0.57,0.26),vec2(0.91,0.20),0.14,0.012);
  float bird = min(body,head);
  float d = min(min(tail,feet),min(bird,bill));
  vec3 col = mix(c1,c2,fillw(min(feet,bill),0.1));
  vec3 plumage = mix(c0,c2,fillw(length(q-vec2(0.32,-0.27))-0.40,0.4));
  col = mix(col,plumage,fillw(bird,0.5));
  vec2 tip = vec2(-0.69+0.16*p_lift,0.09+0.69*p_lift);
  float wing = quill(q,vec2(-0.115,-0.03),tip,0.255,0.025);
  col = mix(col,c1,fillw(wing,0.32));
  d = min(d,wing);
  float stripe = quill(q,vec2(-0.13,-0.11),mix(vec2(-0.13,-0.11),tip,0.62),0.047,0.014);
  col = mix(col,c0,fillw(stripe,0.06));
  float eye = length(q-vec2(0.39,0.40));
  col = mix(col,c2,fillw(eye-0.14,0.14));
  col = mix(col,c1*0.13,fillw(eye-max(0.085,0.55*PIXEL),0.09));
  col = mix(col,c2,fillw(length(q-vec2(0.42,0.437))-0.025,0.03));
  return vec4(inked(col,d),fillw(d,0.32));
}`,
});

export const hopPerch = defineShape({
  name: 'hop-perch',
  about: 'A row of tapered fence posts with bright caps and a glint along each shaft.',
  params: { pitch: 1.32, breadth: 0.39 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float index = clamp(floor(x / p_pitch + 2.0),0.0,3.0);
  float h = mix(1.0,0.91,mod(index,2.0));
  vec2 q = vec2((x-(index-1.5)*p_pitch)/max(p_breadth,0.001),(uv.y-0.9)/h+0.9);
  float pole = max(abs(q.x)-0.36-0.06*q.y,abs(q.y+0.09)-0.81);
  float cap = max(abs(q.x)-0.61,abs(q.y-0.68)-0.22);
  float d = min(pole,cap);
  vec3 wood = mix(c0,c1,0.40*fillw(abs(q.x+0.17)-0.067,0.1));
  vec3 col = mix(wood,mix(c1,c2,step(0.73,q.y)),fillw(cap,0.28));
  return vec4(inked(col,d),fillw(d,0.42));
}`,
});
