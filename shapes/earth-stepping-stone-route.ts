import { defineShape } from '../core/define.ts';

// Both passes use the same cut planes, so a rim still fits an irregular slab.
const profile = `
float slab(vec2 q) {
  vec2 v = rot2(p_tilt) * q;
  vec2 a = abs(v);
  float corner = max(abs(dot(v,vec2(0.76,0.65))), abs(dot(v,vec2(-0.6,0.8))) + 0.045);
  return max(max(a.x, a.y + 0.03 * v.x), corner) - 0.65;
}`;

export const routeStone = defineShape({
  name: 'route-stone',
  about: 'A chipped stepping stone with a bevel, a shaded front lip and a hairline fracture.',
  params: { tilt: 0 },
  glsl: profile + `
vec4 shape(vec2 uv) {
  float top = slab(uv);
  float base = slab(uv + vec2(0.0,0.18));
  float d = min(top,base);
  float bevel = fillw(top + 0.1,0.18);
  float lit = clamp(0.45 + uv.y - uv.x * 0.7, 0.0, 1.0);
  vec3 side = c1 * (0.33 + 0.32 * lit);
  vec3 lip = mix(c1 * 0.55,c2,lit);
  vec3 face = mix(c1,c0,0.2 + 0.35 * lit) * (0.53 + 0.29 * lit);
  float vein = abs(uv.x + 0.24 + 0.42 * abs(uv.y - 0.31) + p_tilt);
  face = mix(face,side,fillw(max(vein - 0.025,0.08 - uv.y),0.09));
  return vec4(inked(mix(side,mix(lip,face,bevel),fillw(top,0.15)),d),fill(d));
}`,
});

export const routeRim = defineShape({
  name: 'route-rim',
  about: 'A bright cut stone outline that separates into round glints along the perimeter.',
  params: { tilt: 0, width: 0.14, split: 0, bead: 0.115 },
  glsl: profile + `
vec4 shape(vec2 uv) {
  float line = abs(slab(uv));
  // Fold into eight sectors, then centre a pearl on the edge in each sector.
  float angle = atan(uv.y, uv.x + 0.0001) - p_tilt;
  float sector = floor(angle / 0.785398 + 0.5) * 0.785398 + p_tilt;
  vec2 dir = vec2(cos(sector),sin(sector));
  vec2 delta = uv - dir * (0.65 / (0.65 + slab(dir)));
  float pearl = length(delta);
  float band = line - p_width * 0.5 * (1.0 - p_split);
  float ball = pearl - p_bead * p_split;
  float d = min(band + 0.09 * smoothstep(0.7,1.0,p_split),ball);
  float light = fillw(d + 0.026,0.12);
  vec3 rim = mix(c0,c1,light);
  float spot = length(delta + vec2(0.3,-0.3) * p_bead);
  vec3 orb = mix(c2,c1,1.0 - smoothstep(0.01,p_bead,spot));
  vec3 col = mix(rim,orb,smoothstep(0.0,0.055,band - ball));
  return vec4(col,max(fillw(d,0.16),EDGE * 0.54 * halo(max(0.0,d),0.14)));
}`,
});
