// An overloaded shield dome fracturing with jagged glass spiderweb cracks before bursting apart.
// Draws a bright Fresnel energy sphere with jagged radial fracture lines, staggered angular facet cross-cracks,
// and subtle per-pane brightness shift as the dome overloads (`p_split`) right before shattering.
import { defineShape } from '../core/define.ts';

export const shieldFracture = defineShape({
  name: 'shield-fracture',
  about: 'A full-brightness shield dome with jagged faceted glass cracks racing across it before bursting apart.',
  params: {
    /** Sphere radius as a fraction of the quad half-size; leave space outside for glow. */
    radius: 0.8,
    /** Rim band width in uv units. */
    rim: 0.055,
    /** Number of radial jagged fracture lines (3..12, rounded to a whole number). */
    cracks: 7,
    /** How far across the dome the cracks have raced (0..1). */
    grow: 1,
    /** Fracture flare and pane separation just before the dome explodes (0..1). */
    split: 0,
    /** 1 for flat/solid themes with no see-through paint (fx.look.solid > 0); 0 for glowing translucent domes. */
    solid: 0,
  },
  glsl: `float crackKink(float x, float s) {
  float i = floor(x);
  return mix(hash21(vec2(i, s)), hash21(vec2(i + 1.0, s)), x - i) * 2.0 - 1.0;
}
float crackSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
vec4 fractureOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TAU = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float R = p_radius;
  float len = length(uv);
  float d = len - R;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Curved sphere coordinates for Fresnel shading.
  vec2 s = uv / max(R, 1e-4);
  float r2 = min(dot(s, s), 1.0);
  float z = sqrt(1.0 - r2);
  float edge = 1.0 - z;
  float body = fill(d);

  // Seeded fracture epicentre slightly off-centre on the dome face.
  float seed = floor(SEED * 97.0) * 0.71 + 3.1;
  float hitAng = hash21(vec2(1.0, seed)) * TAU;
  float hitRad = (0.12 + 0.16 * hash21(vec2(2.0, seed))) * R;
  vec2 hit = vec2(cos(hitAng), sin(hitAng)) * hitRad;

  vec2 q = uv - hit;
  float qr = length(q);
  float qAng = atan(q.y, q.x);
  float nCracks = clamp(floor(p_cracks + 0.5), 3.0, 12.0);
  float stepA = TAU / nCracks;
  float rotOff = hash21(vec2(3.0, seed)) * TAU;
  float relA = mod(qAng - rotOff + TAU, TAU);
  float secIdx = floor(relA / stepA);
  float baseIdx = floor(relA / stepA + 0.5);

  float growR = max(0.02, p_grow) * (R * 1.35);
  float dCrack = 9.0;

  // 3-neighbor jagged radial fracture search (sharp kinks like shattered glass).
  for (int j = -1; j <= 1; j++) {
    float idx = mod(baseIdx + float(j) + nCracks * 4.0, nCracks);
    float hA = hash21(vec2(idx + 7.0, seed));
    float hL = hash21(vec2(idx + 23.0, seed));
    float rayA = idx * stepA + rotOff + (hA - 0.5) * stepA * 0.42;
    float rayReach = growR * (0.78 + 0.36 * hL);

    float zig = crackKink(qr * 7.0, seed + idx * 5.3) * 0.22 * smoothstep(0.03, 0.22, qr);
    float da = mod(qAng - rayA + 3.14159265 + TAU, TAU) - 3.14159265;
    float perp = abs(da * qr - zig * qr * 0.55);
    float tip = max(0.0, qr - rayReach);
    dCrack = min(dCrack, length(vec2(perp, tip)));
  }

  // Staggered straight-chord glass facet cross-cracks per sector (each sector breaks at its own radius,
  // avoiding a smooth round wagon wheel).
  float crossGrow = smoothstep(0.32, 0.82, p_grow);
  if (crossGrow > 0.02) {
    float idxA = mod(secIdx + nCracks * 4.0, nCracks);
    float idxB = mod(secIdx + 1.0 + nCracks * 4.0, nCracks);
    float a0 = idxA * stepA + rotOff + (hash21(vec2(idxA + 7.0, seed)) - 0.5) * stepA * 0.42;
    float a1 = idxB * stepA + rotOff + (hash21(vec2(idxB + 7.0, seed)) - 0.5) * stepA * 0.42;
    float rChord0 = R * (0.28 + 0.36 * hash21(vec2(idxA + 51.0, seed)));
    float rChord1 = R * (0.28 + 0.36 * hash21(vec2(idxA + 73.0, seed)));
    // Only crack about 75% of sectors for an authentic broken-glass look.
    float hasChord = step(0.22, hash21(vec2(idxA + 89.0, seed))) * step(0.05, crossGrow);
    vec2 p0 = vec2(cos(a0), sin(a0)) * rChord0;
    vec2 p1 = vec2(cos(a1), sin(a1)) * rChord1;
    // Grow chord across the sector from p0 toward p1.
    vec2 pEnd = mix(p0, p1, crossGrow);
    dCrack = min(dCrack, mix(9.0, crackSeg(q, p0, pEnd), hasChord));

    // A second outer splinter chord on half of sectors.
    float hasOuter = step(0.48, hash21(vec2(idxA + 103.0, seed))) * smoothstep(0.55, 0.92, p_grow);
    vec2 q0 = vec2(cos(a0), sin(a0)) * (R * (0.58 + 0.2 * hash21(vec2(idxA + 117.0, seed))));
    vec2 q1 = vec2(cos(a1), sin(a1)) * (R * (0.58 + 0.2 * hash21(vec2(idxA + 131.0, seed))));
    dCrack = min(dCrack, mix(9.0, crackSeg(q, q0, mix(q0, q1, smoothstep(0.55, 0.95, p_grow))), step(0.1, hasOuter)));
  }

  // Crack line width widens cleanly as the dome overloads (p_split -> 1).
  float crackW = (0.015 + 0.022 * p_split) * mix(1.0, 1.35, S);
  float wCrack = max(crackW, 0.75 * px);
  float crackCore = (PIXEL > 0.0 ? stroke(dCrack, wCrack) : (1.0 - smoothstep(wCrack * 0.55, wCrack * 1.35, dCrack))) * body;
  float crackGlow = (1.0 - S) * EDGE * halo(max(dCrack - crackW * 0.5, 0.0), 0.07 + 0.055 * p_split) * body;

  // Per-pane facet glint variation as the dome splits (makes individual glass panes catch light differently).
  float paneVal = hash21(vec2(mod(secIdx, nCracks) + 141.0, seed));
  float paneGlint = (0.14 + 0.28 * paneVal) * p_split;

  // Bright overloaded dome body: translucent Fresnel shell grading from c2 (secondary) to c0 (primary),
  // with faceted pane shimmer catching c1 (accent) light as the dome splits.
  float domeTintA = (1.0 - S) * body * (0.24 + 0.56 * edge * edge + paneGlint);
  vec3 bodyRgb = mix(c2, c0, clamp(0.28 + 0.55 * edge * edge, 0.0, 1.0));
  bodyRgb = mix(bodyRgb, c1, clamp(0.45 * p_split * paneVal, 0.0, 1.0));
  vec4 col = vec4(bodyRgb, domeTintA);

  // Two-tone outer rim: c2 (secondary) outer shell band, c0 (primary) inner band, c1 (accent) overload highlight.
  float rimW = p_rim * (1.0 + 0.22 * p_split);
  float dRim = abs(d + rimW) - rimW;
  float rimA = max(fill(dRim), (1.0 - S) * EDGE * halo(max(dRim, 0.0), 0.14));
  float outerBand = S > 0.5 ? step(0.0, d + rimW) : smoothstep(-rimW * 0.2, rimW * 0.35, d + rimW);
  float hotRim = max(stroke(d + rimW * 1.15, max(rimW * 0.35, 0.75 * PIXEL)), (1.0 - S) * EDGE * halo(abs(d + rimW * 1.15), rimW * 1.4));
  vec3 rimRgb = mix(c0, c2, outerBand * 0.9);
  rimRgb = mix(rimRgb, c1, clamp(hotRim * (0.45 + 0.45 * p_split), 0.0, 1.0));
  col = fractureOver(vec4(rimRgb, clamp(rimA, 0.0, 1.0)), col);

  // Blazing fracture lines across the dome: c0 halo with bright c1 core.
  float crackA = clamp(max(crackCore, crackGlow * (0.75 + 0.25 * p_split)), 0.0, 1.0);
  vec3 crackRgb = mix(c0, c1, clamp(crackCore * 0.85 + 0.3 * p_split, 0.0, 1.0));
  col = fractureOver(vec4(crackRgb, crackA), col);

  // Sharp epicentre impact flash where the fracture began.
  float dHub = qr - (0.045 + 0.055 * p_split) * R;
  float hubA = max(fill(dHub), (1.0 - S) * EDGE * halo(max(dHub, 0.0), 0.12)) * body * step(0.05, p_grow);
  col = fractureOver(vec4(c1, hubA * (0.85 + 0.15 * p_split)), col);

  float inkD = d * max(1.0, 0.07 / max(rimW, 1e-4));
  return vec4(inked(col.rgb, inkD), col.a);
}`,
});
