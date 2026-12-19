import { defineShape } from '../core/define.ts';

export const ashNet = defineShape({
  name: 'ash-net',
  about: 'A slack diamond weave held between two bound ends, with a rolled front cord.',
  params: { span: 1.7, sag: 1, bow: 1, depth: 0.74, cells: 10, thread: 0.03, mute: 0, show: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = (p_sag + p_depth) * 0.5;
  vec2 xy = uv * vec2(p_span + 0.22, h + 0.34) / max(0.001,p_show) + vec2(0.0, h);
  float x = xy.x / p_span;
  float lip = p_sag - p_bow * (1.0 - x*x);
  float slope = 2.0 * x * p_bow / p_span;
  float y = xy.y - lip;
  float side = abs(xy.x) - p_span;
  float rim = abs(y - p_depth * 0.5) - p_depth * 0.5;
  // Measure perpendicular to each strand, even on the steep outer shoulders.
  float a = 0.5 * p_cells / p_span;
  float b = 1.5 / p_depth;
  vec2 lines = a * (xy.x + p_span) + vec2(b, -b) * y;
  vec2 gap = abs(fract(lines + 0.5) - 0.5);
  vec2 norm = vec2(length(vec2(a-b*slope,b)), length(vec2(a+b*slope,b)));
  gap /= norm;
  float px = PIXEL * (h + 0.34);
  float wire = max(p_thread * 1.36, px * 0.75);
  float net = max(max(rim,side), min(gap.x, gap.y) - wire*0.5);
  float rope = max(side, abs(rim)/length(vec2(1.0,slope)) - wire * 1.1);
  float binding = max(abs(side) - wire*1.55, abs(xy.y - p_sag - p_depth*0.5) - p_depth*0.5 - wire*1.8);
  float d = min(net, min(rope,binding));
  vec3 rgb = mix(c1,c0,step(gap.x,gap.y));
  if (rope < 0.0) rgb = mix(c1,c2,0.36+0.54*step(0.0,y-p_depth*0.5)*step(0.0,rim)+0.36*step(y,0.0));
  if (binding < 0.0) rgb = mix(c1,c2,step(0.42,fract((xy.y-p_sag)*6.0/p_depth)));
  float grey = (rgb.r + 2.0 * rgb.g + rgb.b) * 0.25;
  rgb = mix(rgb,vec3(grey),p_mute);
  return vec4(inked(rgb, d*0.22/wire),fillw(d,wire*0.42)*step(0.02,p_show));
}`,
});
