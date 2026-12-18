import { defineShape } from '../core/define.ts';

// The reflected strip and the metal use the same leg coordinates, including during the snap.
export const compassLeg = defineShape({
  name: 'brass-compass-leg',
  about: 'Faceted divider legs with tapered points, ferrules and a travelling reflection.',
  params: { angle: 0.5, gauge: 0.075, sweep: -1, band: 0.14, shine: 0, patina: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
    float side = sign(uv.x);
    vec2 v = vec2(abs(uv.x), 0.48 - uv.y);
    vec2 axis = vec2(sin(p_angle), cos(p_angle));
    float t = dot(v, axis);
    float x = dot(v, vec2(axis.y, -axis.x));
    float w = p_gauge * (1.12 - 0.36 * clamp(t, 0.0, 1.0));
    float shaft = max(abs(x) - w, abs(t - 0.485) - 0.485);
    float cuff = max(abs(x) - p_gauge * 1.02, abs(t - 0.995) - 0.091) - 0.009;
    float tipW = (side < 0.0 ? 0.13 : 0.23) * max(1.37 - t, 0.0);
    float tip = max(abs(x) - tipW, abs(t - 1.21) - 0.16);
    float d = min(shaft, min(cuff, tip));
    float f = x * side / max(w, 0.01);
    float across = t + 0.38 * x * side + 0.07 * side;
    if (p_shine > 0.5) {
      float b = abs(across - p_sweep);
      float cut = min(b - p_band * 0.53, abs(across - p_sweep + p_band) - 0.13 * p_band);
      float edge = max(d + 0.005, cut);
      vec3 glint = mix(c1, c0, 1.0 - smoothstep(0.005, p_band * 0.55, b));
      return vec4(glint, fillw(edge, 0.055));
    }
    vec3 bronze = mix(c0 * 0.41, c1, p_patina);
    vec3 col = mix(c0, bronze, smoothstep(-0.1, 0.77, f));
    col = mix(col, c2, 0.92 * (1.0 - smoothstep(0.11, 0.33, abs(f + 0.59))));
    float recess = max(abs(f - 0.02) * w - w * 0.26, abs(t - 0.58) - 0.265);
    col = mix(col, bronze, fillw(recess, 0.02));
    col = mix(col, c0, fillw(recess + 0.011, 0.012));
    if (tip < 0.0) col = mix(c1 * 0.62, c2, 1.0 - smoothstep(-0.012, 0.009, x * side));
    if (cuff < 0.0) {
      float rim = abs(abs(t - 0.995) - 0.057);
      col = mix(bronze, c0, 1.0 - smoothstep(0.15, 1.0, abs(f + 0.25)));
      col = mix(col, c2, fillw(rim - 0.009, 0.018));
      col = mix(col, c1 * 0.55, fillw(length(vec2(x, t - 0.995)) - 0.026, 0.035));
    }
    return vec4(inked(col, d * 2.9), fillw(d, 0.085));
  }`,
});

export const compassLock = defineShape({
  name: 'brass-compass-lock',
  about: 'Knurled finger grip, rotating slotted pivot and a screw between the legs.',
  params: { angle: 0.5, turn: 0, hub: 0.17, teeth: 7 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.0, 0.48);
    float r = length(q);
    float head = r - p_hub;
    float stem = max(abs(q.x) - 0.04, abs(q.y - 0.15) - 0.14);
    float grip = max(abs(q.x) - 0.067, abs(q.y - 0.321) - 0.094) - 0.014;
    float cap = max(abs(q.x) - 0.09, abs(q.y - 0.415) - 0.017);
    vec2 b = vec2(q.x, q.y + 0.56 * cos(p_angle));
    float reach = 0.56 * sin(p_angle);
    float bar = max(abs(b.x) - reach - 0.075, abs(b.y) - 0.021);
    float wheel = max(abs(b.x) - 0.043, abs(b.y) - 0.087) - 0.009;
    float stud = length(vec2(abs(b.x) - reach, b.y)) - 0.051;
    float d = min(min(min(head, stem), min(grip, cap)), min(min(wheel, bar), stud));
    vec3 shade = mix(c1 * 0.47, c0 * 0.3, 0.47);
    vec3 col = mix(shade, c0, 0.5 + 0.5 * cos(q.x * 32.0 + 0.83));
    if (grip < 0.0) col *= 0.79 + 0.21 * cos(q.x * 215.0);
    if (cap < 0.0) col = mix(c0, c2, 0.6);
    if (bar < 0.0) col = mix(c0, shade, 0.33 + 0.3 * sin(b.x * 175.0 + p_turn));
    if (wheel < 0.0) col = mix(shade, c0, 0.62 + 0.38 * cos(b.y * p_teeth * 34.0 + p_turn * 5.0));
    if (stud < 0.0) col = mix(c2, shade, smoothstep(-0.034, -0.016, stud));
    if (head < 0.0) {
      float a = (q.y - q.x) / p_hub;
      col = mix(shade, c0, smoothstep(-1.05, 0.13, a));
      col = mix(col, c2, fillw(abs(r - p_hub * 0.82) - 0.011, 0.02));
      col = mix(col, shade, fillw(r - p_hub * 0.67, 0.045));
      col = mix(col, mix(c0, c2, smoothstep(-0.2, 0.65, a)), fillw(r - p_hub * 0.52, 0.035));
      vec2 axis = vec2(cos(p_turn), sin(p_turn));
      float slot = max(abs(dot(q, axis)) - p_hub * 0.41, abs(dot(q, vec2(-axis.y, axis.x))) - 0.016);
      col = mix(col, shade * 0.53, fillw(slot, 0.024));
    }
    return vec4(inked(col, d * 3.3), fillw(d, 0.07));
  }`,
});

export const compassGlimmer = defineShape({
  name: 'compass-glimmer',
  about: 'A pinpoint reflection with four curved rays.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = (sqrt(q.x + 0.012) + sqrt(q.y + 0.012) - 1.075) * 0.42;
    d = min(d, length(q) - 0.215);
    return vec4(mix(c0, c1, smoothstep(0.08, 0.64, length(q))), fillw(d, 0.13));
  }`,
});
