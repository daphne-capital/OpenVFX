// Shapes for a pestle crushing murex shells into a stone basin: a row of spiny shells and the shallow basin itself.
import { defineShape } from '../core/define.ts';

/**
 * A row of spiny shells lying side by side along the middle of the quad, up to 8. `crush` (0 whole, 1 crushed)
 * shrinks and flattens each one and shows the pale gland (c1) inside it; `spike` is how long the spines are (0 for
 * smooth). Every shell has its own size, turn and small offset, fixed by its number.
 */
export const murexShells = defineShape({
  name: 'murex-shells',
  about: 'A row of spiny sea-snail shells: c0 shell, c1 the gland that shows when crushed, c2 a pale highlight. n shells (up to 8), crush 0..1, spike length 0..1.',
  params: { n: 4, size: 0.2, crush: 0, spike: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  float sp = min(0.5, 1.7 / max(p_n, 1.0));
  float rad = min(p_size, sp * 0.5);
  float best = 1e3;
  float gland = 0.0;
  float light = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float on = step(fi + 0.5, p_n);
    float h1 = hash21(vec2(fi, 4.1));
    float h2 = hash21(vec2(fi, 8.3));
    vec2 c = vec2((fi - (p_n - 1.0) * 0.5) * sp, (h1 - 0.5) * 0.1 * (1.0 - p_crush));
    float sc = (0.85 + 0.3 * h2) * (1.0 - 0.5 * p_crush);
    vec2 q = (uv - c) / (rad * sc);
    q.y = q.y * (1.0 + 0.9 * p_crush);
    float a = atan(q.y, q.x) + h1 * 6.283;
    float r = 0.72 + 0.28 * p_spike * pow(abs(cos(3.5 * a)), 3.0);
    float d = (length(q) - r) * rad * sc;
    best = min(best, mix(1e3, d, on));
    float dg = (length(q) - 0.5) * rad * sc;
    gland = max(gland, on * fill(dg) * smoothstep(0.1, 0.5, p_crush));
    float dl = (length(q - vec2(-0.25, 0.3)) - 0.16) * rad * sc;
    light = max(light, on * fillw(dl, 0.05) * (1.0 - p_crush));
  }
  vec3 col = mix(c0, c1, gland);
  col = mix(col, c2, light * 0.8);
  return vec4(inked(col, best), fill(best));
}`,
});

/**
 * A shallow stone basin seen a little from above: a rim, a darker floor and a pool of fluid (c1, with a c2 highlight)
 * that spreads from the middle as `level` rises from 0 to 1. The quad is wide and low: the basin's rim fills it.
 */
export const murexBasin = defineShape({
  name: 'murex-basin',
  about: 'A shallow stone basin with a pool of fluid: c0 stone, c1 fluid, c2 the fluid\'s highlight. level 0 empty, 1 full; ripple adds rings on the pool.',
  params: { level: 0, ripple: 0 },
  glsl: `float basinE(vec2 p, vec2 r) {
  return (length(p / r) - 1.0) * 0.5 * min(r.x, r.y);
}
vec4 shape(vec2 uv) {
  float dWall = basinE(uv + vec2(0.0, 0.2), vec2(0.92, 0.66));
  float dTop = basinE(uv, vec2(0.92, 0.66));
  float dFloor = basinE(uv, vec2(0.72, 0.5));
  float dFluid = basinE(uv - vec2(0.0, -0.02), vec2(0.7 * p_level + 0.001, 0.48 * p_level + 0.001));
  float dAll = min(dWall, dTop);
  vec3 col = c0 * 0.62;
  col = mix(col, c0, fill(dTop));
  col = mix(col, c0 * 0.5, fill(dFloor));
  float fl = fill(dFluid) * step(0.02, p_level);
  float shine = fillw(basinE(uv - vec2(-0.2, 0.1) * p_level, vec2(0.22, 0.1) * p_level + 0.001), 0.1);
  float ring = stroke(basinE(uv, vec2(0.5 * p_level, 0.34 * p_level) + 0.001) - 0.0, 0.01) * p_ripple;
  vec3 fluid = mix(c1, c2, max(shine * 0.8, ring * 0.6));
  col = mix(col, fluid, fl);
  return vec4(inked(col, dAll), fill(dAll));
}`,
});
