import { defineShape } from '../core/define.ts';

// A pair of sloping plies forms each V. Curl their ends into the stitch above
// and darken the join so the columns look interlocked rather than printed on.
export const stockingStitch = defineShape({
  name: 'stocking-stitch',
  about: 'A swatch of stocking stitch with twisted yarn and a soft, uneven selvage.',
  params: { columns: 9, rows: 6, loft: 0.9, fuzz: 0.03, band: 0, dye: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= 0.055*sin(3.4*q.x+0.7);
  q.x -= 0.024*sin(4.0*q.y);
  vec2 grid = q*vec2(p_columns,p_rows)/1.72;
  float fibre = vnoise(grid*vec2(11.0,7.0)+PLAY*13.0);
  vec2 edge = abs(q)-vec2(0.73,0.69);
  float d = length(max(edge,vec2(0.0))) + min(max(edge.x,edge.y),0.0) - 0.15;
  d += p_fuzz*(fibre-0.5)*0.62 + 0.009*cos(grid.x*6.283185)*cos(grid.y*6.283185);
  vec2 cell = fract(grid+0.5)-0.5;
  float x = abs(cell.x);
  float y = fract(cell.y-1.32*x+0.28)-0.5;
  float ply = (x-0.245-0.125*y+0.048*cos(4.2*y))/(0.24*p_loft);
  float relief = max(0.0,1.0-ply*ply-2.5*y*y);
  float twist = 0.5+0.5*sin(24.0*y+6.0*ply+2.4*fibre);
  float nap = relief*(0.64+0.22*twist+0.14*fibre);
  float light = 0.74+0.14*sin(5.2*q.x-1.8*q.y)+0.12*q.y;
  float coverage = fillw(d,0.09);
  if (p_band > 0.5) {
    float threshold = p_band > 1.5 ? 0.42 : 0.12;
    coverage *= fillw((threshold-nap)*0.1,0.024);
  }
  vec3 yarn = mix(c0,c1,0.15+0.24*nap);
  float shade = (0.29+0.52*nap)*light;
  yarn *= mix(shade,0.55+0.45*shade,p_dye);
  return vec4(inked(yarn,d),coverage);
}`,
});

export const woolGlint = defineShape({
  name: 'wool-glint',
  about: 'A tiny bead of light caught on the curve of a fibre with a local soft spill.',
  params: { shine: 0.8, spread: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float radius = max(0.73*PIXEL, (0.15+0.16*p_shine)*(EDGE<0.2 ? 1.3 : 1.0));
  float d = r-radius;
  float body = fillw(d,0.25);
  float spill = halo(max(0.0,d),p_spread)*p_shine;
  float a = EDGE<0.2 ? body : max(body*(0.54+0.46*p_shine),0.51*spill);
  vec3 bead = mix(c0,c1,1.0-smoothstep(0.0,radius*1.2,r));
  return vec4(mix(c2,bead,body),a);
}`,
});
