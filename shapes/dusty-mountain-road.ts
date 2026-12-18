import { defineShape } from '../core/define.ts';

export const crag = defineShape({
  name: 'dust-road-crag',
  about: 'A split rock face with a wind-cut snow line and a long sloping foot.',
  params: { lean: 0.1, snow: 0.27, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float h = (uv.y + 0.88) / 1.73;
  float cut = vnoise(vec2(17.0*x, p_grain));
  float crest = 1.0 - abs(x-p_lean) / (0.94-sign(x-p_lean)*p_lean);
  crest += (cut-0.54)*0.082 - 0.05*abs(sin(10.0*(x-p_lean)));
  float d = max(h-crest, 0.04*abs(x) - h);
  float spine = x - p_lean*h + 0.11*sin(h*8.0)*(1.0-h) + (cut-0.5)*0.08;
  float slab = vnoise(vec2(14.0*(x+0.5*h*sign(spine)), p_grain+3.0));
  vec3 rock = mix(c0, c1, 0.12+0.74*smoothstep(-0.02,0.02,spine));
  rock = mix(rock,c1,0.38*smoothstep(0.48,0.62,slab));
  float line = 1.0 - p_snow + 0.10*sin(25.0*x+p_grain) + 0.11*(cut-0.5);
  vec3 snow = mix(c2, c0, 0.46*step(0.0,spine));
  vec3 face = mix(rock, snow, smoothstep(line-0.012,line+0.012,h));
  return vec4(inked(face, d*1.8), fillw(d,0.24));
}`,
});

export const dirtTrack = defineShape({
  name: 'dust-road-track',
  about: 'A foreshortened dirt strip with paired wheel ruts, loose gravel and a rolling lip.',
  params: { head: 1, bend: 0.27, span: 0.4, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float s = (uv.y+0.92)/1.84;
  float nearEnd = 1.0-clamp(s,0.0,1.0);
  float axis = p_bend*sin(8.9*s-1.38)*(0.22+0.78*nearEnd);
  float w = p_span*(0.075+0.925*nearEnd*nearEnd);
  float side = uv.x-axis;
  float lane = abs(side)/w;
  float grit = vnoise(vec2(uv.x*33.0,s*62.0+p_grain));
  float shoulder = abs(side)-w*(0.94+0.12*grit);
  float front = s-p_head + 0.026*lane*lane*nearEnd;
  float d = max(shoulder,max(front*1.6,(-s+0.022*lane*lane)*1.6));
  float furrow = abs(lane-0.53+0.10*(grit-0.5));
  float rut = 1.0-smoothstep(0.09,0.17,furrow);
  vec3 dirt = mix(c0,c2,0.15+0.27*grit);
  dirt = mix(dirt,c1,0.88*rut);
  dirt = mix(dirt,c1,smoothstep(0.79,0.91,lane));
  dirt = mix(dirt,c2,0.56*smoothstep(0.72,0.86,grit));
  float curl = (1.0-smoothstep(0.02,0.065,-front))*nearEnd;
  dirt = mix(dirt,c2,curl);
  return vec4(inked(dirt,d*3.5),fillw(d,0.11));
}`,
});
