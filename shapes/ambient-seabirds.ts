// Shapes for seabirds and penguins.
import { defineShape } from '../core/define.ts';

/**
 * A penguin lying on its belly and facing +x, side on: a dark back, a pale belly along the underside, a pale cheek,
 * flippers swept back, an eye, a beak and two feet behind. c0 is the back, c1 the belly and cheek, c2 the beak and
 * feet. `flap` sweeps the flippers (0 pressed to the body, 1 held out wide). Colours are the layer's own, so a game's
 * colours reach every part of it.
 */
export const bellyPenguin = defineShape({
  name: 'belly-penguin',
  about: 'A penguin sliding on its belly, side on and facing +x: dark back, pale belly, flippers swept back, beak and feet.',
  params: { flap: 0.35 },
  glsl: `float ell(vec2 q, vec2 ax) { return (length(q / ax) - 1.0) * min(ax.x, ax.y); }
float sunion(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
vec4 shape(vec2 uv) {
  vec2 p = uv * 1.05;
  float body = ell(p - vec2(-0.08, 0.0), vec2(0.6, 0.3));
  float head = length(p - vec2(0.5, 0.13)) - 0.21;
  float trunk = sunion(body, head, 0.14);
  // The flipper: a long blade from the shoulder, swept back and a little out from the body by flap.
  float sw = 0.35 + 0.55 * p_flap;
  vec2 fq = rot2(sw) * (p - vec2(0.22, -0.02));
  float flipper = ell(fq - vec2(-0.2, 0.0), vec2(0.3, 0.075));
  float beak = ell(p - vec2(0.74, 0.1), vec2(0.15, 0.055));
  float feet = min(ell(p - vec2(-0.74, -0.04), vec2(0.15, 0.06)), ell(p - vec2(-0.66, -0.25), vec2(0.15, 0.06)));
  float d = min(min(sunion(trunk, flipper, 0.05), beak), feet);

  float onBelly = fillw(max(body + 0.02, p.y + 0.09 + 0.1 * p.x), 0.3);
  float cheek = fillw(length(p - vec2(0.54, 0.05)) - 0.09, 0.15);
  float eye = fillw(length(p - vec2(0.56, 0.17)) - 0.035, 0.1);
  float tip = max(fillw(beak, 0.2), fillw(feet, 0.2));
  vec3 col = c0;
  col = mix(col, c1, max(onBelly, cheek));
  col = mix(col, c1, eye);
  col = mix(col, c2, tip);
  return vec4(inked(col, d), fillw(d, 0.3));
}`,
});
