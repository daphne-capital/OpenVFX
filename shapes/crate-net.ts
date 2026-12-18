import { defineShape } from '../core/index.ts';

// Invert the two oblique lid axes; below the rim, unwrap each upright face.
// The same coordinates let a cord cross a corner without losing its phase.
const projection = `
vec3 cargoFace(vec2 q) {
  float dx = q.x + 0.75;
  float dy = q.y - 0.51;
  float u = (0.24*dx - 0.45*dy) / 0.3465;
  float v = (0.21*dx + 1.05*dy) / 0.3465;
  if (v >= 0.0 && u <= 1.0) return vec3(u, v, 0.0);
  if (dx <= 1.05) return vec3(dx/1.05, -dy - 0.2*dx, 1.0);
  float side = (dx - 1.05)/0.45;
  return vec3(side, 0.24*side - 0.21 - dy, 2.0);
}
`;

export const cargoBoards = defineShape({
  name: 'cargo-boards',
  about: 'Recessed slats, bevelled rails and diagonal braces on three faces of a packing crate.',
  params: { rail: 0.105 },
  glsl: `${projection}
vec4 shape(vec2 uv) {
  vec3 f = cargoFace(uv);
  vec2 metric = f.z < 0.5 ? vec2(1.05, 0.51) : vec2(f.z > 1.5 ? 0.51 : 1.05, 1.0);
  vec2 edge = min(f.xy, 1.0-f.xy) * metric;
  float inset = min(edge.x, edge.y);
  float rail = p_rail;
  float boards = (f.z < 0.5 ? 3.0 : 5.0);
  float plank = f.y*boards;
  float grain = sin(79.0*f.y + 1.8*sin(7.0*f.x + PLAY*6.28));
  float groove = min(fract(plank), 1.0-fract(plank)) * metric.y/boards;
  float shade = f.z < 0.5 ? 0.85 : (f.z < 1.5 ? 0.56 : 0.32);
  float value = (0.65 + 0.055*grain + 0.08*fract(floor(plank)*0.618+PLAY)) * smoothstep(0.002,0.018,groove);
  float brace = abs(f.x - (f.z > 1.5 ? f.y : 1.0-f.y))*metric.x*metric.y / length(metric);
  if (brace < rail*0.59) value = 0.93 - 0.57*smoothstep(rail*0.39, rail*0.59, brace);
  if (inset < rail) value = 1.0 - 0.64*smoothstep(rail*0.7, rail, inset);
  float stud = length(edge-vec2(rail*0.46));
  vec3 wood = (inset < rail || brace < rail*0.59) ? mix(c0,c2,0.68) : c0;
  vec3 timber = mix(c1*0.23, wood, value*shade);
  timber = mix(timber, c2, 0.72*fillw(stud-rail*0.16,0.02));
  return vec4(inked(timber, -inset),fillw(-inset,0.07));
}`,
});

export const bindingNet = defineShape({
  name: 'binding-net',
  about: 'Diamond cords draping from the lid over two walls, with travelling highlights on the knots.',
  params: { cells: 3, cord: 0.014, front: 1.7, shine: 0.6, knots: 0, silver: 1, gleam: 0.5 },
  glsl: `${projection}
vec4 shape(vec2 uv) {
  vec3 f = cargoFace(uv);
  float n = p_cells;
  float m = floor(n*0.5 + 0.5);
  float span = f.z > 1.5 ? m : n;
  float rows = f.z < 0.5 ? m : n;
  vec2 tile = f.xy*vec2(span,rows);
  vec2 crossUV = vec2(tile.x+tile.y,tile.x-tile.y);
  vec2 delta = abs(fract(crossUV+0.5)-0.5);
  float d = min(delta.x,delta.y)*0.707/n;
  vec2 border = min(f.xy,1.0-f.xy)*vec2(span,rows)/n;
  float rim = min(border.x,border.y);
  float drop = f.z < 0.5 ? 0.46*(1.0-f.y) : 0.46+f.y;
  float travel = drop + 0.078*sin(6.283*f.x)*sin(3.142*f.y);
  float reach = p_front - travel;
  float lead = halo(abs(reach),0.14);
  float gleam = halo(abs(uv.x + 0.35*uv.y - p_gleam + (PLAY-0.5)*0.34),0.24);
  float foreshorten = f.z < 0.5 ? 1.35 : (f.z > 1.5 ? 1.22 : 1.0);
  float density = min(1.0,3.0/n);
  float w = max(0.45*PIXEL,p_cord*density*foreshorten*(1.0+0.32*lead));
  float mask = fillw(-reach,0.045);
  float luminance = (c0.r + c0.g + c0.b) / 3.0;
  vec3 bright = mix(c0,vec3(sqrt(max(luminance,0.0))*1.45),p_silver);
  vec3 strand = mix(c1,bright,0.83 + 0.12*gleam + 0.05*lead);
  if (p_knots > 0.5) {
    float bead = length(delta)*0.707/n;
    float radius = w*(1.65 + gleam*1.8 + lead);
    float knot = fillw(bead-radius,0.025);
    float ray = min(delta.x,delta.y)*0.707/n + bead*0.18;
    float flare = fillw(ray-w*1.3*gleam,0.018);
    vec3 enamel = mix(c2,bright,0.36+0.64*max(gleam,lead));
    return vec4(enamel, max(knot,flare)*mask*fillw(-rim-w,0.02));
  }
  float dist = min(d-w,abs(rim)-1.38*w);
  float line = fillw(dist,0.022);
  float aura = halo(max(0.0,dist),w*3.4)*p_shine*density;
  float cut = fillw(-rim-w*1.4,0.022);
  return vec4(mix(c1,strand,line),mask*cut*max(line,aura));
}`,
});
