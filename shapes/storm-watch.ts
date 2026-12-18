import { defineShape } from '../core/define.ts';

// Shared aperture keeps the backlit sky and the headland registered as they close.
const frame = `
float border(vec2 q) { return length(q) - 0.945*p_aperture; }
float seg(vec2 q, vec2 a, vec2 b) {
  vec2 v=b-a;
  return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.0,1.0));
}
`;

export const stormSky = defineShape({
  name: 'storm-watch-sky', about: 'A luminous break in a bank of rolling thunderheads, with slanting rain shafts.',
  params: { aperture: 1,seed: 1, ceiling: 0.31, shafts: 13, surge: 0, focus: 0.32, phase: 0 },
  glsl: frame + `vec4 shape(vec2 uv) {
  float x=uv.x, y=uv.y;
  float drift=0.07*sin(p_phase);
  float a=x+drift;
  float low=p_ceiling+0.075*cos(5.1*a+p_seed)+0.049*sin(12.0*a-p_seed)+0.028*cos(24.0*a+p_phase);
  float n=vnoise(vec2(a*9.0+p_seed,y*12.0+0.4*cos(p_phase)));
  float cloud=y-low+(n-0.5)*0.105;
  float shaft=x-0.29*y;
  float streak=vnoise(vec2(shaft*p_shafts+p_seed,1.8*y+sin(p_phase)));
  float rain=(1.0-smoothstep(-0.1,0.02,cloud))*smoothstep(-0.38,0.1,y)*smoothstep(0.26,0.88,streak);
  rain*=0.55+0.45*cos(8.0*shaft+p_seed);
  float lit=1.0-smoothstep(0.0,0.64,length(vec2((x-p_focus)*0.84,cloud)));
  float horizon=1.0-smoothstep(-0.34,0.39,y);
  vec3 sky=mix(c0,c1,0.19+0.68*horizon);
  sky=mix(sky,c2*0.52,0.53*rain+0.18*smoothstep(0.35,0.94,abs(x)));
  float edge=EDGE>0.2?0.045:0.003;
  float shade=0.62-0.38*smoothstep(0.02,0.55,cloud)+0.10*n;
  vec3 bank=mix(c2,c0,0.14+0.30*n)*shade;
  bank+=c0*(0.19+0.32*p_surge)*lit;
  bank*=1.0-0.32*smoothstep(0.10-edge,0.10+edge,cloud+0.055*sin(15.0*a+1.0)+0.035*n);
  vec3 col=mix(sky,bank,smoothstep(-edge,edge,cloud));
  col=mix(col,c1,lit*(0.12+0.62*p_surge));
  float d=border(uv);
  return vec4(inked(col,d*4.0),fillw(d,0.09));
}`,
});

export const stormFork = defineShape({
  name: 'storm-watch-fork', about: 'A torn channel with two thinner tributaries and a reflected pool of light.',
  params: { aperture: 1,seed: 1, focus: 0.32, ceiling: 0.31, width: 0.013, surge: 0 },
  glsl: frame + `
vec4 shape(vec2 uv) {
  float h=p_ceiling+0.085;
  float x=p_focus+0.073;
  float twist=0.032*sin(p_seed);
  vec2 a=vec2(x,h);
  vec2 b=vec2(x-0.095+twist,h*0.73);
  vec2 c=vec2(x-0.026,h*0.64);
  vec2 e=vec2(x-0.15+twist,0.062);
  vec2 f=vec2(x-0.069,0.085);
  vec2 g=vec2(x-0.183,-0.108);
  vec2 j=vec2(x-0.12+twist,-0.1);
  vec2 k=vec2(x-0.26,-0.39);
  float w=max(PIXEL*0.6,p_width*(0.76+1.12*p_surge));
  float top=min(seg(uv,a,b),min(seg(uv,b,c),seg(uv,c,e)));
  float foot=min(seg(uv,e,f),min(seg(uv,f,g),min(seg(uv,g,j),seg(uv,j,k))));
  vec2 r=vec2(x+0.048,h*0.32);
  vec2 l=vec2(x-0.273,-0.135);
  float fork=min(seg(uv,c,r),seg(uv,r,vec2(x+0.17,-0.14)));
  float twig=min(seg(uv,g,l),seg(uv,l,vec2(x-0.33,-0.25)));
  float d=min(min(top-w,foot-0.81*w),min(fork,twig)-0.51*w);
  float light=halo(max(d,0.0),w*4.0);
  vec3 col=mix(c0*0.34,c1,fillw(d,0.014));
  float coverage=max(fillw(d-0.006,0.012),EDGE*light*(0.23+0.52*p_surge));
  return vec4(col,coverage*fillw(border(uv),0.04));
}`,
});

export const stormRidge = defineShape({
  name: 'storm-watch-ridge', about: 'Receding foothills behind a broken rocky ledge.',
  params: { aperture: 1,seed: 1, peaks: 0.17, surge: 0 },
  glsl: frame + `vec4 shape(vec2 uv) {
  float x=uv.x, y=uv.y;
  float rock=vnoise(vec2(x*26.0,p_seed))-0.5;
  float distant=-0.34+p_peaks*(0.87*abs(x-0.22)+0.33*sin(8.0*x+p_seed)+0.21*cos(17.0*x)+0.22*rock);
  float middle=-0.49+0.19*abs(x+0.18)+0.055*cos(11.0*x)+0.063*rock;
  float ledge=-0.525-0.47*max(0.0,x+0.19)-0.17*max(0.0,-x-0.43)+0.035*rock;
  vec3 farHill=mix(c0,c1,0.29+0.20*p_surge);
  vec3 col=mix(farHill,c0*0.51,fillw(y-middle,0.035));
  vec3 nearHill=mix(c0,c2,0.46)*(0.105+0.16*fillw(ledge-y-0.035,0.02));
  col=mix(col,nearHill,fillw(y-ledge,0.018));
  float d=max(border(uv),y-max(distant,max(middle,ledge)));
  return vec4(inked(col,d*6.0),fillw(d,0.035));
}`,
});

export const stormWatcher = defineShape({
  name: 'storm-watch-traveller', about: 'A solitary traveller in profile, coat and scarf catching the gusts.',
  params: { aperture: 1,height: 0.72, gust: 0.32, phase: 0, surge: 0 },
  glsl: frame + `vec4 shape(vec2 uv) {
  vec2 q=(uv-vec2(-0.345,-0.54))/p_height;
  float x=q.x, y=q.y;
  float billow=0.5+0.5*sin(p_phase*2.0);
  float left=-0.132-(0.32+0.14*billow)*max(0.0,0.62-y);
  float right=0.117+0.048*max(0.0,0.53-y);
  float coat=max(max(left-x,x-right),max(y-0.782+0.50*abs(x),0.275+0.18*x+0.022*sin(27.0*x+p_phase)-y));
  float head=length((q-vec2(0.018,0.897))*vec2(1.08,0.93))-0.101;
  head=min(head,seg(q,vec2(0.086,0.915),vec2(0.125,0.88))-0.015);
  float body=min(head,seg(q,vec2(0.0,0.73),vec2(0.019,0.84))-0.064);
  body=min(body,coat);
  body=min(body,seg(q,vec2(0.085,0.674),vec2(0.144,0.413))-0.039);
  body=min(body,seg(q,vec2(-0.076,0.32),vec2(-0.113,0.035))-0.047);
  body=min(body,seg(q,vec2(0.064,0.32),vec2(0.101,0.035))-0.048);
  body=min(body,seg(q,vec2(-0.126,0.023),vec2(-0.056,0.021))-0.031);
  body=min(body,seg(q,vec2(0.095,0.023),vec2(0.172,0.018))-0.033);
  float s=clamp(-x/p_gust,0.0,1.0);
  float fold=0.768+s*(0.046*sin(7.0*s-p_phase*2.0)-0.104);
  float scarf=max(abs(y-fold)-0.036+0.018*s,max(-p_gust-x,x-0.09));
  float rim=smoothstep(-0.022,-0.003,body)*smoothstep(0.06,0.115,x);
  vec3 col=mix(c0*0.065,c1,rim*(0.32+0.52*p_surge));
  col=mix(col,c2,fillw(scarf,0.018));
  return vec4(col,fillw(max(border(uv),min(body,scarf)*p_height),0.012));
}`,
});
