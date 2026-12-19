import { defineShape } from '../core/define.ts';

// A sector of a fractured annulus, in projected coordinates. Neighbours share
// their inner and outer corners until the fracture reaches them.
export const rimWedge = defineShape({
  name: 'crumbling-rim-wedge',
  about: 'A cut face of ice with a frosted lip, a hairline fault and a deeper blue underside.',
  params: { ax: 0, ay: 0, bx: 0, by: 0, cx: 0, cy: 0, dx: 0, dy: 0, depth: 0.2, fault: 0.5, stress: 0 },
  glsl: `float rimPlane(vec2 q, vec2 a, vec2 b) {
  vec2 v = b - a;
  return dot(q - a, vec2(v.y, -v.x)) / max(length(v), 0.001);
}
vec4 shape(vec2 uv) {
  vec2 a = vec2(p_ax, p_ay), b = vec2(p_bx, p_by);
  vec2 c = vec2(p_cx, p_cy), d = vec2(p_dx, p_dy);
  vec4 edges = vec4(rimPlane(uv,a,b), rimPlane(uv,b,c), rimPlane(uv,c,d), rimPlane(uv,d,a));
  float top = max(max(edges.x,edges.y),max(edges.z,edges.w));
  vec4 low = edges - p_depth * vec4(normalize(b-a).x,normalize(c-b).x,normalize(d-c).x,normalize(a-d).x);
  vec4 sides = min(edges, low);
  float dist = max(max(sides.x,sides.y),max(sides.z,sides.w));
  dist = max(dist, max(min(min(a.x,b.x),min(c.x,d.x))-uv.x, uv.x-max(max(a.x,b.x),max(c.x,d.x))));
  float facet = rimPlane(uv, a, c);
  float seam = rimPlane(uv, mix(a,b,p_fault), mix(d,c,1.0-p_fault));
  float bevel = smoothstep(-0.065,-0.018,top);
  vec3 face = mix(c0, c1, 0.56 + 0.32 * step(0.0,facet));
  face = mix(face,c1,max(bevel, (0.4+p_stress*0.6)*fillw(abs(seam)-0.016,0.04)));
  vec3 wall = mix(c2,c0,0.04 + 0.15 * step(0.0,seam) + 0.1 * step(0.0,facet));
  vec3 ice = mix(wall,face,fillw(top,0.09));
  return vec4(inked(ice,dist*1.6),fillw(dist,0.18));
}`,
});

export const rimPool = defineShape({
  name: 'crumbling-rim-pool',
  about: 'A pool with broken bands of reflected sky on the water.',
  params: { phase: 0, swell: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float wave = sin(q.x*16.0 + p_phase + T*4.0 + q.y*9.0);
  q.y += (0.012 + p_swell*0.025) * wave;
  float r = length(q);
  float d = r - 0.91;
  float streak = sin(24.0*q.y + 0.47*wave + p_phase - T*2.6);
  float glint = smoothstep(0.75, 0.98, streak) * smoothstep(0.0,0.6,cos(q.x*12.0-q.y*4.0+T));
  vec3 water = mix(c0,c1,0.22 + 0.5*r*r + 0.08*wave);
  water = mix(water,c2,0.79*glint + 0.31*smoothstep(-0.09,-0.015,d));
  return vec4(inked(water,2.0*d),fillw(d,0.18));
}`,
});
