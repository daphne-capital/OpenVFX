import { defineShape } from '../core/define.ts';

export const iceWall = defineShape({
  name: 'breached-ice-wall',
  about: 'Frosted blocks with bevelled edges and an expanding jagged opening.',
  params: { hole: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float edge = max(max(q.x, q.y) - .93, (q.x + q.y - 1.74) * .707);
  vec2 grid = uv * vec2(1.65, 2.2) + .5;
  grid.x += .5 * mod(floor(grid.y), 2.);
  vec2 cell = fract(grid) - .5;
  vec2 seam = (.5 - abs(cell)) / vec2(1.65, 2.2);
  float bevel = min(seam.x, seam.y);
  float cut = max(q.x, q.y * .86) + .25 * min(q.x, q.y)
    + .15 * abs(fract(uv.x * 3. + uv.y * 2. + PLAY) - .5)
    + .12 * abs(fract(uv.y * 4. - uv.x + PLAY) - .5);
  float d = max(edge, p_hole - cut);
  float facet = hash21(floor(grid) + PLAY);
  float stripe = fract(uv.x * 2.5 - uv.y + facet);
  vec3 rgb = mix(c1, c0, .18 + .36 * facet + .19 * uv.y);
  rgb = mix(rgb, c0, .48 * step(.77, stripe));
  rgb = mix(rgb, cell.y > .0 ? c2 : c1, .82 * (1. - smoothstep(.008, .032, bevel)));
  rgb = mix(rgb, c2, .83 * step(-.055, d));
  return vec4(inked(rgb, d), fillw(d, .14));
}`,
});
