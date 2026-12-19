import { defineShape } from '../core/define.ts';

export const riverLog = defineShape({
  name: 'river-log',
  about: 'A bark-covered snag with a broken branch, a knot and growth rings on its cut end.',
  params: { knot: 0.05 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y * 1.8;
  float grain = y + 0.054*sin(10.0*x + PLAY*5.0) + 0.07*sin(x*4.0);
  vec2 eye = vec2((x-p_knot)*5.5, (grain-0.1)*2.7);
  float radius = length(eye);
  float bark = abs(y) - 0.73 + 0.032*sin(x*19.0) + 0.032*cos(x*8.0);
  float tip = x - 0.85 + 0.075*y*y + 0.035*sin(10.0*y);
  float body = max(bark,max(tip,-x-0.69));
  vec2 end = vec2((x+0.69)*5.5,y*1.31);
  float cap = length(end)-1.0;
  float twig = max(abs(x-0.39+0.23*(y-0.6))-0.083,abs(y-0.99)-0.46+0.055*cos(x*23.0));
  float d = min(min(body*0.6,cap*0.19),twig);
  float fibre = grain + 0.32*exp(-radius*radius)*sign(eye.y);
  float stripe = smoothstep(0.55,0.79,sin(14.0*fibre + 1.7*sin(x*4.0)));
  vec3 rgb = mix(c1,c0,0.28+0.65*smoothstep(-0.52,0.18,y));
  rgb = mix(rgb,c1,0.68*stripe);
  rgb = mix(rgb,c2,0.76*smoothstep(0.43,0.54,grain));
  rgb = mix(rgb,c1,fillw((radius-0.77)*0.2,0.16));
  rgb = mix(rgb,c2,stroke((radius-0.46)*0.2,0.034));
  if (twig < 0.0 && y > 0.58) rgb = mix(c1,c0,step(0.36,x+0.23*(y-0.6)));
  float rings = abs(length(end+vec2(0.06,-0.07))-0.49);
  vec3 cut = mix(c2,c1,max(stroke(rings*0.18,0.036),smoothstep(0.77,0.88,cap+1.0)));
  rgb = mix(rgb,cut,fillw(cap*0.19,0.16));
  return vec4(inked(rgb,d),fillw(d,0.24));
}`,
});

export const mooringPole = defineShape({
  name: 'mooring-pole',
  about: 'A round dock piling with a cut top, dark wet foot and two turns of rope.',
  params: { wrap: 0.42 },
  glsl: `vec4 shape(vec2 uv) {
  float x=uv.x;
  float y=uv.y;
  float base = y + 0.87 - 0.065*x*x;
  float top = length(vec2(x*1.29,(y-0.8)*9.5))-1.0;
  float band = y - p_wrap - 0.055*x*x + 0.034*x;
  float cord = max(abs(x)-0.91,abs(abs(band)-0.06)-0.052);
  float post = max(abs(x)-0.775,max(-base,y-0.8));
  float d = min(min(post,top*0.12),cord);
  float grooves = sin(x*15.0+sin(y*6.0+PLAY)*0.63);
  vec3 rgb = mix(c1,c0,0.23+0.56*smoothstep(0.55,1.55,1.0-x)+0.14*grooves);
  rgb = mix(rgb,c2,0.64*stroke(x+0.45+0.04*sin(y*8.0),0.17));
  rgb *= 0.63+0.37*smoothstep(0.17,0.25,base);
  vec3 rope = mix(c0,c2,0.58+0.4*sin(19.0*x-32.0*band));
  rgb = mix(rgb,rope,fillw(cord,0.1));
  rgb = mix(rgb,mix(c2,c1,stroke(top*0.12+0.056,0.016)),fillw(top*0.12,0.08));
  return vec4(inked(rgb,d),fillw(d,0.18));
}`,
});
