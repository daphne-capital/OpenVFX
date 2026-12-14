// Shapes for spawn.rise-from-ground: a bulging cracked earth ring and a settling dust shock ring on the floor.
import { defineShape } from '../core/define.ts';

/**
 * A ring of jagged, irregular earth cracks opening around a bulging floor patch before eruption, then tearing into a
 * fractured crater rim and closing cleanly without alpha ghosts in flat themes.
 * Uses c0 (primary), c1 (secondary), c2 (core/highlight).
 */
export const groundCracks = defineShape({
  name: 'ground-cracks',
  about: 'A bulging ground patch with irregular jagged radial cracks that opens before an upward earth eruption.',
  params: { radius: 0.72, cracks: 7, open: 1, bulge: 0.5, crater: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  float openK = clamp(p_open, 0.0, 1.0);
  if (openK <= 0.005) return vec4(0.0);

  float rad = p_radius * (0.28 + 0.72 * openK);
  float n = max(4.0, floor(p_cracks + 0.5));
  float sector = 6.2831853 / n;
  float sd = floor(SEED * 73.0);

  // Asymmetric polygonal earth-slab rim: straight faceted edges between irregular vertices, never a smooth daisy.
  float idx = floor((ang + 3.14159265) / sector);
  float a0 = mod(idx, n);
  float a1 = mod(idx + 1.0, n);
  float r0 = rad * (0.80 + 0.34 * hash21(vec2(a0, sd)));
  float r1 = rad * (0.80 + 0.34 * hash21(vec2(a1, sd)));
  float f = fract((ang + 3.14159265) / sector);
  float ringR = mix(r0, r1, f);

  // Broken earth rim segments (cracks break up the ring so it looks like heaving ground slabs).
  float ringW = max(0.06 + 0.04 * p_crater, PIXEL * 1.15) * openK;
  float dRing = abs(r - ringR) - ringW * 0.5;

  // Irregular jagged radial fissures with per-crack length, bend and width variation.
  float hA = hash21(vec2(a0 + 13.0, sd));
  float hB = hash21(vec2(a0 + 37.0, sd));
  float target = (0.28 + 0.44 * hA) * sector;
  float da = (f * sector - target);
  float zig = (0.045 * (hB - 0.5) + 0.032 * sin(r * 16.0 + hA * 9.0)) * smoothstep(0.06, 0.42, r);
  float distLine = abs(da * max(r, 0.06) + zig);
  float crackLen = ringR * (0.92 + 0.38 * hB);
  float taper = 1.0 - 0.65 * clamp(r / max(crackLen, 0.1), 0.0, 1.0);
  float lineW = max((0.022 + 0.02 * p_bulge) * taper, PIXEL * 0.72) * openK;
  float dSpoke = max(distLine - lineW, r - crackLen);

  // Inner fractured earth core (subtle mound shading in neon/toon; clean fractured slabs in pixel).
  float dDisk = r - ringR * 0.94;
  float dLines = min(dRing, dSpoke);
  float crackMask = fill(dLines) * edgeFade;
  float bulgeFill = PIXEL > 0.0
    ? 0.0
    : fill(dDisk) * (0.24 * p_bulge + 0.34 * p_crater) * edgeFade;
  float glowA = EDGE * (0.78 * p_bulge + 0.42 * p_crater) * halo(max(dLines, 0.0), 0.17) * edgeFade;

  float a = max(max(crackMask, glowA), bulgeFill);
  vec3 hotCrack = mix(c0, c2, 0.56 * p_bulge + 0.25 * (1.0 - clamp(r / max(rad, 0.1), 0.0, 1.0)));
  vec3 crackCol = inked(hotCrack, dLines);
  vec3 pitCol = mix(c1 * 0.58, c0 * 0.5, 0.35);
  vec3 col = mix(pitCol, crackCol, clamp(crackMask / max(a, 0.0001), 0.0, 1.0));
  return vec4(col, a);
}`,
});

/**
 * A dusty ground ring rolling outward and thinning cleanly as debris settles back to earth.
 * Un-inked so thinning cartoon dust rings never turn into dark black wireframes.
 */
export const eruptDustRing = defineShape({
  name: 'erupt-dust-ring',
  about: 'An expanding, bumpy ring of settling dust rolling across the floor around an earth eruption.',
  params: { radius: 0.6, width: 0.18 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, r);
  if (p_width <= 0.004) return vec4(0.0);

  // Lumpy billowy perimeter so the ring reads as rolling earth dust, not a laser shockwave.
  float bump = 0.04 * sin(ang * 7.0 + SEED * 19.0) + 0.025 * cos(ang * 11.0 - SEED * 13.0);
  float w = max(p_width, PIXEL * 0.9);
  float d = abs(r - (p_radius + bump)) - w * 0.5;
  float solid = fill(d) * edgeFade;
  float softHalo = EDGE * 0.48 * halo(max(d, 0.0), w * 1.2 + 0.05) * edgeFade;
  float a = max(solid, softHalo);
  vec3 col = mix(c0, c1, 0.35 + 0.3 * clamp((r - p_radius) / max(w, 0.01) + 0.5, 0.0, 1.0));
  return vec4(col, a);
}`,
});
