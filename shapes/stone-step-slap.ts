import { defineShape } from '../core/index.ts';

// A side view, with a little of each worn tread visible above its riser.
export const quaySteps = defineShape({
  name: 'quay-steps',
  about: 'Chipped stone courses with staggered joints and a sunlit bevel.',
  params: { rise: 0.2, drop: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + vec2(0., p_drop);
    float grain = vnoise(vec2(uv.x * 31., q.y * 46.) + PLAY * 7.);
    float chips = 0.016 * smoothstep(0.54, 0.88, grain);
    float edge = 2.;
    vec3 paint = c0;
    for (int i = 0; i < 3; ++i) {
      float n = float(i);
      float x = q.x - n * 0.285;
      float y = q.y - (n + 0.52) * p_rise;
      float h = i == 0 ? 0.35 : p_rise + 0.012;
      float seam = abs(fract((x + n * 0.055 - 0.085) / 0.4) - 0.5) * 0.4;
      float d = max(max(-x, q.x - 0.89), max(y, -h - y));
      d = max(d, 0.017 - x + y);
      d = max(d + chips, 0.006 - seam + chips * 0.3);
      if (d < edge) {
        edge = d;
        vec3 face = mix(c0, c1, 0.26 + grain * 0.2);
        face *= 0.46 + 0.32 * smoothstep(-h, -0.04, y);
        float bevel = smoothstep(-0.052, -0.042, y + chips);
        paint = mix(face, mix(c1, c2, 0.45 + grain * 0.35), bevel);
        paint *= 1. - 0.33 * smoothstep(0.71, 0.81, grain);
      }
    }
    edge = max(edge, -uv.y - 0.255);
    return vec4(inked(paint, edge * 2.8), fillw(edge, 0.12));
  }`,
});

export const quaySurge = defineShape({
  name: 'quay-surge',
  about: 'A steep travelling shoulder folding against a wall, with a broken foam lip and returning ripples.',
  params: { front: 0, crest: 0.2, surge: 0, flood: 0, froth: 0.04, travel: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float wave = x - p_front;
    float ripple = sin(x * 18. - p_travel) + 0.45 * sin(37. * x + PLAY * 6. - p_travel * 1.7);
    float swell = exp(-18. * wave * wave);
    float slap = exp(-55. * x * x) * p_surge;
    float top = -0.092 + ripple * 0.014 + p_crest * (swell + 0.92 * slap) + p_flood * 0.13;
    float right = max(0.035 + p_flood * 0.89, p_front + 0.09);
    float depth = top - uv.y;
    // Water fills the submerged part of the stairwell ahead of the foam line.
    right += (0.925 - right) * smoothstep(0.02, 0.16, p_flood) * smoothstep(0.015, 0.18, depth);
    float shore = max(x - right, -0.94 - x);
    float bed = -0.26 - 0.04 * p_flood - uv.y + 0.022 * sin(10. * x + 0.3 * p_travel);
    float d = max(max(-depth, shore), bed);
    d = max(d, shore + bed + 0.09);
    float curl = vnoise(vec2(x * 27. - p_travel, depth * 41.) + PLAY * 8.);
    float cap = p_froth * (0.55 + 0.46 * swell + 0.67 * slap) * (0.54 + 0.9 * curl);
    float foam = 1. - smoothstep(cap, cap + 0.008, depth);
    float wake = abs(depth - 0.083 - 0.021 * sin(x * 11. + p_travel));
    float fleck = (1. - smoothstep(0.007, 0.018, wake)) * smoothstep(0.33, 0.65, curl);
    vec3 body = mix(c1, c0, smoothstep(-0.22, 0.0, uv.y + 0.046 * ripple));
    body = mix(body, c2, max(foam, 0.78 * fleck));
    return vec4(inked(body, d * 3.), fillw(d, 0.11));
  }`,
});
