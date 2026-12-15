// Shapes for nature.overgrown-city-vine-reclaim: a dead iron gasworks lattice tower with oxidized rust patina,
// and a climbing helical ivy spiral whose curved botanical leaves unfurl rung by rung in pale flashes.
import { defineShape } from '../core/define.ts';

/**
 * Tapered iron framework of an abandoned gasworks tower: vertical stanchions, horizontal rungs,
 * crisp diagonal bracing (omitted at pixel-art scale so the silhouette stays legible), and a weathered
 * rust patina that deepens as climbing vines pass over each rung.
 * c0: iron lattice body (secondary), c1: rust oxidation tint (accent), c2: moss/vine shadow stain (primary).
 */
export const gasworksLattice = defineShape({
  name: 'gasworks-lattice',
  about: 'An industrial iron gasworks tower framework with horizontal rungs, cross-bracing and weathered rust patina.',
  params: {
    rungs: 6,
    rust: 1,
    climb: 1,
    barW: 0.044,
    pulse: 1,
  },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  float y01 = clamp((uv.y + 0.90) / 1.80, 0.0, 1.0);
  float inY = step(-0.92, uv.y) * step(uv.y, 0.92);
  float halfW = mix(0.66, 0.42, y01);

  float w = max(p_barW, PIXEL * 1.0);
  // Two bold tapered outer vertical iron stanchions.
  float dOuter = min(abs(uv.x + halfW), abs(uv.x - halfW)) - w * 0.68;
  dOuter = max(dOuter, abs(uv.y) - 0.90);

  // Horizontal gasworks rungs evenly spaced along the tower height.
  float rungs = max(3.0, floor(p_rungs + 0.5));
  float bayY = y01 * rungs;
  float cellF = fract(bayY) - 0.5;
  float rungDist = abs(abs(cellF) - 0.5) * (1.80 / rungs);
  float dRung = max(rungDist - w * 0.58, abs(uv.x) - halfW - w * 0.42);

  // Diagonal X-bracing struts inside each bay (skipped in chunky pixel art so rungs & vines read crisply).
  float dFrame = min(dOuter, dRung);
  if (PIXEL <= 0.0) {
    float bayNormX = uv.x / max(halfW, 0.12);
    float bayNormY = (fract(bayY) - 0.5) * 2.0;
    float dDiagA = abs(bayNormX - bayNormY) * halfW * 0.58;
    float dDiagB = abs(bayNormX + bayNormY) * halfW * 0.58;
    float dBrace = max(min(dDiagA, dDiagB) - w * 0.32, max(abs(uv.x) - halfW, abs(uv.y) - 0.89));
    dFrame = min(dFrame, dBrace);
  }

  // Industrial crown rim at the top and heavy iron footing plinth at the base.
  float dCap = max(abs(uv.y - 0.88) - w * 0.82, abs(uv.x) - halfW * 1.18);
  float dFoot = max(abs(uv.y + 0.88) - w * 0.85, abs(uv.x) - halfW * 1.16);
  dFrame = min(dFrame, min(dCap, dFoot));

  // Cut cleanly by climb progress (0..1) for bottom-up intro and top-down release retraction.
  float topLimit = -0.92 + 1.86 * clamp(p_climb, 0.0, 1.0);
  dFrame = max(dFrame, uv.y - topLimit);

  float body = fillw(dFrame, 0.20) * inY * step(0.04, p_climb);

  // Oxidized rust patina concentrated at the rung joints while keeping the weathered iron body (c0) prominent.
  vec2 rUv = uv * vec2(4.8, 7.2) + vec2(fract(PLAY * 4.7) * 5.0, fract(PLAY * 8.3) * 5.0);
  float nRust = fbm(rUv);
  float jointNear = 1.0 - smoothstep(0.0, 0.14, rungDist);
  float rustAmt = clamp((nRust * 0.40 + jointNear * 0.48) * 0.54 * p_rust, 0.0, 0.78);

  // Seamless periodic growth wave climbing up the tower deepens the rust beneath new foliage.
  float wavePos = fract(U * max(1.0, floor(p_pulse + 0.5)) + fract(PLAY * 2.9));
  float distWave = abs(y01 - wavePos);
  distWave = min(distWave, 1.0 - distWave);
  float waveBand = exp(-distWave * distWave * 36.0);

  vec3 ironCol = mix(c0, c1, rustAmt);
  ironCol = mix(ironCol, c2, clamp(waveBand * 0.22, 0.0, 0.3));
  ironCol *= 0.88 + 0.12 * (1.0 - waveBand * 0.45);

  float inkD = dFrame * max(1.0, 0.14 / max(w, 0.006));
  vec3 finalRgb = inked(ironCol, inkD);
  // Subtle glow around the iron girders on soft themes so the secondary framework stays rich over dark backdrops.
  float frameHalo = EDGE > 0.2
    ? EDGE * 0.28 * halo(max(dFrame, 0.0), w * 1.6 + 0.025) * inY * step(0.04, p_climb) * (1.0 - smoothstep(0.88, 1.0, max(abs(uv.x), abs(uv.y))))
    : 0.0;
  float cover = clamp(max(body, frameHalo), 0.0, 1.0);
  vec3 rgb = mix(c0, finalRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Climbing helical ivy spiral with curved, pointed botanical leaves jutting naturally past the tower edges.
 * Evaluates both the current cell and nearest vertical neighbour so leaves never clip flat at cell borders.
 * c0: lush ivy vine & leaves (primary), c1: sunlit leaf rim / warm highlight (accent), c2: pale unfurling leaf flash (core).
 */
export const ivySpiralCanopy = defineShape({
  name: 'ivy-spiral-canopy',
  about: 'A climbing spiral ivy vine with curved pointed leaves that unfurl in bright flashes rung by rung up a tower.',
  params: {
    turns: 3,
    width: 0.068,
    climb: 1,
    pulseCount: 1,
    flashBoost: 1,
    phase: 0,
    aspect: 0.8,
  },
  thin: '',
  glsl: `// Smooth curved almond/vesica leaf SDF oriented along +x with pointed base & tip.
float ivyLeafSdf(vec2 p, float len, float wide) {
  vec2 q = vec2(p.x - len * 0.45, p.y);
  // Two intersecting circles produce a clean, sharp-tipped botanical leaf silhouette.
  float r = (len * len + wide * wide) / max(2.0 * wide, 0.001);
  float off = r - wide;
  float dTop = length(vec2(q.x, abs(q.y) + off)) - r;
  return dTop;
}

float evalLeafPair(vec2 uv, float idx, float leafFreq, float turns, float ph, float wBase, float surgeY, float flashBoost, float asp) {
  float cellY = (idx + 0.5) / leafFreq;
  if (cellY < 0.02 || cellY > 0.98) return 1.0;
  float worldY = -0.88 + cellY * 1.76;
  float halfW = mix(0.70, 0.46, cellY);
  float ang = cellY * turns * 6.2831853 + ph;
  float cx1 = halfW * sin(ang);
  float cx2 = halfW * 0.88 * sin(ang + 3.14159265);
  float side = mod(abs(idx), 2.0) < 0.5 ? 1.0 : -1.0;

  // Leaves swell gently as the upward unfurling surge passes their rung.
  float cdy = abs(cellY - surgeY);
  cdy = min(cdy, 1.0 - cdy);
  float lSurge = exp(-cdy * cdy * 42.0) * flashBoost;
  float lLen = min(wBase * (2.35 + 0.55 * lSurge), 0.30);
  float lWide = lLen * 0.44;

  // Aspect-corrected local space keeps leaves true curved almond shapes at any tower width/height.
  vec2 p1 = vec2((uv.x - cx1) * asp, uv.y - worldY);
  // Angle leaf outward and slightly upward along the climbing stem.
  vec2 r1 = rot2(side * 0.42) * vec2(p1.x * side, p1.y);
  float d1 = ivyLeafSdf(r1, lLen, lWide);

  vec2 p2 = vec2((uv.x - cx2) * asp, uv.y - (worldY + 0.025));
  vec2 r2 = rot2(-side * 0.48) * vec2(-p2.x * side, p2.y);
  float d2 = ivyLeafSdf(r2, lLen * 0.78, lWide * 0.8);
  return min(d1, d2);
}

vec4 shape(vec2 uv) {
  float y01 = clamp((uv.y + 0.88) / 1.76, 0.0, 1.0);
  float halfW = mix(0.70, 0.46, y01);
  float turns = max(1.0, p_turns);
  float ph = fract(p_phase) * 6.2831853;
  float asp = max(p_aspect, 0.35);

  // Primary helical vine wrapping around the tower + secondary counter-twined tendril.
  float ang1 = y01 * turns * 6.2831853 + ph;
  float ang2 = y01 * turns * 6.2831853 + ph + 3.14159265;
  float x1 = halfW * sin(ang1);
  float x2 = halfW * 0.88 * sin(ang2);

  // Analytical slope normalization, bounded outside tower width so halos never smear horizontally.
  float dxdY1 = (halfW * turns * 6.2831853 / 1.76) * cos(ang1);
  float dxdY2 = (halfW * 0.88 * turns * 6.2831853 / 1.76) * cos(ang2);
  float outX = max(0.0, abs(uv.x) - halfW);
  float dVine1 = max(abs(uv.x - x1) * inversesqrt(1.0 + min(dxdY1 * dxdY1, 12.0)), outX);
  float dVine2 = max(abs(uv.x - x2) * inversesqrt(1.0 + min(dxdY2 * dxdY2, 12.0)), outX);

  float wBase = max(p_width, PIXEL * 1.0);
  float stemWave = 0.88 + 0.12 * sin(ang1 * 3.0);
  float dStem1 = dVine1 - wBase * 0.46 * stemWave;
  float dStem2 = dVine2 - wBase * 0.30;

  // Seamless periodic growth surge climbing up the tower (whole pulseCount per period).
  float pulses = max(1.0, floor(p_pulseCount + 0.5));
  float surgeY = fract(U * pulses + fract(PLAY * 2.9));

  // Evaluate both current and nearest vertical neighbour cell so curved leaves never clip flat at cell seams.
  float leafFreq = turns * 3.4;
  float fy = y01 * leafFreq;
  float idxA = floor(fy);
  float idxB = idxA + (fract(fy) < 0.5 ? -1.0 : 1.0);
  float dLeafA = evalLeafPair(uv, idxA, leafFreq, turns, ph, wBase, surgeY, p_flashBoost, asp);
  float dLeafB = evalLeafPair(uv, idxB, leafFreq, turns, ph, wBase, surgeY, p_flashBoost, asp);

  float dAllLeaves = min(dLeafA, dLeafB);
  float dAllStems = min(dStem1, dStem2);
  float dTotal = min(dAllStems, dAllLeaves);

  // Clean bottom-up climb and top-down retraction cutoff.
  float topCut = -0.90 + 1.84 * clamp(p_climb, 0.0, 1.0);
  dTotal = max(dTotal, max(abs(uv.y) - 0.92, uv.y - topCut));

  float body = fillw(dTotal, 0.22) * step(0.04, p_climb);

  // Pale-green unfurling flash where the surge wave meets the leaves, plus the climbing tip during intro.
  float dy = abs(y01 - surgeY);
  dy = min(dy, 1.0 - dy);
  float unfurlFlash = exp(-dy * dy * 44.0) * p_flashBoost;
  float tipDist = abs(uv.y - topCut);
  float tipFlash = (1.0 - smoothstep(0.95, 1.0, p_climb)) * exp(-tipDist * tipDist * 32.0);
  float flash = clamp(unfurlFlash + tipFlash, 0.0, 1.0);

  // Tight organic glow hugging only the vines and unfurling leaves, faded smoothly inside quad bounds.
  float quadEdge = 1.0 - smoothstep(0.86, 1.0, max(abs(uv.x), abs(uv.y)));
  float haloAmt = EDGE > 0.2
    ? EDGE * 0.42 * (0.35 + 0.65 * flash) * halo(max(dTotal, 0.0), wBase * 1.55 + 0.032) * quadEdge
    : 0.0;
  float cover = clamp(max(body, haloAmt), 0.0, 1.0);

  // Colour zones: rich primary ivy stems/leaves, sunlit accent margins, bright core unfurling leaf flashes.
  float isLeaf = 1.0 - smoothstep(-0.01, 0.01, dAllLeaves - dAllStems);
  float depthShade = 0.82 + 0.18 * smoothstep(-0.4, 0.6, cos(ang1));
  vec3 col = mix(c0 * depthShade, c1, clamp(isLeaf * 0.34 + flash * 0.26, 0.0, 0.78));
  col = mix(col, c2, clamp(flash * (0.55 + 0.45 * isLeaf), 0.0, 0.94));

  float inkD = dTotal * max(1.0, 0.15 / max(wBase, 0.006));
  vec3 finalRgb = inked(col, inkD);
  vec3 rgb = mix(c1, finalRgb, clamp(body / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});
