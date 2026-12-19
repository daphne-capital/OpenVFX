import { defineShape } from '../core/define.ts';

export const printPaper = defineShape({
  name: 'flower-print-paper',
  about: 'A torn square of laid paper with long fibres crossing a fine tooth.',
  params: { grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv + PLAY * 4.0;
    float tooth = vnoise(q * 112.0);
    float pulp = vnoise(q * vec2(9.0, 122.0));
    float floss = vnoise(q * vec2(100.0, 7.0));
    float rag = (vnoise(q * 16.0) - 0.5) * 0.032 + (tooth - 0.5) * 0.026;
    vec2 sides = abs(uv) - vec2(0.895, 0.87);
    float d = max(sides.x, sides.y) + rag;
    float lines = 0.5 + 0.5 * cos(uv.y * 157.0 + 0.8 * floss);
    float shade = 0.13 * tooth + 0.15 * pulp + 0.056 * lines + 0.066 * floss;
    vec3 sheet = mix(c0, c1, p_grain * shade);
    sheet = mix(sheet, c2, 0.28 * smoothstep(-0.045, 0.0, d));
    return vec4(inked(sheet, d * 2.8), fillw(d, 0.12));
  }`,
});

export const petalPrint = defineShape({
  name: 'flower-print-petals',
  about: 'Notched petal impressions with pooled rims and a second, slower front along the paper fibres.',
  params: { petals: 5, breadth: 1, notch: 0.08, wet: 0, press: 0, bleed: 0.09, fringe: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 paper = uv + 5.0 * PLAY;
    float tooth = vnoise(paper * 83.0);
    float fibre = vnoise(paper * vec2(13.0, 138.0));
    float pool = vnoise(paper * 9.0);
    float r = length(uv);
    float sector = 6.2831853 / p_petals;
    float a = atan(uv.y, uv.x + 0.00001);
    float bend = 0.14 * (pool - 0.5) + 0.08 * sin(a * 3.0 + PLAY * 6.0);
    float angle = mod(a + bend + sector * 0.5, sector) - sector * 0.5;
    float x = r * cos(angle);
    float y = r * sin(angle);
    float w = sin(0.5 * sector) * 0.49 * p_breadth;
    float split = p_notch * smoothstep(0.42, 0.56, x) * exp(-25.0 * y * y / (w * w));
    float tip = 0.695 + 0.05 * (pool - 0.5) - split;
    vec2 axes = vec2(tip - 0.399, w * (0.33 + 1.18 * x));
    vec2 petal = vec2(x - 0.399, y) / axes;
    // A fixed wick distance in paper space, even at the ends of long, narrow petals.
    float d = (length(petal) - 1.0) * max(min(axes.x, axes.y), length(petal * axes) / max(0.001, length(petal)));
    float grain = 0.42 * tooth + 0.34 * fibre + 0.24 * pool;
    d += 0.032 * (grain - 0.5);
    float capillary = p_wet * p_bleed * (0.22 + 0.75 * fibre + 0.44 * tooth + 0.36 * pool);
    float edge = d - capillary * (0.2 + 0.8 * p_fringe);
    float contact = r - p_press * (0.91 + 0.14 * (pool - 0.5)) + 0.05 * (tooth - 0.5);
    edge = max(edge, contact);
    float vein = abs(abs(y) - (x - 0.22) * w * 0.95);
    float veins = (1.0 - smoothstep(0.002, 0.017, min(vein, abs(y)))) * (1.0 - smoothstep(0.34, 0.63, x));
    float pigment = smoothstep(0.16, 0.69, x + 0.28 * (grain - 0.5));
    vec3 petals = mix(c1, c0, pigment);
    petals = mix(petals, c2, 0.62 * veins + 0.16 * tooth);
    petals = mix(petals, c1, 0.68 * smoothstep(-0.042, 0.0, edge));
    vec3 wash = mix(c0, c2, grain);
    float opacity = EDGE > 0.2 ? mix(1.0, 0.32 + 0.53 * grain, p_fringe) : 1.0;
    return vec4(inked(mix(petals, wash, p_fringe), edge * 2.3), fillw(edge, 0.14) * opacity);
  }`,
});

export const printHeart = defineShape({
  name: 'flower-print-heart',
  about: 'A stippled seed head surrounded by short filaments with rounded anthers.',
  params: { rays: 10 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001);
    float sector = 6.2831853 / p_rays;
    float angle = mod(a + 0.5 * sector, sector) - sector * 0.5;
    float speck = vnoise(uv * 14.0 + PLAY * 5.0);
    float rad = 0.69 + 0.074 * sin(3.0 * a + 5.0 * PLAY);
    vec2 q = r * vec2(cos(angle), sin(angle));
    float head = length(q - vec2(rad, 0.0)) - 0.095;
    float stem = max(abs(q.y) - 0.025, q.x - rad);
    float disk = r - 0.445 + (speck - 0.5) * 0.085;
    float d = min(disk, min(stem, head));
    vec3 seeds = mix(c0, c1, smoothstep(0.55, 0.78, speck));
    vec3 mark = mix(seeds, c2, smoothstep(-0.085, -0.01, disk));
    mark = mix(mark, c0, 1.0 - smoothstep(-0.035, 0.0, head));
    return vec4(inked(mark, d * 1.8), fillw(d, 0.18));
  }`,
});
