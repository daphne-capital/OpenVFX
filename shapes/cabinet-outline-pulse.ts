import { defineShape } from '../core/index.ts';

// Mirror the joinery about the centre seam. Together the crown, side rails,
// plinth and two short feet form one continuous perimeter, with no inner seams.
export const cabinetRim = defineShape({
  name: 'cabinet-rim',
  about: 'A stepped cabinet silhouette with a luminous rim and a travelling highlight.',
  params: { span: 0.48, height: 0.68, width: 0.03, overhang: 0.05, reveal: 1, heat: 1, gleam: 0 },
  glsl: `float joinery(vec2 q, vec2 b) {
  vec2 d = abs(q) - b;
  return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
}
vec4 shape(vec2 uv) {
  float w = p_span;
  float h = p_height;
  vec2 q = abs(uv);
  float body = joinery(uv, vec2(w,h-0.045));
  float trim = joinery(q-vec2(0.0,h-0.039), vec2(w+p_overhang,0.039));
  float foot = joinery(vec2(q.x-w+0.065,uv.y+h+0.026), vec2(0.054,0.058));
  float d = abs(min(min(body,trim),foot));
  float band = stroke(d,p_width);
  float beam = 1.0-smoothstep(0.0,0.46,abs(uv.y+0.48*uv.x-p_gleam));
  float hot = 1.0-smoothstep(0.0,p_width*0.49,d);
  vec3 paint = mix(c1,c0,0.22+0.65*p_heat);
  paint = mix(paint,c2,hot*(0.2+0.74*p_heat)+beam*0.18);
  float aura = halo(d,p_width*2.2)*(0.25+0.53*p_heat)*smoothstep(0.2,0.6,EDGE);
  float mask = step(q.y+0.28*q.x,p_reveal*(h+0.28*w+0.15));
  return vec4(mix(c0,paint,band),max(aura,band)*mask);
}`,
});

export const cabinetDoors = defineShape({
  name: 'cabinet-doors',
  about: 'Twin recessed door panels with chamfered mouldings, matching pulls and rails.',
  params: { span: 0.48, height: 0.68, width: 0.016, inset: 0.055, pull: 0.08, reveal: 1, heat: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float w = p_span;
  float h = p_height;
  vec2 q = abs(uv);
  vec2 b = vec2(w*0.5-p_inset,h-0.08-p_inset);
  vec2 t = abs(vec2(q.x-w*0.5,uv.y))-b;
  float bevel = max(max(t.x,t.y),(t.x+t.y+0.058)*0.7071);
  float panel = stroke(bevel,p_width);
  float rail = max(q.y-h+0.08,q.x-w);
  float seam = stroke(min(abs(rail),max(q.x,q.y-h+0.08)),p_width*1.22);
  float grip = length(vec2(q.x-w*0.255,max(q.y-p_pull,0.0)));
  float hardware = fillw(grip-max(0.016,0.58*PIXEL),0.035);
  float shine = smoothstep(0.0,0.5,uv.y+0.28*uv.x+0.18);
  vec3 wood = mix(c0,c2,0.27+shine*0.61);
  vec3 paint = mix(mix(wood,mix(c0,c1,0.44*p_heat),seam),c2,hardware);
  float mask = step(q.y+0.28*q.x,p_reveal*(h+0.28*w+0.15));
  return vec4(paint,max(max(panel,seam),hardware)*mask);
}`,
});

export const cabinetGlint = defineShape({
  name: 'cabinet-glint',
  about: 'A four-point reflection caught on polished cabinet trim.',
  params: { x: 0.53, y: 0.66, radius: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv-vec2(p_x,p_y));
  float r = max(0.001,p_radius);
  float d = q.x+q.y+q.x*q.y*8.0/r-0.86*r;
  float star = fillw(d,r*0.3);
  float body = halo(length(q),0.72*r)*smoothstep(0.2,0.6,EDGE);
  return vec4(mix(c0,c1,1.0-smoothstep(0.0,0.26*r,length(q))),max(star,body));
}`,
});
