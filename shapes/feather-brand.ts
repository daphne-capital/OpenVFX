import { defineShape } from '../core/define.ts';

export const brandWood = defineShape({
  name: 'brand-wood',
  about: 'Split ends and rings bending around a pair of knots on a thin shaving of timber.',
  params: { grain: 9, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x, y = uv.y;
  vec2 a = (uv - vec2(-0.49,0.32)) * vec2(0.53,1.0);
  vec2 b = (uv - vec2(0.51,-0.35)) * vec2(0.46,1.0);
  float knot = min(length(a),length(b));
  float w = y + 0.024*sin(5.0*x+3.0*y+p_phase) + 0.015*sin(9.0*x-5.0*y);
  w += 0.115*(a.y/(length(a)+0.012)*exp(-9.0*length(a))+b.y/(length(b)+0.012)*exp(-9.0*length(b)));
  float grain = w*p_grain + 0.13*sin(19.0*w + 3.0*x + p_phase);
  float rings = abs(fract(grain)-0.5);
  float fiber = vnoise(vec2(x*4.0+p_phase, w*82.0));
  float ends = 0.949 - 0.125*y*y - 0.115*hash21(vec2(floor(grain*2.0),sign(x)+p_phase));
  float d = max(abs(x)-ends + 0.071*(fiber-0.5),abs(w)-0.765+0.105*x*x);
  float splitDepth = 0.713 + 0.115*hash21(vec2(floor(grain*0.5),sign(x)+p_phase));
  float cut = max(abs(fract(grain*0.5)-0.47)*0.22-0.006,splitDepth-abs(x));
  d = max(d,-cut);
  float late = smoothstep(0.26,0.49,rings);
  vec3 wood = mix(c0,c1,0.19+0.43*late+0.25*fiber);
  wood = mix(wood,c2,0.39*smoothstep(0.39,0.5,rings)+0.12*fiber);
  wood *= 0.48 + 0.26*fiber + 0.16*late;
  wood *= 0.48+0.52*smoothstep(0.025,0.054,knot);
  wood *= 0.66+0.34*smoothstep(0.0,0.065,-d);
  return vec4(inked(wood,d*1.7),fillw(d,0.12));
}`,
});

export const brandPlume = defineShape({
  name: 'brand-plume',
  about: 'A curved quill conducts a coal front into swept barbs that cool to a grooved charcoal print.',
  params: { front: 0, bend: 0.08, breadth: 0.29, count: 12, cooling: 0.23, shaft: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float along = dot(uv,vec2(0.8,0.6));
  float across = dot(uv,vec2(-0.6,0.8));
  float t = (along+0.86)/1.72;
  float y = across - p_bend*4.0*t*(1.0-t);
  float side = step(0.0,y);
  float r = abs(y);
  float q = r/(p_breadth*(0.88+0.12*side));
  float root = t - (0.12*q+0.07*q*q)*(0.8+0.45*t);
  float n = clamp((t-0.15)/0.85,0.0,1.0);
  float span = pow(max(0.0,sin(3.141593*n)),0.72)*(1.21-0.49*n);
  float row = (root-0.15)*p_count+0.24*side+0.07*sin(21.0*root+p_phase);
  float split = hash21(vec2(floor(row),p_phase+side));
  float gap = abs(fract(row)-0.5);
  float reach = span*(0.89+0.11*split);
  float vane = max((q-reach)*p_breadth,max(0.15-root,t-0.987));
  float notch = (gap-0.49+q*(0.08+0.19*split*split))*1.3/p_count;
  vane = max(vane,min(notch,r-0.026));
  float stemWidth = mix(0.036,0.008,clamp(t,0.0,1.0));
  float stem = max(r-stemWidth,max(-t,t-1.0));
  float noise = vnoise(uv*44.0+p_phase)-0.5;
  float age = p_front - mix(root+0.56*q+0.06*split*q+noise*0.054,t,p_shaft);
  float d = max(mix(vane,stem,p_shaft)+0.006*noise,-age*0.62);
  float fire = 1.0-smoothstep(0.0,p_cooling,age);
  float seam = 1.0-smoothstep(0.0,0.055,abs(age));
  float grooves = 0.5+0.5*sin(row*18.85);
  vec3 charred = mix(c0,c1,0.15+0.35*grooves)*(0.17+0.19*grooves+0.1*noise);
  float ridge = 1.0-smoothstep(0.0,0.72,abs(y/stemWidth-0.28));
  charred = mix(charred,mix(c0*0.15,mix(c0,c1,0.32)*0.64,ridge),p_shaft);
  vec3 heat = mix(c1,c2,clamp(0.25+0.62*fire+noise*0.45,0.0,1.0));
  vec3 rgb = mix(charred,heat,fire);
  rgb = mix(rgb,c2*(1.0+0.58*seam),seam);
  float cover = fillw(d,0.046);
  float aura = EDGE*seam*0.55*halo(max(d,0.0),0.068);
  return vec4(inked(rgb,d*5.0),max(cover,aura));
}`,
});
