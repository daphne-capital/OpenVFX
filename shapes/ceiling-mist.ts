import { defineShape } from '../core/define.ts';

// Streamlines are almost horizontal at the ceiling. Below it they fold around
// pockets of clear air, with a second, finer current running across the first.
export const ceilingMist = defineShape({
  name: 'ceiling-mist',
  about: 'A ceiling-bound layer of vapour with a rolling, frayed underside.',
  params: { phase: 0, drift: 1, curl: 1, grain: 1, weight: 1, light: 1, motion: 1, loose: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float a = U * 6.2831853;
    vec2 orbit = vec2(cos(a), sin(a)) * p_motion;
    float h = 0.5 - 0.5 * uv.y;
    float x = uv.x + p_drift * 0.12 * orbit.y;
    vec2 q = vec2(3.7 * x, 2.3 * h) * p_grain + p_phase;
    vec2 eddy = vec2(vnoise(q + orbit * 0.55), vnoise(q.yx - orbit * 0.49 + 3.1)) - 0.5;
    vec2 vein = q + p_curl * eddy * vec2(1.1, 1.75) + 0.22 * orbit;
    float fold = fbm(vein);
    float silk = vnoise(vein * vec2(1.65, 4.2) - 0.42 * orbit);
    float end = smoothstep(0.48, 0.99, abs(uv.x));
    float lip = 0.55 + (fold - 0.5) * 0.51 + (silk - 0.5) * 0.08 + eddy.y * 0.17;
    float upper = 0.022 + p_loose * (0.12 + 0.18 * eddy.y + end * 0.22);
    float d = max(upper - h, h - lip + end * 0.49);
    d = max(d, abs(uv.x) - 0.985);
    float w = clamp(0.68 * fold + 0.32 * silk + 0.24 - 0.49 * h, 0.0, 1.0);
    float gleam = smoothstep(0.49, 0.94, w);
    vec3 tint = mix(mix(c1, c0, 0.19 + 0.46 * smoothstep(0.15, 0.77, w)), c2, gleam * 0.58);
    if (EDGE < 0.2) {
      float edge = d + 0.055 + (1.0 - p_weight) * 0.15;
      vec3 bands = mix(c1, c0, 0.23 + 0.33 * step(0.47, w));
      bands = mix(bands, c2, step(0.69, w) * 0.68);
      return vec4(inked(bands * p_light, edge), fill(edge));
    }
    float fog = smoothstep(-0.27, 0.25, -d) * smoothstep(0.0, 0.14, h);
    fog *= (1.0 - smoothstep(0.74, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.8, 1.0, h));
    return vec4(tint * p_light, clamp(fog * (0.25 + 0.88 * w) * p_weight, 0.0, 1.0));
  }`,
});
