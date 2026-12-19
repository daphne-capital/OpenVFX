import { defineShape } from '../core/define.ts';

export const markedArm = defineShape({
  name: 'marked-forearm',
  about: 'An upturned palm, tapering wrist and folded sleeve with the inner arm exposed.',
  params: { breadth: 1, curl: 0.03, cuff: 0.17, grain: 0.5 },
  glsl: `float limb(vec2 q, vec2 a, vec2 b, float ra, float rb) {
  vec2 v = b-a;
  float t = clamp(dot(q-a,v)/dot(v,v),0.0,1.0);
  return length(q-a-t*v)-mix(ra,rb,t);
}
float joinSkin(float a, float b, float r) {
  float h = max(r-abs(a-b),0.0)/r;
  return min(a,b) - 0.25*r*h*h;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x, uv.y*0.42 / p_breadth);
  float x = q.x;
  float y = q.y;
  float along = smoothstep(-0.88,0.33,x);
  float girth = mix(0.231,0.123,along) + 0.013*sin(along*3.1416);
  float center = -0.018*along + 0.012*sin(4.0*along);
  float side = (y-center)/girth;
  float wrist = max(abs(y-center)-girth, max(-0.922-x,x-0.404));
  float palm = limb(q,vec2(0.408,-0.022),vec2(0.58,-0.005),0.132,0.169);
  float skin = joinSkin(wrist,palm,0.047);
  float thumb = limb(q,vec2(0.386,0.032),vec2(0.49,0.206),0.085,0.056);
  thumb = joinSkin(thumb,limb(q,vec2(0.49,0.206),vec2(0.588,0.276),0.056,0.04),0.014);
  skin = joinSkin(skin,thumb,0.046);
  float lines = 1.0;
  for (int i = 0; i < 4; ++i) {
    float j = float(i);
    float tip = 0.925 - 0.035*(j-1.0)*(j-1.0);
    float h = 0.12-0.085*j;
    vec2 root = vec2(0.588,h);
    vec2 mid = vec2(mix(0.59,tip,0.6),h+(1.5-j)*0.014);
    vec2 end = vec2(tip,h+(1.5-j)*0.032+p_curl*(j*0.24+0.34));
    float finger = limb(q,root,mid,0.047,0.038);
    finger = joinSkin(finger,limb(q,mid,end,0.038,0.032-0.002*j),0.007);
    skin = joinSkin(skin,finger,0.018);
    lines = min(lines,limb(q,mid+vec2(-0.008,-0.018),mid+vec2(0.002,0.017),0.002,0.004));
  }
  lines = min(lines,limb(q,vec2(0.425,0.09),vec2(0.516,0.025),0.003,0.007));
  lines = min(lines,limb(q,vec2(0.516,0.025),vec2(0.525,-0.068),0.007,0.001));
  lines = min(lines,limb(q,vec2(0.601,0.084),vec2(0.566,-0.112),0.002,0.006));
  lines = min(lines,limb(q,vec2(0.344,0.049),vec2(0.32,-0.106),0.002,0.005));
  lines = min(lines,limb(q,vec2(0.312,0.067),vec2(0.295,-0.037),0.003,0.002));
  float cuffEdge = x+0.92-p_cuff+0.065*side*side+0.034*side;
  float sleeve = max(cuffEdge,max(-0.954-x+0.033*side*side,abs(y)-0.263));
  float d = min(sleeve,skin);
  float roundness = clamp(0.58+0.43*side-0.39*side*side,0.0,1.0);
  float grain = vnoise(q*vec2(55.0,92.0)+p_grain*20.0);
  // Broad reflected light on the thumb side leaves the middle clear for the code.
  float bounce = smoothstep(0.11,0.69,side+0.08*sin(6.0*x));
  vec3 flesh = mix(c0,c1,0.12+0.73*smoothstep(-0.73,0.14,side));
  flesh = mix(flesh,c2,0.76*bounce);
  flesh *= 0.49 + 0.15*roundness + 0.08*grain;
  flesh *= 1.0 - 0.56*fillw(lines-0.003,0.045);
  flesh += c1*0.32*fillw(abs(skin+0.015)-0.007,0.04);
  float rib = 0.5+0.5*cos(97.0*y+12.0*x);
  vec3 cloth = mix(c0,c2,0.12+0.14*rib)*(0.42+0.31*roundness);
  cloth = mix(cloth,c2,0.77*fillw(abs(cuffEdge+0.037)-0.023,0.08));
  cloth *= 1.0-0.56*fillw(abs(cuffEdge+0.082)-0.008,0.05);
  vec3 paint = mix(flesh,cloth,fillw(sleeve,0.08));
  return vec4(inked(paint,d*3.6),fillw(d,0.075));
}`,
});
