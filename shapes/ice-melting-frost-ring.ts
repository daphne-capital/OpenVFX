import { defineShape } from '../core/define.ts';

export const ironPanel = defineShape({
  name: 'iron-panel',
  about: 'Brushed iron with a chamfered lip and four slotted fasteners.',
  params: { neutral: 0.6 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = abs(uv);
  float d = max(max(q.x, q.y) - 0.92, (q.x + q.y - 1.60) * 0.707);
  float grain = vnoise(uv * vec2(4.0, 83.0) + PLAY);
  float shine = smoothstep(0.55, 1.0, cos((uv.x - uv.y) * 4.0));
  vec3 metal = mix(c0, c1, 0.04 + 0.08 * grain + 0.86 * shine);
  metal = mix(metal, vec3((metal.r + metal.g + metal.b) / 3.0), p_neutral);
  vec3 col = metal * (0.46 + grain * 0.2 + shine * 0.15);
  if (d > -0.075) col = mix(metal * 0.24, mix(metal, c2, 0.42), step(uv.x, uv.y));
  col *= 1.0 - 0.6 * stroke(d + 0.093, 0.018);
  vec2 bolt = q - 0.681;
  float r = length(bolt);
  col = mix(col, metal * 0.19, fillw(r - 0.1, 0.1));
  vec3 rivet = mix(metal, c2, clamp(0.25 + 4.8 * (uv.y - sign(uv.y) * 0.681), 0.0, 1.0));
  rivet *= 1.0 - 0.8 * fillw(abs(bolt.x + bolt.y) - 0.017, 0.04);
  col = mix(col, rivet, fillw(r - 0.075, 0.08));
  return vec4(inked(col, d), fill(d));
}`,
});

export const thawingRime = defineShape({
  name: 'thawing-rime',
  about: 'Faceted frost crystals with uneven melting fronts on the inside and outside.',
  params: { points: 18, width: 0.13, phase: 0, melt: 0, petal: 0, bloom: 1, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = atan(uv.y, uv.x + 0.00001) + p_phase;
  float n = p_points / 6.2831853;
  float cell = floor(a * n + 0.5);
  float h = hash21(vec2(mod(cell, p_points), PLAY));
  float angle = (a * n - cell) / n;
  vec2 q = vec2(cos(angle), sin(angle)) * r;
  float tear = vnoise(uv * 9.0 + PLAY * 8.0);
  float loss = p_melt * (1.55 + 0.94 * tear - 0.56 * h);
  float w = p_width * (0.74 + 0.26 * p_bloom);
  float petal = p_petal * (1.0 - smoothstep(0.15, 0.44, U));
  float ridge = abs(r - 0.54) - w * (0.85 - loss + tear * 0.34 - petal * 1.35);
  float blade = abs(q.x - 0.54) + 1.55 * abs(q.y) - min(0.305, w * (1.3 + h * 0.75)) + w * 2.3 * loss;
  float d = min(ridge, blade);
  vec2 leaf = vec2(q.x - 0.4, q.y * (1.7 + n * 0.55));
  float flower = length(leaf) - petal * 0.39;
  d = mix(d, min(d, flower), smoothstep(0.05, 0.28, petal));
  float heart = r - 0.13 * (2.0 * petal - 1.0);
  d = min(d, heart);
  float lightSide = step(q.y, 0.0);
  vec3 ice = mix(c0, c1, 0.19 + 0.75 * lightSide);
  ice = mix(ice, c2, 0.17 + h * 0.28 + 0.25 * step(ridge, blade) * lightSide);
  ice = mix(ice, c2, smoothstep(0.0, 0.2, -flower) * petal);
  float vein = fillw(abs(q.y) - 0.013, 0.035) * (1.0 - smoothstep(0.12, 0.59, r));
  ice = mix(ice, c1, petal * max(vein, fillw(heart, 0.13)));
  ice = mix(ice, c2, stroke(d + 0.022, 0.022));
  return vec4(inked(ice * p_shine, d * 2.6), fillw(d, 0.16));
}`,
});

export const meltBeads = defineShape({
  name: 'melt-beads',
  about: 'A liquid meniscus pulls into silver tipped beads as the frost recedes.',
  params: { drops: 16, bead: 0.08, phase: 0, melt: 0, dry: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float a = atan(uv.y, uv.x + 0.00001) + p_phase;
  float n = p_drops / 6.2831853;
  float cell = floor(a * n + 0.5);
  float h = hash21(vec2(mod(cell, p_drops), PLAY + 2.0));
  float angle = (a * n - cell) / n;
  float r = length(uv);
  vec2 q = r * vec2(cos(angle), sin(angle)) - vec2(0.54 + (h - 0.5) * 0.32 * p_melt, 0.0);
  float b = p_bead * (0.72 + 0.5 * h);
  float drop = length(q) - b * (smoothstep(0.0, 0.47, p_melt) - p_dry * 1.6);
  float pool = abs(r - 0.54) - p_bead * (1.12 - 2.8 * abs(p_melt - 0.42) - p_dry + 0.35 * sin(a * 7.0));
  float d = min(drop, pool);
  vec3 col = mix(c1, c0, 0.35 + 0.35 * cos(a + p_phase));
  col = mix(col, c2, max(stroke(d + 0.017, 0.013), fillw(length(q + vec2(0.3, -0.3) * b) - b * 0.27, 0.04)));
  return vec4(inked(col, d * 3.8), fillw(d, 0.09));
}`,
});
