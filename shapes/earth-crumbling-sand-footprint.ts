import { defineShape } from '../core/define.ts';

// A shared distance field keeps the moving bank and the pit in register. The toe
// wells are shallower, so the same depth of loose sand covers them first.
export const sandFootprint = defineShape({
  name: 'sand-footprint-wells',
  about: 'Five toe wells and a scooped sole, filling with uneven banks of granular sand.',
  params: { bank: 0, collapse: 0, ridge: 0.05, rough: 1, arch: 1, wet: 0, depth: 1 },
  glsl: `float padDist(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float joinPads(float a, float b, float r) {
  float h = max(0.0, r - abs(a - b)) / r;
  return min(a,b) - h * h * r * 0.25;
}
vec4 shape(vec2 uv) {
  vec2 q = vec2(-uv.y, uv.x);
  vec2 sand = q + vec2(PLAY * 4.3, PLAY * 7.2);
  float heel = padDist(q - vec2(0.018,-0.57), vec2(0.228,0.263));
  float bridge = padDist(q - vec2(0.122 * p_arch,-0.162), vec2(0.145,0.38));
  vec2 b = q - vec2(-0.015,0.266);
  b.y += b.x * 0.18;
  float ball = padDist(b, vec2(0.344,0.257));
  float sole = joinPads(joinPads(heel, bridge, 0.11), ball, 0.105);
  float toes = padDist(q - vec2(-0.283,0.717),vec2(0.106,0.135));
  toes = min(toes,padDist(q - vec2(-0.063,0.71),vec2(0.078,0.107)));
  toes = min(toes,padDist(q - vec2(0.104,0.66),vec2(0.065,0.092)));
  toes = min(toes,padDist(q - vec2(0.244,0.582),vec2(0.058,0.079)));
  toes = min(toes,padDist(q - vec2(0.36,0.475),vec2(0.049,0.064)));
  float t = p_collapse;
  float grit = hash21(floor(sand * 75.0));
  float clods = vnoise(sand * 16.0) - 0.5;
  float dune = vnoise(sand * 6.0) - 0.5;
  float ragged = (0.017 + 0.095 * sin(t * 3.14159)) * p_rough;
  float d = min(sole + 0.326 * t, toes + 0.206 * t);
  d += ragged * (clods + dune * 0.85 + (grit - 0.5) * 0.38);
  float lip = p_ridge * (1.0 - smoothstep(0.48,0.98,t));
  float sheen = sin(63.0 * q.x + 2.2 * sin(q.y * 9.0) + T * 4.0 + dune * 4.2 + clods * 1.2);
  if (p_bank > 0.5) {
    float toeScale = mix(0.56,1.0,smoothstep(-0.04,0.06,toes - sole));
    float w = lip * toeScale * (0.86 + dune * 0.65 + clods * 0.63);
    float bankD = max(d - w, -d - 0.014);
    vec3 sandColor = mix(c0,c1,clamp(0.5 + clods + grit * 0.38 - q.x * 0.8,0.0,1.0));
    sandColor = mix(sandColor,c2,step(0.83,grit) * 0.8);
    float cover = fillw(bankD,0.075);
    float shine = p_wet * EDGE * halo(abs(d),0.13);
    return vec4(inked(sandColor,bankD * 4.0),max(cover,shine));
  }
  float shade = smoothstep(0.0,0.085 * p_depth,-d);
  vec3 bed = mix(c1 * 0.48, mix(c1,c0,0.59 + dune * 0.55),shade);
  bed *= 0.79 + 0.29 * grit + 0.17 * clods;
  float mottling = step(0.93,grit) * 0.46;
  float glint = p_wet * smoothstep(0.73,0.99,sheen) * smoothstep(0.42,0.72,dune + 0.5 + clods * 0.63);
  bed = mix(bed,c2,max(mottling,glint));
  return vec4(inked(bed,d * 3.0),fillw(d,0.18));
}`,
});

// Work in pre-slide coordinates. Each grain keeps its own offset and radius as
// the two shoulders pour in towards the centre line of the print.
export const sandSlip = defineShape({
  name: 'sand-footprint-slip',
  about: 'Individual grains breaking loose from both shoulders of a fading track.',
  params: { cells: 18, grain: 0.24, collapse: 0, arch: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(-uv.y,uv.x);
  float t = p_collapse;
  float middle = p_arch * 0.115 * exp(-18.0 * (q.y + 0.145) * (q.y + 0.145));
  float dx = q.x - middle;
  float side = sign(dx);
  float slip = t * (0.32 + 0.085 * sin(q.y * 16.0 + PLAY * 6.28));
  vec2 grid = vec2(abs(dx) + slip, q.y + side * 2.0) * p_cells;
  vec2 cell = floor(grid);
  float n = hash21(cell + PLAY * 11.0);
  float m = hash21(cell + 17.4);
  vec2 delta = fract(grid) - 0.5 + (vec2(n,m) - 0.5) * 0.52;
  float y = (cell.y + 0.5) / p_cells - side * 2.0;
  float row = (cell.x + 0.5) / p_cells;
  float radius = 0.16 + 0.18 * exp(-14.0 * (y - 0.275) * (y - 0.275))
    + 0.076 * exp(-24.0 * (y + 0.53) * (y + 0.53));
  float band = 1.0 - smoothstep(0.048,0.21,abs(row - radius - 0.056));
  float scatter = smoothstep(0.3,0.75,n + band * 0.38) * band;
  scatter *= 1.0 - smoothstep(0.6,0.85,abs(y));
  scatter *= smoothstep(0.0,0.12,abs(dx)) * (1.0 - smoothstep(0.52,0.96,t));
  float r = min(0.45, p_grain * (0.8 + 0.78 * m)) * sqrt(scatter);
  float dist = (length(delta) - r) / p_cells;
  vec3 color = mix(mix(c0,c1,step(0.52,m)),c2,step(0.84,n));
  return vec4(color,fillw(dist,0.024) * step(0.028,r));
}`,
});
