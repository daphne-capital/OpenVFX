import { defineShape } from '../core/index.ts';

// The fracture is sampled in bed coordinates, before either bank moves.
export const flagstoneBed = defineShape({
  name: 'flagstone-bed',
  about: 'Broken courses of paving with a shared fault and a travelling mineral seam.',
  params: { gap: 0.24, travel: 0, fault: 0.1, depth: 0.07, weld: 0, phase: 0, cut: 0 },
  glsl: `float faultX(float y) {
    float k = (y + 0.7) * 8.3 + PLAY;
    float i = floor(k);
    float a = hash21(vec2(i, PLAY + 7.0));
    float b = hash21(vec2(i + 1.0, PLAY + 7.0));
    return p_fault * (mix(a, b, fract(k)) * 1.5 - 0.75 + 0.58 * (abs(fract(k * 0.5) - 0.5) * 4.0 - 1.0));
  }
  float paving(vec2 q, float row, float side, float outer, float split) {
    float y = q.y - row * 0.37;
    float x = q.x * side;
    float joint = (x - 0.25) * side * 0.087;
    float top = y - 0.181 + joint * (row + 0.5);
    float bottom = -y - 0.181 - joint * (row - 0.5);
    float edge = x - outer + max(0.0, abs(y + 0.02) - 0.092) * 0.72;
    float join = smoothstep(1.0, 1.16, p_travel);
    float cut = (faultX(q.y) - q.x) * side - 0.048 * join;
    float corner = max(top, bottom) + max(0.0, 0.036 - abs(cut)) * 0.56;
    float d = max(max(corner, edge), cut);
    float fissure = abs(x - split - 0.27 * y - 0.043 * abs(y * 9.0 + 0.3)) - 0.007;
    return max(d, -fissure);
  }
  vec4 shape(vec2 uv) {
    vec2 pt = uv;
    pt.y /= 0.88;
    if (p_weld > 0.5) {
      float d = abs(pt.x - faultX(pt.y));
      float span = p_phase * 1.1;
      float w = p_cut * (1.0 - smoothstep(0.0, 0.62, span - abs(pt.y)));
      float seam = max(d - w, max(abs(pt.y) - 0.53, abs(pt.y) - span));
      return vec4(mix(c0, c1, fillw(d - 0.32 * w, 0.03)), fillw(seam, 0.055) * step(0.001, w));
    }
    vec4 stone = vec4(0.0);
    for (int n = 0; n < 3; n++) {
      float row = 1.0 - float(n);
      float t = clamp(p_travel - abs(row) * 0.12 + row * 0.05, 0.0, 1.0);
      float openGap = p_gap * (1.0 - t * t * (2.0 - t));
      float side = pt.x < faultX(pt.y) ? -1.0 : 1.0;
      float id = row * 2.0 + side * 0.5 + 5.0;
      float grain = hash21(vec2(id, PLAY));
      vec2 q = pt - vec2(side * (openGap * (0.88 + 0.19 * grain) + 0.005), 0.0);
      float outer = 0.568 - 0.062 * abs(row) + 0.061 * grain;
      float split = 0.244 + 0.099 * hash21(vec2(PLAY, id));
      float d = paving(q, row, side, outer, split);
      float wall = paving(q + vec2(0.0, p_depth), row, side, outer, split);
      float hull = min(wall, d);
      float lid = fillw(d, 0.06);
      float chisel = paving(q + vec2(-0.019, 0.026), row, side, outer, split);
      float bevel = fillw(d + 0.027, 0.08);
      float pale = step(split + 0.03, q.x * side);
      float strata = vnoise(q * vec2(19.0, 35.0) + id);
      vec3 face = mix(c0, c1, 0.17 + 0.38 * abs(pale - grain));
      face *= 0.64 + 0.19 * grain + 0.11 * pale + 0.13 * step(0.6, strata) - 0.15 * step(strata, 0.24);
      vec3 lip = mix(c1 * 0.48, c2, smoothstep(-0.012, 0.016, chisel - d));
      vec3 rock = mix(c1 * (0.25 + 0.16 * grain), mix(lip, face, bevel), lid);
      float cover = fillw(hull, 0.11);
      stone.rgb = mix(stone.rgb, inked(rock, hull * 3.6), cover);
      stone.a = max(stone.a, cover);
    }
    return stone;
  }`,
});
