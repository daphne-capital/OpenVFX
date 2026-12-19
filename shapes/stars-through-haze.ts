import { defineShape } from '../core/define.ts';

// Both depths of stars sample the clearing at the star centre, not at each ray's tip.
const opening = `
float foldHeight(vec2 q) {
  return q.y - 0.21*q.x - 0.085*sin(5.5*q.x + p_phase);
}
float windowEdge(vec2 q) {
  return abs(foldHeight(q)) + 0.22*abs(q.x) - p_gap;
}`;

export const partingMist = defineShape({
  name: 'parting-mist',
  about: 'Two scalloped sheets of sky mist curling away from the same diagonal fold.',
  params: { phase: 1, gap: 0, thickness: 1, cover: 1 },
  glsl: `${opening}
vec4 shape(vec2 uv) {
  float h = foldHeight(uv);
  vec2 q = vec2(uv.x*2.8 + p_phase, h*5.2 - sign(h)*p_gap*2.0);
  float roll = vnoise(q + vec2(U*0.54, 0.0));
  float lace = vnoise(q*2.7 + vec2(roll, U*0.8));
  float cloud = roll*0.68 + lace*0.32;
  float rim = windowEdge(uv) + 0.29*p_gap + (cloud - 0.5)*0.32;
  float outer = (length(vec2(uv.x, h*1.46)) - 0.82) + (0.5-cloud)*0.38;
  float d = max(-rim, outer) + 0.42*(1.0-p_cover) + (1.0-p_thickness)*0.12;
  float crest = 1.0 - smoothstep(0.0, 0.14, abs(rim));
  vec3 col = mix(c0, c1, smoothstep(0.26, 0.76, cloud));
  col = mix(col, c2, 0.62*crest + 0.23*lace);
  float a = (1.0-smoothstep(-0.26, 0.12, d))*(0.12+0.52*cloud)*p_cover*p_thickness;
  if (EDGE < 0.2) {
    float cut = max(d, 0.37-cloud + 0.54*(1.0-p_cover));
    a = fillw(cut, 0.08);
    col = inked(col, cut*4.0);
  }
  return vec4(col, a*(1.0-smoothstep(0.94, 1.0, max(abs(uv.x), abs(uv.y)))));
}`,
});

export const clearingStars = defineShape({
  name: 'clearing-stars',
  about: 'Fixed scattered points sharpen to four tapered rays as a break in the mist reaches them.',
  params: { phase: 1, gap: 0, cells: 3, weight: 1, rays: 1, twinkle: 1, shine: 1 },
  glsl: `${opening}
vec4 shape(vec2 uv) {
  vec2 grid = uv*p_cells;
  vec2 cell = floor(grid+0.5);
  vec2 id = cell + vec2(p_phase*6.0, p_cells);
  float rank = hash21(id+7.8);
  float scatter = p_rays < 0.5 ? 0.65 : 0.38;
  vec2 centre = (cell + (vec2(hash21(id), hash21(id+3.7))-0.5)*scatter)/p_cells;
  float reach = length(centre*vec2(1.07, 1.36));
  float visible = (1.0-smoothstep(0.78, 0.97, reach))*(1.0-smoothstep(-0.15, 0.09, windowEdge(centre)+0.12*rank));
  float pulse = 1.0 + p_twinkle*0.19*sin(13.0*U+rank*18.0);
  float r = p_weight*(0.55+0.45*rank)*pulse*visible*p_shine;
  vec2 q = abs(grid - centre*p_cells);
  float radius = length(q);
  float point = max(r*0.27, min(0.53*PIXEL*p_cells, r*0.8));
  vec2 arms = q*vec2(1.17, 0.94);
  float spike = max(arms.x,arms.y) + min(arms.x,arms.y)*(2.3 + 8.0*max(arms.x,arms.y));
  float d = min(radius-point, (spike - r*p_rays)*0.38);
  float a = fillw(d/p_cells, 0.09/p_cells);
  vec3 color = mix(c0, c1, rank);
  color = mix(color, c2, 1.0-smoothstep(0.0, max(0.001,point*1.2), radius));
  float air = halo(radius, max(0.001,r*0.72))*0.55*EDGE;
  float mask = 1.0-smoothstep(0.26,0.31,max(q.x,q.y));
  return vec4(inked(color, d*2.8), max(a,air)*mask*smoothstep(0.0,0.035,r));
}`,
});
