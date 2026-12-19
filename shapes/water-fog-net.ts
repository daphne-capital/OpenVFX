import { defineShape } from '../core/define.ts';

// Undo the bow of the two ropes before mapping the bias weave. A whole lattice
// step on both diagonals is a knot, so the water and the threads share anchors.
const weave = `
vec2 knots(vec2 uv) {
  float x = uv.x / 0.84;
  float y = (uv.y + p_sag * (1.0 - x*x)) / 0.445;
  return vec2(x, y);
}
vec2 bias(vec2 q) {
  return vec2(q.x * p_cells + q.y * 2.0, q.x * p_cells - q.y * 2.0);
}`;

export const catchNet = defineShape({
  name: 'fog-net-weave',
  about: 'Two bowed ropes carrying a knotted diamond net with short tied ends.',
  params: { sag: 0.16, cells: 4, thread: 0.009 },
  glsl: `${weave}
vec4 shape(vec2 uv) {
  vec2 q = knots(uv);
  vec2 cell = abs(fract(bias(q) + 0.5) - 0.5);
  float pitch = 1.0 / length(vec2(p_cells / 0.84, 2.0 / 0.445));
  vec2 edge = (abs(q) - 1.0) * vec2(0.84, 0.445);
  float fibre = max(p_thread*1.48, 0.50*PIXEL);
  float strand = max(max(edge.x, edge.y), min(cell.x, cell.y) * pitch - fibre);
  float knot = max(max(edge.x, edge.y), length(cell) * pitch - 1.65*fibre);
  float rope = min(max(abs(edge.y) - 2.4*p_thread, edge.x - 0.093),
                   max(abs(edge.x) - 1.8*p_thread, edge.y - 0.064));
  float tie = length(edge) - 4.3*p_thread;
  float d = min(min(rope, tie), min(strand, knot));
  float twist = 0.5 + 0.5*cos(80.0*uv.x + 120.0*edge.y);
  vec3 yarn = mix(c0, c1, cell.x < cell.y ? 0.18 : 0.65);
  if (rope < strand) yarn = mix(c0, c1, 0.18 + 0.50*twist);
  if (tie < rope) yarn = mix(c1, c2, 0.45 - 6.0*edge.y);
  return vec4(inked(yarn, d*7.0), fillw(d, 0.027));
}`,
});

export const knotDew = defineShape({
  name: 'fog-net-dew',
  about: 'Water lenses growing in the wake of a mist front on individual crossings.',
  params: { sag: 0.16, cells: 4, seed: 1, front: 0, bead: 0.05 },
  glsl: `${weave}
vec4 shape(vec2 uv) {
  vec2 id = floor(bias(knots(uv)) + 0.5);
  vec2 node = vec2((id.x+id.y)/(2.0*p_cells), (id.x-id.y)*0.25);
  float h = hash21(id + vec2(p_seed, 7.7));
  float wet = smoothstep(0.0, 0.66, p_front - node.x - 0.48*h);
  float r = wet * p_bead * (0.31 + 0.69*h*h) * (1.0 - 0.18*node.y);
  vec2 at = vec2(0.84*node.x, 0.445*node.y - p_sag*(1.0-node.x*node.x));
  vec2 b = (uv-at)/max(0.0001,r);
  b.y = (b.y+0.26)*0.92;
  b.x *= 1.0 + 0.21*b.y;
  float d = length(b)-1.0;
  float keep = step(max(abs(node.x),abs(node.y)),1.001)*step(0.001,r);
  vec3 lens = mix(c0, c1, smoothstep(0.48,1.0,length(b))*0.86);
  float shine = 1.0 - smoothstep(0.18,0.34,length(b-vec2(-0.27,0.34)));
  float rim = smoothstep(0.46,0.74,-b.y) * (1.0-smoothstep(0.73,0.98,length(b)));
  return vec4(inked(mix(lens,c2,max(shine,rim)),d*0.36), keep*fillw(d*r, r));
}`,
});

export const netMist = defineShape({
  name: 'fog-net-mist',
  about: 'A low curling bank that thins to wisps as it passes the mesh.',
  params: { seed: 0, drift: 0, thickness: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x * 2.5 - p_drift, uv.y * 1.5 + p_seed);
  float curl = fbm(p + 1.6*vnoise(p*1.3));
  float y = uv.y + 0.1*sin(2.6*p.x + p_seed) + 0.32*(curl-0.5);
  float d = length(vec2(uv.x, y / p_thickness)) - 0.64 + (0.5-curl)*0.65;
  float volume = smoothstep(-0.32,0.32,-d);
  vec3 rgb = mix(c0, c1, clamp(0.6*curl + 0.32 + y*0.46,0.0,1.0));
  if (EDGE > 0.2) return vec4(rgb, 0.64 * volume * (1.0-smoothstep(0.75,0.99,length(uv))));
  float cut = max(d + 0.03, abs(y + 0.06*sin(p.x*5.0)) - 0.38*p_thickness);
  return vec4(mix(c0,c1,smoothstep(-0.1,0.13,y)),fillw(cut,0.1));
}`,
});

export const pendant = defineShape({
  name: 'fog-net-pendant',
  about: 'A hanging drop that draws out to a neck on the lower cord.',
  params: { neck: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 b = vec2(uv.x*(1.0 + p_neck*max(0.0,uv.y)*2.5), (uv.y+0.16)*0.84);
  float d = length(b)-0.64;
  float gleam = 1.0 - smoothstep(0.09,0.18,length(b - vec2(-0.19,0.2)));
  vec3 glass = mix(c0,c1,smoothstep(0.35,0.63,length(b)));
  glass = mix(glass,c2,max(gleam,smoothstep(0.24,0.57,-b.y)));
  return vec4(inked(glass,d),fill(d));
}`,
});
