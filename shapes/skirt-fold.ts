import { defineShape } from '../core/index.ts';

// All three passes share the same cut. The weave runs in skirt coordinates,
// so the stitched edge and the ridges stay registered when the hem kicks.
export const skirtFold = defineShape({
  name: 'skirt-fold',
  about: 'A gathered skirt silhouette with a swinging scalloped hem and radiating folds.',
  params: { pass: 0, swing: 0, folds: 6, spread: 0.6, ripple: 0.06, wave: 0, trim: 0.09, offset: 0 },
  glsl: `vec4 shape(vec2 uv) {
    uv += vec2(p_offset * 0.34, p_offset);
    float v = clamp((0.59 - uv.y) / 1.18, 0.0, 1.0);
    float bend = v * v * (1.5 - 0.5 * v);
    float x = uv.x - p_swing * bend;
    float span = mix(0.228, p_spread, v * (0.64 + 0.36 * v));
    float q = x / span;
    float phase = (q + 1.0) * 3.14159 * p_folds + (1.0 - q*q) * (p_wave + 1.1 * PLAY);
    float ridge = cos(phase + 0.24 * sin(phase));
    float arc = 0.115 * q*q + 0.4 * p_swing * q;
    float tuck = 0.5 - 0.5 * ridge;
    float scallop = 0.5 - sqrt(0.05 + tuck);
    float depth = p_ripple * min(1.0, 6.0 / p_folds);
    float hem = uv.y + 0.59 - arc - depth * (scallop + 0.33 * sin(phase * 0.5 + PLAY * 6.28));
    float top = uv.y - 0.59 - 0.025 * q*q;
    float side = abs(x) - span;
    float d = max(max(top, side), -hem);
    if (p_pass < 0.5) {
      vec3 shade = mix(c0, c1, 0.29 + 0.12 * ridge);
      float rim = 1.0 - smoothstep(0.0, 0.052, -d);
      return vec4(inked(mix(shade, c1, 0.38 * rim), d), fillw(d, 0.22));
    }
    if (p_pass > 1.5) {
      float seam = max(d, abs(hem - p_trim * 0.95) - p_trim * 0.44);
      float stitch = abs(fract(phase * 0.64) - 0.5);
      float thread = max(abs(hem - p_trim * 1.85) - 0.012, (stitch - 0.31) * 0.1);
      float edge = min(seam, max(d, thread));
      return vec4(mix(c0, c1, 0.5 + 0.45 * ridge), fillw(edge, 0.045));
    }
    float crest = smoothstep(-0.7, 0.86, -ridge);
    float gleam = smoothstep(0.38, 0.98, sin(phase + 0.6)) * smoothstep(0.14, 0.7, v);
    vec3 cloth = mix(c1, c0, crest);
    cloth = mix(cloth, c2, 0.74 * gleam);
    cloth *= 0.31 + 0.43 * v + 0.19 * crest;
    float belt = smoothstep(0.083, 0.1, -top);
    vec3 waist = mix(c1 * 0.35, c0 * 0.82, smoothstep(0.02, 0.065, -top));
    return vec4(inked(mix(waist, cloth, belt), d), fillw(d, 0.22));
  }`,
});
