// A wrist counter's face: a rounded screen in a bezel, with a strap running out of each side.
import { defineShape } from '../core/define.ts';

/**
 * The counter's body. The quad is wide: its half-width holds the strap, `screen` is the share of it the bezel takes
 * (its half-width over the quad's), `edge` the bezel's thickness in units. `c0` is the bezel, `c1` the screen glass
 * (drawn darker) and `c2` the strap.
 */
export const wristScreen = defineShape({
  name: 'wrist-screen',
  about: 'A small rounded screen in a bezel with a strap each side, for a counter worn on the wrist.',
  params: { screen: 0.62, edge: 0.07, glass: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
  // Work in units: the strap runs out to the quad's width, the screen is a rounded box in the middle.
  vec2 p = uv * SIZE;
  float hw = p_screen * SIZE.x;
  float hh = SIZE.y - 0.02;
  float r = min(hh * 0.45, 0.35);
  vec2 q = abs(p) - vec2(hw - r, hh - r);
  float dBox = (length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r) / SIZE.y;
  // The strap: a band across the middle of the quad's height, behind the screen.
  float dStrap = max(abs(p.y) - hh * 0.5, abs(p.x) - SIZE.x * 0.98) / SIZE.y;
  float edge = p_edge / SIZE.y;
  float body = fill(dBox);
  float strap = fill(dStrap) * (1.0 - body);
  float rim = smoothstep(-edge, -edge * 0.5, dBox);
  vec3 glass = c1 * p_glass * (1.0 - 0.35 * smoothstep(-1.0, 1.0, p.y / SIZE.y));
  vec3 rgb = mix(glass, c0, rim * step(dBox, 0.0));
  // A short glint along the top of the glass.
  float glint = (1.0 - smoothstep(0.0, 0.05, abs(p.y - hh * 0.55) / SIZE.y)) * step(abs(p.x), hw * 0.7) * (1.0 - rim);
  rgb = mix(rgb, c0, glint * 0.25);
  vec3 band = c2 * (0.65 + 0.35 * smoothstep(0.0, 1.0, 1.0 - abs(p.y) / (hh * 0.5)));
  rgb = mix(band, rgb, body);
  return vec4(rgb, max(body, strap));
}`,
});
