import { defineShape } from '../core/define.ts';

/** A folded hood and a wire loop above a three-pane oil lantern. */
export const oilLantern = defineShape({
  name: 'falling-oil-lantern',
  about: 'A loop handle, flared cap and foot, with a flickering wick behind bevelled glass.',
  params: { flicker: 0, split: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float loopD = abs(length(uv - vec2(0.0, 0.66)) - 0.205) - max(0.044, PIXEL * 0.52);
  float vent = max(x - 0.165, abs(y - 0.51) - 0.092);
  float hood = max(abs(y - 0.355) - 0.135, x - 0.485 + 1.12 * (y - 0.22));
  float brim = max(x - 0.51, abs(y - 0.23) - 0.047);
  float foot = max(x - 0.43 + 0.45 * (y + 0.7), abs(y + 0.627) - 0.094);
  float glass = max(abs(y + 0.175) - 0.395, x - 0.394 - 0.095 * (y - 0.22));
  float metal = min(min(loopD, vent), min(min(hood, brim), foot));
  float d = min(metal, glass);
  float rib = abs(x - 0.235 - 0.055 * y) - 0.024;
  float pane = max(max(glass + 0.055, -rib), -metal);
  vec3 frame = mix(c1, c0, 0.22 + 0.48 * step(0.0, -uv.x) * step(0.28, y));
  float trim = min(abs(y - 0.225), abs(y + 0.58)) - 0.024;
  frame = mix(frame, c2, fillw(trim, 0.045));
  float t = clamp((y + 0.47) / 0.6, 0.0, 1.0);
  float wick = abs(uv.x - p_flicker * t * t) - 0.155 * (1.0 - t * t);
  float fire = max(wick, abs(y + 0.17) - 0.3 + x * max(-y - 0.12, 0.0) * 2.3);
  vec3 windowColor = mix(c0, c2, 0.3 + 0.7 * fillw(fire, 0.15));
  windowColor = mix(windowColor, c1, 0.36 * step(0.24, x));
  vec3 col = mix(frame, windowColor, fillw(pane, 0.09));
  float crack = abs(uv.x - 0.105 * sin(y * 18.0 + PLAY * 5.0) - 0.32 * y);
  d = max(d, p_split - crack);
  return vec4(inked(col, d * 1.55), fillw(d, 0.19));
}`,
});
