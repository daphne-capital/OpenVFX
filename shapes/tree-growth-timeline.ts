import { defineShape } from '../core/define.ts';

// A sapling and an older tree share the same fork. The two seed leaves
// broaden into a scalloped crown, with a second tier on older trees.
export const ageTree = defineShape({
  name: 'age-tree',
  about: 'Forked trunk, seed leaves and a layered deciduous crown.',
  params: { age: 1, branch: 1, spread: 1, lean: 0, bud: 1 },
  glsl: `float twig(vec2 q, vec2 a, vec2 b, float r, float endR) {
  vec2 v = b-a;
  float s = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
  return length(q-a-v*s)-mix(r,endR,s);
}
float leafPair(vec2 q, float w, float h) {
  vec2 z = vec2(abs(q.x),q.y);
  z = vec2(z.x*0.84+z.y*0.54,z.y*0.84-z.x*0.54);
  return length(vec2(z.x-w,z.y*w/h))-w;
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.x -= p_lean*(q.y+0.86);
  float a = p_age;
  float w = p_branch*(0.048+0.035*a);
  float stem = twig(q,vec2(0.0,-0.84),vec2(0.014,-0.36),1.3*w,w);
  stem = min(stem,twig(q,vec2(0.014,-0.36),vec2(-0.035,0.35),w,0.22*w));
  vec2 side = vec2(abs(q.x),q.y+0.12*q.x);
  stem = min(stem,twig(side,vec2(0.0,-0.32),vec2(0.31*p_spread,0.06),0.76*w,0.19*w));
  stem = min(stem,twig(side,vec2(0.0,-0.72),vec2(0.24,-0.87),w,0.24*w));
  float b = p_bud;
  vec2 z = vec2(q.x/p_spread,q.y);
  float crown;
  float tips;
  if (a < 0.2) {
    crown = leafPair(z-vec2(0.0,0.08),0.4*b,0.19*b);
    tips = leafPair(z-vec2(0.0,-0.33),0.26*b,0.13*b);
    stem = max(stem,q.y-0.16);
  } else {
    vec2 l = vec2(abs(z.x+0.04),z.y+0.14*z.x);
    crown = length(l-vec2(0.31,0.12))-(0.23+0.14*a)*b;
    crown = min(crown,length(z-vec2(0.015,0.27))-0.407*b);
    crown = min(crown,length(l-vec2(0.195,0.45))-0.276*b);
    tips = length(z-vec2(-0.058,0.55))-0.318*b;
    tips = min(tips,length(l-vec2(0.254,0.34))-(0.18+0.078*a)*b);
    tips = min(tips,length(z-vec2(-0.035,0.29))-0.218*b);
  }
  float foliage = min(crown,tips);
  float d = min(stem,foliage);
  vec3 leaves = mix(c0,c2,fillw(tips,0.21));
  float fork = max(stem,q.y-0.21);
  vec3 paint = mix(c1,leaves,fillw(foliage,0.32));
  paint = mix(paint,c1,fillw(fork,0.065));
  return vec4(inked(paint,d*2.1),fillw(d,0.18));
}`,
});

export const yearSlice = defineShape({
  name: 'year-slice',
  about: 'Eccentric bands of end grain spreading out from a knot in a cut trunk.',
  params: { count: 5, phase: 0, years: 1, light: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.103,-0.047)*(1.0-length(uv));
  float t = atan(q.y,q.x)+p_phase;
  float r = length(q)*(1.0+0.042*sin(3.0*t)+0.028*sin(5.0*t+1.2)+0.009*cos(13.0*t));
  float bark = r-0.86+0.017*sin(23.0*t);
  float n = r*p_count/0.76;
  float band = abs(fract(n+0.5)-0.5)*0.76/p_count;
  float wave = abs(n-p_years*p_count);
  float ridge = stroke(band,0.18/p_count);
  float line = max(ridge,fillw(0.745-r,0.08));
  float ray = abs(sin(t*1.5+0.8*sin(6.0*r)));
  float split = fillw(max(ray*0.33-0.016,0.57+0.12*sin(t)-r),0.035);
  float shine = p_light*exp(-wave*wave*2.6);
  vec3 sap = mix(c0,c2,0.1+0.9*shine);
  vec3 wood = mix(c1,c0,0.06+0.12*fract(n)+0.44*shine);
  float lumen = shine*halo(band,0.42/p_count);
  vec3 grain = mix(wood,sap,max(line,0.9*lumen));
  grain = mix(grain,c1,split);
  return vec4(inked(grain,bark),fillw(bark,0.3));
}`,
});
