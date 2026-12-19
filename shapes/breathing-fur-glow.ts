import { defineShape } from '../core/define.ts';

export const furGlow = defineShape({
  name: 'breathing-fur-glow',
  about: 'Combed tufts, diffuse light between their roots and fine backlit guard hairs.',
  params: { pass: 0, grain: 0, count: 12, curl: 0.16, pulse: 0.5, afterglow: 0.5, spread: 0.55, fringe: 0.14 },
  glsl: `vec4 shape(vec2 uv) {
  // Follow the nap out from the shoulders and down, bending the long fibres together.
  vec2 q = uv;
  q.y -= 0.08 * (p_pulse - 0.5);
  float x = q.x * (1.0 + 0.48 * q.y) + p_curl * (0.48 * sin(4.0 * q.y + p_grain) + 0.65 * q.y);
  float y = q.y + 0.45 * q.x * q.x;
  float parting = 0.072 * sin(5.0 * x + p_grain) * sin(4.7 * y);
  vec2 comb = vec2((x + parting) * p_count, y * 3.5) + p_grain;
  float tuft = vnoise(comb);
  vec2 fibre = vec2(comb.x * 3.3 + 1.4 * tuft, comb.y * 1.7);
  float strand = vnoise(fibre);
  float silk = vnoise(vec2(fibre.x * 2.15 + strand, fibre.y + 2.1));
  float nap = 0.48 * tuft + 0.34 * strand + 0.18 * silk;
  float r = length(vec2(q.x, (q.y + 0.09 * abs(q.x)) * 1.12));
  float edge = r - 0.73 - p_fringe * (nap - 0.48) * 2.3 * (0.65 + 0.35 * smoothstep(-0.1, 0.5, -q.y));
  float hot = 1.0 - smoothstep(0.04, p_spread * (0.69 + 0.53 * p_pulse), r + 0.25 * (nap - 0.5));
  float light = hot * (0.34 + 0.66 * p_pulse);
  if (p_pass < 0.5) {
    vec3 coat = mix(c0, c1, smoothstep(0.36, 0.85, nap) * 0.75);
    coat *= 0.21 + 0.58 * nap + 0.18 * light;
    float bounce = (1.0 - smoothstep(0.09, p_spread, r)) * (0.14 + 0.6 * p_pulse);
    coat = mix(coat, c2, bounce * (1.0 - strand) + (0.15 + 0.34 * light) * smoothstep(0.58, 0.85, silk));
    return vec4(inked(coat, edge * 1.8), fillw(edge, 0.14));
  }
  if (p_pass < 1.5) {
    // The deeper light reaches the gaps between locks first.
    float gap = light * (1.32 - 0.94 * nap);
    float cover = smoothstep(0.47, 0.68, 0.68 * strand + 0.32 * tuft);
    gap *= 1.0 - 0.91 * cover;
    vec3 root = mix(c0, c1, smoothstep(0.1, 0.65, gap));
    root = mix(root, c2, smoothstep(0.61, 1.0, gap));
    float a = EDGE > 0.2 ? smoothstep(0.0, 0.68, gap) : fillw(0.23 - gap, 0.08);
    return vec4(root, a * fillw(edge + 0.04, 0.1));
  }
  float glint = silk * 0.49 + strand * 0.33 + tuft * 0.18;
  float line = 0.79 - 0.06 * p_afterglow - 0.09 * light - glint;
  vec3 hair = mix(c0, c1, smoothstep(0.0, 0.65, light));
  return vec4(hair * (0.4 + 0.6 * p_afterglow), fillw(line, 0.11) * fillw(edge, 0.1));
}`,
});
