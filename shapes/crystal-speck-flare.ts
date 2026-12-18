import { defineShape } from '../core/define.ts';

// A double-terminated prism. The inner bevel and the outer cut share the same six corners.
export const inclusionPrism = defineShape({
  name: 'inclusion-prism',
  about: 'A cut crystal with a deep central table and contrasting triangular bevels.',
  params: { bevel: 0.28, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float edge = max(q.x - 0.69, (q.y + q.x * 0.61 - 0.94) * 0.85);
    float side = q.x / 0.69;
    float cap = (q.y + q.x * 0.61) / 0.94;
    float ridge = max(side, cap);
    float plane = step(side, cap);
    float split = step(0.0, uv.x * uv.y);
    vec3 bevel = mix(mix(c0, c2, step(0.0, uv.x)), mix(c2, c0, split), plane);
    float diagonal = step(0.0, uv.y - uv.x * 0.76);
    float reflection = step(0.0, uv.y + uv.x * 1.17 - 0.12);
    vec3 face = mix(c1, c0, 0.04 + 0.24 * diagonal + 0.16 * reflection);
    float rim = ridge - (1.0 - p_bevel);
    float facet = mix(0.52 - q.y, q.x, plane);
    float wedge = step(facet, (ridge - 1.0 + p_bevel) * 1.26);
    bevel = mix(bevel, c1, 0.42 * wedge + 0.15 * split);
    vec3 col = mix(face, bevel, step(0.0, rim));
    float cut = max(stroke(rim, 0.018), stroke(edge + 0.044, 0.021));
    float gleam = halo(abs(uv.y - 0.36 * uv.x - p_sweep), 0.13);
    col = mix(col, c0, 0.48 * cut + 0.34 * gleam);
    return vec4(inked(col, edge), fillw(edge, 0.09));
  }`,
});

// Draw six adjacent indices together. Local grain coordinates are in prism half-heights,
// so a shrinking glint never has to fit a whole art pixel in a shrinking quad.
export const inclusionFlare = defineShape({
  name: 'inclusion-flare',
  about: 'A group of trapped points, or the tapered rays that bloom at the same positions.',
  params: { first: 0, grains: 16, phase: 0, widthRatio: 0.86, spread: 0.92, grainSize: 0.28, linger: 0.21, mode: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float isRay = step(0.5, p_mode);
    float calm = step(1.5, p_mode);
    float haze = EDGE > 0.2 ? mix(0.6, 0.95, isRay) : 0.0;
    vec3 colour = c0;
    float cover = 0.0;
    for (int j = 0; j < 6; j++) {
      float i = p_first + float(j);
      if (i < p_grains) {
        float angle = p_phase + i * 2.4;
        float reach = sqrt((i + 0.5) / p_grains) * p_spread;
        vec2 centre = vec2(cos(angle) * 0.57 * p_widthRatio, sin(angle) * 0.76) * reach;
        float noise = hash21(vec2(i, p_phase));
        float size = p_grainSize * (0.63 + noise * 0.53) * (1.0 - 0.26 * reach * reach * reach);
        float peak = 0.46 + (1.0 - calm) * ((centre.y - centre.x * 0.36 / p_widthRatio) * 0.32 + (noise - 0.5) * 0.13);
        float t = (U - peak) / mix(p_linger, 0.35, calm);
        float flash = smoothstep(-0.46, 0.0, t) * pow(max(0.0, 1.0 - max(t, 0.0)), 1.65);
        float weight = min(1.0, sqrt(17.0 / p_grains)) * min(1.0, p_widthRatio / 0.8);
        size *= mix(0.72, weight * flash * (1.0 - 0.4 * calm), isRay);
        vec2 point = 1.24 * uv - centre;
        if (size > 0.001 && dot(point, point) < size * size) {
          float turn = (hash21(vec2(p_phase, i + 2.0)) - 0.5) * 0.87;
          vec2 q = abs(vec2(dot(point, vec2(cos(turn), sin(turn))), dot(point, vec2(-sin(turn), cos(turn)))));
          float r = length(q);
          float rays = mix(0.31, 0.94, isRay) * size;
          vec2 taper = max(vec2(0.0), 1.0 - q / vec2(rays * 0.74, rays));
          vec2 line = 0.17 * size * taper * taper;
          float arm = min(max(q.x - line.y, q.y - rays), max(q.y - line.x, q.x - rays * 0.74));
          float d = min(r - max(0.16 * size, min(0.38 * size, PIXEL * 0.7)), arm);
          float shine = fillw(d / 1.24, 0.07 * size);
          float mist = halo(r, 0.61 * size) * haze;
          float alpha = max(shine, mist);
          vec3 tint = mix(c1, c2, 1.0 - step(0.5, mod(i, 3.0)));
          vec3 hot = mix(tint, c0, max(isRay, step(0.5, mod(i, 3.0))));
          if (alpha > cover) {
            colour = mix(tint, hot, shine);
            cover = alpha;
          }
        }
      }
    }
    return vec4(colour, cover);
  }`,
});
