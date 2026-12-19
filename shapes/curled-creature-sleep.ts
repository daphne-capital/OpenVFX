import { defineShape } from '../core/define.ts';

// The back rises against a fixed belly. The brush is the space between two
// offset ovals, so its point can curl up without lifting the sleeping head.
export const dreamFox = defineShape({
  name: 'dream-fox',
  about: 'A little long-eared animal with luminous markings tucked into its brush.',
  params: { nod: 0, blink: 0, breath: 0, light: 1, curl: 0.1, ears: 1, fleck: 0 },
  glsl: `float oval(vec2 q, vec2 r) {
  return (length(q/r)-1.0)*min(r.x,r.y);
}
float ear(vec2 q) {
  return max(-q.y, max(q.y-0.285, abs(q.x)-0.145+0.46*q.y));
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  float lit = p_light;
  vec3 shade = c1 * 0.23;
  vec3 fur = mix(c1, c0, 0.74);
  vec3 pale = mix(c2, c0, 0.15)*1.22;
  float back = oval(q-vec2(0.145,0.005+p_breath),vec2(0.595,0.505+p_breath));
  float saddle = oval(q-vec2(0.11,-0.105),vec2(0.55,0.46));
  vec3 col = mix(fur, c1*0.71, fillw(saddle,0.15));
  float marks = 1.0;
  for(int i=0;i<3;i++) {
    float f = float(i);
    vec2 m = q-vec2(0.16+0.129*f+p_fleck,0.395-0.038*f*f);
    m.x -= (0.2+0.32*f)*m.y;
    marks = min(marks,oval(m,vec2(0.034,0.087-0.011*f)));
  }
  col = mix(col,pale,fillw(marks,0.05));
  col = mix(col,c0*1.45,fillw(abs(back+0.033)-0.014,0.035)*lit);

  vec2 h = q-vec2(-0.335+0.055*p_nod,0.125-0.18*p_nod+p_breath*0.38);
  h = rot2(0.13*p_nod-0.045)*h;
  vec2 e = vec2(abs(h.x)-0.205,(h.y-0.115)/p_ears);
  e.x -= e.y*(0.37+0.25*p_nod);
  float ears = ear(e);
  float face = oval(h,vec2(0.348,0.284));
  float head = min(ears,face);
  vec3 mask = mix(c0, c1, 0.26+0.22*fillw(face+0.035,0.06));
  mask = mix(mask,c2,fillw(ear((e-vec2(0.0,0.03))*1.65),0.08));
  vec2 cheek = vec2(abs(h.x)-0.19,h.y+0.19);
  float bib = oval(cheek,vec2(0.236,0.173));
  mask = mix(mask,pale,fillw(bib,0.1));
  vec2 eye = vec2(abs(h.x)-0.151,h.y-0.007);
  float lid = length(vec2(max(0.0,abs(eye.x)-0.071),eye.y+0.012-4.9*eye.x*eye.x))-max(0.023,0.58*PIXEL);
  float pupil = oval(eye,vec2(0.044,0.057));
  float eyeD = mix(pupil,lid,p_blink);
  mask = mix(mask,shade,fillw(eyeD,0.03));
  mask = mix(mask,c2*1.6,(1.0-p_blink)*fillw(length(eye-vec2(0.01,0.018))-0.016,0.02));
  float nose = oval(h+vec2(0.0,0.081),vec2(0.043,0.029));
  mask = mix(mask,shade,fillw(nose,0.04));
  mask = mix(mask,pale,fillw(abs(h.x)+abs(h.y-0.153)*0.59-0.042,0.05));
  col = mix(col,shade,fillw(head-0.014,0.045));
  col = mix(col,mask,fillw(head,0.045));

  float sweep = p_curl*(0.45+0.55*p_nod);
  vec2 t = q;
  t.y -= sweep*smoothstep(0.05,0.76,-q.x);
  float outer = oval(t-vec2(0.0,-0.046),vec2(0.755,0.54));
  float inner = oval(t-vec2(-0.21,0.25),vec2(0.805,0.553));
  float root = t.y-0.18+0.7*(t.x-0.47)*(t.x-0.47);
  float brush = max(outer,max(-inner,mix(-0.7,root,smoothstep(0.26,0.49,t.x))));
  float tip = t.x+0.31+0.058*sin(37.0*t.y+1.7)+0.42*(t.y+0.41);
  vec3 tail = mix(c1,c0,smoothstep(-0.56,-0.22,t.y));
  tail = mix(tail,pale,fillw(tip,0.065));
  tail = mix(tail,c2*1.24,fillw(abs(inner-0.043)-0.014,0.025)*lit);
  col = mix(col,shade,fillw(brush-0.016,0.04));
  col = mix(col,tail,fillw(brush,0.04));
  float d = min(min(back,head),brush);
  return vec4(inked(col*(0.44+0.65*lit),d*1.9),fillw(d,0.12));
}`,
});

export const napSign = defineShape({
  name: 'nap-sign', about: 'A rounded zigzag breath mark.', params: { weight: 0.164 },
  glsl: `vec4 shape(vec2 uv) {
  float bars = length(vec2(max(0.0,abs(uv.x)-0.53),abs(uv.y)-0.56));
  vec2 v = vec2(0.53,0.56);
  float slash = length(uv-v*clamp(dot(uv,v)/dot(v,v),-1.0,1.0));
  float d = min(bars,slash)-max(0.56*PIXEL,p_weight);
  return vec4(inked(mix(c0,c1,0.5+0.5*uv.y),d),fillw(d,0.22));
}`,
});

export const napLight = defineShape({
  name: 'nap-light', about: 'A rounded pool of light that contracts as the sleeper settles.',
  params: { heat: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r-0.87;
  vec3 light = mix(c0,c1,smoothstep(0.35,0.99,r));
  float a = EDGE > 0.2 ? 0.76*halo(max(0.0,r-0.25),0.41)*p_heat : fill(d);
  return vec4(light*(0.35+0.65*p_heat),a);
}`,
});
