// A landing craft's bay as the ramp comes down: a dark steel cover over the whole screen with a slit of daylight that
// widens, a lit lip along the slit and a vignette of the hull in the corners. Everything judders by (cx, cy).
import { defineShape } from '../core/define.ts';

/**
 * For fx.post. `open` is the half-height of the slit of daylight in screen heights (1 reaches the screen's top and
 * bottom, 0 is shut); `cx` and `cy` shift the whole frame, in half-screens, so the picture judders; `dark` is how
 * solid the cover is; `haze` how strongly the slit is tinted with c2 (daylight); `vig` how dark the corners are; `lip` the width of the lit edge. c0 is the cover next to the
 * slit, c1 the deep steel toward the screen's edge and in the corners, c2 the lit lip.
 */
export const bayDoor = defineShape({
  name: 'bay-door',
  about: 'A steel cover with a widening slit of light, a lit lip and a hull vignette that judders with cx and cy. c0 near the slit, c1 deep steel, c2 the lip.',
  params: { open: 0.1, cx: 0, cy: 0, dark: 0.9, vig: 0.5, lip: 0.03, haze: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv - vec2(p_cx, p_cy);
  float d = abs(q.y) - p_open;
  float cover = fillw(-d, 0.4);
  float lipw = max(p_lip, 1.5 * PIXEL);
  float lip = stroke(d, lipw) * step(0.003, p_open);
  vec2 r = vec2(uv.x * ASPECT * 0.62, uv.y);
  float v = smoothstep(0.55, 1.5, length(r)) * p_vig;
  vec3 col = mix(c0, c1, clamp(d * 1.6, 0.0, 1.0));
  col = mix(col, c1, v * (1.0 - cover));
  col = mix(col, c2, lip);
  col = mix(col, c2, (1.0 - cover) * p_haze * smoothstep(0.0, 0.3, p_open));
  float a = max(max(max(cover * p_dark, v * 0.75), lip), (1.0 - cover) * p_haze);
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
