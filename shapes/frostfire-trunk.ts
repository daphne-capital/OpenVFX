import { defineShape } from '../core/define.ts';

export const rivenTrunk = defineShape({
  name: 'riven-trunk',
  about: 'A forked snag with flared roots, broken limbs and grain bending around a knot.',
  params: { reveal: 1, grain: 1 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float r, float tip) {
  vec2 v = b - a;
  float t = clamp(dot(q-a,v) / dot(v,v),0.0,1.0);
  return length(q-a-t*v) - mix(r,tip,t);
}
vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(0.74,1.0);
  float h = q.y + 0.9;
  float x = q.x - 0.028*sin(6.2*h) - 0.033*h;
  float radius = 0.242 - 0.074*h + 0.14*exp(-9.0*h) + 0.012*sin(19.0*h);
  float d = max(abs(x)-radius, max(-h, q.y-0.49+0.35*x));
  d = min(d,limb(q,vec2(0.04,0.24),vec2(0.27,0.66),0.146,0.085));
  d = min(d,limb(q,vec2(0.27,0.64),vec2(0.30,0.89),0.085,0.054));
  d = min(d,limb(q,vec2(0.23,0.59),vec2(0.54,0.77),0.075,0.025));
  d = min(d,limb(q,vec2(-0.015,0.35),vec2(-0.26,0.62),0.135,0.081));
  d = min(d,limb(q,vec2(-0.26,0.62),vec2(-0.37,0.84),0.08,0.046));
  d = min(d,limb(q,vec2(-0.26,0.62),vec2(-0.55,0.66),0.056,0.023));
  d = min(d,limb(q,vec2(-0.09,-0.19),vec2(-0.42,0.08),0.11,0.042));
  d = min(d,limb(q,vec2(-0.42,0.08),vec2(-0.46,0.29),0.048,0.019));
  d = min(d,limb(q,vec2(0.12,0.01),vec2(0.44,0.22),0.083,0.038));
  d = min(d,limb(q,vec2(-0.10,-0.60),vec2(-0.60,-0.91),0.15,0.023));
  d = min(d,limb(q,vec2(0.13,-0.61),vec2(0.57,-0.89),0.15,0.029));
  d = min(d,limb(q,vec2(0.02,-0.65),vec2(-0.14,-0.954),0.115,0.014));
  float front = q.y + 1.09 + 0.075*sin(27.0*q.x + q.y*8.0) + 0.024*sin(61.0*q.x);
  d = max(d,front-2.22*p_reveal);
  vec2 knot = vec2(x+0.054,(q.y-0.13)*0.56);
  float ring = length(knot);
  float grain = (x + 0.015*sin(12.0*h+2.0*x) + 0.062*exp(-95.0*ring*ring)*sign(knot.x))*p_grain;
  float stripe = sin(76.0*grain + 1.6*sin(5.0*h+grain*18.0));
  float cut = smoothstep(0.28,0.72,stripe) * smoothstep(0.14,0.45,sin(14.0*h+21.0*x));
  cut = max(cut,1.0-smoothstep(0.006,0.014,abs(ring-0.065)));
  vec3 wood = mix(c0,c1,0.06+0.16*smoothstep(-0.18,0.15,-x)+0.27*cut);
  wood *= 0.55 + 0.22*cut + 0.15*smoothstep(-0.05,0.17,-x);
  wood = mix(wood,c2*0.76,0.52*cut);
  wood = mix(wood,c2*0.68,0.7*smoothstep(-0.024,-0.01,d));
  return vec4(inked(wood,d*2.4),fillw(d,0.085)*step(0.002,p_reveal));
}`,
});

export const lickingFire = defineShape({
  name: 'licking-fire',
  about: 'A curling flame with a split crest and a luminous teardrop inside.',
  params: { phase: 0, curl: 0.24, fork: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = (uv.y+0.92)/1.8;
  float t = clamp(y,0.0,1.0);
  float f = p_phase + 6.283*PLAY;
  float x = uv.x - p_curl*(0.3+t)*(sin(7.7*t-f)+0.35*sin(14.0*t-1.25*f));
  float r = 0.91*sqrt(max(0.0,4.0*t*(1.0-t)))*(1.0-t);
  float d = max(abs(x)-r,max(-y,y-1.0)*1.8);
  float k = clamp((y-0.14)/0.56,0.0,1.0);
  float lip = p_fork*(0.19+0.44*k+0.09*sin(f-5.0*k));
  float split = abs(x-lip) - 0.31*(1.0-k)*sqrt(k*4.0*(1.0-k));
  d = min(d,max(split,max(0.14-y,y-0.70)*1.8));
  float inside = abs(x+0.06)-0.40*sqrt(max(0.0,4.0*t*(0.60-t)))*(1.0-t);
  float heart = (1.0-smoothstep(-0.04,0.025,inside))*(1.0-smoothstep(0.58,0.73,t));
  vec3 fire = mix(c0,c1,smoothstep(0.015,0.28,-d));
  fire = mix(fire,c2,heart);
  return vec4(inked(fire,d*1.7),fillw(d,0.24));
}`,
});
