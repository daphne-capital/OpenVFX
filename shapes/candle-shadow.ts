import { defineShape } from '../core/define.ts';

export const pillarWax = defineShape({
  name: 'pillar-wax',
  about: 'A rounded column with a recessed melt pool and beads of wax clinging to the rim.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float lip = 0.69 + 0.07*x*x + 0.025*sin(8.0*x);
  float cap = length(vec2(x, (y-lip)*5.2))-0.83;
  float foot = length(vec2(x, (y+0.73)*5.6))-0.83;
  float d = min(min(cap,foot)*0.45, max(abs(x)-0.83,max(y-lip,-0.73-y)));
  vec3 body = mix(c1,c0,smoothstep(-0.72,0.66,y-0.54*x));
  body = mix(body,c2,0.38*(1.0-smoothstep(0.0,0.27,abs(x+0.46))));
  body = mix(body,c2,0.9*fillw(cap,0.35));
  body = mix(body,c0,fillw(cap+0.22,0.35));
  return vec4(inked(body,d),fillw(d,0.45));
}`,
});

export const waxBeads = defineShape({
  name: 'wax-beads',
  about: 'Wax builds under the lip in staggered trails with rounded ends.',
  params: { run: 1, beads: 3 },
  glsl: `vec4 shape(vec2 uv) {
  float d = 1.0;
  float shine = 1.0;
  for (int i=0; i<5; i++) {
    if (float(i)<p_beads) {
      float x = 0.31*float(i)-0.155*(p_beads-1.0);
      float t = fract(U+float(i)*0.63+PLAY);
      float head = 0.62;
      float r = (0.124+0.021*cos(float(i)*4.2))*smoothstep(0.0,0.16,t)*(1.0-smoothstep(0.77,1.0,t));
      float endY = head-p_run*smoothstep(0.0,0.95,t)*(0.78+0.22*cos(float(i)*3.1));
      vec2 bead = vec2(uv.x-x,(uv.y-endY)*1.55);
      vec2 stem = vec2(bead.x,(uv.y-clamp(uv.y,endY,head))*2.0);
      d = min(d,min(length(stem)-r*0.62,length(bead)-r));
      shine = min(shine,length(bead+vec2(0.04,-0.02))-0.4*r);
    }
  }
  return vec4(mix(c0,c1,fillw(shine,0.08)),fillw(d,0.14));
}`,
});

export const quietWick = defineShape({
  name: 'quiet-wick',
  about: 'A single tapered flame around a bright inner tongue.',
  params: { sway: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853*(U+PLAY);
  float y = uv.y;
  float x = uv.x-p_sway*(sin(t)+0.45*sin(3.0*t))*(y+0.8)*0.55;
  float d = length(vec2(x/max(0.18,0.64-0.52*y),y))-0.77;
  float inner = length(vec2(x/0.44,(y+0.34)*1.5))-0.51;
  vec3 fire = mix(c2,c0,smoothstep(0.0,0.19,-d));
  fire = mix(fire,c1,fillw(inner,0.46));
  return vec4(inked(fire,d),fillw(d,0.42));
}`,
});

export const penumbra = defineShape({
  name: 'candle-penumbra',
  about: 'A projected shadow broadening and softening away from the candle.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  float t = clamp(0.5+0.6*uv.x,0.0,1.0);
  float d = length(vec2(max(abs(uv.x)-0.57,0.0)*3.0,uv.y/(0.44+0.39*t)))-0.76;
  float a = EDGE>0.2 ? (1.0-smoothstep(-0.35*t,0.19+0.25*t,d))*(1.0-0.53*t) : fillw(d,0.5);
  return vec4(c0,a);
}`,
});
