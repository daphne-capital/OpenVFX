import { defineShape } from '../core/define.ts';

/** Side elevation in half-car lengths. The same cut lines survive in the hollow exposures. */
export const echoCoupe = defineShape({
  name: 'echo-coupe',
  about: 'Fastback with a split canopy, inset wheels and an outline-only exposure mode.',
  params: { hollow: 0, spin: 0, roof: 1, trim: 0.055 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(1.0, 0.48);
  float x = q.x;
  float y = q.y;
  float arch = min(0.34 * p_roof, min(0.11 + (x + 0.72) * 0.56, 0.09 + (0.49 - x) * 0.62));
  float hood = min(0.115 - x * 0.072, 0.025 + (0.82 - x) * 0.51);
  float cut = max(abs(x + 0.01) - 0.91, -0.205 - y);
  cut = max(cut, abs(x) - 0.93 - 0.47 * y);
  float shell = max(cut, y - max(arch, hood));
  float pane = max(max(y - arch + 0.052, 0.105 - 0.042 * x - y), 0.022 - abs(x + 0.203 + 0.26 * y));
  vec2 hub = vec2(abs(x) - 0.571, y + 0.188);
  float r = length(hub);
  float tyre = r - 0.178;
  float metal = max(shell, 0.199 - r);
  float body = min(metal, tyre);
  float sill = y + 0.132 - 0.048 * x;
  float stripe = abs(sill) - p_trim * 0.52;
  float lamp = max(abs(x) * -1.0 + 0.746, abs(y - 0.036 + 0.064 * x) - 0.034);
  vec3 paint = mix(c1, c0, 0.36 + 0.64 * fillw(-sill, 0.15));
  paint = mix(paint, c2, fillw(min(stripe, lamp), 0.06));
  paint = mix(paint, c1 * 0.41, fillw(pane, 0.13));
  float glint = max(pane, abs(x - 0.35 * y - 0.083) - 0.046);
  paint = mix(paint, c2, fillw(glint, 0.06));
  vec2 axis = vec2(cos(p_spin), sin(p_spin));
  vec2 spoke = vec2(dot(axis, hub), dot(vec2(-axis.y, axis.x), hub));
  float rim = min(abs(r - 0.108) - 0.022, max(r - 0.113, min(abs(spoke.x), abs(spoke.y)) - 0.016));
  vec3 wheel = mix(c1 * 0.26, c2, fillw(rim, 0.06));
  wheel = mix(wheel, c0, fillw(r - 0.043, 0.05));
  paint = mix(paint, wheel, fillw(tyre, 0.12));
  float band = max(p_trim, 0.6 * PIXEL);
  float etch = min(metal + band, tyre + max(0.065, band));
  float lines = min(min(abs(pane) - 0.025, stripe), lamp);
  float opening = min(-etch, min(lines, max(tyre, rim)));
  float coverage = fillw(body, 0.16);
  float interior = EDGE > 0.2 ? 0.36 : 0.0;
  float exposure = mix(interior, 1.0, fillw(opening, 0.09));
  return vec4(inked(paint, body * 2.3), coverage * mix(1.0, exposure, p_hollow));
}`,
});
