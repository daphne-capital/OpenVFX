import { defineShape } from '../core/define.ts';

/** Each coat shares the same split line, even when the bark is hidden. */
export const amberSapSeal = defineShape({
  name: 'amber-sap-seal',
  about: 'A sliver of bark, a tapering split and a curved resin meniscus with trapped air.',
  params: { coat: 0, gap: 0.1, bend: 1, front: 0.75, bead: 0.16, grain: 10, bubbles: 6, polish: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float skew = (PLAY - 0.5) * 0.23;
  float turn = abs(y + 0.32) - 1.72 * abs(y - 0.04) + 1.1 * abs(y - 0.33);
  float line = (turn - 0.39) * 0.46 * p_bend + y * skew;
  float x = uv.x - line - 0.022 * sin(14.0 * y + 3.0 * PLAY);
  float taper = max(0.0, 1.0 - pow(abs(y) / 0.76, 2.1));
  float nick = vnoise(vec2(y * 27.0, PLAY * 4.0));
  float gap = p_gap * taper * (0.77 + 0.42 * nick);

  if (p_coat < 0.5) {
    // Grain curls around a knot then rejoins the long fibres at each end.
    vec2 k = (uv - vec2(-0.39, 0.26)) * vec2(1.0, 0.54);
    float knot = length(k);
    float fibre = uv.x + 0.042 * sin(y * 5.0 + uv.x * 4.0 + PLAY * 6.0)
      - k.x * 0.9 * exp(-knot * 6.0);
    float phase = p_grain * fibre;
    float ridges = abs(fract(phase) - 0.5);
    float fleck = vnoise(vec2(phase * 1.7, y * 1.9 + PLAY * 7.0));
    float outer = length(vec2(uv.x * 1.43, y)) - 0.87;
    float edge = outer + (fleck - 0.5) * (0.06 + 0.17 * abs(y)) + (ridges - 0.25) * 0.1 * abs(y);
    float grain = smoothstep(0.27, 0.45, ridges) * smoothstep(0.2, 0.56, fleck);
    float curl = 1.0 - smoothstep(0.012, 0.025, abs(knot - 0.073));
    vec3 wood = mix(c0, c1, 0.23 * fleck) * (0.54 + 0.45 * fleck);
    wood = mix(wood, c2, max(grain, 0.89 * smoothstep(0.55, 0.79, fleck)));
    wood *= 1.0 - 0.56 * max(curl, 1.0 - smoothstep(0.022, 0.045, knot));
    wood *= 1.0 - 0.48 * smoothstep(0.47, 0.86, abs(uv.x) + 0.24 * abs(y));
    return vec4(inked(wood, edge), fillw(edge, 0.22));
  }

  if (p_coat < 1.5) {
    float cut = max(abs(x) - gap - 0.024 * taper, abs(y) - 0.755);
    float lip = smoothstep(-0.039, -0.012, cut);
    vec3 wall = mix(c0 * 0.12, mix(c1, c2, step(0.0, x)), lip * 0.88);
    return vec4(inked(wall, cut * 2.8), fillw(cut, 0.13));
  }

  // The liquid follows a smoother path than the cut. Its round nose swells
  // at the two bends and flattens into a continuous raised seam behind it.
  float h = p_front;
  float nose = p_bead * (0.92 + 0.08 * cos(19.0 * h));
  float width = (p_gap + 0.044) * taper + 0.018 + 0.033 * pow(abs(sin(12.0 * y + PLAY * 3.0)), 2.0);
  float lead = abs(h + 0.32) - 1.72 * abs(h - 0.04) + 1.1 * abs(h - 0.33);
  float cx = (lead - 0.39) * 0.46 * p_bend + h * skew + 0.022 * sin(14.0 * h + 3.0 * PLAY);
  float pool = length(vec2(uv.x - cx, (y - h) * 0.96)) - nose;
  float seam = max(abs(x) - width, max(h - y, y - 0.74));
  float join = max(0.0, 0.065 - abs(pool - seam));
  float d = min(pool, seam) - join * join / 0.26;
  float rim = clamp(-d / max(width, nose * 0.76), 0.0, 1.0);
  if (p_coat < 2.5) {
    vec3 sap = mix(c1 * 0.44, c0, smoothstep(0.0, 0.4, rim));
    sap = mix(sap, c2, 0.3 * smoothstep(0.34, 0.97, rim));
    sap *= 0.82 + 0.18 * cos(6.0 * y + PLAY * 3.0);
    return vec4(inked(sap, d * 3.4), fillw(d, 0.12));
  }
  float band = (y + 0.71) * p_bubbles / 1.42;
  float seed = hash21(vec2(floor(band), PLAY));
  vec2 air = vec2(x - (seed - 0.41) * width, (fract(band) - 0.5) * 1.42 / p_bubbles);
  float bubble = length(air) - (0.018 + 0.022 * seed);
  float gleam = abs(rim - 0.37) - 0.14 * p_polish;
  float streak = max(gleam * width, max(x, 0.072 * sin(21.0 * y + PLAY * 4.0) - 0.015));
  float shine = max(min(streak, bubble), d + 0.03);
  vec3 pocket = mix(c0 * 0.58, c1, smoothstep(-0.003, 0.014, air.y - air.x));
  return vec4(mix(pocket, c1, step(streak, bubble)), fillw(shine, 0.035));
}`,
});
