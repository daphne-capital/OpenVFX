import { defineShape } from '../core/define.ts';

export const pancake = defineShape({
  name: 'rising-batter',
  about: 'A spreading pool with a rounded wall, a mottled crust and bubbles that set into pores.',
  params: { puff: 0, bake: 0, toast: 1, cells: 5, pores: 0 },
  glsl: `vec4 shape(vec2 uv) {
    // Extrude a soft ellipse upwards, keeping its lower edge on the griddle.
    vec2 q = uv + vec2(0., 0.22);
    float h = 0.048 + p_puff;
    float depth = 0.29 + 0.36 * p_puff;
    float spread = 0.87 + 0.033 * (vnoise(vec2(q.x * 6.0, PLAY * 19.0)) - 0.5);
    float x = q.x / (spread + 0.035 * sin(3.14159 * clamp(q.y / h, 0., 1.)));
    float wallY = q.y - clamp(q.y, 0.0, h);
    vec2 top = vec2(x, (q.y - h) / depth);
    float d = (length(vec2(x, wallY / (wallY > 0. ? depth : 0.29))) - 1.) * 0.66;
    float rim = length(top);
    float noise = vnoise(top * 5. + PLAY * 16.) * 0.68 + vnoise(top * 18. - PLAY * 7.) * 0.32;
    float skin = 1. - smoothstep(0.89, 0.98, rim + 0.08 * (noise - 0.5));
    float cooked = smoothstep(0.02, 0.92, p_bake + 0.64 * (noise - 0.5) - 0.12 * rim);

    if (p_pores > 0.5) {
      vec2 grid = top * vec2(p_cells, p_cells * 0.74) + PLAY * 9.;
      grid.x += floor(grid.y) * 0.46;
      vec2 cell = floor(grid);
      float n = hash21(cell + 7.);
      vec2 offset = vec2(n, hash21(cell - 4.)) - 0.5;
      vec2 b = fract(grid) - 0.5 - offset * 0.25;
      float age = smoothstep(0.07 + 0.29 * n, 0.42 + 0.28 * n, U);
      float size = (0.16 + 0.19 * n) * smoothstep(0., 0.42, age) * (1. - 0.42 * smoothstep(0.65, 0.83, age));
      float radius = length(b);
      float gloss = 1. - smoothstep(0.028, 0.10, length(b - vec2(-0.06, 0.06)));
      vec3 bubble = mix(c0 * 0.54, c1, gloss + 0.33 * smoothstep(0., 0.19, radius));
      vec3 pore = mix(c2 * 0.18, c0, smoothstep(0.08, 0.17, radius - b.y * 0.34));
      size *= 0.36 + 0.64 * smoothstep(0.1, 0.68, hash21(cell + 3.2));
      float mask = fillw((radius - size) / p_cells, 0.045) * smoothstep(0., 0.06, size);
      return vec4(mix(bubble, pore, smoothstep(0.6, 0.77, age)), mask * (1. - smoothstep(0.78, 0.88, rim)));
    }

    vec3 batter = mix(c1, c0, 0.43 + 0.31 * p_bake);
    batter = pow(max(batter, vec3(0.)), vec3(0.68));
    vec3 toast = mix(c0, c2, cooked * 0.55);
    toast = pow(max(toast, vec3(0.)), vec3(1. + p_toast * 1.8)) * max(0.16, 1. - 0.76 * p_toast * noise);
    vec3 crust = mix(batter, toast, cooked);
    float side = clamp(q.y / h + sqrt(max(0., 1. - x*x)) * 0.29 / h, 0., 1.);
    vec3 crumb = mix(c2 * 0.47, mix(c2, batter, 0.36), smoothstep(0., 0.34, side));
    crumb *= 0.7 + 0.27 * (1. - x*x) + 0.05 * noise;
    vec3 col = mix(crumb, crust, skin);
    return vec4(inked(col, d), fillw(d, 0.32));
  }`,
});
