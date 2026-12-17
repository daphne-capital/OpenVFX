import { defineShape } from '../core/define.ts';

export const tiltingIceDisc = defineShape({
  name: 'tilting-ice-disc',
  about: 'A flat round slab of ice seen at a tilt: a squashed ellipse with a thick rim, frosted cracks and a pale glint.',
  params: { open: 0.6, thick: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  float o = max(p_open, 0.08);
  vec2 q = vec2(uv.x, uv.y / o);
  vec2 low = vec2(uv.x, (uv.y + p_thick) / o);
  float top = length(q) - 0.9;
  float under = length(low) - 0.9;
  float d = min(top, under);
  float rim = smoothstep(-0.16, 0.0, top);
  float crack = abs(fract(q.x * 2.1 + q.y * 1.3 + PLAY) - 0.5);
  crack = min(crack, abs(fract(q.y * 2.6 - q.x * 0.9 + PLAY * 1.7) - 0.5));
  float seam = 1.0 - smoothstep(0.0, 0.035, crack);
  float face = 1.0 - smoothstep(0.0, 0.25, length(q - vec2(-0.3, 0.3)));
  vec3 rgb = mix(c1, c0, 0.25 + 0.45 * length(q));
  rgb = mix(rgb, c2, 0.35 * seam * (1.0 - rim));
  rgb = mix(rgb, c2, 0.8 * rim);
  rgb = mix(rgb, c2, 0.6 * face);
  if (top > 0.0) rgb = mix(c1, c0, 0.7);
  return vec4(inked(rgb, d), fillw(d, 0.1));
}`,
});
