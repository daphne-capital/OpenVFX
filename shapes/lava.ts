// Lava pool shapes: dark cooling tectonic crust plates floating on molten rock, bright glowing fissures between
// the plates, and viscous lava blisters that bulge up through cracks and pop into a thinning ring.
//
// Motion is strictly periodic in U (0..1 per loop period) via integer `drift` cycles and `PLAY` (per-play seed),
// never T or SEED, so the 3 s loop closes seamlessly with zero jump.
import { defineShape } from '../core/define.ts';

const POOL_PARAMS = {
  /** Pool silhouette radius inside the quad half-size; leaves room outside for the heat halo. */
  radius: 0.78,
  /** Share of the surface covered by dark crust plates (0.18 open magma .. 0.84 tight plates). */
  crust: 0.62,
  /** Density of fractured crust plates across the pool. */
  plates: 5,
  /** Whole cycles the plates drift and rock per loop period (0 holds still). */
  drift: 1,
  /** Extra phase offset in turns (animated during the opening to meet the loop seamlessly). */
  turn: 0,
  /** Per-play angle seed in turns. */
  phase: 0,
};

const LAVA_GLSL = `
struct LavaSample {
  float len;
  float poolEdge;
  float dPool;
  float dCrack;
  float crackW;
  float junction;
  float cellId;
  float grain;
  float pulse;
};

LavaSample lavaSample(vec2 uv) {
  LavaSample s;
  s.len = length(uv);
  float ang = atan(uv.y, uv.x);
  float cyc = 6.2831853 * (U * floor(p_drift + 0.5) + p_turn);
  float pAng = 6.2831853 * p_phase;

  // Organic oozing magma shoreline: gentle multi-lobe puddle silhouette that breathes smoothly once per cycle.
  float lobe = 0.062 * sin(ang * 3.0 + pAng)
    + 0.046 * cos(ang * 5.0 - pAng * 1.7 + 1.1)
    + 0.024 * sin(ang * 7.0 + pAng * 0.6 + cyc);
  s.poolEdge = p_radius * (1.0 + lobe);
  s.dPool = s.len - s.poolEdge;

  // Tectonic plate coordinate frame: gentle rocking turn and slow drift that returns exactly at U = 1.
  float rock = 0.14 * sin(cyc) + pAng;
  vec2 q = rot2(rock) * uv;
  q += vec2(0.09 * cos(cyc), 0.08 * sin(cyc)) * step(0.5, p_drift);

  // Low-frequency organic domain warp so cracks meander like real fractured basalt crust rather than a straight grid.
  vec2 warp = vec2(
    vnoise(q * 2.1 + vec2(1.7, 4.3)) - 0.5,
    vnoise(q * 2.1 + vec2(8.2, 2.9)) - 0.5
  );
  vec2 qw = q + warp * 0.22;

  float scale = max(1.15, p_plates * 0.42);
  vec2 p = qw * scale;
  vec2 cell = floor(p);
  vec2 fracP = fract(p);

  // Voronoi search over the 3x3 neighbourhood with strong jitter so slabs vary boldly in size and shape.
  float f1 = 8.0;
  float f2 = 8.0;
  float f3 = 8.0;
  float winId = 0.0;
  vec2 winOffset = vec2(0.0);
  float orbAmp = 0.16 * min(1.0, p_drift);

  for (int iy = 0; iy < 3; iy++) {
    for (int ix = 0; ix < 3; ix++) {
      vec2 g = vec2(float(ix) - 1.0, float(iy) - 1.0);
      vec2 id = mod(cell + g + 24.0, 24.0);
      float h1 = hash21(id + vec2(1.3, 7.1));
      float h2 = hash21(id + vec2(9.7, 3.4));
      float h3 = hash21(id + vec2(4.2, 11.9));
      float orbit = cyc * (h3 > 0.5 ? 1.0 : -1.0) + h3 * 6.2831853;
      vec2 site = g + vec2(0.12 + 0.76 * h1, 0.12 + 0.76 * h2) + orbAmp * vec2(cos(orbit), sin(orbit));
      vec2 diff = site - fracP;
      float dist = length(diff);
      float near1 = step(dist, f1);
      float near2 = (1.0 - near1) * step(dist, f2);
      float near3 = (1.0 - near1) * (1.0 - near2) * step(dist, f3);
      f3 = mix(f3, f2, near2);
      f3 = mix(f3, dist, near3);
      f2 = mix(f2, f1, near1);
      f2 = mix(f2, dist, near2);
      f1 = mix(f1, dist, near1);
      winId = mix(winId, h1, near1);
      winOffset = mix(winOffset, diff, near1);
    }
  }

  // Crack half-width in uv units: lower crust opens wide molten channels; higher crust tightens plates into thin fissures.
  float crackSpan = (f2 - f1) / scale;
  float jag = (vnoise(qw * scale * 2.6 + vec2(3.1, 1.7)) - 0.5) * (0.045 / scale);
  s.dCrack = max(0.0, crackSpan + jag);
  s.crackW = mix(0.24, 0.026, clamp(p_crust, 0.0, 1.0)) / (0.68 + 0.075 * p_plates);
  s.crackW = max(s.crackW, PIXEL * 0.9);
  float tri = (f3 - f1) / scale;
  s.junction = 1.0 - smoothstep(s.crackW * 0.4, s.crackW * 2.5 + 0.055, tri);
  s.cellId = winId;
  s.grain = vnoise(winOffset * 4.5 + vec2(winId * 13.7, winId * 5.3));
  s.pulse = 0.5 + 0.5 * sin(cyc + winId * 6.2831853 + s.len * 3.2);
  return s;
}`;

export const lavaCrust = defineShape({
  name: 'lava-crust',
  about:
    'The solid body of a lava pool: dark cooling basalt crust plates (c2) with heated cooling rims (c1) floating in ' +
    'a molten bed (c0). Draw with little or no glow on ground space; layer lavaCracks on top for blazing fissures.',
  params: { ...POOL_PARAMS },
  glsl: `${LAVA_GLSL}
vec4 shape(vec2 uv) {
  LavaSample s = lavaSample(uv);
  float inPool = fill(s.dPool);

  // Pull plates inward from the outer molten shore so a glowing magma bank rims the pool.
  float shoreW = max(0.042, PIXEL * 1.1);
  float dPlate = max(s.crackW - s.dCrack, s.dPool + shoreW);
  float plateMask = fillw(dPlate, 0.25);

  // Molten under-bed shading (visible in fissures and around the rim even if cracks layer is switched off).
  vec3 bed = mix(c0, c1, smoothstep(0.0, s.crackW * 1.3 + 0.04, s.dCrack));

  // Basalt crust plate: deep dark rock interior (c2) with a warm heated cooling bevel (c1) along every crack edge.
  float bevelW = 0.042 + 0.065 * (1.0 - p_crust);
  float heatRim = 1.0 - smoothstep(0.0, bevelW, -dPlate);
  float plateTone = 0.62 + 0.32 * s.cellId + 0.22 * (s.grain - 0.5);
  vec3 rock = mix(c2 * plateTone, c1 * (0.68 + 0.24 * s.pulse), clamp(0.06 + 0.78 * heatRim, 0.0, 1.0));

  vec3 col = mix(bed, rock, plateMask);
  return vec4(inked(col, s.dPool), inPool);
}`,
});

export const lavaCracks = defineShape({
  name: 'lava-cracks',
  about:
    'The glowing molten fissures of a lava pool: blazing c1 core seams, c0 molten channels and pulsing c2 accent ' +
    'junctions threading between the dark crust plates, with a soft heat halo on glowing themes.',
  params: { ...POOL_PARAMS },
  glsl: `${LAVA_GLSL}
vec4 shape(vec2 uv) {
  LavaSample s = lavaSample(uv);
  float inside = fill(s.dPool + 0.005);

  // Narrow glowing cracks between plates plus a molten shoreline seam right inside the pool edge.
  float shoreW = max(0.032, PIXEL * 0.9);
  float dSeam = s.dCrack - s.crackW;
  float dShore = abs(s.dPool + shoreW) - shoreW * 0.58;
  float dMagma = min(dSeam, dShore);

  float magmaSolid = fillw(dMagma, 0.22) * inside;

  // Concentrated blazing filament right down the hottest centreline of each crack (keeps saturated colour, never white-out).
  float coreBand = 1.0 - smoothstep(0.0, max(s.crackW * 0.48, 0.012), s.dCrack);
  float shoreCore = 1.0 - smoothstep(0.0, shoreW * 0.45, abs(s.dPool + shoreW));
  float hotCore = pow(clamp(max(coreBand, shoreCore * 0.55), 0.0, 1.0), 1.45);

  // Pulsing superheated magma pockets at triple-junctions and boiling veins (accent role c2).
  float accentWave = clamp(s.junction * 0.9 + s.pulse * 0.42 * (1.0 - hotCore * 0.45), 0.0, 1.0);
  vec3 magmaCol = mix(c0, c2, accentWave * 0.48);
  magmaCol = mix(magmaCol, c1, hotCore * (0.58 + 0.22 * s.pulse));

  // Soft radiant heat glow spilling over the crust edges and slightly outside the pool rim (soft themes only).
  float rimFade = 1.0 - smoothstep(0.84, 0.98, s.len);
  float crackGlow = EDGE * 0.65 * halo(max(dMagma, 0.0), s.crackW * 1.7 + 0.075) * inside;
  float outerHalo = EDGE * 0.44 * halo(max(s.dPool, 0.0), 0.14) * rimFade;
  float alpha = clamp(max(magmaSolid, max(crackGlow, outerHalo)), 0.0, 1.0);

  vec3 haloCol = mix(c0, c2, 0.38 * s.pulse);
  vec3 finalRgb = mix(haloCol, magmaCol, clamp(magmaSolid / max(alpha, 0.001), 0.0, 1.0));
  return vec4(finalRgb, alpha);
}`,
});

export const lavaBlob = defineShape({
  name: 'lava-blob',
  about:
    'A viscous molten blob bulging up through a lava crack and bursting into a thinning splash ring. Loops once per ' +
    'layer period starting at phase, active for win of the period.',
  params: {
    /** Start moment in the loop period, 0..1. */
    phase: 0.1,
    /** Share of the loop period one bulge-and-pop cycle occupies. */
    win: 0.38,
    /** Max blister radius in quad half-size units before it bursts. */
    bulge: 0.58,
    /** Visibility switch: 1 draws normally, 0 draws nothing. */
    show: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float lt = fract(U - p_phase);
  float inWin = step(lt, p_win) * step(0.5, p_show);
  float b = clamp(lt / max(p_win, 0.001), 0.0, 1.0);
  float len = length(uv);
  float ang = atan(uv.y, uv.x);

  // Phase 1 (0..0.72): viscous molten blister swells organically, wobbling right before rupture.
  float swellMask = step(b, 0.72) * inWin;
  float s = clamp(b / 0.72, 0.0, 1.0);
  float grow = 0.14 + 0.86 * sqrt(s);
  float wobble = 1.0 + 0.07 * s * s * sin(ang * 3.0 + s * 9.42);
  float domeR = p_bulge * grow * wobble;
  float dDome = len - domeR;
  float domeA = fillw(dDome, 0.35) * swellMask;

  // Raised glossy molten blister: deep secondary rim, bright primary body, hot off-centre core highlight.
  vec2 crestOff = vec2(-0.18, 0.20) * domeR;
  float crest = 1.0 - smoothstep(0.0, max(domeR * 0.58, 0.02), length(uv - crestOff));
  float edgeCool = smoothstep(domeR * 0.45, domeR, len);
  vec3 domeCol = mix(c0, c2, edgeCool * 0.85);
  domeCol = mix(domeCol, c1, crest * (0.65 + 0.30 * s));
  domeCol = inked(domeCol, dDome);

  // Phase 2 (0.72..1.0): blister bursts into a bold molten ring that expands and thins cleanly to zero.
  float popMask = (1.0 - step(b, 0.72)) * inWin;
  float q = clamp((b - 0.72) / 0.28, 0.0, 1.0);
  float ringR = mix(p_bulge * 0.88, 0.88, 1.0 - (1.0 - q) * (1.0 - q));
  float ringW = mix(0.18, 0.0, q);
  float pxMin = max(PIXEL * 0.75, 0.012);
  float dRing = abs(len - ringR) - ringW * 0.5;
  float ringSolid = stroke(len - ringR, max(ringW * 0.5, PIXEL * 0.65)) * step(pxMin, ringW) * popMask;
  float popGlow = EDGE * 0.60 * (1.0 - q) * halo(max(dRing, 0.0), 0.14) * (1.0 - smoothstep(0.84, 0.98, len)) * popMask;
  float ringA = max(ringSolid, popGlow);
  vec3 ringCol = mix(c0, c1, (1.0 - q) * 0.75);
  ringCol = mix(ringCol, c2, smoothstep(ringR, ringR + ringW + 0.02, len) * 0.6);

  float a = max(domeA, ringA);
  vec3 rgb = mix(ringCol, domeCol, step(ringA, domeA));
  return vec4(rgb, a);
}`,
});
