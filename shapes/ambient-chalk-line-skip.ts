import { defineShape } from '../core/define.ts';

// The road and the powder share a cross-section even when the game hides the road.
const split = `
float cut(float y) {
  float t = abs(y);
  float bend = 0.34*t - 0.90*max(t-0.24,0.0) + 1.7*max(t-0.39,0.0)
             - 1.85*max(t-0.56,0.0) + 1.35*max(t-0.72,0.0);
  float chip = abs(fract(8.5*y + p_salt)-0.5) - abs(fract(p_salt)-0.5);
  return sign(y)*bend + 0.073*chip + 0.055*y*sin(p_salt*5.0);
}
float lip(float y) {
  return p_gap * max(0.0, 1.0 - abs(y)*1.16) * (0.89 + 0.22*abs(fract(5.7*y+p_salt)*2.0-1.0));
}`;

export const pavementSplit = defineShape({
  name: 'pavement-split',
  about: 'A split tapering into two hairline branches, with a narrow bevel along the broken lip.',
  params: { gap: 0.1, salt: 1, weight: 1 },
  glsl: `${split}
vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x*0.66;
  float side = x-cut(y);
  float w = p_weight*lip(y);
  float d = max(abs(side)-w, abs(y)-0.86);
  float t = abs(y)-0.31;
  float fork = cut(sign(y)*0.31) - sign(y)*(1.44*t - 1.1*max(t-0.115,0.0) + 1.55*max(t-0.21,0.0));
  float twig = max(abs(x-fork)-p_gap*0.37*p_weight*(1.0-t/0.35), max(-t,t-0.35));
  float edge = max(min(d,twig),abs(y)-0.88*sqrt(p_weight));
  float bevel = min(w*0.44,0.028*p_weight);
  vec3 stone = mix(c0*0.34,c0, smoothstep(0.0,0.8,abs(side)/max(0.001,w)));
  vec3 rim = side > 0.0 ? c1 : mix(c0,c2,0.38);
  vec3 tone = mix(stone,rim,smoothstep(-bevel-0.001,-0.35*bevel,d));
  if (twig < d) tone = mix(c0,c1,0.23);
  return vec4(tone,fillw(edge,0.064)*step(0.001,p_weight));
}`,
});

export const chalkRub = defineShape({
  name: 'chalk-rub',
  about: 'Dry chalk catches on the grain of two banks, with long grooves from the chipped writing face.',
  params: { gap: 0.1, salt: 1, height: 0.35, width: 0.3, grain: 0.6, head: 1, tail: -1 },
  glsl: `${split}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y*p_height;
  float paper = hash21(floor(uv*vec2(144.0,41.0))+p_salt);
  float chalk = hash21(floor(uv*vec2(55.0,18.0))+p_salt);
  float offset = 0.043*sin(5.3*x+p_salt) + 0.019*sin(15.0*x+p_salt) + 0.075*x;
  float h = uv.y-offset;
  float grooves = vnoise(vec2(x*5.0+p_salt,h*27.0));
  float pressure = 0.94+0.08*sin(12.0*x+p_salt) + p_grain*(0.47*(chalk-0.5)+0.6*(paper-0.5));
  float wall = lip(y)+0.025+0.029*chalk-abs(x-cut(y));
  float end = max(x-p_head,p_tail-x)+0.04*abs(h)+0.033*(paper-0.5);
  float d = max(max(wall,end), (abs(h)-p_width*pressure)*0.36);
  float grit = 0.49*grooves+0.28*chalk+0.23*paper;
  float shoulder = smoothstep(0.4,1.1,abs(h)/max(p_width,0.001));
  float coverage = fillw(d,0.043)*step(0.1+(0.20+0.11*shoulder)*p_grain,grit);
  vec3 powder = mix(c0,c1,smoothstep(0.34,0.72,grit));
  powder = mix(powder,c2,shoulder*0.88);
  return vec4(powder,coverage);
}`,
});
