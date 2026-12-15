// A thin-walled cone of light opening behind its tip, for something fast moving through a clear medium.
import { defineShape } from '../core/define.ts';

/**
 * A cone whose tip is at uv.x = apex and which opens toward -x. The quad is 1.35 times taller than wide in the shape's
 * own units, so a cone up to about 35 degrees half-angle fits. tan is the slope of its sides, len how far back it
 * reaches (in uv units, fading toward its far end), width the half-width of its crisp rim and soft the reach of the
 * glow round that rim in a soft style. body is how much the inside is filled (a flat style has no see-through paint:
 * pass 0 there). Colour: c0 the rim near the tip, c2 the rim toward its far end, c1 the inside.
 */
export const cone = defineShape({
  name: 'ambient-cone',
  about: 'A thin-walled cone opening behind its tip: a crisp rim, a soft glow round it and a faint filled inside. Turn it with rot.',
  params: { apex: 0.8, tan: 0.36, len: 1.8, width: 0.03, soft: 0.1, body: 0.2 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float x = p_apex - uv.x;
  float y = uv.y * 1.35;
  float t = max(p_tan, 0.05);
  float len = max(p_len, 0.05);
  float edge = (abs(y) - max(x, 0.0) * t) / sqrt(1.0 + t * t);
  float d = max(edge, max(-x, x - len));
  float along = 1.0 - smoothstep(0.3 * len, len, x);
  // A soft style melts toward the far end; a flat one has no see-through paint, so its rim stays solid to the end.
  float soft01 = clamp((EDGE - 0.2) * 5.0, 0.0, 1.0);
  float fadeA = mix(1.0, along, soft01);
  float rim = stroke(d, p_width) * (0.3 + 0.7 * fadeA);
  // The glow does not run ahead of the tip.
  float halo1 = EDGE * 0.9 * halo(abs(d), max(p_soft, 0.001)) * along * clamp(1.0 + x / 0.1, 0.0, 1.0);
  float inside = fill(d) * p_body * (0.4 + 0.6 * along);
  float a = clamp(max(max(rim, halo1), inside), 0.0, 1.0);
  vec3 rimCol = mix(c0, c2, smoothstep(0.0, 1.0, 1.0 - along));
  return vec4(mix(c1, rimCol, clamp(rim + halo1 * 0.6, 0.0, 1.0)), a);
}`,
});
