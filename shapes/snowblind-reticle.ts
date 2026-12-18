import { defineShape } from '../core/define.ts';

export const frostedSight = defineShape({
  name: 'frosted-sight',
  about: 'A split sight with range graduations and a spreading circle of confusion.',
  params: { weight: 1, blur: 0, gap: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  vec2 a = vec2(max(q.x,q.y), min(q.x,q.y));
  float r = length(uv);
  float w = max(p_weight, PIXEL*29.0);
  float rail = max(abs(r-0.645)-0.024*w, 0.107-a.y);
  float bar = max(max(p_gap-a.x, a.x-0.84), a.y-0.019*w);
  float foot = max(abs(a.x-0.645)-0.035*w, a.y-0.082);
  float pin = r-0.049*w;
  float ticks = max(abs(r-0.755)-0.049, abs(0.5*a.x-0.8660254*a.y)-0.014*w);
  float inside = min(min(bar,foot),pin);
  float outside = min(rail,ticks);
  float d = min(inside,outside);
  float b = p_blur;
  vec3 metal = mix(c0,c1,step(inside,outside));
  metal = mix(metal,c2,step(min(pin,ticks),d));
  float sharp = fillw(d,0.18);
  float spread = halo(max(0.0,d),0.005+0.097*b);
  float frosty = mix(sharp,spread*0.62,b);
  if (EDGE < 0.2) {
    float edge = d-0.043*b;
    vec3 rim = mix(c0,c2,0.72);
    return vec4(mix(metal,rim,step(0.0,d)),fillw(edge,0.2));
  }
  return vec4(mix(metal,c0,b*0.38),frosty);
}`,
});

export const lensCrystal = defineShape({
  name: 'lens-crystal',
  about: 'A sixfold snow crystal with paired barbs, a hexagonal centre and bright tips.',
  params: { fork: 0.54 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = abs(uv)*1.25;
  // Fold into the nearest thirty-degree half sector of a hexagon.
  vec2 q = vec2(0.5*p.x+0.8660254*p.y,abs(0.8660254*p.x-0.5*p.y));
  if (p.x > q.x) q = p;
  float arm = max(0.077,min(0.115,0.53*PIXEL));
  float stem = max(q.y-arm,q.x-0.93);
  vec2 v = q-vec2(p_fork,0.0);
  float barb = max(abs(v.x*0.777-v.y*0.629)-arm*0.85, abs(v.x*0.629+v.y*0.777-0.16)-0.18);
  float plate = abs(q.x-0.27)-0.055;
  float d = min(min(stem,barb),min(plate,q.x-0.135));
  vec3 ice = mix(c0,c1,smoothstep(0.25,0.79,q.x));
  ice = mix(ice,c2,smoothstep(-0.042,-0.002,d));
  float fringe = EDGE*0.33*halo(max(d,0.0),0.13);
  float coverage = max(fillw(d,0.45),fringe) * (1.0-smoothstep(0.76,0.95,length(uv)));
  return vec4(inked(ice,d*2.8),coverage);
}`,
});
