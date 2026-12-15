import { defineShape } from '../core/define.ts';

/**
 * Hooded robed chanter silhouette with rhythmic monastic stride sway and pulsing throat vocal glow.
 * All geometry stays inside [-0.72, 0.72] of UV so the quad never clips.
 */
export const chanterDouble = defineShape({
  name: 'chanter-double',
  about:
    'Hooded robed chanter silhouette swaying in a seamless loop with a glowing throat vocal sigil ' +
    '(c0 spectral mantle, c1 shaded cowl & robe folds, c2 throat light & vocal rim).',
  params: {
    cycles: 1,
    phase: 0,
    echo: 0,
    flat: 0,
  },
  glsl: `
float sdCircle(vec2 p, float r) {
  return length(p) - r;
}

float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

vec4 shape(vec2 uv) {
  float cyc = max(0.0, floor(p_cycles + 0.5));
  float tPhase = (U * cyc + p_phase) * 6.2831853;
  float swell = 0.5 + 0.5 * cos(tPhase);
  float stride = sin(tPhase);

  // Subtle monastic forward lean & rhythmic bob along the chant stride
  vec2 p = uv;
  p.y -= 0.03 * stride;
  p.x -= 0.025 * stride * (p.y + 0.45);

  // Hooded head & peaked monastic cowl
  float dHead = sdCircle(p - vec2(0.03, 0.36), 0.155);
  float dCowl = sdCapsule(p, vec2(-0.08, 0.46), vec2(0.03, 0.30), 0.115);
  float hood = min(dHead, dCowl);

  // Draped shoulders, subtle raised chanting sleeve & flared monk robe tapering to hem
  float yNorm = clamp((0.28 - p.y) / 0.86, 0.0, 1.0);
  float robeW = mix(0.15, 0.31, pow(yNorm, 0.72)) + 0.022 * sin(p.y * 12.0 + tPhase);
  float robeDx = abs(p.x + 0.03 * yNorm) - robeW;
  float robeDy = max(p.y - 0.27, -0.58 - p.y);
  float dRobe = max(robeDx, robeDy) - 0.032;
  float dSleeve = sdCapsule(p, vec2(0.06, 0.14), vec2(0.24, 0.08 + 0.03 * swell), 0.068);
  float dBody = min(min(hood, dRobe), dSleeve);

  // Safety envelope well inside the quad
  float d = max(dBody, length(uv) - 0.72);

  // Glowing chanting throat sigil & inner spectral robe folds
  float throatR = length(p - vec2(0.04, 0.19));
  float throatGlow = exp(-throatR * 12.0) * (0.45 + 0.55 * swell);
  float vocalRing = exp(-abs(throatR - (0.09 + 0.06 * swell)) * 36.0) * (0.35 + 0.65 * swell);
  float folds = 0.5 + 0.5 * sin(p.x * 26.0 + p.y * 4.0 + 0.6 * stride);
  float hemFade = smoothstep(-0.58, -0.26, p.y);
  float rimGlow = exp(-abs(dBody) * 26.0) * (1.0 - smoothstep(0.66, 0.75, length(uv)));

  if (p_flat > 0.5) {
    float a = fill(d);
    vec3 cel = mix(c0, c1, step(0.54, folds * 0.72 + step(0.24, p.y) * 0.25));
    cel = mix(cel, c2, step(0.42, throatGlow * 1.15 + vocalRing * 0.85));
    // Slightly brighten delayed echo doubles along their edge so they read as spectral copies
    cel = mix(cel, c2, p_echo * step(-0.045, dBody) * 0.55);
    return vec4(inked(cel, d), a);
  }

  float body = fill(d);
  // Translucent wisp fade toward the trailing robe hem on delayed echo doubles
  float wispMask = mix(1.0, 0.35 + 0.65 * hemFade, p_echo * 0.75);
  vec3 col = mix(c0, c1, clamp(folds * 0.52 + smoothstep(0.22, 0.44, p.y) * 0.22, 0.0, 0.85));
  col = mix(col, c2, clamp(throatGlow * 0.95 + vocalRing * 0.75 + rimGlow * (0.42 + 0.35 * p_echo), 0.0, 1.0));
  float halo = exp(-max(d, 0.0) * 18.0) * (1.0 - smoothstep(0.66, 0.75, length(uv))) * (0.28 + 0.22 * swell);
  float alpha = clamp(body * (0.9 * wispMask) + halo * 0.55, 0.0, 1.0);
  return vec4(inked(col, d), alpha);
}
`,
});
