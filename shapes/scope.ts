import { defineShape } from '../core/define.ts';

/**
 * Shared scope circle helper: round screen coordinates shifted by the breathing figure-eight sway (p_sx, p_sy)
 * and the effective clear view radius scaled by p_open (1 while active, expanding outward past corners on stop).
 */
const SCOPE_UTIL = `vec2 scopeCoord(vec2 uv) {
  return (uv - ANCHOR) * vec2(ASPECT, 1.0) - vec2(p_sx, p_sy);
}
float scopeRad() {
  return p_radius * p_open;
}
`;

/**
 * The outer scope housing mask: covers everything outside the round clear view in dark matte ink subtly tinted
 * toward c1 (secondary), or a sleek three-band machined optical housing (c2 accent collar, c0 primary body,
 * c1 secondary outer barrel) when recoloured. Higher p_zoom tightens the inner eye-relief shadow edge.
 */
export const scopeMask = defineShape({
  name: 'scope-mask',
  about: 'Whole-screen rifle scope housing mask around a round clear view; tightens edge with zoom and opens outward via open.',
  params: { radius: 0.68, open: 1, sx: 0, sy: 0, zoom: 0.45, tint: 0.1, recol: 0, px: 0 },
  glsl: `${SCOPE_UTIL}
vec4 shape(vec2 uv) {
  vec2 q = scopeCoord(uv);
  float r = scopeRad();
  float dist = length(q);
  float hard = step(0.5, p_px);

  // Inner optical shadow feather tightens sharply as zoom increases (0 wide soft eye-relief, 1 crisp tight ring).
  float feather = mix(0.11, 0.022, clamp(p_zoom, 0.0, 1.0));
  float softMask = smoothstep(r - feather, r + 0.008, dist);
  float eyeShadow = smoothstep(r - feather * 2.1, r, dist) * mix(0.30, 0.54, clamp(p_zoom, 0.0, 1.0));
  float maskA = mix(clamp(max(softMask, eyeShadow), 0.0, 1.0), step(r, dist), hard);

  // Default theme: sleek dark matte optic housing subtly tinted by p_tint toward c1 (secondary).
  float outerBand = smoothstep(r + 0.30, r + 0.52, dist);
  vec3 darkCol = mix(INK, c1, p_tint * (0.65 + 0.35 * outerBand));

  // Recoloured (p_recol > 0.5): machined optical housing using all three roles — c2 (accent) inner collar framing
  // the glass, c0 (primary) main housing ring, and c1 (secondary) outer barrel — at rich optical contrast so every
  // colour of a 2- or 3-colour list reads clearly over both dark and light backdrops.
  float collarBand = 1.0 - smoothstep(r + 0.09, r + 0.17, dist);
  vec3 bodyCol = mix(c0, c1, outerBand);
  vec3 reCol = mix(bodyCol, c2, collarBand) * 0.78;
  vec3 col = p_recol > 0.5 ? reCol : darkCol;
  return vec4(col, maskA);
}`,
});

/**
 * The machined optical bezel ring framing the clear view, with subtle radial degree notches around the rim
 * and an inner optical coating lip. Uses c0 (accent), c1 (primary) and c2 (secondary).
 */
export const scopeBezel = defineShape({
  name: 'scope-bezel',
  about: 'Machined optical bezel ring with degree notches framing the scope view; expands outward with open.',
  params: { radius: 0.68, open: 1, sx: 0, sy: 0, rim: 0.038, zoom: 0.45, px: 0 },
  glsl: `${SCOPE_UTIL}
vec4 shape(vec2 uv) {
  vec2 q = scopeCoord(uv);
  float r = scopeRad();
  float dist = length(q);
  float hard = step(0.5, p_px);
  float w = p_rim * (UNIT > 0.0 ? UNIT * 4.0 : 1.0);

  // Outer machined bevel ring sitting right on the mask boundary.
  float dRim = dist - (r + w * 0.42);
  float ringCov = mix(stroke(dRim, w * 0.52), step(abs(dRim), max(w * 0.48, 0.85 * PIXEL)), hard);

  // Inner luminous optical coating band inside the glass edge.
  float lipW = w * 0.42;
  float dLip = dist - (r - lipW * 0.55);
  float lipCov = mix(stroke(dLip, lipW), step(abs(dLip), max(lipW * 0.9, 0.75 * PIXEL)), hard);

  // 12 crisp radial turret/compass notch pips + fine outer calibration ring around the bezel collar.
  float ang = atan(q.y, q.x + 1e-5);
  float seg = abs(fract((ang / 6.2831853) * 12.0 + 0.5) - 0.5) * 2.0;
  float notchBand = mix(stroke(dist - (r + w * 1.05), w * 0.30), step(abs(dist - (r + w * 1.05)), max(w * 0.26, 0.75 * PIXEL)), hard);
  float notchArc = mix(1.0 - smoothstep(0.16, 0.26, seg), step(seg, 0.22), hard);
  float notches = notchBand * notchArc;
  float collarRing = mix(stroke(dist - (r + w * 1.52), w * 0.16), step(abs(dist - (r + w * 1.52)), max(w * 0.16, 0.65 * PIXEL)), hard) * 0.82;

  // Inner metallic shading: c2 outer barrel bevel, c1 middle body, c0 (accent) inner coating, notches & collar ring.
  float bevelT = clamp((dRim / max(w, 0.001)) + 0.5, 0.0, 1.0);
  vec3 rimCol = mix(c1, c2, bevelT);
  float accentMix = clamp(lipCov * 0.96 + notches * 0.98 + collarRing, 0.0, 1.0);
  vec3 col = mix(rimCol, c0, accentMix);
  float cov = clamp(max(max(ringCov * 0.92, lipCov * 0.94), max(notches * 0.92, collarRing)), 0.0, 1.0);
  return vec4(col, cov);
}`,
});

/**
 * Sniper crosshair reticle clipped cleanly inside the circular glass view: fine hairline crosshairs,
 * bolder outer duplex posts, periodic mil-dot range ticks (O(1), loop-free) and an illuminated aiming dot.
 */
export const scopeReticle = defineShape({
  name: 'scope-reticle',
  about: 'Thin sniper crosshair with duplex outer posts, range ticks and illuminated centre dot clipped inside the scope view.',
  params: { radius: 0.68, open: 1, sx: 0, sy: 0, thick: 1, ticks: 4, zoom: 0.45, px: 0 },
  glsl: `${SCOPE_UTIL}
vec4 shape(vec2 uv) {
  vec2 q = scopeCoord(uv);
  float r = scopeRad();
  float dist = length(q);
  float hard = step(0.5, p_px);

  // Strictly clipped inside the clear circular view.
  float inside = mix(1.0 - smoothstep(r - 0.015, r + 0.002, dist), step(dist, r), hard);
  if (inside < 0.005) return vec4(c0, 0.0);

  vec2 aq = abs(q);
  float unitScale = UNIT > 0.0 ? clamp(UNIT * 4.0, 0.5, 2.2) : 1.0;
  float wireW = 0.0062 * p_thick * unitScale;
  float postW = 0.0155 * p_thick * unitScale;
  float pixWire = max(wireW * 0.85, 0.52 * PIXEL);
  float pixPost = max(postW * 0.85, 0.95 * PIXEL);

  // Fine hairline wires with a small open gap right around the target centre so the aiming dot pops cleanly.
  float gap = 0.042;
  float postStart = r * mix(0.66, 0.56, clamp(p_zoom, 0.0, 1.0));
  float wireH = mix(stroke(aq.y, wireW), step(aq.y, pixWire), hard) * step(gap, aq.x);
  float wireV = mix(stroke(aq.x, wireW), step(aq.x, pixWire), hard) * step(gap, aq.y);
  float postH = mix(stroke(aq.y, postW), step(aq.y, pixPost), hard) * step(postStart, aq.x);
  float postV = mix(stroke(aq.x, postW), step(aq.x, pixPost), hard) * step(postStart, aq.y);
  float wires = max(wireH, wireV);
  float posts = max(postH, postV);

  // Periodic mil-dot range ticks along all four arms strictly outside the central gap (O(1) math, zero loops).
  float tickCov = 0.0;
  if (p_ticks >= 0.5) {
    float tickStart = gap + 0.025;
    float span = max(0.08, postStart - tickStart - 0.02);
    float spacing = span / p_ticks;
    // Horizontal arm ticks
    float relX = aq.x - tickStart;
    float idxX = clamp(floor(relX / spacing + 0.5), 0.0, p_ticks - 1.0);
    float dxTick = abs(relX - idxX * spacing);
    float majorX = step(0.5, fract(idxX * 0.5 + 0.25));
    float tickLenX = mix(0.022, 0.038, majorX) * (0.75 + 0.25 * p_thick);
    float tx = mix(stroke(dxTick, wireW * 1.15), step(dxTick, pixWire), hard) * step(aq.y, tickLenX) * step(tickStart - 0.008, aq.x);
    // Vertical arm ticks (bullet-drop stadia)
    float relY = aq.y - tickStart;
    float idxY = clamp(floor(relY / spacing + 0.5), 0.0, p_ticks - 1.0);
    float dyTick = abs(relY - idxY * spacing);
    float majorY = step(0.5, fract(idxY * 0.5 + 0.25));
    float tickLenY = mix(0.024, 0.044, majorY) * (0.75 + 0.25 * p_thick);
    float ty = mix(stroke(dyTick, wireW * 1.15), step(dyTick, pixWire), hard) * step(aq.x, tickLenY) * step(tickStart - 0.008, aq.y);
    tickCov = max(tx, ty);
  }

  // Subtle rangefinder stadia arc brackets in the four quadrants (omitted in pixel themes to keep pixel center uncluttered).
  float stadiaR = r * 0.42;
  float ang = atan(q.y, q.x + 1e-5);
  float arcMask = step(0.62, abs(sin(ang * 2.0))) * step(0.28, abs(cos(ang)));
  float stadia = (1.0 - hard) * stroke(dist - stadiaR, wireW * 1.0) * arcMask * 0.72;

  // Crisp illuminated centre aiming dot.
  float dotR = 0.016 * (0.7 + 0.3 * p_thick) * unitScale;
  float aimDot = mix(fillw(dist - dotR, 0.12), step(dist, max(dotR * 0.8, 0.85 * PIXEL)), hard);

  // Colour split: duplex posts in c2 (secondary), fine wires in c1 (primary), ticks/stadia/aim dot in c0 (accent).
  vec3 lineCol = mix(c1, c2, clamp(posts, 0.0, 1.0));
  float accentMark = clamp(max(max(tickCov, aimDot), stadia), 0.0, 1.0);
  vec3 col = mix(lineCol, c0, accentMark);
  float cov = clamp(max(max(wires * 0.94, posts * 0.98), accentMark * 0.98), 0.0, 1.0) * inside;
  return vec4(col, cov);
}`,
});

/**
 * Faint optical lens glint drifting smoothly along the curved inner edge of the scope glass, paired with a
 * delicate opposing secondary rim sheen. Uses c0 (accent), c1 (primary) and c2 (secondary).
 */
export const scopeGlint = defineShape({
  name: 'scope-glint',
  about: 'Faint curved optical lens glint drifting across the edge of the scope glass.',
  params: { radius: 0.68, open: 1, sx: 0, sy: 0, angle: 0.7, strength: 0.65, px: 0 },
  glsl: `${SCOPE_UTIL}
vec4 shape(vec2 uv) {
  if (p_strength < 0.005) return vec4(c0, 0.0);
  vec2 q = scopeCoord(uv);
  float r = scopeRad();
  float dist = length(q);
  float hard = step(0.5, p_px);

  float inside = mix(1.0 - smoothstep(r - 0.012, r + 0.004, dist), step(dist, r), hard);
  if (inside < 0.005) return vec4(c0, 0.0);

  // Normalized radial position inside the lens (0 centre .. 1 glass edge).
  float rn = dist / max(r, 0.001);
  vec2 dir1 = vec2(cos(p_angle), sin(p_angle));
  vec2 dir2 = -dir1;
  vec2 unitQ = q / max(dist, 0.0001);

  // Primary drifting crescent reflection hugging the outer edge of the glass.
  float align1 = max(0.0, dot(unitQ, dir1));
  float rimBand1 = smoothstep(0.68, 0.89, rn) * (1.0 - smoothstep(0.94, 1.0, rn));
  float arc1 = pow(align1, 3.6) * rimBand1;

  // Narrower crisp specular glint highlight riding along the centre of the primary crescent.
  float specBand = smoothstep(0.79, 0.88, rn) * (1.0 - smoothstep(0.91, 0.97, rn));
  float spec1 = pow(align1, 8.0) * specBand;

  // Faint opposing secondary internal-lens reflection on the opposite edge.
  float align2 = max(0.0, dot(unitQ, dir2));
  float rimBand2 = smoothstep(0.74, 0.89, rn) * (1.0 - smoothstep(0.94, 1.0, rn));
  float arc2 = pow(align2, 5.5) * rimBand2 * 0.42;

  // Subtle curved anti-reflective lens coating sheen around the inner glass edge.
  float edgeSheen = smoothstep(0.66, 0.98, rn) * 0.24;

  float rawA = (arc1 * 0.72 + spec1 * 0.58 + arc2 * 0.48 + edgeSheen) * p_strength;
  // Pixel theme: sleek single-band crescent highlight along the glass edge without chunky blobs.
  float pixA = step(0.34, rawA) * 0.72;
  float alpha = clamp(mix(rawA, pixA, hard), 0.0, 0.88) * inside;

  vec3 baseCol = mix(c0, c2, clamp((1.0 - arc1) * 0.25, 0.0, 0.35));
  vec3 col = mix(baseCol, c1, clamp(spec1 * 0.55, 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
