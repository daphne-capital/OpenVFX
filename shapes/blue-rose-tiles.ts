import { defineShape } from '../core/define.ts';

export const rosePavement = defineShape({
  name: 'blue-rose-tiles',
  about: 'Bevelled ceramic squares with curled rose inlays, a travelling glaze reflection and star points.',
  params: { tiles: 3, seam: 0.045, bloom: 0.75, curl: 0.66, band: 0.22, angle: 0.52, gleam: 0.32, turn: 0, calm: 0, phase: 0, layer: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 floorPoint = uv * 1.14;
    vec2 grid = (floorPoint + 1.0) * (0.5 * p_tiles);
    vec2 cell = clamp(floor(grid), vec2(0.0), vec2(p_tiles - 1.0));
    vec2 q = (grid - cell) * 2.0 - 1.0;
    vec2 corner = abs(q);
    float side = max(corner.x, corner.y);
    float edge = max(side, (corner.x + corner.y + 0.11) * 0.5) + p_seam - 1.0;
    float face = fillw(edge / p_tiles, 0.05 / p_tiles);
    float seed = hash21(cell + vec2(PLAY, 0.27));
    float axis = dot(floorPoint, vec2(cos(p_angle), sin(p_angle)));
    float wave = fract(0.43 * axis - p_phase + 0.5);
    float beam = 1.0 - smoothstep(0.0, p_band, abs(wave - 0.5));
    float light = beam * (1.0 - 0.65 * p_calm);
    if (p_layer < 0.5) {
      float bevel = smoothstep(-0.085, -0.03, edge);
      float lip = smoothstep(-0.45, 0.45, q.y - q.x);
      float border = 1.0 - smoothstep(0.012, 0.027, abs(edge + 0.12));
      vec3 glaze = mix(c0, c1, 0.08 + 0.14 * seed + 0.1 * lip + light * 0.16);
      glaze *= 0.31 + 0.23 * (1.0 - side) + 0.17 * lip;
      glaze = mix(glaze, c2, border * 0.58);
      glaze = mix(glaze, mix(c0 * 0.24, c1, lip), bevel);
      return vec4(inked(glaze, edge), face);
    }
    float turn = p_turn + 1.7 * seed;
    vec2 petal = q / p_bloom;
    float r = length(petal);
    float a = atan(petal.y, petal.x + 0.00001) + turn + p_curl * r;
    if (p_layer < 1.5) {
      // The inner whorls overlap the outer ones. A trailing lip rolls into each petal seam.
      float rim = 0.87 + 0.12 * cos(5.0 * a) + 0.028 * sin(10.0 * a);
      float outer = (r - rim) * p_bloom;
      float cover = fillw(outer / p_tiles, 0.06 / p_tiles);
      vec3 flower = c1;
      for (int i = 0; i < 4; i++) {
        float k = float(i);
        float phi = a * (5.0 - k) + 2.6 * k;
        float arc = (0.87 - 0.218 * k) + (0.12 - 0.022 * k) * cos(phi) + 0.028 * sin(2.0 * phi);
        float depth = arc - r;
        float fold = smoothstep(0.03, 0.205, depth);
        vec3 base = mix(c0, c1 * 0.26, 0.06 + 0.88 * fold);
        float tip = (1.0 - smoothstep(0.0, 0.048, depth)) * (0.46 + 0.32 * sin(phi + 0.8));
        base = mix(base, c2, tip);
        base *= 0.74 + 0.22 * cos(phi - 0.85) + 0.24 * light;
        flower = mix(flower, base, smoothstep(-0.015, 0.012, depth));
      }
      vec2 leaf = corner - vec2(0.575);
      float leafD = abs(leaf.x + leaf.y) + 1.65 * abs(leaf.x - leaf.y) - 0.35;
      float leaves = fillw(leafD / p_tiles, 0.055 / p_tiles);
      vec3 enamel = mix(c1, c2, 0.37 + 0.46 * step(leaf.x, leaf.y));
      return vec4(mix(enamel, flower, cover), max(cover, leaves) * face);
    }
    if (p_layer < 2.5) {
      float bright = abs(wave - 0.5 + 0.19 * p_band);
      float line = 1.0 - smoothstep(0.01, 0.11, bright / p_band);
      float ridge = r - 0.87 - 0.12 * cos(5.0 * a) - 0.028 * sin(10.0 * a);
      float lip = 1.0 - smoothstep(0.01, 0.075, abs(ridge));
      float gloss = (0.17 + 0.12 * max(0.0, 1.0 - r) + 0.38 * lip) * light + 0.24 * line;
      if (EDGE < 0.2) gloss = max(step(bright, p_band * 0.065) * step(-0.04, ridge), step(0.36, lip * light));
      return vec4(mix(c0, c1, 0.26 + 0.47 * line), face * gloss);
    }
    vec2 pick = vec2(cos(turn * 3.0), sin(turn * 3.0)) * p_bloom * 0.68;
    vec2 d = abs(q - pick);
    vec2 site = (cell * 2.0 + 1.0 + pick) / p_tiles - 1.0;
    float crossing = 0.43 * dot(site, vec2(cos(p_angle), sin(p_angle)));
    float beat = 0.5 + 0.5 * cos(6.2831853 * (p_phase - crossing - 0.24 * (seed - 0.5)));
    float reach = p_gleam * (0.12 + 0.88 * beat * beat * beat) * (1.0 - 0.4 * p_calm);
    float star = max(d.x, d.y) + 2.45 * min(d.x, d.y) - reach;
    float sparkle = fillw(star / p_tiles, 0.07 / p_tiles);
    float aura = halo(length(d), reach * 0.88) * EDGE * 0.64;
    float heart = 1.0 - smoothstep(0.1, 0.36, length(d) / reach);
    return vec4(mix(c1, c0, 0.36 + 0.64 * heart), face * max(sparkle, aura));
  }`,
});
