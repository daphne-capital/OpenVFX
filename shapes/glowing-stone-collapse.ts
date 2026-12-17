import { defineShape } from '../core/define.ts';

// The two passes share PLAY so the hot seams stay registered with the eroding facets.
export const faultStone = defineShape({
  name: 'fault-stone',
  about: 'A bevelled rock with a growing network of molten faults and a segmented meter profile.',
  params: { seams: 0, heat: 0.5, gap: 0.03, erosion: 0, gauge: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float g = p_gauge;
  vec2 q = vec2(uv.x, uv.y * (1.0 + g * 2.8));
  float seed = PLAY * 17.0;
  float grit = vnoise(q*14.0+seed);
  float rough = (grit-0.5)*0.044 + (vnoise(q*5.0)-0.5)*0.09;
  vec2 xy = abs(q);
  float rock = max(max(xy.x+0.07*q.y-0.85,xy.y-0.71+0.12*q.x),
                   max(abs(q.x+0.94*q.y)-1.1,abs(q.x-0.8*q.y)-0.96)) + rough;
  float bar = max(max(xy.x-0.92,(xy.y-0.76)*0.27),xy.x+xy.y*0.24-1.03);
  float edge = mix(rock,bar,g);
  vec2 pt = q+vec2(rough*1.25,rough*0.68);
  float first = 9.0;
  float second = 9.0;
  vec2 offset = vec2(0.0);
  float id = 0.0;
  for (int i=0; i<8; i++) {
    float n = float(i);
    float a = n*2.4+seed;
    vec2 center = vec2(cos(a),sin(a))*sqrt(n+0.2)*0.28;
    center = mix(center,vec2((n-3.5)*0.23,0.0),g);
    vec2 v = (pt-center)*vec2(1.0,1.0-0.82*g);
    float d = length(v);
    if (d < first) {
      second = first;
      first = d;
      offset = v;
      id = n;
    } else {
      second = min(second,d);
    }
  }
  float fault = (second-first)*0.5;
  float reach = mix(length(q),0.57*(q.x+0.93),g);
  float lit = 1.0-smoothstep(p_heat-0.15,p_heat+0.06,reach);
  float grain = hash21(vec2(id,seed));
  float erosion = smoothstep(0.08+0.32*grain,0.99,p_erosion);
  float depth = min(fault,-edge);
  float cut = erosion*0.54;
  if (p_seams > 0.5) {
    float w = max(PIXEL*0.68,p_gap*(0.75+grit*0.58));
    float seam = fault-w*lit;
    float line = fillw(seam,0.12)*lit;
    float aura = halo(max(0.0,seam),w*3.8)*lit;
    vec3 fire = mix(c0,c1,fillw(seam+0.29*w,0.08));
    fire = mix(fire,c2,fillw(seam+0.56*w,0.05));
    return vec4(fire, max(line,aura*EDGE*0.74)*fillw(edge,0.2)*(1.0-smoothstep(0.0,0.4,erosion)));
  }
  float bevel = 1.0-smoothstep(0.02,0.09,depth-cut);
  float plane = step(0.0,offset.y-0.43*offset.x+rough);
  float speck = step(0.74,grit);
  vec3 stone = mix(c0,c1,0.1+0.25*plane+grain*0.21);
  stone *= 0.28+0.25*grain+plane*0.18+speck*0.17;
  stone += c2*bevel*(0.07+0.25*plane);
  stone += c1*lit*halo(fault,p_gap*5.0)*0.58;
  if (g > 0.5) {
    float ticks = abs(fract(q.x*5.0+0.5)-0.5);
    stone += c2*step(0.50,q.y)*(1.0-step(0.055,ticks));
    stone = mix(stone,c1,step(abs(q.y+0.62),0.045)*lit);
  }
  float d = max(edge+cut,cut-fault-0.07+0.078*lit);
  return vec4(inked(stone,2.6*d),fillw(d,0.2));
}`,
});
