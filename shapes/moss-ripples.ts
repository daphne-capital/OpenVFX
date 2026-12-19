import { defineShape } from '../core/define.ts';

/** The wave runs through a carpet of cushions. The thinner outer growth breaks up first. */
export const mossBank = defineShape({
  name: 'moss-bank',
  about: 'A lumpy moss ring with a shaded root edge and raised pads of new growth.',
  params: { width: 0.07, grain: 18, rough: 1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * p_grain + vec2(p_phase, 5.1);
    float mass = vnoise(q * 0.43);
    float tips = vnoise(q * 1.57);
    float tuft = 0.65 * mass + 0.35 * tips;
    float ridge = length(uv) - 0.74 + 0.042 * p_rough * (mass - 0.5);
    float w = p_width * (1.0 + p_rough * (tuft - 0.5) * 1.65);
    float gaps = (1.0 - smoothstep(0.0, 0.077, p_width)) * (1.0 - tuft) * 0.065;
    float d = abs(ridge) - w + gaps;
    float layer = ridge / max(w, 0.001) + (tuft - 0.5) * 1.1;
    vec3 col = mix(c1, c0, smoothstep(-0.54, -0.13, layer));
    col = mix(col, c2, smoothstep(0.19, 0.61, layer));
    col *= 0.57 + 0.43 * smoothstep(0.26, 0.68, tips + (mass - 0.5) * 0.42);
    return vec4(inked(col, d * 3.8), fillw(d, 0.13));
  }`,
});

/** Fold the circumference into small planting sites, each with two unequal pointed leaves. */
export const mossSprigs = defineShape({
  name: 'moss-sprigs',
  about: 'Paired lance-shaped moss leaves opening at intervals around a circular crest.',
  params: { sites: 21, length: 0.12, spread: 0.55, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float sector = 6.2831853 / p_sites;
    float arc = atan(uv.y, uv.x + 0.000001) / sector + 0.5;
    float id = mod(floor(arc), p_sites);
    float vigor = hash21(vec2(id, p_phase));
    float h = p_length * (0.58 + 0.42 * vigor);
    vec2 a = vec2((fract(arc) - 0.5) * sector * 0.76, length(uv) - 0.755);
    float side = step(0.0, a.x);
    a.x = abs(a.x);
    h *= mix(0.73, 1.0, abs(side - step(0.5, vigor)));
    float angle = p_spread * (0.68 + side * 0.46);
    vec2 axis = vec2(sin(angle), cos(angle));
    float along = dot(a, axis);
    float across = dot(a, vec2(axis.y, -axis.x));
    float y = along / max(h, 0.0001);
    float blade = 0.255 * h * max(0.0, 4.0 * y * (1.0 - y));
    float d = max(abs(across) - blade, max(-along, along - h));
    vec3 face = mix(c0, c1, step(0.0, across));
    return vec4(inked(mix(face, c2, smoothstep(0.6, 0.94, y)), d * 6.0), fillw(d, 0.045));
  }`,
});
