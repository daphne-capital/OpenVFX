import { defineShape } from '../core/define.ts';

export const forager = defineShape({
  name: 'flower-forager',
  about: 'An ant seen from above, with a pinched waist, bent antennae and alternating tripods of legs.',
  params: { stride: 0, reach: 1 },
  glsl: `float joint(vec2 p, vec2 a, vec2 b) {
  vec2 v = b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float side = uv.y < 0.0 ? -1.0 : 1.0;
  vec2 q = vec2(uv.x,abs(uv.y));
  float gait = side*p_stride;
  float leg = 2.0;
  for (int i=0; i<3; i++) {
    float row = float(i)-1.0;
    float shift = gait*(abs(row)*2.0-1.0);
    vec2 root = vec2(0.06+0.12*row,0.07);
    vec2 knee = vec2(0.045+0.25*row+0.085*shift,0.32*p_reach);
    vec2 foot = vec2(0.015+0.47*row+0.14*shift,(0.62-0.11*abs(row))*p_reach);
    leg = min(leg,min(joint(q,root,knee)-0.049,joint(q,knee,foot)-0.038));
  }
  vec2 elbow = vec2(0.68,0.15+0.04*gait);
  vec2 tip = vec2(0.83-0.055*gait,0.39+0.03*gait);
  float feeler = min(joint(q,vec2(0.47,0.075),elbow),joint(q,elbow,tip))-0.03;
  leg = min(leg,min(feeler,length(q-tip)-0.047));
  float abdomen = length((q-vec2(-0.47,0.0))*vec2(0.77,1.0))-0.258;
  float thorax = length((q-vec2(0.045,0.0))*vec2(0.82,1.0))-0.161;
  float head = length(q-vec2(0.43,0.0))-0.203;
  float shell = min(min(abdomen,thorax),min(head,length(vec2(max(0.0,abs(q.x)-0.32),q.y))-0.07));
  float d = min(shell,leg-0.21*PIXEL);
  float ridge = min(length((uv-vec2(-0.52,0.11))*vec2(0.55,1.0))-0.063,length(uv-vec2(0.44,0.09))-0.047);
  vec3 paint = mix(c0*0.52,c1,0.83*smoothstep(-0.19,0.0,shell));
  paint = mix(paint,c2,0.42*smoothstep(-0.07,0.025,shell));
  paint = mix(paint,c2,fillw(ridge,0.06));
  return vec4(inked(paint,d*2.2),fillw(d-0.012,0.12));
}`,
});

export const nectarPetals = defineShape({
  name: 'nectar-petals',
  about: 'A scalloped corolla with fluted petals and fine veins running out from the centre.',
  params: { petals: 9, cup: 0.5, sheen: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float sector = 6.2831853/p_petals;
  float a = mod(atan(uv.y,uv.x+0.00001)+0.5*sector,sector)-0.5*sector;
  vec2 q = r*vec2(cos(a),sin(a));
  float width = (0.54+0.29*q.x)*sin(0.5*sector);
  float d = (length((q-vec2(0.525,0.0))/vec2(0.415,width))-1.0)*width;
  d = min(d,r-0.24);
  float crease = abs(q.y)/width;
  float valley = smoothstep(0.54,1.0,crease);
  float vein = 1.0-smoothstep(0.006,0.025,abs(abs(q.y)-0.12*(q.x-0.21)));
  float tone = (0.48+0.26*p_cup)*(1.0-smoothstep(0.2,0.73,r)) + 0.35*valley;
  float peak = max(c0.r,max(c0.g,c0.b));
  vec3 satin = mix(c0,vec3(peak),p_sheen);
  vec3 petal = mix(satin,c1,clamp(tone+0.22*vein*(1.0-smoothstep(0.36,0.7,r)),0.0,1.0));
  petal = mix(petal,c2,0.48*smoothstep(-0.044,0.0,d));
  return vec4(inked(petal,d*1.8),fillw(d,0.23));
}`,
});

export const nectarButton = defineShape({
  name: 'nectar-button',
  about: 'A domed flower centre ringed with pollen grains.',
  params: { grains: 12 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float sector = 6.2831853/p_grains;
  float a = mod(atan(uv.y,uv.x+0.00001)+0.5*sector,sector)-0.5*sector;
  float grain = length(r*vec2(cos(a),sin(a))-vec2(0.68,0.0))-0.143;
  float d = min(r-0.735,grain);
  vec3 dome = mix(c0,c1,smoothstep(0.19,0.88,length(uv-vec2(-0.14,0.18))));
  dome = mix(dome,c2,0.78*fillw(min(grain+0.046,length(uv-vec2(-0.16,0.23))-0.115),0.08));
  return vec4(inked(dome,d),fillw(d,0.36));
}`,
});
