import { defineShape } from '../core/define.ts';

// Shear the grain field around the nose of the cloud. The lower edge stops at the work surface.
export const flourRoll = defineShape({
  name: 'flour-roll',
  about: 'A rolling powder front with a folded crest, torn heel and granular edge.',
  params: { turn: 0, fray: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(0.24, -0.06)) * vec2(1.46, 1.0);
  float r = length(q);
  vec2 fold = rot2(p_turn * (1.0 - smoothstep(0.04, 1.06, r))) * q;
  vec2 field = fold + vec2(p_phase, SEED * 5.0);
  float lumps = vnoise(field * 4.6);
  float flour = fbm(field * 10.0);
  float grain = vnoise(field * 67.0);
  float nose = r - 0.67;
  float crest = length((uv - vec2(-0.14, -0.18)) * vec2(1.43, 1.0)) - 0.53;
  float heel = length((uv - vec2(-0.46, -0.45)) * vec2(0.9, 1.25)) - 0.36;
  float d = min(nose, min(crest, heel)) + (lumps - 0.5) * 0.26 + (flour - 0.5) * 0.22;
  float erosion = p_fray * (0.91 - 0.64 * flour + 0.2 * grain);
  d += (grain - 0.5) * 0.082 + erosion * (0.6 + 0.48 * smoothstep(-0.72, 0.14, uv.y));
  d = max(d, -uv.y - 0.78 + 0.026 * grain);
  float seam = length(fold - vec2(0.03, 0.29)) - 0.31 + (flour - 0.5) * 0.14;
  float highlight = smoothstep(-0.17, 0.16, seam) * smoothstep(-0.58, 0.44, uv.y + flour * 0.34);
  float shade = smoothstep(-0.72, -0.28, uv.y + 0.17 * lumps) * (0.45 + 0.55 * smoothstep(-0.19, 0.03, seam));
  vec3 dust = mix(mix(c2, c1, shade), c0, highlight);
  float soft = smoothstep(-0.04, 0.45, -d) * 0.5 + 0.32 + 0.18 * grain;
  return vec4(inked(dust, d * 1.9), fill(d) * mix(1.0, soft, EDGE));
}`,
});

export const flourBoard = defineShape({
  name: 'flour-board',
  about: 'A shallow kneading board with a bevel and a few long grain lines.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(1.22 * uv.x + 0.047 * clamp(uv.y + 0.24, 0.0, 0.96), uv.y);
  vec2 box = abs(p) - vec2(0.894, 0.62);
  float d = length(max(box, vec2(0.0))) + min(max(box.x, box.y), 0.0) - 0.065;
  float grain = vnoise(vec2(p.x * 3.0, p.y * 8.0 + 8.0 * PLAY));
  float edge = smoothstep(-0.35, -0.3, p.y);
  float bevel = 1.0 - smoothstep(0.016, 0.078, abs(p.y + 0.29));
  vec3 wood = mix(c2, c1, edge * (0.26 + 0.29 * grain));
  return vec4(inked(mix(wood, c0, 0.66 * bevel), d * 1.6), fillw(d, 0.26));
}`,
});
