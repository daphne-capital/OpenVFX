// A standing band of light, for hazy skies. Turn the quad to lean it.
import { defineShape } from '../core/define.ts';

/**
 * A tall strip of light across the quad: a soft shaft in a soft style (bright in the middle, melting away at its
 * sides and both ends) and a clean solid strip in a flat one. width is a fraction of the quad's half-width, so the
 * quad's size sets how wide it really is. Colour: c0 at the strip's heart, c1 toward its ends.
 */
export const shaft = defineShape({
  name: 'ambient-shaft',
  about: 'A tall strip of light: soft at its edges and ends in a soft style, a solid strip in a flat one. Lean it with rot.',
  params: { width: 0.5, hold: 0.5 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float soft = clamp((EDGE - 0.2) * 5.0, 0.0, 1.0);
  float w = max(p_width, 0.002);
  float across = clamp(1.0 - abs(uv.x) / w, 0.0, 1.0);
  float ends = 1.0 - smoothstep(p_hold, 1.0, abs(uv.y));
  float a = across * across * ends;
  float d = max(abs(uv.x) - w, abs(uv.y) - 0.98);
  float edged = fill(d);
  return vec4(mix(c0, c1, smoothstep(0.0, 1.0, abs(uv.y))), mix(edged, a, soft));
}`,
});
