import { defineShape } from '../core/define.ts';

export const vessel = defineShape({
  name: 'afterglow-vessel',
  about: 'Blown glass with a rolled elliptical mouth, a curved shoulder and a heavy foot.',
  params: { neck: 0.23, heat: 1, breadth: 1, wall: 0.035 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / p_breadth, uv.y);
  float x = abs(q.x);
  float y = q.y;
  float bowl = length(vec2(q.x, (y + 0.13) * 0.96)) - 0.66;
  float tube = max(x - p_neck, max(0.13 - y, y - 0.72));
  float join = max(0.13 - abs(bowl - tube), 0.0);
  float body = max(-0.75 - y, min(bowl, tube) - join * join / 0.52);
  float lip = length(vec2(q.x, (y - 0.72) * 3.25)) - (p_neck + 0.072);
  float cuff = max(x - p_neck - 0.073, abs(y - 0.674) - 0.05);
  float foot = length(vec2(q.x, (y + 0.75) * 4.8)) - 0.337;
  float edge = min(min(body, foot * 0.35), min(lip * 0.44, cuff));
  float rim = fillw(body + p_wall, 0.19);
  float heat = p_heat * exp(-3.8 * dot(q + vec2(0.0,0.22), q + vec2(0.0,0.22)));
  vec3 tint = mix(0.32 * c0, c1, 0.17 + 0.52 * heat);
  vec3 glass = mix(mix(c0,c1,0.35 + 0.52 * p_heat), tint, rim);
  float stripe = fillw(abs(bowl + 0.082) - 0.019, 0.15) * smoothstep(0.0,0.14,y) * (1.0-smoothstep(0.27,0.4,y)) * step(q.x,0.0);
  float edgeLight = fillw(abs(bowl + 0.06) - 0.009,0.08) * smoothstep(0.4,0.58,q.x) * (1.0-smoothstep(0.14,0.36,abs(y+0.24)));
  glass = mix(glass, c2, max(stripe, edgeLight) * (0.56 + 0.44 * p_heat));
  glass = mix(glass, mix(c0,c1,0.72), fillw(cuff,0.2));
  glass = mix(glass, mix(c1,c2,0.46), fillw(lip * 0.4,0.2));
  glass = mix(glass, 0.47 * c0, fillw((lip + 0.069) * 0.4,0.14));
  glass = mix(glass, mix(c0,c1,0.38 + 0.58 * p_heat), fillw(foot * 0.32,0.12));
  return vec4(inked(glass, edge * 2.7), fillw(edge,0.24));
}`,
});

export const fadingPool = defineShape({
  name: 'vessel-fading-pool',
  about: 'A luminous well collapsing to a small brilliant bead, with a soft outer spill.',
  params: { breadth: 1, radius: 0.5, heat: 1, offset: 0, spill: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(uv.x / p_breadth - p_offset, uv.y + 0.15);
  float d = length(q) / max(0.001, p_radius);
  if (p_spill > 0.5) {
    float a = EDGE < 0.2 ? fillw(d - 0.94,0.35) : halo(d,0.64) * (1.0 - smoothstep(0.8,1.0,d));
    return vec4(mix(c0,c1,0.55 * p_heat) * (0.45 + 0.55 * (1.0 - smoothstep(0.6,1.0,d))), a);
  }
  float t = EDGE < 0.2 ? floor(d * 4.0) * 0.25 : d;
  vec3 light = mix(c0 * 0.59, c1, 1.0 - smoothstep(0.14,0.98,t));
  light = mix(light, max(c1,c2), (1.0 - smoothstep(0.0,0.46,t)) * p_heat);
  float a = EDGE < 0.2 ? fillw(d - 0.93,0.16) : 1.0 - smoothstep(0.26,1.0,d);
  return vec4(light, a);
}`,
});

export const pailettes = defineShape({
  name: 'vessel-pailettes',
  about: 'Offset rows of tiny punched foil discs with individually angled facets and glints.',
  params: { rows: 4, spread: 0.46, breadth: 1, seed: 0, heat: 1, shine: 0, facet: 0.32 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 grid = vec2(uv.x / p_breadth, uv.y + 0.15) * (0.5 * p_rows / p_spread);
  float row = floor(grid.y + 0.5);
  grid.x += 0.5 * mod(row,2.0);
  vec2 cell = floor(grid + 0.5);
  vec2 centre = cell - vec2(0.5 * mod(row,2.0),0.0);
  float n = hash21(cell + vec2(7.2,11.4) * p_seed);
  float reach = length(centre) * 2.0 / p_rows;
  if (reach > 0.98) return vec4(0.0);
  vec2 q = grid - cell - 0.065 * vec2(n - 0.5, sin(23.0*n));
  q.y *= 1.08 + 0.32 * n;
  float r = length(q);
  float catchLight = pow(max(0.0, cos(6.28*n - 4.8*U + centre.x)), 6.0);
  float fade = smoothstep(0.0, 0.42, p_heat * (1.32 - 0.6 * reach));
  if (p_shine > 0.5) {
    vec2 star = abs(q - vec2(-0.16,0.15) * fade);
    float rays = sqrt(star.x) + sqrt(star.y*0.72);
    float size = (0.21 + 0.61 * catchLight) * fade;
    return vec4(mix(c0,max(c0,c1),catchLight), fillw(rays - size, 0.1));
  }
  float rim = p_facet * fade;
  float d = max(r - rim, rim*0.24 - r);
  float face = dot(q, vec2(cos(n*6.28),sin(n*6.28))) / max(r,0.001);
  float shine = 0.24 + 0.4 * step(0.0,face) + 0.3 * catchLight;
  vec3 foil = mix(c0, c1, shine);
  foil = mix(foil,c2,0.75 * step(0.72,face) * p_heat);
  return vec4(foil, fillw(d,0.13));
}`,
});
