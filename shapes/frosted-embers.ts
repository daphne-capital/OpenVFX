import { defineShape } from '../core/define.ts';

/** The coal faces and their incandescent edges use the same cells. The ice has its own grain. */
export const frostedEmbers = defineShape({
  name: 'frosted-embers',
  about: 'A bed of angular cinders under a scalloped ice front and branching frost crystals.',
  params: { pass: 0, phase: 1, depth: 0.7, grain: 3, heat: 0.5, clock: 0, front: 1, frost: 0.6, branches: 6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(1.0, p_depth);
  vec2 shift = vec2(p_phase, 2.7 * p_phase);
  float r = length(q);
  float edge = r - 0.83 + 0.15 * (vnoise(q * 4.5 + shift) - 0.5) + 0.075 * (vnoise(q * 11.0 + shift) - 0.5);
  float cover = fillw(edge, 0.23);
  if (p_pass < 1.5) {
    vec2 grid = q * p_grain + shift;
    vec2 cell = floor(grid);
    vec2 local = fract(grid);
    float nearD = 5.0;
    float farD = 5.0;
    float id = 0.0;
    vec2 face = vec2(0.0);
    for (int j = -1; j <= 1; ++j) {
      for (int i = -1; i <= 1; ++i) {
        vec2 n = vec2(float(i), float(j));
        float h = hash21(n + cell);
        vec2 v = local - n - 0.16 - 0.68 * vec2(h, hash21(n + cell + 12.8));
        float d = dot(v, v);
        if (d < nearD) {
          farD = nearD;
          nearD = d;
          face = v;
          id = h;
        } else {
          farD = min(farD, d);
        }
      }
    }
    float gap = sqrt(farD) - sqrt(nearD);
    float chip = vnoise(grid * 5.0);
    float seam = gap + 0.095 * (chip - 0.5);
    if (p_pass < 0.5) {
      float facet = step(0.08, face.y - 0.48 * face.x) * 0.19 + 0.1 * chip;
      vec3 coal = mix(c0, c1, facet) * (0.16 + 0.37 * id);
      coal += c2 * (0.09 + 0.23 * facet) * (1.0 - smoothstep(0.1, 0.28, gap));
      return vec4(inked(coal, edge), cover);
    }
    float pulse = 0.5 + 0.31 * sin(p_clock * (0.64 + 0.4 * id) + id * 35.0) + 0.19 * sin(p_clock * 1.63 + id * 55.0);
    float fire = p_heat * (0.42 + pulse) * (0.66 + 0.56 * chip);
    float lip = abs(seam - 0.095) - 0.18 * fire;
    float hot = min(lip, length(face + vec2(0.09, 0.14)) - max(0.0, fire - 0.41) * 0.46);
    float a = fillw(hot / p_grain, 0.14);
    float light = smoothstep(0.1, 0.89, fire - hot * 2.1);
    vec3 ember = mix(c0, c1, light);
    ember = mix(ember, c2, 0.75 * smoothstep(0.75, 1.2, fire - hot));
    return vec4(ember, cover * max(a, EDGE * 0.54 * halo(max(0.0, hot), 0.23)));
  }
  // A rough inward wash, broken by six-sided sprays of needles pointing into the heat.
  float ridge = vnoise(q * 6.0 + shift);
  float wave = r + 0.22 * (ridge - 0.5) + 0.09 * sin(9.0 * atan(q.y, q.x + 0.0001) + p_phase);
  float frozen = p_front - wave;
  float rim = edge - 0.036;
  if (p_pass < 2.5) {
    vec2 slab = vec2(q.x + 0.46 * q.y, q.y - q.x * 0.18) * 3.5 + shift;
    float facet = hash21(floor(slab) + step(fract(slab.x), fract(slab.y)) * 7.1);
    float glass = 0.38 * facet + 0.37 * ridge + 0.25 * smoothstep(-0.7, 0.75, q.y);
    float shine = q.x - 0.55 * q.y + 0.08 * (facet - 0.5);
    float glint = min(abs(shine + 0.18) - 0.038, abs(shine + 0.065) - 0.014);
    float reflection = fillw(glint, 0.09) * smoothstep(-0.48, -0.12, q.y);
    vec3 ice = mix(c0, c1, glass * (EDGE < 0.2 ? 0.31 : 1.0)) * (0.67 + 0.45 * facet);
    float bevel = min(-rim, abs(frozen)) - 0.032;
    ice = mix(ice, c2, max(reflection, 0.76 * fillw(bevel, 0.15)));
    float thick = smoothstep(0.12, 0.76, r) * 0.56 + 0.44 * glass;
    float opacity = 0.12 + p_frost * thick;
    if (EDGE < 0.2) opacity = step(0.53, opacity + 0.26 * (facet - 0.5));
    float mask = max(reflection, max(opacity, fillw(bevel, 0.12)));
    return vec4(inked(ice, rim * 1.9), fillw(max(rim, frozen), 0.18) * mask);
  }
  float angle = atan(q.y, q.x + 0.0001) + p_phase;
  float wedge = 6.2831853 / p_branches;
  float a = mod(angle + wedge * 0.5, wedge) - wedge * 0.5;
  float branch = hash21(vec2(floor(angle / wedge + 0.5), p_phase));
  vec2 sprig = vec2(r * cos(a), abs(r * sin(a)));
  float lengthIn = 0.82 - sprig.x;
  float tip = 0.31 + 0.38 * branch;
  float stem = max(sprig.y - max(0.022, 0.46 * PIXEL), lengthIn - tip);
  float t = lengthIn - sprig.y * 0.79;
  float barb = abs(mod(t + 0.061, 0.122) - 0.061) - max(0.016, 0.37 * PIXEL);
  barb = max(barb, max(sprig.y - (tip - t) * 0.41, -t));
  float fern = max(min(stem, barb), max(rim, frozen - 0.12));
  return vec4(mix(c0, c1, smoothstep(0.0, 0.47, lengthIn)), fillw(fern, 0.09));
}`,
});
