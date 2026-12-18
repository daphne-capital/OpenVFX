import { defineShape } from '../core/define.ts';

// The four passes use the same projected slab coordinates so that joints and
// painted lines continue through both depths of the cast shadow.
export const apronWedge = defineShape({
  name: 'apron-wedge',
  about: 'Perspective concrete bays and inset guide paint crossed by a widening triangular shadow.',
  params: { layer: 0, depth: 1, fan: 0.6, drift: 0, edgeSize: 0.1, bays: 5, paint: 0.04, shade: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (0.82 - uv.y) / 1.64;
  float halfSpan = 0.57 + 0.36 * t;
  float across = uv.x / halfSpan;
  float slab = max(abs(uv.y) - 0.82, abs(uv.x) - halfSpan);
  float z = t * 0.93 / halfSpan;
  vec2 grid = vec2(across * 2.0 + 0.5, z * p_bays);
  vec2 joint = abs(fract(grid + 0.5) - 0.5);
  float seam = min(joint.x * halfSpan * 0.5, joint.y * 2.7 * halfSpan * halfSpan / p_bays);
  float groove = fillw(seam - max(0.005, PIXEL * 0.38), 0.012);
  float grit = vnoise(uv * 46.0 + PLAY * 15.0);
  float tile = hash21(floor(grid) + vec2(12.0, 8.0));
  float lane = abs(abs(across) - 0.81) * halfSpan - p_paint * 0.52;
  float dash = max(abs(across) * halfSpan - p_paint * 0.62, abs(fract(z * 7.0) - 0.5) * 0.18 - 0.052);
  float bar = max(abs(z - 0.88) * 1.85 - p_paint, abs(across) - 0.73);
  float hatch = abs(fract(across * 8.0 + 5.0 * z) - 0.5) - 0.29;
  float lines = min(min(lane, dash), max(bar, hatch * 0.1));
  float marking = fillw(lines, 0.06);
  if (p_layer < 0.5) {
    vec3 base = mix(c1, c0, 0.31 + tile * 0.24 + grit * 0.12);
    float shoulder = fillw(0.81 * halfSpan - abs(uv.x), 0.06);
    base = mix(base, c2, 0.09 + 0.11 * (1.0 - t) + 0.55 * shoulder);
    base *= (0.88 + 0.12 * grit) * (1.0 - 0.28 * shoulder);
    return vec4(inked(base, slab * 2.5), fillw(slab, 0.28));
  }
  float axis = uv.x - t * p_drift;
  float flank = abs(axis) - (0.024 + t * p_fan);
  float front = (t - p_depth) * 1.64 + axis * 0.09;
  float border = max(flank, front);
  float blur = p_edgeSize * (0.15 + 0.85 * t);
  if (p_layer < 1.5) {
    vec3 paint = mix(c0, c1, fillw(dash, 0.05));
    float sun = smoothstep(-0.008, blur, border);
    vec3 detail = mix(c2 * 0.49, paint * (0.84 + 0.16 * grit), marking);
    return vec4(detail * mix(0.44, 1.0, sun), max(marking, groove) * fillw(slab + 0.018, 0.05));
  }
  float dist = max(slab, border - (p_layer < 2.5 ? blur : 0.0));
  vec3 shadow = mix(c1, c0, 0.18 + 0.36 * t);
  shadow = mix(shadow, c2, 0.16 * t);
  shadow *= p_shade * (0.94 + 0.06 * grit);
  float opacity = fillw(dist, 0.12);
  if (p_layer < 2.5 && EDGE > 0.2) {
    opacity *= 1.0 - smoothstep(-blur * 0.4, blur, border);
  }
  return vec4(shadow, opacity);
}`,
});
