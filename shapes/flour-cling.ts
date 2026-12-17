import { defineShape } from '../core/index.ts';

// All three passes sample the same material coordinates. The folds can move
// after the dust lands without the flecks skating across the weave.
export const flourCling = defineShape({
  name: 'flour-cling',
  about: 'A bowed cloth swatch, a broken flour print and individual grains locked to its threads.',
  params: { layer: 0, chalk: 0, folds: 3, flutter: 0.06, count: 14, grain: 0.28, spread: 0.4, settle: 0.4, hem: 0.085 },
  glsl: `vec4 shape(vec2 uv) {
    float beat = sin(14.0 * U + PLAY * 3.0) * exp(-2.4 * U);
    vec2 q = uv;
    q.x -= p_flutter * (0.4 - uv.y) * beat + 0.045 * sin(4.0 * uv.y + PLAY);
    q.x /= 1.0 - 0.095 * uv.y;
    float a = q.x * 4.1 * p_folds + q.y * 1.25 + PLAY * 3.0 + beat * p_flutter * 8.0;
    a += 0.62 * sin(q.x * 5.0 - 2.0 * q.y + PLAY * 4.0);
    float pleat = sin(a) + 0.33 * sin(2.0 * a + 0.6);
    q.y += 0.09 * (1.0 - q.x * q.x * 2.0) - 0.046 * pleat + p_flutter * beat * q.x;
    vec2 corner = abs(q) - vec2(0.71, 0.55);
    float edge = length(max(corner, vec2(0.0))) + min(max(corner.x, corner.y), 0.0) - 0.045;
    if (p_layer < 0.5) {
      float ridge = smoothstep(-1.05, 0.88, pleat);
      float thread = sin(q.x * 170.0) * sin(q.y * 165.0);
      vec3 fabric = mix(c1, c0, ridge) * (0.47 + 0.25 * ridge + 0.055 * thread);
      float stripe = 1.0 - smoothstep(0.012, 0.021, abs(edge + p_hem));
      float stitch = step(0.34, fract((abs(q.y) > 0.47 ? q.x : q.y) * 17.0));
      fabric = mix(fabric, c2, stripe * (0.35 + 0.53 * stitch));
      return vec4(inked(fabric, edge), fillw(edge, 0.13));
    }
    vec2 patchPos = vec2(q.x + 0.07, q.y - 0.3 * q.x - 0.04 * sin(9.0 * q.x));
    float patchDist = length(patchPos * vec2(0.66, 1.38));
    float dust = vnoise(q * 8.0 + PLAY * 20.0);
    float deposit = p_spread * (0.54 + 0.83 * dust) - patchDist;
    float arrival = U / p_settle - 0.42 - q.x * 0.52;
    if (p_layer < 1.5) {
      float fleck = hash21(floor(q * 69.0) + PLAY * 13.0);
      float d = max(-deposit + 0.23 * fleck, (0.19 - arrival) * 0.5);
      float coverage = fillw(max(edge + 0.08, d), 0.055);
      vec3 powder = mix(c1, c0, 0.61 + 0.37 * fleck);
      return vec4(pow(max(powder, vec3(0.0)), vec3(1.0 - 0.74 * p_chalk)), coverage);
    }
    vec2 grid = q * p_count;
    vec2 cell = floor(grid);
    float r = hash21(cell + 12.0 * PLAY);
    float h = hash21(cell.yx + 4.9 + 7.0 * PLAY);
    vec2 local = fract(grid) - 0.5 - 0.48 * (vec2(r, h) - 0.5);
    float land = smoothstep(-0.22, 0.06, arrival - h * 0.34);
    float radius = max(PIXEL * p_count * 0.55, p_grain * (0.38 + 0.82 * r));
    float d = (length(local * vec2(1.0, 0.84 + 0.51 * h)) - radius * land) / p_count;
    float keep = step(0.0, deposit + 0.23 * r) * step(0.03, land)
      * step(0.32 - deposit * 0.7, hash21(cell + vec2(7.2, 13.1) + PLAY));
    vec3 crumb = mix(c0, c1, 0.14 * h);
    return vec4(pow(max(crumb, vec3(0.0)), vec3(1.0 - 0.86 * p_chalk)), keep * fillw(max(edge + 0.065, d), 0.022));
  }`,
});
