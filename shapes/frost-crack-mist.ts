// Jagged frost crack, fractured frost-rock crust and drifting cold mist: shapes for ice.frost-crack-mist.
import { defineShape } from '../core/define.ts';

// Shared deterministic jagged fissure with razor-tapered tips and 5 sharp tapered tributary cracks.
const CRACK_HELPERS = `
float segHash(float i, float s) {
  return hash21(vec2(mod(i + 17.0, 32.0), mod(s + 3.0, 32.0))) - 0.5;
}
float crackSpine(float x, float s) {
  float t = (clamp(x, -1.0, 1.0) + 1.0) * 3.5;
  float i = floor(t);
  float f = fract(t);
  float y0 = segHash(i, s) * 0.34 + segHash(i * 2.0 + 7.0, s) * 0.12;
  float y1 = segHash(i + 1.0, s) * 0.34 + segHash(i * 2.0 + 9.0, s) * 0.12;
  float k = 0.04 * (vnoise(vec2(x * 9.0 + s, s * 0.7)) - 0.5);
  float env = 1.0 - smoothstep(0.55, 0.96, abs(x));
  return (mix(y0, y1, f) + k) * env;
}
// Returns signed distance to a sharp tapered crack branch (wide at root a, razor-thin at tip b).
float sdTaperBranch(vec2 p, vec2 a, vec2 b, float wRoot) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float len2 = max(dot(ba, ba), 0.0001);
  float h = clamp(dot(pa, ba) / len2, 0.0, 1.0);
  // Subtle angular kink mid-branch so branches look brittle, not ruled.
  vec2 nrm = vec2(-ba.y, ba.x) / sqrt(len2);
  float kink = (0.5 - abs(h - 0.5)) * 0.16;
  vec2 q = pa - ba * h - nrm * kink;
  float w = wRoot * (1.0 - h) * (1.0 - 0.35 * h);
  return length(q) - w;
}
// Evaluates signed distance to the full tapered main crack + 5 sharp tributary cracks.
float crackSigned(vec2 uv, float aspect, float open, float gap, float s, out float edgeDist) {
  float reach = 0.86 * open;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float cx = clamp(uv.x, -reach, reach);
  float cy = crackSpine(cx, s);
  float dCenter = length(vec2((uv.x - cx) * aspect, uv.y - cy));

  // Main fissure widens organically at the middle and tapers to razor-sharp points at both tips.
  float along = clamp(abs(uv.x) / max(reach, 0.01), 0.0, 1.0);
  float taperMain = (1.0 - along * along) * (1.0 - 0.25 * along);
  float rough = 0.84 + 0.32 * vnoise(vec2(uv.x * 11.0 + s, uv.y * 9.0 - s));
  float minW = PIXEL > 0.0 ? PIXEL * 0.75 : 0.004;
  float wMain = max(minW, gap * taperMain * open * rough);
  float dMain = dCenter - wMain;

  float bOpen = smoothstep(0.18, 0.85, open);
  float bw = gap * 0.58 * bOpen;

  float bx0 = -0.52 + 0.07 * segHash(10.0, s);
  vec2 a0 = vec2(bx0 * aspect, crackSpine(bx0, s));
  vec2 e0 = a0 + vec2(-0.32, 0.44 + 0.14 * segHash(1.0, s)) * bOpen;
  float d0 = sdTaperBranch(p, a0, e0, bw * 0.9);

  float bx1 = -0.2 + 0.07 * segHash(11.0, s);
  vec2 a1 = vec2(bx1 * aspect, crackSpine(bx1, s));
  vec2 e1 = a1 + vec2(0.22, -0.46 - 0.14 * segHash(2.0, s)) * bOpen;
  float d1 = sdTaperBranch(p, a1, e1, bw);

  float bx2 = 0.08 + 0.07 * segHash(12.0, s);
  vec2 a2 = vec2(bx2 * aspect, crackSpine(bx2, s));
  vec2 e2 = a2 + vec2(0.3, 0.48 + 0.14 * segHash(3.0, s)) * bOpen;
  float d2 = sdTaperBranch(p, a2, e2, bw);

  float bx3 = 0.36 + 0.07 * segHash(13.0, s);
  vec2 a3 = vec2(bx3 * aspect, crackSpine(bx3, s));
  vec2 e3 = a3 + vec2(0.24, -0.42 - 0.12 * segHash(4.0, s)) * bOpen;
  float d3 = sdTaperBranch(p, a3, e3, bw * 0.92);

  float bx4 = 0.58 + 0.05 * segHash(14.0, s);
  vec2 a4 = vec2(bx4 * aspect, crackSpine(bx4, s));
  vec2 e4 = a4 + vec2(0.28, 0.34 + 0.12 * segHash(5.0, s)) * bOpen;
  float d4 = sdTaperBranch(p, a4, e4, bw * 0.78);

  float dBr = min(min(min(d0, d1), min(d2, d3)), d4);
  float dAll = bOpen > 0.02 ? min(dMain, dBr) : dMain;
  edgeDist = max(dAll, 0.0);
  return dAll;
}
`;

export const frostCrackCrust = defineShape({
  name: 'frost-crack-crust',
  about: 'Angular fractured rock and frosted rime plates bordering a jagged tapered crack.',
  thin: '',
  params: { open: 1, gap: 0.14, crust: 0.5, aspect: 1.7 },
  glsl: `${CRACK_HELPERS}
vec4 shape(vec2 uv) {
  if (p_open <= 0.005) return vec4(0.0);
  float s = floor(PLAY * 48.0);
  float edgeD = 0.0;
  float dSeam = crackSigned(uv, p_aspect, p_open, p_gap, s, edgeD);

  // Organic jagged fractured stone/ice apron around the crack, never touching quad borders.
  vec2 wp = vec2(uv.x * p_aspect, uv.y);
  float n1 = fbm(wp * 2.4 + vec2(s * 0.19, -s * 0.13)) - 0.5;
  float n2 = vnoise(wp * 5.8 + vec2(-s * 0.23, s * 0.31)) - 0.5;
  float tipEnv = 1.0 - smoothstep(0.42, 0.9, abs(uv.x));
  float yEnv = 1.0 - smoothstep(0.58, 0.9, abs(uv.y));
  float crustW = (0.12 + 0.42 * p_crust) * (0.4 + 0.6 * tipEnv) * yEnv * smoothstep(0.0, 0.32, p_open);
  float dOuter = edgeD - crustW * (0.78 + 0.55 * n1 + 0.22 * n2);

  // Split the crust cleanly along the tapered open crack.
  float dPlate = max(dOuter, -dSeam);

  // Diagonal angular slate/frost facets (rotated 35 deg + warped so they read as shattered rock, never tiles).
  vec2 rp = rot2(0.62) * wp * 3.1 + vec2(n1 * 1.15, n2 * 0.85);
  vec2 cid = floor(rp);
  vec2 cf = fract(rp);
  float facet = hash21(mod(cid + vec2(s, s * 0.5), 64.0));
  float shardSeam = min(min(cf.x, 1.0 - cf.x), min(cf.y, 1.0 - cf.y));
  float hairline = 1.0 - smoothstep(0.015, 0.065, shardSeam);

  // Crisp frost-rime lip hugging the fractured crack edge.
  float rimeLip = 1.0 - smoothstep(0.0, 0.048 + 0.055 * p_crust, edgeD);

  // c0 = secondary (fractured rock/crust), c1 = primary (frosted surface coating), c2 = accent (bright rime lip).
  vec3 slab = mix(c0 * 0.78, c1, 0.16 + 0.58 * facet);
  slab = mix(slab, c0 * 0.48, hairline * 0.62);
  slab = mix(slab, c2, rimeLip * 0.82);

  float a = fillw(dPlate, 0.035);
  float edgeFade = 1.0 - smoothstep(0.84, 0.97, max(abs(uv.x), abs(uv.y)));
  vec3 col = inked(slab, dPlate);
  if (EDGE > 0.2) {
    a *= 0.86 * (0.74 + 0.26 * facet);
  }
  return vec4(col, a * edgeFade);
}`,
});

export const frostCrackSeam = defineShape({
  name: 'frost-crack-seam',
  about: 'A jagged razor-tapered branching crack revealing a glowing or dyed interior with sharp edges.',
  thin: '',
  params: { open: 1, gap: 0.14, aspect: 1.7, pulse: 0.5 },
  glsl: `${CRACK_HELPERS}
vec4 shape(vec2 uv) {
  if (p_open <= 0.005) return vec4(0.0);
  float s = floor(PLAY * 48.0);
  float edgeD = 0.0;
  float dSeam = crackSigned(uv, p_aspect, p_open, p_gap, s, edgeD);

  // Depth inside the crack: 0 at outer crack rim, 1 at deepest core spine.
  float depth = clamp(-dSeam / max(p_gap * 0.72, 0.012), 0.0, 1.0);
  float spine = smoothstep(0.45, 0.95, depth);
  float rimWall = 1.0 - smoothstep(0.0, 0.38, depth);

  // c0 = accent (revealed glowing crevice / bright dye), c1 = secondary (shadowed crevice wall), c2 = core/hot spine.
  vec3 col = mix(c0, c1 * 0.58, rimWall * 0.68);
  col = mix(col, c2, spine * (0.48 + 0.42 * p_pulse));

  float body = fillw(dSeam, 0.025);
  float a = body;
  if (EDGE > 0.2) {
    float glowBand = halo(max(dSeam, 0.0), p_gap * 1.15 + 0.045) * (0.34 + 0.24 * p_pulse);
    a = max(body, glowBand);
    col = mix(c0, col, body);
  } else {
    col = inked(col, dSeam);
  }
  float edgeFade = 1.0 - smoothstep(0.88, 0.98, max(abs(uv.x), abs(uv.y)));
  return vec4(col, a * edgeFade);
}`,
});

export const driftingCrackMist = defineShape({
  name: 'drifting-crack-mist',
  about: 'Billowing cold frost mist welling out of a jagged crack and drifting sideways in airy curls.',
  thin: '',
  params: { drift: 0, open: 1, density: 1, aspect: 1.4, baseY: -0.62 },
  glsl: `${CRACK_HELPERS}
vec4 shape(vec2 uv) {
  if (p_density <= 0.005 || p_open <= 0.005) return vec4(0.0);
  float s = floor(PLAY * 48.0);
  float cy = p_baseY + crackSpine(uv.x, s) * 0.28;
  float h = uv.y - cy;

  // Shear coordinates smoothly rightward as cold vapour rises and drifts downstream.
  float rise = clamp(h / 1.45, 0.0, 1.0);
  float sx = uv.x - rise * (0.28 + 0.26 * min(p_drift, 1.6));

  vec2 q1 = vec2(sx * 2.1 - p_drift * 1.35 + s * 0.13, h * 1.9 - p_drift * 0.45);
  vec2 q2 = vec2(sx * 4.1 - p_drift * 2.2 - s * 0.17, h * 3.2 - p_drift * 0.72);
  float f1 = fbm(q1);
  float f2 = vnoise(q2);
  float billow = f1 * 0.68 + f2 * 0.32;

  // Organic billowing plume volume rising from the fissure and thinning into drifting tendrils above.
  float horiz = 1.0 - smoothstep(0.32, 0.88, abs(sx - 0.06 * min(p_drift, 1.5)));
  float topEdge = (0.42 + 0.92 * billow) * horiz * p_density;
  float dCeiling = h - topEdge;
  float dFloor = -0.08 - h - 0.1 * (f2 - 0.5);
  // Carve airy pockets into the upper drifting mist so it reads as wispy vapour, not a solid slab.
  float pocket = (0.44 - billow) * 0.72 * smoothstep(0.18, 0.82, rise);
  float d = max(max(dCeiling, dFloor), pocket);

  float sideFade = 1.0 - smoothstep(0.68, 0.96, abs(uv.x));
  float topFade = 1.0 - smoothstep(0.55, 0.94, uv.y);
  float baseFade = smoothstep(-0.18, 0.12, h + 0.08 * (f1 - 0.5));
  float mask = sideFade * topFade * baseFade * p_open;

  // c0 = primary (cold frost mist), c1 = secondary (deep underside near crack), c2 = accent (lit upper curl).
  float crest = smoothstep(0.08, 0.88, rise + 0.32 * (f1 - 0.45));
  vec3 col = mix(c1, c0, 0.28 + 0.62 * crest);
  col = mix(col, c2, smoothstep(0.36, 0.82, crest + 0.35 * (f2 - 0.45)) * 0.68);

  float a = fillw(d, 0.14) * mask;
  if (EDGE > 0.2) {
    float softCloud = halo(max(d, 0.0), 0.28) * mask;
    a = (0.42 * a + 0.58 * softCloud) * (0.52 + 0.58 * billow) * p_density;
  } else {
    col = inked(col, d);
    a *= smoothstep(0.16, 0.4, p_density);
  }
  return vec4(col, clamp(a, 0.0, 1.0));
}`,
});
