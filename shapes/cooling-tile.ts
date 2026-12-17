import { defineShape } from '../core/define.ts';

// A common footprint keeps the luminous surface registered to the metal underneath it.
const footprint = `
float tileEdge(vec2 pt, float radius) {
  vec2 q = abs(pt) - vec2(radius - p_corner);
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - p_corner;
}`;

export const coolingPlate = defineShape({
  name: 'cooling-plate',
  about: 'A square metal tile with a raised lip and a recessed centre.',
  params: { corner: 0.12, bevel: 0.1 },
  glsl: footprint + `
vec4 shape(vec2 uv) {
  float d = tileEdge(uv, 0.74);
  float facet = smoothstep(-0.03,0.03,uv.y - uv.x);
  float gleam = pow(max(0.0,1.0-abs(uv.x+uv.y-0.36)),6.0);
  vec3 rim = mix(c1*0.32,mix(c0,c2,0.3+0.4*gleam),facet);
  vec3 face = mix(c1,c0,0.22+0.13*uv.y) * (0.32+0.17*gleam);
  vec3 metal = mix(rim,face,fillw(d+p_bevel,0.14));
  metal *= 1.0 - 0.62*stroke(d+p_bevel,0.032);
  return vec4(inked(metal,d),fill(d));
}`,
});

export const coolingSurface = defineShape({
  name: 'cooling-surface',
  about: 'A glowing square contracting unevenly as its corners cool first.',
  params: { corner: 0.12, bevel: 0.1, heat: 1, grain: 0.14 },
  glsl: footprint + `
vec4 shape(vec2 uv) {
  float d = tileEdge(uv,0.74-p_bevel);
  float grain = vnoise(uv*5.0+PLAY*13.0) - 0.5;
  float r = mix(d+0.74-p_bevel,length(uv),0.36);
  float front = r + p_grain*grain - (0.74-p_bevel)*(1.68*sqrt(p_heat)-0.39);
  float edge = max(d,front);
  float ember = clamp(0.31 - front*0.9 + grain*0.35,0.0,1.0);
  vec3 heat = mix(c0,c1,ember*0.80) * (0.54+0.46*p_heat);
  float crest = 0.4 * (1.0-smoothstep(0.0,0.5,r))*p_heat;
  heat = mix(heat,c2,crest+0.45*stroke(front,0.075)+0.42*stroke(d+0.045,0.045));
  return vec4(heat,fillw(edge,0.46));
}`,
});

export const coolingBloom = defineShape({
  name: 'cooling-bloom',
  about: 'A soft square aura or a narrow outline of radiating heat.',
  params: { corner: 0.12, reach: 0.18, heat: 1 },
  glsl: footprint + `
vec4 shape(vec2 uv) {
  float d = tileEdge(uv,0.74);
  float spread = p_reach*p_heat;
  float a = EDGE > 0.2 ? halo(max(0.0,d),spread) * p_heat
                      : fillw(d-spread*0.44,0.14);
  return vec4(mix(c0,c1,0.36),a*fillw(-d-0.06,0.12));
}`,
});
