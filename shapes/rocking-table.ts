import { defineShape } from '../core/define.ts';

// The front feet are at (+/-0.68, -0.59); the effect rotates around the lower one.
export const rockingTable = defineShape({
  name: 'rocking-table',
  about: 'A low wooden table with splayed legs, an inset apron and a bevelled plank top.',
  params: { knot: 0.28 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float rear = max(abs(x - 0.39 + y * 0.055) - 0.055, abs(y - 0.045) - 0.455);
  float legX = x - 0.63 + 0.085 * y;
  float leg = max(abs(legX) - (0.073 + 0.015 * y), abs(y + 0.105) - 0.485);
  float apron = max(x - 0.715, abs(y - 0.265) - 0.092);
  float foot = max(abs(legX) - 0.081, abs(y + 0.543) - 0.045);
  float frame = min(min(leg, foot), apron);
  float rim = max(x - 0.91, abs(y - 0.38) - 0.067);
  float deck = max(x - 0.91 + 0.62 * (y - 0.441), abs(y - 0.552) - 0.115);
  float body = min(min(rear, frame), min(deck, rim));
  vec3 paint = c1 * 0.62;
  if (frame < 0.0) {
    paint = mix(c1, c0, 0.23 + 0.48 * smoothstep(-0.045, -0.035, -legX));
    if (foot < 0.0) paint = mix(c1, c2, 0.62);
    if (apron < 0.0) {
      paint = mix(c1, c0, 0.23);
      float peg = length(vec2(x - 0.62, y - 0.242));
      paint = mix(paint, c2, fillw(peg - 0.026, 0.03));
    }
  }
  if (rim < 0.0) {
    paint = mix(c1, c2, 0.68);
    paint = mix(paint, c0, smoothstep(0.39, 0.43, y));
  }
  if (deck < 0.0) {
    float seam = abs(abs(y - 0.552) - 0.038);
    float grain = length(vec2(0.19 * (uv.x - p_knot), y - 0.55));
    float wave = sin(165.0 * grain + 1.8 * sin(uv.x * 8.0));
    paint = mix(c0, c2, 0.19 + 0.1 * wave + 0.22 * step(0.59, y));
    paint = mix(paint, c1, 0.57 * fillw(seam - 0.006, 0.009));
    paint = mix(paint, c2, 0.85 * fillw(abs(y - 0.451) - 0.012, 0.015));
  }
  return vec4(inked(paint, body * 2.4), fillw(body, 0.08));
}`,
});
