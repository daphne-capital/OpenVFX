// A gravel bar that the river leaves behind: a bed of rounded stones that rise as the water drops, shine wet, and dry
// from their edges inward until they are dull pale gravel. Drawn in one square quad (-1..1), best on the ground.
import { defineShape } from '../core/define.ts';

/**
 * The bar. c0 is the dry gravel, c1 the wet stone, c2 the glint and the pale tone of dry stone. `level` is how deep the
 * water starts (0 none, 1 over every stone); it falls over the first part of the layer, so the tallest stones appear
 * first. `dry` is how fast the stones dry: at 1 the last stone is dry by 90% of the layer. `glint` scales the wet shine.
 */
export const gravelBar = defineShape({
  name: 'gravel-bar',
  about: 'A bar of round stones that rise from falling water, shine wet and dry from the edge inward: c0 dry gravel, c1 wet stone, c2 glint and pale dry stone. silt 1 draws only the silt bed under the stones, in c0 drying from c1.',
  params: { cells: 7, level: 0.7, dry: 1, glint: 1, rise: 0.22, silt: 0 },
  thin: '',
  glsl: `float barEdge(vec2 p) {
  float a = atan(p.y, p.x);
  return 0.7 + 0.07 * sin(a * 3.0 + PLAY * 6.0) + 0.04 * sin(a * 7.0 + 1.3);
}
vec4 shape(vec2 uv) {
  float soft = clamp(EDGE * 1.25, 0.0, 1.0);
  float seed = 7.0 + floor(PLAY * 43.0);
  float up = smoothstep(0.0, max(p_rise, 0.02), U);
  float wl = p_level * (1.0 - up);
  // The silt the stones lie in: it grows with the bar and stays wet a while.
  float grow = 0.35 + 0.65 * up;
  float dBase = length(uv) - (barEdge(uv) + 0.1) * grow;
  float wetBase = (1.0 - smoothstep(0.0, 0.6, U * p_dry)) * 0.7;
  vec3 col = mix(c0 * 0.5, c1 * 0.5, wetBase);
  float alpha = fill(dBase) * mix(1.0, 0.7, soft);
  float bestD = 9.0;
  vec2 q = uv * p_cells;
  vec2 base = floor(q);
  float bd = 9.0;
  vec3 stone = vec3(0.0);
  float stoneA = 0.0;
  for (int j = 0; j < 2; j++) {
    for (int i = 0; i < 2; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      float h1 = hash21(cell + seed);
      float h2 = hash21(cell * 1.7 + 11.0 + seed);
      float h3 = hash21(cell * 2.3 + 23.0 + seed);
      float h4 = hash21(cell * 0.9 + 37.0 + seed);
      float h5 = hash21(cell * 3.1 + 5.0 + seed);
      vec2 ctr = cell + (vec2(h1, h2) - 0.5) * 0.3;
      vec2 cp = ctr / p_cells;
      float onBar = step(length(cp) + 0.62 / p_cells, barEdge(cp) + 0.08) * step(0.12, h5);
      float s = smoothstep(wl, wl + 0.15, 0.2 + 0.8 * h4) * onBar;
      float rr = (0.4 + 0.2 * h3) * s;
      vec2 v = rot2(h3 * 3.1416) * (q - ctr);
      float asp = 1.0 + 0.5 * h1;
      vec2 vv = vec2(v.x, v.y * asp);
      float dc = (length(vv) - rr) / p_cells;
      if (s > 0.01 && dc < bd) {
        bd = dc;
        float depth = clamp(-dc * p_cells / max(rr, 0.01), 0.0, 1.0);
        float dryT = clamp((U * p_dry * 1.4 - 0.18 - 0.4 * h2) / 0.5, 0.0, 1.0);
        float edgeT = dryT * 0.95;
        float wet = mix(step(edgeT, depth), smoothstep(edgeT - 0.1, edgeT + 0.1, depth), soft);
        vec3 dryCol = mix(c0, c2, 0.4 + 0.3 * h5);
        vec3 wetCol = c1;
        vec3 rgb = mix(dryCol, wetCol, wet);
        rgb *= 0.82 + 0.18 * smoothstep(0.0, 0.45, depth);
        vec2 spot = (vv / max(rr, 0.01)) - vec2(-0.3, 0.35);
        float spec = fillw((length(spot) - 0.26) * 0.2, 0.2) * wet * clamp(p_glint, 0.0, 2.0) * (1.0 - dryT);
        rgb = mix(rgb, c2, clamp(spec, 0.0, 1.0));
        stone = inked(rgb * (1.0 + 0.5 * soft), dc);
        stoneA = fill(dc);
      }
    }
  }
  return p_silt > 0.5 ? vec4(col, alpha) : vec4(stone, stoneA);
}`,
});
