import { defineShape } from '../core/define.ts';

// All three panels use the same cloth coordinates. The back edge rises first;
// the binding follows it, so the folds open under tension and bunch on the way down.
export const breathingFabric = defineShape({
  name: 'breathing-fabric',
  about: 'A draped sheet with a breathing crown, fan folds and a turned, stitched edge.',
  params: { depth: 0.32, amplitude: 0.43, folds: 5, gather: 0.068, hem: 0.09, motion: 1, seed: 0, cycle: 0, panel: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float root = 0.07 * sin(p_seed);
  float arch = 1.0 - smoothstep(0.04, 0.91, abs(x - root));
  float up = 0.5 - 0.5 * p_motion * cos(p_cycle - x * 0.39);
  float follow = 0.5 - 0.5 * p_motion * cos(p_cycle - 0.58 - x * 0.49);
  float draft = p_motion * sin(p_cycle - 0.27);
  float pleat = x * p_folds * 3.4 + p_seed + 0.55 * sin(7.0*x + p_seed) + draft * 0.37;
  float ripple = p_gather * (0.84 * sin(pleat) + 0.10 * cos(pleat * 2.0 + 0.6))
                 * (1.0 - 0.22 * smoothstep(5.0, 8.0, p_folds));
  float base = -0.19 + 0.19 * arch + 0.045*x;
  float back = base + p_depth + p_amplitude * (up - 0.3) * arch + ripple * 0.32;
  float front = base - p_depth + p_amplitude * (follow - 0.42) * (0.19 + 0.54 * arch) + ripple;
  float v = (uv.y - front) / max(0.04, back - front);
  float t = clamp(v, 0.0, 1.0);
  float side = abs(x - 0.065*t) - (0.91 - 0.21*t - 0.042*up + 0.022*sin(5.6*t + p_seed));
  float endDist = min(back - uv.y, uv.y - front);
  vec2 corner = vec2(side, -endDist) + 0.052;
  float edge = 0.052 - length(max(corner, vec2(0.0))) - min(max(corner.x, corner.y), 0.0);
  float fold = pleat + t * (3.7*x + 0.82*sin(4.0*x + p_seed) + 0.42*draft)
               + 0.42 * sin(3.141593*t) * sin(6.0*x + draft);
  float ridge = 0.5 + 0.5 * sin(fold + 0.52 * sin(fold + 0.9));
  float tension = 1.0 - smoothstep(0.15, 1.1, t) * arch * (0.53 + up * 0.4);
  float light = mix(0.73, ridge, tension) + 0.16*t - 0.14;
  float band = EDGE > 0.2 ? light : 0.04 + 0.48 * step(0.13, light) + 0.35 * step(0.74, light);
  vec3 satin = mix(c1, c0, 0.19 + 0.81 * smoothstep(-0.13, 0.63, band));
  satin = mix(satin, c2, (0.23 + 0.56 * t) * smoothstep(0.58, 1.0, band));
  if (p_panel < 0.5) {
    return vec4(inked(satin, -edge), fillw(-edge, 0.28));
  }
  if (p_panel < 1.5) {
    float glint = abs(cos(fold - 0.38)) - 0.46 * tension * max(0.0, 1.0 - 8.0 * (t - 0.54) * (t - 0.54));
    float cut = max(max(glint * 0.08, 0.54 - ridge), abs(t - 0.53) - 0.32 + 0.12 * sin(8.0*x));
    return vec4(mix(c0, c1, 0.58), fillw(max(cut, p_hem - edge), 0.025));
  }
  float margin = min(uv.y - front, min((back - uv.y) * 1.9, -side * 1.65));
  float seam = abs(margin - p_hem * 0.62) - max(0.011, p_hem * 0.14);
  float stitch = abs(fract(x * 12.0 + t * 0.4) - 0.5) - 0.31;
  vec3 braid = mix(c1, c0, 0.28 + 0.7 * ridge);
  braid = mix(braid, c2, fillw(max(seam, stitch * 0.04), 0.014));
  return vec4(inked(braid, -edge), fillw(max(-edge, margin - p_hem), 0.06));
}`,
});
