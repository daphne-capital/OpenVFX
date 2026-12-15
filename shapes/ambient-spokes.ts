// The spokes of a bicycle wheel: thin radial lines from the hub flange to the rim, drawn sharp or, for a cast
// shadow, blurred. Nothing here reads T or SEED; the turn comes in as a parameter so the effect decides it.
import { defineShape } from '../core/define.ts';

export const spokes = defineShape({
  name: 'spokes',
  about: 'Evenly spaced thin spokes from a small hub to a radius: c0 the spoke colour. spokes is the count (a whole number), turn the angle the wheel is turned by in radians, width the line width and blur softens them into a shadow (0 stays sharp).',
  params: { radius: 0.87, hub: 0.14, spokes: 16, turn: 0, width: 0.03, blur: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float pitch = 6.2831853 / max(p_spokes, 1.0);
  float k = (atan(uv.y, uv.x) - p_turn) / pitch;
  // Signed angle to the nearest spoke, then the distance across it.
  float da = (fract(k + 0.5) - 0.5) * pitch;
  float across = abs(sin(da)) * r;
  float w = max(p_width * 0.5, 0.0005);
  float line = stroke(across, w);
  // Between the hub flange and the rim only.
  float span = fillw(max(r - p_radius, p_hub - r), 0.2);
  float soft = p_blur * halo(max(across - w, 0.0), w * 5.0 + 0.04) * 0.8;
  float a = max(line, soft) * span;
  return vec4(c0, a);
}`,
});
