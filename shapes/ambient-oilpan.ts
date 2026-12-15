// Shapes for the oil-in-a-pan effect: the oil's sheen and ripples, and the pan's wavering rim.
import { defineShape } from '../core/define.ts';

/**
 * A pool of oil seen from above. c0 is the oil, c1 the deeper tone in the troughs of the sheen, c2 the oil toward the
 * edge and the crests of ripples. radius is a fraction of the quad's half-size. heat (0 to 1.6) brings up wavering bands of sheen; wobble bends
 * them; freq is how many bands run from the centre to the edge; front is the radius of the ripple front after a drop
 * lands, below 0 before it does.
 */
export const oilSheen = defineShape({
  name: 'oil-sheen',
  about: 'A round pool of oil with wavering heat bands and, once front is 0 or more, ripples spreading from the centre.',
  params: { radius: 0.8, heat: 0, wobble: 0.5, freq: 5, flow: 0.35, front: -1, crest: 0.07 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float d = r - p_radius;
  float rn = r / max(p_radius, 0.01);
  float n = vnoise(uv * 2.6 + vec2(T * 0.45, -T * 0.3)) - 0.5;
  float ang = atan(uv.y, uv.x);
  float ph = (rn * p_freq - T * p_flow) * 6.2831853 + p_wobble * (n * 13.0 + 1.6 * sin(ang * 3.0 + T * 1.7) + 1.1 * sin(ang * 5.0 - T * 2.3)) * (0.3 + rn) * clamp(p_heat, 0.0, 1.0);
  float band = 0.5 + 0.5 * sin(ph);
  float hard = clamp(1.0 - EDGE * 1.5, 0.0, 1.0);
  band = mix(band, step(0.6, band), hard);
  float on = step(0.0, p_front);
  float w1 = abs(rn - p_front * 1.05);
  float w2 = abs(rn - p_front * 0.66);
  float amp = clamp(1.15 - p_front * 0.95, 0.0, 1.0) * on;
  float wave = (1.0 - smoothstep(0.0, p_crest, w1)) * amp + 0.7 * (1.0 - smoothstep(0.0, p_crest * 0.9, w2)) * amp * step(0.1, p_front);
  wave = mix(wave, step(0.5, wave), hard);
  vec3 oil = mix(c0, c1, (1.0 - band) * min(p_heat, 1.0) * 0.8);
  oil = mix(oil, c2, smoothstep(0.35, 1.0, rn) * 0.4);
  oil = mix(oil, c2, clamp(wave, 0.0, 1.0) * 0.9);
  return vec4(inked(oil, d), fill(d));
}`,
});

/**
 * The pan's rim, a ring that bends and wavers on its far side as the oil heats. c0 is the rim, c1 its bright lip.
 * radius and width are fractions of the quad's half-size; haze is how far the far rim bends.
 */
export const panRim = defineShape({
  name: 'pan-rim',
  about: 'A circle line whose upper half bends and wavers like air over a hot pan; haze 0 leaves it a true circle.',
  params: { radius: 0.9, width: 0.09, haze: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  float far = 0.5 + 0.5 * uv.y / max(r, 0.001);
  float bend = p_haze * far * (0.55 * sin(a * 4.0 + T * 3.1) + 0.45 * sin(a * 7.0 - T * 4.3 + 1.7));
  float rr = p_radius + 0.045 * bend;
  float w = max(p_width, 0.75 * PIXEL);
  float d = abs(r - rr) - w * 0.5;
  float inkD = d * max(1.0, 0.12 / max(w, 1e-4));
  float k = clamp((r - rr) / max(w, 0.001) + 0.5, 0.0, 1.0);
  return vec4(inked(mix(c1, c0, k), inkD), fill(d));
}`,
});
