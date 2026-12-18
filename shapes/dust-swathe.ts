import { defineShape } from '../core/index.ts';

// Coordinates are relative to the half-span of the bed. The same cut controls
// both the missing dust and the banks that collect at its margins.
export const dustSwathe = defineShape({
  name: 'dust-swathe',
  about: 'A broken powder bed with a curved channel, displaced ridges and scattered crumbs.',
  params: { layer: 0, bend: 0.56, gap: 0.2, front: -1, depth: 0.62, grain: 12, bank: 0.1, erosion: 0, drift: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * 1.32;
    vec2 st = q + vec2(PLAY * 12.0, PLAY * 7.0);
    float tuft = vnoise(st * 7.0);
    float crumbs = vnoise(st * p_grain * 2.1);
    float cloud = vnoise(st * 3.9);
    float dust = 0.4 * tuft + 0.38 * crumbs + 0.22 * cloud;
    float bed = length(vec2(q.x, (q.y + 0.08 * q.x) / p_depth)) - 0.94 + (dust - 0.5) * 0.58;
    float y = q.y - p_bend * (0.28 - q.x * q.x) - 0.17 * q.x;
    float slope = 2.0 * p_bend * q.x - 0.17;
    float across = abs(y) / sqrt(1.0 + slope * slope);
    float sweep = q.x - p_front;
    float edge = length(vec2(max(sweep, 0.0), across)) - p_gap;
    float track = edge + 0.036 * (crumbs - 0.5);
    float loss = p_erosion * (1.6 - dust);
    float d = max(bed + loss, -track + loss * 0.36);
    d = max(d, (0.28 + 0.48 * p_erosion - dust) * 0.38);
    vec3 tint = mix(c0, c1, smoothstep(0.28, 0.62, dust));
    tint = mix(tint, c2, smoothstep(0.61, 0.8, dust));
    if (p_layer > 0.5) {
      float wake = max(-sweep, 0.0);
      float ridge = track - p_bank * 0.42 - p_drift * min(wake, 1.0);
      float width = p_bank * (0.6 + 0.65 * tuft) / (1.0 + wake * 0.9);
      d = max(abs(ridge) - width + loss, bed - 0.07 + loss);
      d = max(d, 0.15 * (0.32 - dust));
      tint = mix(c0, c1, smoothstep(-0.25, 0.35, ridge / p_bank + 0.5 - dust));
      tint = mix(tint, c2, smoothstep(0.6, 0.77, crumbs));
      if (p_layer > 1.5) {
        float roll = smoothstep(0.0, 0.78, wake + 0.12);
        vec2 travel = vec2(0.09, 0.16 * smoothstep(-0.12, 0.12, y) - 0.08);
        vec2 grid = (st - travel * roll) * p_grain;
        vec2 tile = floor(grid);
        float r = hash21(tile);
        vec2 centre = vec2(0.22) + 0.56 * vec2(r, hash21(tile + 15.0));
        float fleck = (length(fract(grid) - centre) - (0.15 + 0.2 * r)) / p_grain;
        float margin = max(bed - 0.21, abs(ridge - 0.1) - 0.22);
        d = max(fleck + p_erosion * 0.055, margin + loss * 0.4);
        tint = mix(c0, c1, step(0.45, r));
        tint = mix(tint, c2, step(0.78, r));
      }
    }
    return vec4(inked(tint, d * 3.0), fillw(d, p_layer > 1.5 ? 0.035 : 0.19));
  }`,
});
