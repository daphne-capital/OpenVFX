import { defineShape } from '../core/define.ts';

export const landingPool = defineShape({
  name: 'paper-landing-pool',
  about: 'A low ellipse of light edged by one expanding wave at contact.',
  params: { wave: 0, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv) / max(0.001, p_spread);
  float d = r - 0.48;
  float arc = abs(r - (0.45 + 0.34 * p_wave)) - 0.045;
  float pulse = sin(p_wave * 3.14159265);
  float band = fillw(arc, 0.085) * pulse;
  float a = max(fillw(d, 0.28), EDGE * 0.6 * halo(max(d, 0.0), 0.21));
  vec3 col = mix(c1, c0, smoothstep(0.0, 0.48, r));
  return vec4(mix(inked(col, d), c2, band), max(a, band));
}`,
});

/** The ribs bow with the paper; the two narrow bands stay rigid at the ends. */
export const pleatedLamp = defineShape({
  name: 'landing-pleated-lamp',
  about: 'A folded paper shade with bowed ribs, overlapping panels and a double rim.',
  params: { pleats: 5, heat: 1 },
  glsl: `vec4 shape(vec2 coord) {
  vec2 uv = coord * 1.3;
  float x = abs(uv.x);
  float y = uv.y + 0.085 * (1.0 - uv.x * uv.x * 2.0);
  float h = abs(y);
  float w = 0.73 - 0.30 * pow(min(1.0, h / 0.78), 3.0);
  float skin = max(x - w, h - 0.74);
  float rim = max(x - 0.51, abs(h - 0.737) - 0.076);
  float wire = max(abs(length(vec2(uv.x, uv.y - 0.615)) - 0.305) - 0.037, 0.61 - uv.y);
  float d = min(min(skin, rim), wire);
  float panel = x / w;
  float across = smoothstep(0.5, 0.89, panel);
  float seam = 1.0 - smoothstep(0.012, 0.048, abs(panel - 0.65));
  float rib = abs(fract((y + 0.665) * p_pleats / 1.33 + 0.5) - 0.5);
  float crease = (1.0 - smoothstep(0.02, 0.135, rib)) * (1.0 - smoothstep(0.05, 0.17, PIXEL));
  float lit = (1.0 - smoothstep(0.03, 0.78, length(vec2(uv.x, y + 0.17)))) * p_heat;
  vec3 paper = mix(c0, c2, clamp(lit, 0.0, 1.0));
  paper = mix(paper, c1, clamp(0.77 * across + 0.23 * seam + 0.31 * crease + 0.23 * h, 0.0, 1.0));
  vec3 binding = mix(c1, c2, 0.7 * (1.0 - smoothstep(0.012, 0.032, abs(h - 0.707))));
  vec3 rgb = mix(paper, binding, fillw(rim, 0.14));
  float f = (uv.y + 0.24) / (0.52 * p_heat);
  float t = smoothstep(-0.65, 0.85, f);
  float tip = 0.06 * sin(U * 12.0 + PLAY * 6.28) * t * t;
  float flame = length(vec2((uv.x - tip) / (0.32 - 0.2 * t), f)) - 0.78;
  rgb = mix(rgb, c2, fillw(flame, 0.25));
  return vec4(inked(rgb, d), fillw(d, 0.35));
}`,
});
