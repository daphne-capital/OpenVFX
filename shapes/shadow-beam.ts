// A wedge of torchlight: apex at the left edge of the quad, opening to the right edge. The wedge's box is as long as the
// beam and as tall as its far end; the quad is 1.6 times that, so the wedge itself is always the same shape in the quad.
import { defineShape } from '../core/define.ts';

export const beamWedge = defineShape({
  name: 'beam-wedge',
  about: 'A solid wedge of light from the lamp at the left edge to a flat far end at the right edge, hot in the middle.',
  params: { hot: 0.4, haze: 0.5 },
  glsl: `vec4 shape(vec2 uv0) {
  // The quad is 1.6 times the wedge's own box, so its glow has room to fade out inside it.
  vec2 uv = uv0 * 1.6;
  // 0 at the lamp, 1 at the far end.
  float t = clamp((uv.x + 1.0) * 0.5, 0.0, 1.0);
  // Distance to the slanting sides (0.89 turns the quad's uneven scale into something near a true distance) and to the far end.
  float side = (abs(uv.y) - t) * 0.89;
  // Cut at the apex as well, or the sides would run on behind the lamp as a thin line along the axis.
  float d = max(max(side, uv.x - 1.0), -1.0 - uv.x);
  float inner = (abs(uv.y) - t * p_hot) * 0.89;
  // White-hot from the lamp, turning to the main colour and then to the deep colour toward the far end.
  vec3 body = mix(c0, c1, smoothstep(0.1, 0.5, t));
  body = mix(body, c2, smoothstep(0.45, 0.95, t));
  vec3 col = mix(body, c0, fill(inner));
  // The far end thins in soft light; flat styles keep the solid wedge.
  float thin = mix(1.0, 1.0 - 0.3 * smoothstep(0.55, 1.0, t), EDGE);
  float a = max(fill(d), EDGE * 0.45 * p_haze * halo(max(d, 0.0), 0.2)) * thin;
  return vec4(inked(col, d), a);
}`,
});
