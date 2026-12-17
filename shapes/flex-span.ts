import { defineShape } from '../core/index.ts';

// Work in half-spans. A clamped quartic keeps both ends level as the web yields.
export const flexSpan = defineShape({
  name: 'flex-span',
  about: 'Bowing beam with a recessed web, rolled edges and bolted saddles.',
  params: { bend: 0.5, depth: 0.12, open: 1, reach: 1, offset: 0, bays: 8, detail: 0, strain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_open <= 0.01) return vec4(c0, 0.0);
  float x = uv.x / 0.91;
  float a = abs(x);
  float arch = max(0.0, 1.0 - x*x);
  float slope = 4.0 * x * arch * p_bend;
  float y = (uv.y / 0.91 - 0.23 + p_offset + p_bend * arch * arch) / sqrt(1.0 + slope*slope);
  float h = max(0.001, p_depth * p_open);
  float t = y / h;
  float end = a - p_reach;
  float d = max(end, abs(y) - h);
  if (p_detail < 0.5) {
    float shade = max(end, abs(y) - h * (0.52 + 0.35*arch));
    return vec4(c0, fillw(shade, 0.12));
  }
  if (p_detail < 1.5) {
    float gleam = smoothstep(-0.7, 0.55, t);
    float hot = exp(-10.0*x*x) * p_strain;
    vec3 web = mix(c1, c0, 0.22 + 0.54*gleam);
    float streak = abs(x + 0.16*y - (PLAY-0.5)*1.48);
    web = mix(web, c2, 0.6*hot + 0.27*(1.0-smoothstep(0.03,0.14,streak)));
    float bevel = fillw((0.62-abs(t))*h, 0.03);
    web = mix(web, c1, bevel);
    return vec4(inked(web, d*2.8), fillw(d, 0.09));
  }
  if (p_detail < 2.5) {
    float rail = max(end, abs(abs(y)-0.82*h)-0.145*h);
    vec3 rgb = mix(c1, c0, step(0.0, y));
    rgb = mix(rgb, c2, 0.78*fillw(abs(y-0.91*h)-0.04*h, 0.01));
    return vec4(rgb, fillw(rail, 0.035));
  }
  if (p_detail < 3.5) {
    float cell = fract((x+1.0)*0.5*p_bays);
    float rib = abs(cell-0.5)*2.0/p_bays;
    float strut = max(rib - 0.18*h, abs(y)-0.67*h);
    float shoe = max(abs(a-0.916)-0.073, abs(y)-1.2*h);
    float bolt = length(vec2(a-0.916, abs(y)-0.58*h)) - min(0.024, 0.19*h);
    float edge = abs(a-0.916)-0.046;
    vec3 plate = mix(c1,c0,fillw(edge,0.04));
    plate = mix(plate,c2,fillw(bolt,0.02));
    vec3 ridge = mix(c1,c0,step(0.5,cell));
    vec3 rgb = mix(ridge,plate,fillw(shoe,0.04));
    float panel = max(end, min(shoe,strut));
    return vec4(inked(rgb, panel*3.6), fillw(panel,0.045));
  }
  float band = abs(y+0.82*h) - h * (0.07 + 0.14*arch*arch) * p_strain;
  float run = a - 0.76*p_strain;
  float shine = max(max(run,end),band);
  return vec4(mix(c0,c1,smoothstep(0.0,0.6,a)), fillw(shine,0.017));
}`,
});
