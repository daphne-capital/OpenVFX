import { defineShape } from '../core/define.ts';

export const fogCoils = defineShape({
  name: 'streetlamp-fog-coils',
  about: 'One side of a helix of mist with eddies travelling around the axis.',
  params: { face: 1, pitch: 0.64, density: 1, billow: 1, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float a = 6.2831853 * (U + PLAY);
  vec2 flow = p_drift * vec2(cos(a), sin(a));
  vec2 q = vec2(uv.x, uv.y * 1.75);
  float n = vnoise(4.8*q + flow + PLAY * 13.0);
  float detail = vnoise(12.0*q - flow.yx + n*1.7);
  float rough = p_billow * (0.16*(n-0.5) + 0.073*(detail-0.5));
  float best = 2.0;
  float shade = 0.0;
  for(int i=0; i<2; i++) {
    float turn = float(i);
    float r = 0.55 - 0.12 * turn + flow.y * 0.045 + rough*0.22;
    float x = clamp(uv.x/r, -0.998, 0.998);
    float span = sqrt(max(0.0, 1.0-x*x));
    float s = p_face * (0.248*x*(0.69+0.31*x*x)) + (1.0-p_face)*0.25;
    float y = (turn+s-0.75)*p_pitch - p_face * 0.072 * span + rough*0.63;
    float w = (0.142 - turn*0.043) * p_density * (0.87 + 0.31*cos(a-6.2831853*s+turn)*p_drift);
    float lip = 0.039*sin(15.0*uv.x + flow.x + turn)*span;
    float d = length(vec2(max(0.0, abs(uv.x)-r), uv.y-y-lip)) - w - rough*0.84;
    d = min(d,length(vec2(uv.x+0.49+flow.y*0.045,uv.y-rough*0.63))-0.123*p_density);
    d = max(d, length(uv*vec2(1.04,0.97))-0.88);
    if(d < best) {
      best = d;
      shade = (uv.y-y)/max(0.04,w);
    }
  }
  vec3 cloud = mix(c0,c2,smoothstep(0.24,0.92,n+0.16*shade));
  cloud = mix(cloud,c1,0.73*smoothstep(0.06,1.04,shade+detail*0.39));
  if(EDGE < 0.2) return vec4(inked(cloud,best*4.0),fillw(best,0.11));
  float depth = 1.0 - smoothstep(-0.17,0.115,best);
  return vec4(cloud,depth*(0.51 + 0.29*detail));
}`,
});

export const lampPost = defineShape({
  name: 'mist-lamp-post',
  about: 'A fluted lamp with a peaked cap and lit panes, or a branching tree with buttress roots.',
  params: { tree: 0 },
  glsl: `float twig(vec2 p, vec2 a, vec2 b, float r) {
  vec2 dir = b-a;
  float s = clamp(dot(p-a,dir)/dot(dir,dir),0.0,1.0);
  return length(p-a-dir*s)-r*(1.0-0.81*s);
}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  if(p_tree > 0.5) {
    float u = uv.x - 0.054*sin(4.8*y) - 0.019*cos(12.0*y);
    float d = max(abs(u) - 0.117 + 0.066*y,abs(y+0.105)-0.84);
    d = min(d,twig(uv,vec2(0.01,0.42),vec2(-0.39,0.73),0.08));
    d = min(d,twig(uv,vec2(-0.27,0.64),vec2(-0.31,0.9),0.044));
    d = min(d,twig(uv,vec2(-0.035,0.58),vec2(0.24,0.93),0.083));
    d = min(d,twig(uv,vec2(0.02,0.15),vec2(0.43,0.55),0.085));
    d = min(d,twig(uv,vec2(0.29,0.42),vec2(0.33,0.76),0.048));
    d = min(d,twig(vec2(x,y),vec2(0.079,-0.75),vec2(0.4,-0.93),0.104));
    float grain = vnoise(vec2(37.0*u,8.0*y));
    return vec4(inked(mix(c0*0.75,c1,grain*grain),d*2.6),fillw(d,0.095));
  }
  float post = max(x - 0.042,abs(y+0.18)-0.76);
  float base = max(x-0.085+0.16*(y+0.8),abs(y+0.78)-0.16);
  float foot = max(x-0.145,abs(y+0.905)-0.044);
  float collar = max(x-0.095,abs(y-0.428)-0.035);
  float pane = max(x-0.175-0.23*(y-0.61),abs(y-0.61)-0.157);
  float cap = max(y-0.928+x*0.62,0.765-y);
  float crown = length(uv-vec2(0.0,0.913))-0.044;
  float d = min(min(min(post,base),min(foot,collar)),min(pane,min(cap,crown)));
  float glint = 1.0-smoothstep(0.0,0.024,abs(uv.x+0.016));
  vec3 metal = mix(c0*0.36,c1,0.34*glint+0.35*smoothstep(-0.021,0.0,d));
  float glass = fillw(max(pane+0.021,0.012-abs(x-0.081-0.1*(y-0.6))),0.025);
  vec3 rgb = mix(metal,mix(c1,c2,0.97-2.7*abs(y-0.612)),glass);
  float aura = EDGE*0.48*halo(length(uv-vec2(0.0,0.61)),0.39);
  float body = fillw(d,0.046);
  return vec4(mix(c1,inked(rgb,d*3.0),body),max(body,aura));
}`,
});
