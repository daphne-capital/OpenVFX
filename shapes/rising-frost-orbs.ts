import { defineShape } from '../core/define.ts';

// A bank of rime creeps up the underside. Keep the grain in sphere space as the orb travels.
export const frostGlass = defineShape({
  name: 'rising-frost-glass',
  about: 'A cloudy glass sphere with a shaded lip, granulated ice and a reflected crescent.',
  params: { ice: 0.6, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - 0.82;
  vec2 q = uv * 1.22;
  float z = sqrt(max(0.0, 1.0 - dot(q,q)));
  vec2 grainAt = q * (1.6 - 0.55 * z) + vec2(p_grain, 0.7 * p_grain);
  float cloud = vnoise(grainAt * 4.2);
  float grit = vnoise(grainAt * 23.0);
  float key = dot(vec3(q,z), vec3(-0.46,0.69,0.54));
  float shade = smoothstep(-0.54,0.72,key + 0.34 * (cloud - 0.5));
  float edge = smoothstep(0.57,0.8,r);
  float bank = smoothstep(0.45,0.81,0.42 * cloud + 0.29 * grit - 0.44 * q.y + 0.48 * p_ice);
  vec3 glass = mix(c1,c0,0.12 + 0.8 * shade);
  float frost = bank * (0.28 + 0.52 * grit) + edge * (0.21 + 0.33 * cloud);
  glass = mix(glass,c2,clamp(frost,0.0,0.92));
  float rim = stroke(r - 0.75,0.047) * smoothstep(-0.1,0.6,q.y - q.x);
  glass = mix(glass,c2,rim);
  float a = fill(d) * (1.0 - EDGE * (0.32 - 0.21 * bank) * (1.0 - edge));
  return vec4(inked(glass,d), max(a,EDGE * 0.24 * halo(max(d,0.0),0.15)));
}`,
});

// Fold six directions onto a single branch and grow two paired barbs along it.
export const iceBloom = defineShape({
  name: 'rising-ice-bloom',
  about: 'A branching ice crystal with one polished catchlight above it.',
  params: { reach: 0.5, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(0.08,-0.06);
  float a = mod(atan(q.y,q.x + 0.00001) + p_turn + 0.523599,1.047198) - 0.523599;
  vec2 b = length(q) * vec2(cos(a),abs(sin(a))) / p_reach;
  float stem = length(b - vec2(clamp(b.x,0.0,1.0),0.0));
  vec2 v = vec2(0.62,0.785);
  vec2 t = b - vec2(0.54,0.0);
  float fork = length(t - v * clamp(dot(t,v),0.0,0.32));
  vec2 w = b - vec2(0.29,0.0);
  float twig = length(w - v * clamp(dot(w,v),0.0,0.17));
  float flake = fillw(min(stem,min(fork,twig)) * p_reach - max(0.029,0.32 * PIXEL),0.11);
  vec2 h = uv - vec2(-0.34,0.45);
  float glint = fillw(length(h - vec2(1.0,0.72) * clamp(dot(h,vec2(0.659,0.474)),-0.105,0.105)) - 0.063,0.16);
  return vec4(mix(c0,c1,glint),max(flake,glint));
}`,
});
