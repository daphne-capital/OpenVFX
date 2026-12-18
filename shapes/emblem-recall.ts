import { defineShape } from '../core/define.ts';

export const recallSeal = defineShape({
  name: 'recall-seal',
  about: 'Raised five-point star in a double-rimmed medal with a cutout between the rims.',
  params: { star: 0.65, bevel: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = abs(mod(atan(uv.x, uv.y + 0.00001) + 0.628319, 1.256637) - 0.628319);
    vec2 q = r * vec2(cos(a), sin(a));
    float star = dot(q - vec2(p_star, 0.0), vec2(0.546, 0.838));
    float rim = abs(r - (0.94 - p_bevel * 0.5)) - p_bevel * 0.5;
    float face = r - (0.89 - p_bevel);
    float d = min(rim, face);
    vec3 paint = mix(c1, c0, fillw(-face - 0.065, 0.2));
    vec3 facet = mix(c0, c2, step(0.0, sin(5.0 * atan(uv.x, uv.y + 0.00001))));
    paint = mix(paint, facet, fillw(star, 0.36));
    paint = mix(paint, c2, fillw(r - 0.12 * p_star, 0.12));
    return vec4(inked(paint, d * 1.8), fillw(d, 0.3));
  }`,
});

// Fold the polar angle once per socket so all return threads share a single draw.
export const recallThreads = defineShape({
  name: 'recall-threads',
  about: 'Curved filaments linking the loose facets to the edge of the medal.',
  params: { count: 10, turn: 0, seat: 0.4, travel: 0.5, thickness: 0.04 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float t = clamp((r - p_seat) / max(p_travel, 0.001), 0.0, 1.0);
    float stepAngle = 6.2831853 / p_count;
    float a = atan(uv.y, uv.x + 0.00001) - 1.5707963 - p_turn * (0.62 + 0.38 * t);
    float side = abs(mod(a + 0.5 * stepAngle, stepAngle) - 0.5 * stepAngle) * r;
    float d = max(side - p_thickness * sin(3.1415926 * t) * 0.5,
                  abs(r - p_seat - 0.5 * p_travel) - 0.5 * p_travel);
    return vec4(mix(c0, c1, t), fillw(d, 0.065));
  }`,
});

export const recallPoint = defineShape({
  name: 'recall-point',
  about: 'Notched sunray with two cut faces and an inset tip, pointing along its local x axis.',
  params: { breadth: 0.46 },
  glsl: `vec4 shape(vec2 uv) {
    float y = abs(uv.y) / p_breadth;
    float edge = max(y + (uv.x - 0.9) / 1.38, -uv.x - 0.31 - 0.26 * y);
    float d = max(edge, y - 1.0) * p_breadth;
    vec3 paint = mix(c0, c1, step(0.0, uv.y));
    paint = mix(paint, c2, fillw(y + abs(uv.x - 0.14) / 0.53 - 0.44, 0.18));
    return vec4(inked(paint, d), fillw(d, 0.48));
  }`,
});
