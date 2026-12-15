// Wood crack shape: a brief, jagged split along the wood grain with short splintering branches at impact.
import { defineShape } from '../core/define.ts';

/**
 * A crisp, directional wood-grain split: one main jagged crack with two short angled splinter branches radiating
 * from the break point. Snaps open and thins cleanly to zero over ~0.14 s with no ghosting in flat themes.
 */
export const woodCrack = defineShape({
  name: 'wood-crack',
  about: 'A jagged grain split with short splinter branches for breaking wood.',
  params: {
    reach: 0.85,
    width: 0.11,
    spread: 0.55,
    bloom: 0.7,
  },
  glsl: `float crackArm(vec2 q, float len, float w, float jSeed) {
  float L = max(len, 0.01);
  float u = clamp(abs(q.x) / L, 0.0, 1.0);
  // Crisp zigzag fiber split along the grain.
  float jog = 0.055 * (sin(q.x * 16.0 + jSeed * 6.2831853) + 0.45 * sin(q.x * 31.0 - jSeed * 11.0)) * (1.0 - u);
  float t = 1.0 - u;
  vec2 dVec = vec2(max(0.0, abs(q.x) - L), q.y - jog);
  return length(dVec) - w * (0.14 + 0.86 * t * t);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float w = p_width * 0.5;
  if (w < 0.7 * px || p_reach <= 0.01) return vec4(0.0);

  // Main grain split plus two angled splinter cracks that widen slightly with p_spread.
  float s0 = SEED;
  float ang1 = (0.36 + 0.2 * p_spread) * (s0 < 0.5 ? 1.0 : -1.0);
  float ang2 = -(0.5 + 0.22 * p_spread) * (s0 < 0.5 ? 1.0 : -1.0);

  float dMain = crackArm(uv, p_reach, w, s0);
  float dB1 = crackArm(rot2(ang1) * uv, p_reach * 0.74, w * 0.7, s0 + 0.37);
  float dB2 = crackArm(rot2(ang2) * uv, p_reach * 0.62, w * 0.62, s0 + 0.71);
  float d = min(dMain, min(dB1, dB2));

  // Keep edge crisp even in soft themes so the crack reads as a sharp dry split rather than a hazy smudge.
  float body = fillw(d, clamp(w * 2.4, 0.08, 0.32));
  float edgeMask = (1.0 - smoothstep(0.82, 0.98, abs(uv.x))) * (1.0 - smoothstep(0.82, 0.98, abs(uv.y)));
  float glowA = EDGE * 0.42 * p_bloom * halo(max(d, 0.0), max(w * 1.9, 0.09)) * edgeMask;
  float alpha = max(body, glowA);
  if (alpha < 0.002) return vec4(0.0);

  float r = length(uv);
  vec3 inner = mix(c1, c0, smoothstep(0.06, max(p_reach * 0.55, 0.1), r));
  inner = mix(inner, c2, smoothstep(max(p_reach * 0.5, 0.1), max(p_reach, 0.2), r) * 0.45);
  float inkD = d * max(1.0, 0.10 / max(w, 0.001));
  vec3 solidRgb = inked(inner, inkD);
  vec3 rgb = mix(c0, solidRgb, clamp(body / max(alpha, 0.001), 0.0, 1.0));
  return vec4(rgb, alpha);
}`,
});
