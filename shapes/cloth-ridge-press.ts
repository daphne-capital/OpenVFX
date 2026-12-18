import { defineShape } from '../core/define.ts';

/** The rigid profile and all three cuts of the fabric use the same contact curve. */
export const clothRidge = defineShape({
  name: 'cloth-ridge-press',
  about: 'A flexible stitched edge meeting a rounded ridge, with pleats fanning from the point of contact.',
  params: {
    layer: 0, depth: 0.41, breadth: 0.32, gap: 0.2, load: 0, pleats: 5, phase: 0,
    hem: 0.12, stitches: 17, height: 0.5, tension: 0, lean: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float r = x / p_breadth;
  float crown = exp(-r*r);
  float ridge = p_depth * (crown - 1.0);
  float drop = ridge - y;
  if (p_layer < 0.5) {
    float side = abs(x) - 0.92 + 0.25 * drop;
    float base = -p_depth - 0.23 - y + 0.055 * abs(x);
    float d = max(max(-drop, base), side);
    float face = smoothstep(-0.7, 0.8, -r) * crown;
    vec3 rock = mix(c0, c1, 0.2 + 0.45 * face);
    rock *= 0.55 + 0.28 * smoothstep(0.0, 0.32, drop) + 0.13 * face;
    // A straight bevel below the curved lip keeps the support visually rigid.
    float bevel = fillw(-base - 0.062, 0.09);
    rock = mix(rock, c0 * 0.34, bevel);
    rock = mix(rock, c1, 0.31 * fillw(abs(base + 0.063) - 0.009, 0.035));
    rock = mix(rock, c2, 0.48 * fillw(drop - 0.05, 0.09));
    float shade = exp(-max(drop, 0.0) * 9.0) * p_load * (1.0 - smoothstep(0.68, 0.85, abs(x)));
    rock *= 1.0 - 0.73 * shade;
    return vec4(inked(rock, d * 1.7), fillw(d, 0.11));
  }

  // Only unsupported fabric can fall below the apex. A rounded maximum
  // eases the transition from free drape to the supported section.
  float wobble = sin(x * 10.0 + p_phase) * 0.032 + x * p_lean;
  float settle = 1.0 - smoothstep(0.0, 0.1, p_gap);
  float freeEdge = p_gap - p_load * p_depth * 1.04 + wobble * (1.0 - settle * crown) * (1.0 - 0.55 * p_load);
  float delta = freeEdge - ridge;
  float edgeY = ridge + 0.5 * (delta + sqrt(delta * delta + 0.0016)) - 0.018 - 0.017 * p_load;
  float h = y - edgeY;
  float top = p_height + p_gap * 0.74 - 0.085 * p_load + 0.04 * sin(5.0*x + p_phase) + 0.075 * crown * p_load;
  float v = clamp(h / max(0.1, top - edgeY), 0.0, 1.0);
  float warp = x / (1.0 + (0.55 * v - 0.18) * p_tension) - v * p_lean;
  float angle = warp * p_pleats * 3.14159 + p_phase + 0.75 * sin(5.0 * x + v * 2.0);
  float fold = sin(angle) + 0.27 * sin(2.0 * angle + 0.6);
  float side = abs(x - v * p_lean) - 0.825 + 0.075 * v + 0.018 * sin(v * 5.0 + p_phase);
  float d = max(side, max(-h, y - top + 0.03 * fold));
  float shine = smoothstep(-0.95, 0.85, fold);
  if (p_layer < 1.5) {
    float gather = p_tension * exp(-h * 2.9) * (1.0 - smoothstep(0.0, 0.8, abs(x)));
    float tuck = sin(22.0 * abs(x) - 6.0 * h + 0.5 * p_phase);
    vec3 cloth = mix(c1, c0, clamp(0.18 + 0.78 * shine + 0.26 * gather * tuck, 0.0, 1.0));
    cloth *= 0.63 + 0.32 * shine + 0.18 * gather * tuck;
    cloth = mix(cloth, c2, (0.13 + 0.32 * gather) * smoothstep(0.58, 0.95, fold));
    cloth *= 0.8 + 0.2 * smoothstep(p_hem, p_hem + 0.045, h);
    return vec4(inked(cloth, d * 1.8), fillw(d, 0.32));
  }
  float seam = h / p_hem;
  d = max(d, h - p_hem);
  if (p_layer < 2.5) {
    vec3 trim = mix(c1, c0, 0.6 + 0.37 * shine);
    trim *= 0.71 + 0.29 * smoothstep(0.0, 0.35, seam);
    trim = mix(trim, c2, 0.48 * fillw(abs(h - p_hem * 0.84) - 0.009, 0.03));
    return vec4(inked(trim, d * 3.5), fillw(d, 0.10));
  }
  float thread = (x + p_load * 0.12 * p_breadth * r * crown) * p_stitches / 1.65;
  float dash = (abs(fract(thread + 0.5) - 0.5) - 0.29) * 1.65 / p_stitches;
  float stitch = max(dash, abs(h - p_hem * 0.46) - max(p_hem * 0.105, PIXEL * 0.5));
  return vec4(c0, fillw(max(stitch, d + 0.012), 0.035));
}`,
});
