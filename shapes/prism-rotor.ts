import { defineShape } from '../core/index.ts';

// Angle is measured in turns. The bevels follow each moving pane, while the
// coloured spill outside the rim blends continuously across pane boundaries.
export const prismRotor = defineShape({
  name: 'prism-rotor',
  about: 'A faceted wheel of light, its broken outer corona and its centre lens.',
  params: { band: 0, panes: 12, bore: 0.18, gap: 0.04, pulse: 0, spread: 0.14, bend: 0.1, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = fract(atan(uv.y, uv.x + 0.000001) / 6.2831853 + PLAY - p_phase);
    float edge = 0.72;
    float t = a + p_bend * (edge - r);
    float cell = t * p_panes;
    float f = fract(cell);
    float h = fract((floor(cell) + 0.5) / p_panes) * 3.0;
    if (p_band > 0.5) h = fract(a) * 3.0;
    vec3 tone = mix(c0, c1, min(h, 1.0));
    tone = mix(tone, c2, clamp(h - 1.0, 0.0, 1.0));
    tone = mix(tone, c0, max(h - 2.0, 0.0));
    if (p_band < 0.5) {
      float arc = 6.2831853 * r / p_panes;
      float gutter = max(p_gap * arc, min(1.12 * PIXEL, 0.32 * arc));
      float side = (abs(f - 0.5) - 0.5) * arc + gutter * 0.5;
      float rim = max(r - edge, p_bore - r);
      float d = max(side, rim);
      float face = smoothstep(p_bore, edge, r);
      float facet = smoothstep(0.05, 0.9, f);
      float glint = 1.0 - smoothstep(0.0, 0.045, abs(r - edge + 0.044));
      float light = 0.58 + 0.28 * face + 0.15 * facet + 0.17 * glint;
      light += p_pulse * (0.32 + 0.46 * glint);
      return vec4(inked(tone * light, rim), fillw(d, 0.13));
    }
    if (p_band < 1.5) {
      float mid = edge + p_spread * 0.48;
      float sweep = fract(a * 3.0);
      float halfLine = p_spread * (0.08 + 0.10 * sweep + 0.12 * p_pulse);
      float line = abs(r - mid) - max(halfLine, 0.62 * PIXEL);
      float split = (abs(sweep - 0.5) - 0.46) * r;
      float d = max(line, split);
      float shine = fillw(d, 0.1);
      float spill = halo(abs(r - mid), p_spread * 0.92) * (1.0 - smoothstep(0.90, 0.995, r));
      float cover = EDGE > 0.2 ? max(shine, spill * (0.46 + 0.4 * p_pulse)) : shine;
      return vec4(tone * (1.0 + 0.45 * p_pulse), cover);
    }
    float lens = r / p_bore;
    float body = r - p_bore * (0.66 + 0.19 * p_pulse);
    float rim = abs(r - p_bore * 0.95) - 0.035 * p_bore;
    vec3 glass = mix(c0, c1, smoothstep(0.1, 0.76, lens));
    glass = mix(glass, c2, smoothstep(0.77, 0.89, lens));
    return vec4(glass, max(fillw(body, 0.12), stroke(rim + 0.035 * p_bore, 0.10 * p_bore)));
  }`,
});
