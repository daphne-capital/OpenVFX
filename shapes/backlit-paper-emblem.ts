import { defineShape } from '../core/define.ts';

export const paperBloom = defineShape({
  name: 'paper-bloom',
  about: 'A pool of diffuse light behind the cut paper.',
  params: { power: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float d = mix(r, max(abs(uv.x), abs(uv.y)), 0.38);
    float edge = 0.67 * p_power;
    float a = EDGE > 0.2 ? 1.0 - smoothstep(0.3, 0.78 * p_power, d) : fill(d - edge);
    return vec4(mix(c0, c1, smoothstep(0.4, edge, d)), a);
  }`,
});

export const foldedVellum = defineShape({
  name: 'folded-vellum',
  about: 'Translucent deckle edged paper with a turned corner and a narrow printed border.',
  params: { power: 1, fold: 0.35, grain: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv / 0.9;
    vec2 t = q + PLAY * 4.0;
    float fibres = vnoise(t * vec2(32.0, 76.0)) - 0.5;
    float pulp = vnoise(t * 11.0) - 0.5;
    float edge = max(abs(q.x), abs(q.y)) - 1.0 + (fibres + pulp) * p_grain * 0.12;
    float cut = (q.x + q.y - 2.0 + p_fold) * 0.7071;
    float d = max(edge, cut);
    float turn = max(1.0 - p_fold - q.y, 1.0 - p_fold - q.x);
    float light = p_power * (1.0 - smoothstep(0.0, 1.36, length(q)));
    float tone = 0.22 + light * 0.78 + p_grain * (fibres + pulp);
    vec3 col = mix(c1, c0, clamp(tone, 0.0, 1.0));
    col = mix(col, c2, light * 0.39);
    col = mix(col, c1, 0.76 * stroke(edge + 0.092, 0.021));
    col *= 1.0 - 0.35 * halo(max(turn, 0.0), 0.06);
    col = mix(col, mix(c0, c2, 0.48 + 0.36 * q.x - 0.36 * q.y), fillw(turn, 0.16));
    return vec4(inked(col, d), fillw(d, 0.23));
  }`,
});

export const petalSeal = defineShape({
  name: 'petal-seal',
  about: 'An openwork flower seal with pointed petals, punched diamonds and a double rim.',
  params: { petals: 6, power: 1, breadth: 0.8 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float sector = 6.2831853 / p_petals;
    float a = abs(mod(atan(uv.x, uv.y + 0.00001) + sector * 0.5, sector) - sector * 0.5);
    vec2 q = r * vec2(sin(a), cos(a));
    float blade = length(vec2(q.x * p_petals / 6.0 + 0.19, (q.y - 0.436) * 0.89)) - 0.33;
    float vein = abs(q.x * p_petals / 6.0) + abs(q.y - 0.422) * 0.35 - 0.055 * p_breadth;
    float jewel = r * (sector * 0.5 - a) + abs(r - 0.58) * 0.62 - 0.092;
    float rim = min(abs(r - 0.81) - 0.048, abs(r - 0.91) - 0.013);
    float paper = min(min(rim, blade), min(jewel, r - 0.12));
    float hole = min(vein, r - 0.071);
    float glow = halo(max(hole, 0.0), 0.11) * p_power;
    vec3 pigment = mix(c0, c1, smoothstep(0.23, 0.78, r) * p_power);
    vec3 col = mix(pigment * 0.38, c2, fillw(hole, 0.08) * p_power);
    col = mix(col, c2, EDGE * glow * 0.26);
    return vec4(col, fillw(paper, 0.045));
  }`,
});
