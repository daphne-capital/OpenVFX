import { defineShape } from '../core/index.ts';

// The toe, slip face and broken crest move as one. Sample in ground coordinates
// so a crest crossing a patch of coarse sand picks up its texture, not a decal.
export const sandCompression = defineShape({
  name: 'sand-compression',
  about: 'A low bank of wind-rippled sand heaped up along a circular pressure front.',
  params: { radius: 0.76, width: 0.12, relief: 0.6, grit: 38, depth: 0.65 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / vec2(1.0, p_depth);
    vec2 site = q + vec2(PLAY, 0.7 - PLAY) * 3.0;
    float coarse = vnoise(site * 5.0) - 0.5;
    float ripple = vnoise(site * 17.0) - 0.5;
    float grain = hash21(floor(site * p_grit));
    float shoal = smoothstep(-0.22, 0.36, ripple + coarse * 0.55);
    float w = p_width * (0.88 + p_relief * (0.66 * coarse + 0.58 * shoal));
    float x = length(q) - p_radius + p_relief * (0.074 * coarse + 0.03 * ripple);
    float face = x / max(0.001, w);
    float bank = abs(x + 0.16 * w) - w * (0.61 + 0.54 * (grain - 0.5));
    float specks = abs(x + 0.35 * w) - w * (0.93 + 0.62 * grain);
    float d = min(bank, max(specks, (0.84 - grain) * 0.16));
    float crest = 1.0 - smoothstep(0.02, 0.30, abs(face - 0.12 + 0.13 * ripple));
    float sun = smoothstep(-0.55, 0.15, face + 0.36 * (grain - 0.5));
    vec3 sand = mix(c1, c0, 0.28 + 0.72 * sun);
    sand = mix(sand, c2, crest * 0.75 + 0.2 * grain);
    return vec4(inked(sand, d * 4.0), fillw(d, 0.075));
  }`,
});
