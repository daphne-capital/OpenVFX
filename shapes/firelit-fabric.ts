import { defineShape } from '../core/define.ts';

// All passes use the same hanging edges. The folds travel with the weave, but the
// projected light drifts in front of it and catches only the fire-facing slopes.
export const firelitFabric = defineShape({
  name: 'firelit-fabric',
  about: 'A loose pleated cloth and two exposures of flickering light on its folds.',
  params: { pass: 0, span: 0.68, folds: 4, sway: 0.12, sag: 0.15, grain: 4, coverage: 0.5, flutter: 1, phase: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = U * 6.2831853;
  float h = clamp(0.5 - uv.y * 0.61, 0.0, 1.0);
  float gust = sin(t - 3.6*h + p_phase) + 0.28*sin(2.0*t - 6.0*h);
  float shift = p_sway * h * gust;
  float x = (uv.x - shift) / (p_span * (0.91 + 0.09*h));
  float ripple = p_motion * h * sin(2.0*t + 3.0*x - 4.0*h + p_phase);
  float thread = x + 0.046*ripple + 0.032*sin(4.0*x + 2.2*h + p_phase);
  float pleat = thread * 3.141593 * p_folds + 0.62*sin(3.0*thread + h*2.5);
  float fold = cos(pleat + 0.31*sin(pleat));
  float arch = p_sag * (1.0 - x*x);
  float upper = 0.84 - arch - 0.018*fold;
  float hem = (1.0 - smoothstep(0.72, 1.0, abs(x))) * (0.064 - 0.006*(p_folds - 3.0));
  float lower = -0.65 - arch + hem*fold + 0.046*ripple + 0.035*x;
  float border = min(upper - uv.y, uv.y - lower);
  float d = max((abs(x) - 1.0)*p_span, -border);
  float face = 0.5 + 0.5*cos(pleat - 0.78 + 0.36*sin(pleat));
  float light = smoothstep(0.03, 0.94, face);
  if (p_pass < 0.5) {
    float tone = EDGE > 0.2 ? light : floor(light*3.0 + 0.5)/3.0;
    vec3 dye = mix(c0, mix(c1, c2, 0.46), 0.18 + 0.57*tone) * (0.36 + 0.34*tone);
    float seam = min(abs(border - 0.064), abs((1.0 - abs(x))*p_span - 0.044));
    float stitch = stroke(seam, 0.022);
    dye = mix(dye, c2 * (0.47 + 0.46*face), stitch);
    return vec4(inked(dye, d), fillw(d, 0.18));
  }
  vec2 beam = vec2(uv.x + 0.052*fold, uv.y + 0.09*x + 0.03*ripple);
  vec2 drift = vec2(sin(t*3.0 + p_phase + uv.y*2.7), cos(2.0*t - x*3.1));
  vec2 q = beam * vec2(1.1, 0.86) * p_grain + p_phase + 0.37*p_flutter*drift;
  float spots = vnoise(q) * 0.72 + 0.28*vnoise(q*2.35 + 0.27*p_flutter*drift.yx);
  float flicker = 0.038*p_flutter*(sin(6.0*t + 3.0*uv.y) + sin(9.0*t + p_phase + x));
  float incident = spots + 0.12*(light - 0.5) - 0.11*uv.y - 0.07*x*x + flicker;
  float edge = 0.76 - 0.50*p_coverage;
  float mask = max(d + 0.018, (edge - incident)/p_grain);
  if (p_pass < 1.5) {
    float a = EDGE > 0.2 ? smoothstep(edge - 0.17, edge + 0.13, incident) : fillw(mask, 0.09);
    vec3 warmth = mix(c1, c0, smoothstep(edge - 0.04, edge + 0.21, incident));
    return vec4(warmth * (0.55 + 0.45*face), a*fillw(d + 0.018, 0.1));
  }
  float glint = incident + 0.08*fold - edge - 0.17;
  float a = EDGE > 0.2 ? smoothstep(-0.09, 0.13, glint) : fillw(-glint/p_grain, 0.05);
  return vec4(mix(c0, c1, smoothstep(0.0, 0.19, glint)), a*fillw(d + 0.028, 0.08));
}`,
});
