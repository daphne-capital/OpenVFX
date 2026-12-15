// A standing figure, drawn as a signed distance: a head, a torso, two arms and two legs joined softly. It is the
// stand-in for a dancer or any character that leaves copies of itself. `swing` poses the limbs (arms and legs swing
// against each other), `body` is how much of the inside is filled, `rim` the width of the outline.
import { defineShape } from '../core/define.ts';

export const figure = defineShape({
  name: 'portal-figure',
  about:
    'A standing figure about 0.8 of the quad tall: c0 fills the body (shading to c2 at the head), c1 draws the outline. swing poses the limbs ' +
    '(-1 to 1), body is how much of the inside is left (1 solid, drawn in from the edge to 0, a hollow outline), rim the outline width as a share of the quad.',
  params: { swing: 0, body: 1, rim: 0.06 },
  thin: 'rim',
  glsl: `float sdCap(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - r;
}
float smin2(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
vec4 shape(vec2 uv) {
  vec2 q = uv * 0.85;
  float s = clamp(p_swing, -1.0, 1.0);
  vec2 hip = vec2(0.0, -0.1);
  vec2 sho = vec2(0.0, 0.3);
  float d = length(q - vec2(0.0, 0.56)) - 0.15;
  d = smin2(d, sdCap(q, vec2(0.0, 0.43), sho, 0.05), 0.08);
  d = smin2(d, sdCap(q, sho, hip, 0.125), 0.1);
  float aa = 0.55 + 1.15 * s;
  float ab = 0.55 - 1.15 * s;
  d = smin2(d, sdCap(q, sho + vec2(0.1, -0.02), sho + vec2(0.1, -0.02) + 0.4 * vec2(sin(aa), -cos(aa)), 0.05), 0.05);
  d = smin2(d, sdCap(q, sho + vec2(-0.1, -0.02), sho + vec2(-0.1, -0.02) + 0.4 * vec2(-sin(ab), -cos(ab)), 0.05), 0.05);
  float la = 0.2 + 0.4 * s;
  float lb = 0.2 - 0.4 * s;
  d = smin2(d, sdCap(q, hip + vec2(0.06, 0.0), hip + vec2(0.06, 0.0) + 0.52 * vec2(sin(la), -cos(la)), 0.065), 0.06);
  d = smin2(d, sdCap(q, hip + vec2(-0.06, 0.0), hip + vec2(-0.06, 0.0) + 0.52 * vec2(-sin(lb), -cos(lb)), 0.065), 0.06);
  d /= 0.85;
  float w = max(p_rim * 0.5, 0.0);
  float line = stroke(d, w) * step(0.001, p_rim);
  // body thins by drawing in from the edge, so a flat theme loses its fill without any see-through paint
  float inside = fill(d + (1.0 - clamp(p_body, 0.0, 1.0)) * 0.3) * smoothstep(0.0, 0.2, p_body);
  vec3 fillRgb = inked(mix(c0, c2, smoothstep(-0.7, 0.7, uv.y)), d);
  vec3 rgb = mix(fillRgb, c1, line);
  return vec4(rgb, max(inside, line));
}`,
});
