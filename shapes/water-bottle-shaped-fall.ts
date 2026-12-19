import { defineShape } from '../core/define.ts';

/** A column of water with a free surface, a narrow mouth and round shoulders. */
export const bottleFall = defineShape({
  name: 'bottle-shaped-fall',
  about: 'Ripples travel up the sides of a falling bottle-shaped mass of water.',
  params: { neck: 0.33, wave: 0.05, phase: 0, flow: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_flow + p_phase;
  float y = uv.y;
  float x = uv.x - p_wave * (sin(6.0*y-t) + 0.5*sin(13.0*y-1.3*t));
  float shoulder = smoothstep(0.20,0.56,y);
  float lip = smoothstep(0.70,0.76,y) * (1.0-smoothstep(0.82,0.88,y));
  float r = mix(0.79,p_neck,shoulder) + 0.093*lip;
  r += p_wave * (0.72-0.42*shoulder) * (sin(17.0*y-1.8*t) + 0.32*sin(26.0*y+t));
  float heel = max(-0.68-y,0.0);
  float base = length(vec2(max(abs(x)-r+0.22,0.0),heel*1.42))-0.22;
  float top = y-0.845+0.21*x*x + p_wave*0.48*sin(11.0*x+1.7*t);
  float d = max(max(abs(x)-r,base),top);
  float s = x / max(0.1,r);
  float edge = smoothstep(0.60,0.97,abs(s));
  float fold = y+0.14*sin(4.7*x+t)+0.065*sin(7.0*x-1.2*t);
  float glint = sin(9.0*fold-1.25*t+2.0*s*s);
  float deep = clamp(0.40+0.36*s-0.18*y+0.19*glint,0.0,1.0);
  vec3 rgb = mix(c0,c1,deep);
  rgb = mix(rgb,c0,0.84*edge);
  float crest = smoothstep(0.84,0.99,glint) * (0.52+0.43*sin(4.0*x-y*4.0+t));
  float streak = abs(s+0.70-0.055*sin(13.0*y-t));
  float shine = (1.0-smoothstep(0.035,0.14,streak)) * smoothstep(-0.78,-0.48,y) * (0.65+0.35*sin(9.0*y+t));
  float rim = (1.0-smoothstep(0.022,0.07,abs(d+0.053))) * (0.58+0.38*sin(7.0*y-2.0*x+t));
  float froth = 0.0;
  for (int i=0;i<6;i++) {
    float fi = float(i);
    float h = fract(0.37*fi+0.057*p_flow+0.1*p_phase);
    vec2 b = vec2(0.43*sin(5.3*fi+t*0.31),mix(-0.72,0.30,h));
    vec2 v = (vec2(x,y)-b)*vec2(0.59,1.0);
    float a = (0.022+0.028*fract(0.71*fi))*smoothstep(0.0,0.15,h)*(1.0-smoothstep(0.83,1.0,h));
    float bubble = abs(length(v)-a) - 0.009;
    froth = max(froth,fillw(bubble,0.03)*smoothstep(0.003,0.017,a));
  }
  rgb = mix(rgb,c2,max(max(crest,shine),max(rim,froth)));
  return vec4(inked(rgb,d*1.6),fillw(d,0.28));
}`,
});
