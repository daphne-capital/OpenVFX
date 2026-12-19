import { defineShape } from '../core/define.ts';

// The two sleeves fold towards the chin in the cold pose. The feet stay planted
// while the shape above the waist shakes and the chin lifts out of the scarf.
export const winterWalker = defineShape({
  name: 'winter-walker',
  about: 'A bundled walker in a bobble hat uncurls from a shiver and smiles.',
  params: { thaw: 0, tremor: 0, reach: 0.51 },
  glsl: `float seam(vec2 q, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(q - a - ab * clamp(dot(q-a,ab)/max(dot(ab,ab),0.0001),0.0,1.0));
}
float knitPanel(vec2 q, vec2 b, float r) {
  vec2 h = abs(q) - b + r;
  return length(max(h,vec2(0.0))) + min(max(h.x,h.y),0.0) - r;
}
vec4 shape(vec2 uv) {
  float t = p_thaw;
  vec2 p = uv - vec2(p_tremor*smoothstep(-0.64,0.24,uv.y),0.0);
  vec2 q = vec2(abs(p.x),p.y);
  vec3 line = c1 * 0.115;
  vec3 wool = mix(c0,c2,t);
  vec3 shade = mix(c1*0.58,wool,0.21);
  float leg = seam(q,vec2(0.13,-0.44),vec2(0.16,-0.75))-0.094;
  float boot = knitPanel(q-vec2(0.195,-0.766),vec2(0.148,0.096),0.062);
  vec3 col = mix(shade,line*1.85,fillw(boot,0.1));
  float d = min(leg,boot);
  float coat = knitPanel(vec2(p.x*(1.0+0.34*(p.y+0.3)), p.y+0.264),vec2(0.323,0.329),0.122);
  vec3 cloth = mix(shade,wool,0.57+0.27*smoothstep(-0.31,0.22,-p.x));
  cloth = mix(cloth,line,0.56*fillw(abs(p.x)-0.013,0.04));
  cloth = mix(cloth,shade,fillw(p.y+0.514,0.08));
  col = mix(col,cloth,fillw(coat,0.25));
  d = min(d,coat);
  vec2 h = p-vec2(0.0,0.256+0.116*t);
  vec2 f = vec2(abs(h.x),h.y);
  float face = length(h*vec2(0.94,1.05))-0.325;
  vec3 skin = mix(c0,c2,t)*1.13;
  vec3 portrait = mix(skin,shade,fillw(f.x-0.278,0.07)*0.42);
  float cheek = length((f-vec2(0.211,-0.094))*vec2(0.78,1.45))-0.05;
  portrait = mix(portrait,c2*0.65,t*fillw(cheek,0.06));
  float eye = seam(f,vec2(0.081,-0.022),vec2(0.16,0.016))-0.021;
  eye = min(eye,seam(f,vec2(0.081,-0.022),vec2(0.155,-0.052))-0.019);
  float happy = abs(length(f-vec2(0.121,-0.057))-0.054)-0.018;
  eye = mix(eye,max(happy,-0.047-f.y),t);
  float mouth = seam(f,vec2(0.0,-0.112-0.065*t),vec2(0.046,-0.135-0.031*t));
  mouth = min(mouth,seam(f,vec2(0.046,-0.135-0.031*t),vec2(0.088,-0.112-0.018*t)))-0.017;
  portrait = mix(portrait,line,fillw(min(eye,mouth),0.042));
  col = mix(col,portrait,fillw(face,0.18));
  d = min(d,face);
  vec2 cap = h-vec2(0.0,0.132-0.069*h.x);
  float hat = max(length(cap*vec2(0.97,1.16))-0.342,-cap.y);
  float band = knitPanel(cap,vec2(0.383,0.075),0.055);
  float pom = length(cap-vec2(-0.078,0.302))-0.098;
  vec3 knit = mix(c1,wool,0.26+0.21*cos(29.0*cap.x));
  col = mix(col,knit,fillw(hat,0.16));
  col = mix(col,mix(wool,c1,0.8),fillw(min(band,pom),0.09));
  d = min(d,min(hat,min(band,pom)));
  float scarf = knitPanel(vec2(p.x,p.y-0.012-0.14*p.x*p.x),vec2(0.342,0.093),0.071);
  float end = seam(p,vec2(-0.175,0.0),vec2(-0.227,-0.325))-0.069;
  col = mix(col,mix(shade,wool,step(0.5,fract(10.0*p.y))),fillw(end,0.08));
  col = mix(col,mix(c1,wool,0.18+0.14*sin(22.0*p.x)),fillw(scarf,0.09));
  d = min(d,min(scarf,end));
  vec2 elbow = mix(vec2(0.334,-0.301),vec2(0.392,-0.295),t);
  vec2 hand = mix(vec2(0.113,-0.108),vec2(p_reach,-0.413),t);
  float arm = min(seam(q,vec2(0.254,-0.11),elbow),seam(q,elbow,hand))-0.104;
  float glove = min(length(q-hand)-0.115,length(q-hand-vec2(-0.072,0.062))-0.052);
  col = mix(col,line,fillw(arm-0.018,0.055));
  col = mix(col,mix(shade,wool,0.44),fillw(arm,0.09));
  col = mix(col,line,fillw(glove-0.015,0.06));
  col = mix(col,wool,fillw(glove,0.08));
  d = min(d,min(arm,glove));
  return vec4(inked(col,1.7*d),fillw(d,0.19));
}`,
});

export const rimeStar = defineShape({
  name: 'rime-star', about: 'A six-spoked ice crystal with forked tips.', params: {},
  glsl: `vec4 shape(vec2 uv) {
  float a = mod(atan(uv.y,uv.x+0.00001)+0.523599,1.047198)-0.523599;
  vec2 p = vec2(cos(a),abs(sin(a)))*length(uv)*1.21;
  float stem = length(p-vec2(min(p.x,0.86),0.0))-0.106;
  vec2 b = p-vec2(0.39,0.0);
  float fork = length(b-clamp((b.x+b.y)*0.5,0.0,0.244))-0.087;
  float d = min(stem,fork);
  return vec4(inked(mix(c0,c1,p.x),d*1.7),fillw(d,0.22));
}`,
});

export const warmHeart = defineShape({
  name: 'thawing-heart', about: 'A plump heart with a highlight on its left lobe.', params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x),uv.y);
  float base = max((p.x+abs(p.y))*0.707107-0.46,p.y-0.25);
  float d = min(base,length(p-vec2(0.32527))-0.46);
  float shine = length((uv-vec2(-0.36,0.51))*vec2(0.9,1.4))-0.13;
  vec3 heart = mix(c2*0.32,mix(c0,c1,fillw(shine,0.2)),fillw(d+0.09,0.12));
  return vec4(inked(heart,d),fillw(d,0.23));
}`,
});
