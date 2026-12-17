import { defineShape } from '../core/define.ts';

// Translate a single rigid image. Pull the sample rectangle in just enough to keep
// both its far edges on the source picture, even on a portrait screen.
export const bumpLens = defineShape({
  name: 'bump-lens',
  about: 'A short, rigid camera displacement with overscan that relaxes back to the original framing.',
  warp: true,
  params: { x: 0, y: 0, push: 0 },
  glsl: `vec2 warp(vec2 uv) {
  vec2 shift = vec2(p_x, p_y);
  float crop = max(abs(p_x) / ASPECT, abs(p_y)) + p_push;
  return -0.5 * (shift + uv * vec2(ASPECT, 1.0) * crop);
}`,
});

export const bumpRim = defineShape({
  name: 'bump-rim',
  about: 'A pressure shadow that gathers on the trailing edge of a camera bump.',
  params: { x: 0, y: 0, depth: 0.16 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 gap = (1.0 - abs(uv)) * vec2(ASPECT, 1.0);
  vec2 reach = max(vec2(0.001), vec2(p_depth) + sign(uv) * vec2(p_x, p_y));
  float r = min(gap.x / reach.x, gap.y / reach.y);
  float a = 1.0 - smoothstep(0.0, 1.0, r);
  if (EDGE < 0.2) a = 1.0 - smoothstep(0.30, 0.35, r);
  return vec4(mix(c0, c1, 0.38 * a), a);
}`,
});

export const bumpRails = defineShape({
  name: 'bump-rails',
  about: 'Tapered, bevelled frame corners and short registration marks that track the moving image.',
  params: { x: 0, y: 0, inset: 0.15, width: 0.03, span: 0.45, ticks: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv * vec2(ASPECT, 1.0) - vec2(p_x, p_y));
  vec2 gap = vec2(ASPECT, 1.0) - q - p_inset;
  float along = max(gap.x, gap.y);
  float span = min(p_span, max(0.08, 0.81 * (min(ASPECT, 1.0) - p_inset)));
  float bevel = (gap.x + gap.y - 0.064) * 0.7071;
  float edge = max(0.0, 1.0 - along / span);
  float w = max(PIXEL * 0.56, p_width * (0.33 + 0.67 * edge));
  float d = max(abs(min(min(gap.x, gap.y), bevel)) - w, along - span);
  if (p_ticks > 0.5) {
    float side = min(gap.x, gap.y);
    float mid = p_span * (0.41 + 0.065 * (PLAY - 0.5));
    float dash = abs(along - mid - side * 0.55) - p_span * 0.2;
    float tip = abs(along - mid - p_span * 0.33 - side * 0.55) - p_span * 0.055;
    d = max(abs(side) - max(PIXEL * 0.56, p_width), min(dash, tip));
  }
  float a = max(fillw(d, p_width), EDGE * 0.45 * halo(max(0.0, d), 2.5 * p_width));
  return vec4(mix(c0, c1, 0.45 * edge * edge), a);
}`,
});
