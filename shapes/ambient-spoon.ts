// A wooden spoon, standing upright in its quad: the handle runs from the foot of the quad up to the bowl at the
// top. The effect turns the quad about the player's hand, so a spoon swings by `rot` alone.
import { defineShape } from '../core/define.ts';

export const spoon = defineShape({
  name: 'spoon',
  about:
    'A spoon with its handle at the bottom and its bowl at the top: c0 the wood, c1 the lit hollow of the bowl, c2 the ' +
    'shaded rim and the handle\'s edge. bowl is the half-width of the bowl and handle the half-width at the foot of the handle, ' +
    'as a share of the quad half-size.',
  params: { bowl: 0.36, handle: 0.09, hollow: 1 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  // The bowl: an ellipse near the top of the quad.
  vec2 bc = vec2(0.0, 0.56);
  vec2 br = vec2(p_bowl, p_bowl * 1.16);
  float db = (length((uv - bc) / br) - 1.0) * min(br.x, br.y);
  // The handle: a band that widens a little toward the bowl, from the foot up into the bowl.
  float hy = clamp((uv.y + 0.93) / 1.2, 0.0, 1.0);
  float hw = max(p_handle * (0.8 + 0.5 * hy), 0.9 * PIXEL);
  float dh = length(vec2(uv.x, uv.y - clamp(uv.y, -0.93 + hw, 0.34))) - hw;
  float d = min(db, dh);
  vec3 rgb = c0;
  // The hollow of the bowl, lit, with a shaded crescent along its upper rim.
  float inner = (length((uv - bc - vec2(0.0, -0.02)) / (br * 0.74)) - 1.0) * min(br.x, br.y) * 0.74;
  float hollowM = fillw(inner, 0.12) * p_hollow;
  rgb = mix(rgb, c1, hollowM);
  float inner2 = (length((uv - bc - vec2(0.0, -0.09)) / (br * 0.74)) - 1.0) * min(br.x, br.y) * 0.74;
  float crescent = hollowM * (1.0 - fillw(inner2, 0.12));
  rgb = mix(rgb, c2, crescent * 0.8);
  // The shaded side of the handle.
  rgb = mix(rgb, c2, smoothstep(0.45, 0.85, uv.x / max(hw, 0.001)) * step(dh, db) * 0.8);
  return vec4(inked(rgb, min(db, dh)), max(fillw(db, 0.5), fillw(dh, 0.12)));
}`,
});
