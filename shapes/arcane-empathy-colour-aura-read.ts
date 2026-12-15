// Shapes for arcane.empathy-colour-aura-read: an organic multi-tint empathetic mood halo and harmonic concentric aura rings.
import { defineShape } from '../core/define.ts';

/**
 * A softly undulating empathetic mood halo that mixes three luminous tints (c0, c1, c2) across organic angular lobes.
 * In soft themes (solid = 0) it renders as a luminous translucent veil with feathered radial bloom; in flat themes
 * (solid = 1) it renders as crisp opaque scalloped colour zones with clean ink outlines and zero translucent haze.
 */
export const empathyHalo = defineShape({
  name: 'empathy-halo',
  about: 'An organic multi-lobed empathetic mood halo blending c0, c1 and c2; solid = 1 draws crisp opaque cel bands.',
  params: {
    radius: 0.68,
    inner: 0.24,
    lobes: 5,
    mixAmp: 0.08,
    spin: 0.6,
    tintBlend: 1,
    solid: 0,
    phase: 0,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_phase * TURN;
  float N = max(2.0, floor(p_lobes + 0.5));
  float twist = p_spin * U;

  // Smooth periodic lobe wave: integer N guarantees zero seam across +/-pi.
  float w1 = sin(ang * N + twist);
  float w2 = cos(ang * max(1.0, N - 1.0) - twist * 1.25 + 1.05);
  float amp = clamp(p_mixAmp, 0.0, 0.24);
  float R = p_radius * (1.0 + amp * (0.65 * w1 + 0.35 * w2));
  float Rin = p_inner * (1.0 - amp * 0.35 * w1);

  // Three-way luminous tint mixing around the aura and across its radius.
  float tb = clamp(p_tintBlend, 0.2, 2.0);
  float tAng = ang + twist * 0.9 + r * (1.8 + 0.7 * tb);
  float s0 = pow(0.5 + 0.5 * sin(tAng), 1.0 + 0.65 * tb);
  float s1 = pow(0.5 + 0.5 * sin(tAng + 2.0943951), 1.0 + 0.65 * tb);
  float s2 = pow(0.5 + 0.5 * sin(tAng + 4.1887902), 1.0 + 0.65 * tb);
  float sSum = max(s0 + s1 + s2, 1e-4);
  vec3 softTint = (c0 * s0 + c1 * s1 + c2 * s2) / sSum;

  // Soft themes: translucent luminous veil, richer in the mood band and gently feathered past R.
  float radNorm = clamp(r / max(R, 1e-4), 0.0, 1.5);
  float dOut = r - R;
  float bodySoft = fill(dOut);
  float bandSoft = smoothstep(0.14, 0.56, radNorm) * (1.0 - smoothstep(0.86, 1.04, radNorm));
  float centerVeil = 0.26 * (1.0 - smoothstep(0.0, 0.7, radNorm));
  float bloomSoft = EDGE * 0.54 * halo(max(dOut, 0.0), 0.16) * (1.0 - smoothstep(0.86, 1.0, r));
  float softA = clamp(max(bodySoft * (centerVeil + 0.64 * bandSoft), bloomSoft), 0.0, 0.86) * step(0.015, p_radius);

  // Flat themes: sleek, crisp scalloped colour ribbon (between Rin and R) split into three clean c0, c1, c2 zones.
  float dFlat = max(r - R, Rin - r);
  float bandW = max(R - Rin, 0.0);
  float flatOn = step(max(0.07, 2.4 * px), p_radius) * step(max(0.035, 1.6 * px), bandW);
  float flatA = fill(dFlat) * flatOn;

  // Three-way cel colour zones: crisp alternating petals of c0, c1, c2 so all three tints read cleanly in flat styles.
  float sector = fract((ang + twist * 0.8) * max(1.0, floor(N * 0.5 + 0.5)) / TURN + 0.12 * r);
  vec3 petalCol = sector < 0.34 ? c0 : (sector < 0.68 ? c1 : c2);
  float radialEdge = step(0.62, (r - Rin) / max(bandW, 1e-4));
  vec3 flatCol = mix(petalCol, sector < 0.5 ? c2 : c1, radialEdge * 0.45);

  float inkD = dFlat * max(1.0, 0.08 / max(bandW * 0.5, 1e-4));
  vec3 rgb = mix(softTint, inked(flatCol, inkD), S);
  float a = mix(softA, flatA, S);
  return vec4(rgb, a);
}`,
});

/**
 * A concentric empathetic mood ring with gentle harmonic lobes and luminous multi-tint shading.
 * c0 is the main band tint, c1 the luminous crest/core, and c2 the harmonic accent blend around the ring.
 * In flat themes (solid = 1), draws an opaque crisp coloured band with slim ink edges and clean pixel cutoff.
 */
export const empathyRing = defineShape({
  name: 'empathy-ring',
  about: 'A harmonic concentric aura ring mixing c0, c1 and c2; solid = 1 draws an opaque band with clean pixel cutoff.',
  params: {
    radius: 0.65,
    width: 0.06,
    lobes: 5,
    wave: 0.04,
    spin: 0.8,
    phase: 0,
    bloom: 0.85,
    solid: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x) + p_phase * TURN;
  float N = max(2.0, floor(p_lobes + 0.5));
  float twist = p_spin * U;

  float modR = p_radius * (1.0 + clamp(p_wave, 0.0, 0.2) * sin(ang * N + twist));
  float rDiff = r - modR;
  float w = p_width * 0.5;
  float d = abs(rDiff) - w;

  // Harmonious colour blend along the ring (c0 <-> c2) with a bright c1 crest along its centre.
  float swirl = 0.5 + 0.5 * sin(ang * max(1.0, floor(N * 0.5 + 0.5)) - twist * 1.1 + 0.4);
  float ridge = 1.0 - clamp(abs(rDiff) / max(w, 1e-4), 0.0, 1.0);
  vec3 bandRgb = mix(c0, c2, swirl * mix(0.75, 0.6, S));
  vec3 col = mix(bandRgb, c1, ridge * mix(0.75, 0.35, S));

  // Soft coverage: filled ring + radial bloom tapered cleanly before quad edges.
  float edgeFade = 1.0 - smoothstep(0.86, 1.0, r);
  float softA = max(fill(d), EDGE * 0.54 * p_bloom * halo(max(d, 0.0), p_width * 1.45 + 0.025) * edgeFade)
    * step(0.008, p_width) * step(0.02, p_radius);

  // Flat coverage: crisp opaque stroke, cut cleanly once below ~1.5 pixels wide or tiny radius.
  float flatA = stroke(rDiff, max(w, 0.85 * PIXEL)) * step(0.75 * px, w) * step(max(0.06, 2.0 * px), p_radius);

  // Keep ink outline to a slim crisp border so flat rings always display rich colour inside.
  float inkD = d * max(1.0, 0.16 / max(w, 1e-4));
  vec3 outRgb = inked(col, inkD);
  return vec4(outRgb, mix(softA, flatA, S));
}`,
});
