import { defineShape } from '../core/index.ts';

// The powder stays in low banks. Break the thin places first, leaving detached curls.
export const powderBank = defineShape({
  name: 'powder-bank',
  about: 'A scalloped front of dust, flecked with pockets of denser powder.',
  params: { radius: 0.7, breadth: 0.09, crumble: 0.1, curl: 0.2 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  vec2 dir = uv / max(r, 0.001);
  vec2 q = rot2(p_curl * U) * dir;
  vec2 offset = vec2(8.0 * SEED, 5.0 * PLAY);
  float roll = vnoise(q * 4.5 + offset);
  float lumps = vnoise(q * 10.0 + offset + U * 0.5);
  float fleck = vnoise(uv * 29.0 + offset);
  float ridge = r - p_radius - p_breadth * (roll - 0.5);
  float bank = 0.26 + 0.68 * lumps + 0.42 * roll + 0.23 * fleck - p_crumble;
  float d = abs(ridge) - bank * p_breadth;
  float cap = smoothstep(-0.15, 0.62, ridge / p_breadth + fleck * 0.4);
  vec3 dust = mix(c1, c0, smoothstep(0.22, 0.75, roll + 0.3 * lumps));
  dust = mix(dust, c2, cap * (0.42 + 0.5 * lumps));
  return vec4(inked(dust, 2.7 * d), fillw(d, p_breadth * 1.2));
}`,
});

export const twigCradle = defineShape({
  name: 'twig-cradle',
  about: 'An oval bowl woven from crossing straws, cradling a pair of eggs.',
  params: { weave: 0.06 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 bowl = vec2(uv.x, (uv.y + 0.16) * 1.72);
  float b = length(bowl) - 0.71;
  float well = length(vec2(uv.x, (uv.y - 0.05) * 2.7)) - 0.71;
  float d = min(b, well);
  vec3 col = mix(c1, c0, 0.22 + 0.24 * uv.y);
  if (well < 0.0) col = c1;
  for (int i = 0; i < 7; ++i) {
    float j = float(i);
    vec2 straw = rot2(0.22 * sin(j * 2.7)) * (uv - vec2(0.0, 0.06 - j * 0.055));
    float arc = straw.y + (0.24 + 0.05 * j) * (1.0 - 1.56 * straw.x * straw.x);
    float reed = max(abs(arc) - p_weave, abs(straw.x + 0.05 * cos(j * 2.0)) - 0.84 + j * 0.035);
    if (reed < 0.0) col = mix(c1, c0, (0.58 + 0.33 * sin(j * 2.2)) * smoothstep(-p_weave, 0.0, arc));
    d = min(d, reed);
  }
  for (int i = 0; i < 6; ++i) {
    float j = float(i);
    float side = 2.0 * mod(j, 2.0) - 1.0;
    vec2 twig = rot2(-side * (0.26 + 0.11 * j)) * (uv - vec2(side * (0.56 - j * 0.044), -0.08 - 0.073 * j));
    float tip = max(abs(twig.y) - 0.038, abs(twig.x) - 0.39);
    if (tip < 0.0) col = mix(c0, c1, 0.25 + 0.6 * step(twig.y, 0.0));
    d = min(d, tip);
  }
  float rim = abs(well) - p_weave;
  if (rim < 0.0) col = mix(c0, c2, 0.32);
  d = min(d, rim);
  for (int i = 0; i < 2; ++i) {
    float side = 2.0 * float(i) - 1.0;
    vec2 egg = rot2(side * 0.28) * (uv - vec2(side * 0.21, 0.17 + side * 0.045));
    float shell = length(vec2(egg.x * (1.0 + egg.y * 0.47), egg.y * 0.72)) - 0.198;
    if (shell < 0.0) col = mix(c0, c2, smoothstep(-0.2, 0.04, egg.y - egg.x * 0.45));
    d = min(d, shell);
  }
  return vec4(inked(col, d), fillw(d, 0.21));
}`,
});
