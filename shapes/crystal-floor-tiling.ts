import { defineShape } from '../core/define.ts';

// Work in pavement coordinates so that the facets, rail and travelling reflection
// all meet on the very same mitres, including during the closing animation.
export const crystalFloor = defineShape({
  name: 'crystal-floor-tiling',
  about: 'A diamond of square-cut stones with inset tables and polished chamfers.',
  params: { pass: 0, count: 5, depth: 0.65, joint: 0.035, bevel: 0.23, band: 0.22, phase: 0, grain: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 plane = vec2(uv.x, uv.y / p_depth) / 0.94;
  vec2 uvFloor = vec2(plane.y + plane.x, plane.y - plane.x);
  float edge = max(abs(uvFloor.x), abs(uvFloor.y)) - 1.0;
  vec2 grid = (uvFloor * 0.5 + 0.5) * p_count;
  vec2 cell = clamp(floor(grid), vec2(0.0), vec2(p_count - 1.0));
  vec2 q = 2.0 * (grid - cell) - 1.0;
  vec2 a = abs(q);
  float r = hash21(cell + p_grain);
  float cut = 0.17 + 0.12 * r;
  float side = max(a.x, a.y);
  float corner = (a.x + a.y - 2.0 + cut) * 0.7071;
  float d = max(side - 1.0, corner) + p_joint;
  float facet = step(-p_bevel, d);
  float slope = mix(sign(q.y), -sign(q.x), step(a.y, a.x));
  float lightSide = mix(slope, 0.55 * (q.y - q.x), step(side - 1.0, corner));
  float wave = cos(6.2831853 * (p_phase - 0.31 * plane.x - 0.17 * plane.y - 0.06 * r));
  float shine = smoothstep(1.0 - p_band, 1.0, wave);
  float aa = p_depth / (1.42 * p_count);
  float stone = fillw(d * aa, aa);
  if (p_pass < 0.5) {
    // Offset the internal fracture from the cut of the surface.
    vec2 v = q + vec2(r - 0.5, 0.32 - 0.63 * r);
    float fan = step(abs(v.y), abs(v.x) * (0.78 + 0.44 * r));
    float tone = 0.56 + 0.21 * r + 0.13 * fan + 0.16 * v.y;
    vec3 body = mix(c1, mix(c0, c2, 0.76), fan) * tone;
    body += c0 * (0.09 + 0.29 * shine) * (1.0 - side * 0.55);
    body = mix(body, c0 * (0.77 + 0.4 * lightSide), facet);
    vec3 joint = c1 * 0.1;
    return vec4(inked(mix(joint, body, fillw(d * aa, aa * 0.3)), edge * 2.0), fillw(edge * 0.45, aa));
  }
  if (p_pass < 1.5) {
    float rim = fillw((-p_bevel - d) * aa, aa) * stone;
    float line = stroke((d + 0.76 * p_bevel) * aa, 0.045 * aa);
    vec3 polish = mix(c0, c1, 0.42 + 0.38 * lightSide) * (0.57 + 0.36 * lightSide + 0.2 * r);
    polish = mix(polish, c2, line * (0.2 + 0.54 * shine));
    return vec4(polish, rim);
  }
  float ridge = abs(q.x + q.y * 0.42 - 0.45 * sin(6.2831853 * p_phase) + 0.45 - r);
  float streak = fillw((ridge - 0.16) * aa, aa);
  float glint = smoothstep(0.32, 0.94, shine) * max(streak, facet * max(lightSide, 0.0));
  vec2 spark = abs(vec2(q.x - q.y + 0.85, q.x + q.y));
  float star = fillw((min(spark.x, spark.y) * 5.0 + max(spark.x, spark.y) - 0.82) * aa, aa * 0.32);
  float flash = star * smoothstep(0.6, 1.0, shine) * step(0.53, r);
  vec3 gleam = mix(c0, c2, streak * 0.58 + 0.26 * facet);
  return vec4(mix(gleam, c1, flash), stone * max(glint, flash));
}`,
});
