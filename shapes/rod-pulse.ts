import { defineShape } from '../core/define.ts';

export const rodPulseTarget = defineShape({
  name: 'rod-pulse-target',
  about: 'A banded cylindrical rod or a spider seen from above.',
  params: { spider: 0, girth: 1, sheen: 0.5 },
  glsl: `float rodSegment(vec2 v, vec2 a, vec2 b) {
  vec2 dir = b-a;
  return length(v-a-dir*clamp(dot(v-a,dir)/dot(dir,dir),0.0,1.0));
}
vec4 shape(vec2 uv) {
  float x = uv.x / p_girth;
  float y = abs(uv.y);
  if (p_spider < 0.5) {
    float band = abs(y-0.67);
    float r = 0.093 + 0.031*(1.0-smoothstep(0.046,0.059,band));
    float d = max(abs(x)-r, y-0.875+0.019*pow(min(abs(x)/r,1.0),2.0));
    float stripe = 1.0-smoothstep(0.018,0.077,abs(x+0.032));
    vec3 col = mix(c1,c0,0.27+0.73*stripe);
    float cap = max(1.0-smoothstep(0.036,0.05,band),smoothstep(0.79,0.80,y));
    col = mix(col,mix(c2,c0,0.48*stripe),cap);
    col = mix(col,c2,0.7*p_sheen*(1.0-smoothstep(0.025,0.074,y)));
    return vec4(inked(col,d*2.9),fillw(d,0.16));
  }
  vec2 v = vec2(abs(uv.x),uv.y);
  float leg = 2.0;
  for (int i=0; i<4; ++i) {
    float f = float(i);
    vec2 hip = vec2(0.10,0.19-0.10*f);
    vec2 knee = vec2(0.60-0.095*abs(f-1.5),0.55-0.35*f);
    vec2 foot = vec2(0.85-0.27*abs(f-1.5),0.74-0.50*f);
    leg = min(leg,min(rodSegment(v,hip,knee)-0.039*p_girth,rodSegment(v,knee,foot)-0.029*p_girth));
  }
  vec2 abdomen = vec2(v.x/p_girth,(v.y+0.25)*0.84);
  float body = min(length(abdomen)-0.276,length(v-vec2(0.0,0.18))-0.192);
  float d = min(body,leg);
  vec3 col = mix(c1,c0,smoothstep(-0.04,0.05,-body));
  float spot = min(length(v-vec2(0.075,0.25))-0.045,abs(abdomen.x)+abs(abdomen.y)*0.76-0.122);
  col = mix(col,c2,fillw(spot,0.09)*(0.74+0.26*p_sheen));
  return vec4(inked(col,d*3.6),fillw(d,0.10));
}`,
});

export const rodPulseLine = defineShape({
  name: 'rod-pulse-line',
  about: 'A fine circular line with opposing highlights or two reflected crescents.',
  params: { width: 0.03, arc: 1, phase: 0, echo: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 axis = vec2(cos(p_phase),sin(p_phase));
  float facing = abs(dot(axis,uv))/max(0.001,r);
  float shine = smoothstep(0.56,1.0,facing);
  float taper = p_echo > 0.5 ? smoothstep(1.0-p_arc,1.0,facing) : 0.76+0.37*shine;
  float w = p_width*taper;
  float d = abs(r-0.8);
  float a = stroke(d,w);
  if (p_echo > 0.5) a *= smoothstep(0.005,0.08,taper);
  float mist = halo(d,0.095)*EDGE*0.35*taper;
  return vec4(mix(c0,c1,shine*0.78),max(a,mist));
}`,
});
