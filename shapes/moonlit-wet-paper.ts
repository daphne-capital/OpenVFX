import { defineShape } from '../core/define.ts';

export const dampSurface = defineShape({
  name: 'moonlit-wet-paper',
  about: 'A folded sheet with a pool caught in its fibres and a moon fragmented by shallow ripples.',
  params: { layer: 0, grain: 1, rounding: 0.025, water: 1, drift: 0, moon: 0.22, ripples: 9, shimmer: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float stone = smoothstep(0.08, 0.5, p_rounding);
  vec2 t = uv + vec2(p_grain);
  float fibre = vnoise(t * vec2(16.0, 83.0));
  float pulp = vnoise(t * vec2(7.0, 12.0));
  float fray = (fibre * 0.027 + pulp * 0.04 - 0.033) * (1.0 - stone);
  vec2 q = abs(uv) - vec2(0.77, 0.56) + vec2(p_rounding);
  float edge = length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - p_rounding + fray;
  float fold = uv.x - uv.y - 1.04 - stone;
  float sheet = max(edge, fold * 0.707);
  if (p_layer < 0.5) {
    float ridge = abs(uv.x + uv.y * 0.12 + 0.23);
    float crease = (1.0 - smoothstep(0.0, 0.05, ridge)) * (1.0 - stone);
    float bevel = smoothstep(-0.17, 0.0, edge);
    float value = 0.32 + 0.27 * fibre + 0.27 * pulp - 0.25 * crease;
    value += stone * (0.34 * uv.y - 0.48 * bevel + 0.14 * sin(13.0 * uv.y + 7.0 * pulp));
    vec3 paper = mix(c1, c0, clamp(value, 0.0, 1.0));
    paper = mix(paper, c2, (0.27 + 0.3 * uv.y) * (1.0 - stone) + bevel * stone * 0.35);
    float flap = max(0.48 - uv.x, uv.y + 0.27) + stone;
    paper = mix(paper, c1, 0.7 * (1.0 - smoothstep(0.0, 0.055, flap)));
    paper = mix(paper, mix(c0, c2, 0.78), fillw(flap, 0.06));
    return vec4(inked(paper, sheet * 1.8), fillw(sheet, 0.08));
  }

  float warp = (vnoise(t * 5.0) - 0.5) * 0.19 + (pulp - 0.5) * 0.085;
  float lake = length(uv * vec2(0.7, 1.0)) - 0.465 * p_water + warp * (1.0 - stone * 0.8);
  lake = max(max(lake, sheet + 0.048), min(uv.x - 0.46, -uv.y - 0.25) - stone);
  float y = uv.y + 0.12 * uv.x + 0.014 * sin(uv.x * 9.0);
  float crest = sin(y * p_ripples * 6.28 + 1.4 * pulp + 6.0 * p_shimmer * U);
  float ray = uv.x - p_drift - uv.y * 0.32;
  float path = 1.0 - smoothstep(0.0, 0.39, abs(ray));
  if (p_layer < 1.5) {
    float gloss = 0.17 + 0.3 * pulp + path * (0.24 + 0.15 * crest);
    vec3 wet = mix(c0, c1, gloss);
    float reflectedSky = 0.24 + 0.14 * crest + 0.19 * path;
    wet = mix(wet, c2, reflectedSky);
    float rim = smoothstep(-0.046, -0.015, lake);
    wet = mix(wet, mix(c1, c2, 0.66), rim * (0.68 + 0.3 * crest));
    vec2 bead = uv - vec2(-0.53, 0.31);
    float drop = min(length(bead) - 0.067, length(bead + vec2(0.099, 0.08)) - 0.031);
    drop = min(drop, length(uv - vec2(0.52, 0.39)) - 0.042);
    drop += 0.09 * stone;
    vec3 beadLight = mix(c0, c1, smoothstep(-0.035, -0.007, drop));
    beadLight = mix(beadLight, c2, fillw(length(bead - vec2(-0.021, 0.023)) - 0.024, 0.018));
    wet = mix(wet, beadLight, fillw(drop, 0.025));
    return vec4(wet, max(fillw(lake, 0.045), fillw(drop, 0.025)));
  }

  vec2 lens = vec2(ray, y - 0.09);
  float broken = 1.0 - smoothstep(-0.15, 0.05, lens.y);
  lens.x += (0.012 + 0.042 * broken) * crest * (1.0 - 0.86 * stone);
  float disk = length(lens) - p_moon;
  float light = 1.0 - smoothstep(-0.08, 0.18, disk);
  float streak = abs(ray) - p_moon * (0.94 + 0.82 * pulp) * (1.0 - 0.65 * abs(y));
  float slash = max(max(streak, lens.y), (0.73 - crest) * 0.045 + stone * 0.01);
  float shine = min(disk, slash);
  vec3 silver = mix(c0, c1, 0.48 + 0.46 * light);
  silver = mix(silver, c2, smoothstep(0.08, 0.72, light) * (0.93 + 0.07 * crest - 0.36 * broken));
  float polish = smoothstep(-0.04, 0.96, light);
  silver = mix(silver, mix(c0, c2, polish * 0.82), stone);
  float a = max(fillw(shine, 0.045), EDGE * 0.85 * light);
  a = mix(a, polish, stone * min(1.0, EDGE * 1.6));
  return vec4(silver, min(a, fillw(lake + 0.012, 0.03)));
}`,
});
