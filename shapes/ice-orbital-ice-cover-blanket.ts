// Custom shapes for ice.orbital-ice-cover-blanket: the faceted frozen sea-ice floe, the unrolling reflective foil
// blanket, and the rotating cylindrical payout drum with flanged wheel hubs. All GLSL ES 3.00 and WGSL-portable.
import { defineShape } from '../core/define.ts';

/**
 * Stationary faceted sea-ice floe expanse beneath the unrolling cover: an angular polar ice plate with seeded
 * polygonal coastline facets, crystalline pressure cracks, a frosted bevel rim, and a subtle cool shade footprint
 * cast beneath the unrolled blanket.
 * c0: shaded sea-ice body (secondary), c1: frost facets & crystalline cracks (primary), c2: rim glint & fracture sheen (accent).
 */
export const orbitalIceShelf = defineShape({
  name: 'orbital-ice-shelf',
  about: 'A faceted polar sea-ice floe slab with seeded angular margins, pressure cracks and a blanket shade zone.',
  params: {
    /** Normalized x of the left (drum) margin of the floe in uv (-1..1). */
    x0: -0.84,
    /** Normalized x of the right (far sea) margin of the floe in uv (-1..1). */
    x1: 0.86,
    /** Half-height of the ice floe expanse in uv (0..0.94). */
    halfH: 0.72,
    /** Normalized x of the advancing blanket leading edge (casts a subtle cool shade band behind it). */
    shadeX: 0.2,
    /** Clean open/close scale factor 0..1 (reduces area smoothly to 0 for flat themes). */
    open: 1,
    /** 1 for flat/solid themes (no see-through fill), 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float floeOctagon(vec2 p, vec2 b, float chamfer) {
  vec2 q = abs(p) - b;
  float boxD = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  // Chamfered diagonal corners for a sharp angular sea-ice floe silhouette.
  float diagD = (abs(p.x) / max(b.x, 1e-4) + abs(p.y) / max(b.y, 1e-4) - (2.0 - chamfer)) * min(b.x, b.y) * 0.7071;
  return max(boxD, diagD);
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.01) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float cx = 0.5 * (p_x0 + p_x1);
  float hw = max(0.05, 0.5 * (p_x1 - p_x0)) * op;
  float hh = max(0.05, p_halfH) * op;

  vec2 p = uv - vec2(cx, 0.0);
  // Seeded angular crystalline edge facets along the floe perimeter so each play seed has a distinct ice shelf.
  float s1 = fract(PLAY * 7.31) * 6.2831853;
  float s2 = fract(PLAY * 13.73) * 6.2831853;
  float ang = atan(p.y, p.x);
  float facet = (abs(sin(ang * 3.0 + s1)) * 0.048 + abs(cos(ang * 5.0 - s2)) * 0.028) * op;
  float d = floeOctagon(p, vec2(hw, hh), 0.3) - facet + 0.026 * op;

  float body = fill(d);
  float glowA = (1.0 - S) * EDGE * 0.32 * halo(max(d, 0.0), 0.13);

  // Seeded angular sea-ice pressure fracture plates (broad enough to read crisply even in pixel themes).
  vec2 rotP = rot2(0.32 + 0.45 * fract(PLAY * 5.17)) * (p * vec2(1.65, 1.95));
  float f1 = abs(fract(rotP.x + 0.25 * abs(fract(rotP.y * 0.65) - 0.5)) - 0.5);
  float f2 = abs(fract(rotP.y - 0.28 * abs(fract(rotP.x * 0.6) - 0.5)) - 0.5);
  float crackD = min(f1, f2) * 0.32;
  float crackW = max(0.011, 0.75 * PIXEL);
  float cracks = stroke(crackD, crackW) * fill(d + 0.05);

  // Crisp crystalline bevel rim around the sea-ice shelf edge.
  float rimW = max(0.028, 0.9 * PIXEL);
  float rim = stroke(d + rimW * 1.1, rimW * 0.65) * fill(d);

  // Shade zone cast by the unrolled orbital cover onto the frozen sea ice behind p_shadeX.
  float shaded = smoothstep(p_shadeX + 0.08, p_shadeX - 0.04, uv.x) * step(p_x0, uv.x);
  float edgeT = smoothstep(-hh * 0.55, -0.02, d);

  // Colouring: deep secondary c0 in shaded ice, frostier c1 toward exposed open sea, crisp c2 rim & cracks.
  vec3 openIce = mix(c0, c1, 0.34 + 0.26 * edgeT);
  vec3 shadedIce = mix(c0, c1, 0.12 + 0.14 * edgeT);
  vec3 col = mix(openIce, shadedIce, shaded * 0.85);
  col = mix(col, c2, cracks * mix(0.42, 0.58, S));
  col = mix(col, c1, rim * mix(0.65, 0.82, S));

  float bodyA = body * mix(0.56, 1.0, S);
  float alpha = clamp(max(bodyA, glowA), 0.0, 1.0) * step(max(0.02, 1.2 * px), min(hw, hh));
  return vec4(inked(col, d), alpha);
}`,
});

/**
 * The unrolling orbital reflective foil blanket: extends smoothly from x0 to x1 (advancing leading edge),
 * with ribbed foil bays anchored to sea-ice coordinates, reinforced accent side hems with lock grommets,
 * a subtle billowing settle ripple behind the leading bar, a sweeping diagonal sky-reflection band, and a
 * weighted leading roller batten bar.
 * c0: main reflective foil (primary), c1: panel seam ribs & drum roll-off shadow (secondary), c2: side hems & leading batten (accent).
 */
export const orbitalCoverSheet = defineShape({
  name: 'orbital-cover-sheet',
  about: 'An unrolling reflective thermal foil cover with ribbed panels, accent hems, sweeping sky sheen and a leading batten bar.',
  params: {
    /** Normalized x of the sheet's left edge in uv (-1..1). */
    x0: -0.72,
    /** Normalized x of the sheet's advancing right (leading) edge in uv (-1..1). */
    x1: 0.72,
    /** Reference anchor x where the drum meets the ice (keeps foil panel seams stationary on the ice). */
    anchorX: -0.72,
    /** Half-height (half width across the sea) of the blanket in uv. */
    halfH: 0.48,
    /** Number of ribbed foil panels across a full sheet span. */
    panels: 6,
    /** Strength and width of the diagonal sky-reflection sheen band (0.25..1.85). */
    sheen: 1,
    /** Phase of the sheen sweep along the sheet (0..1). */
    sheenPos: 0.4,
    /** Settle ripple amplitude behind the leading edge (0 in reduced motion). */
    ripple: 0.02,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
    /** Blend toward bright specular lift (1 full highlight, 0 pure c0/c2 when recoloured alone). */
    specBoost: 1,
  },
  thin: '',
  glsl: `
float sheetBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float span = p_x1 - p_x0;
  float hh = p_halfH;
  if (span <= 0.016 || hh <= 0.016) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float cx = 0.5 * (p_x0 + p_x1);
  float hw = 0.5 * span;

  // Local coordinates along sheet: lx in 0..1 from left edge to leading edge.
  float lx = clamp((uv.x - p_x0) / max(span, 1e-4), 0.0, 1.0);
  float nyRaw = clamp(uv.y / max(hh, 1e-4), -1.0, 1.0);
  // Gentle billow settle wave concentrated inside the interior foil bays while the tensioned side hems stay taut.
  float waveEnv = smoothstep(0.14, 0.84, lx) * (1.0 - smoothstep(0.92, 1.0, lx)) * max(0.0, 1.0 - nyRaw * nyRaw);
  float wave = p_ripple * waveEnv * sin((uv.x - p_x1) * 24.0 + U * 12.566);

  vec2 p = vec2(uv.x - cx, uv.y);
  float cornerR = min(0.036, min(hw, hh) * 0.32);
  float d = sheetBox(p, vec2(hw, hh), cornerR);

  // Subtle cast contact lip ahead/below the blanket in c1 (secondary).
  float dShad = sheetBox(p - vec2(0.022, -0.026), vec2(hw, hh), cornerR);
  float shadA = (1.0 - S) * fill(dShad) * (1.0 - fill(d)) * 0.32;

  float body = fill(d);
  float haloA = (1.0 - S) * EDGE * 0.42 * halo(max(d, 0.0), 0.085);

  float ny = clamp((uv.y - wave * 1.4) / max(hh, 1e-4), -1.0, 1.0);

  // Transverse ribbed foil panels anchored to p_anchorX so panels stay stationary on the ice as the blanket rolls out!
  float totalSpan = max(1.3, abs(p_anchorX) * 2.0);
  float panelCount = max(2.0, floor(p_panels + 0.5));
  float panelCoord = (uv.x - p_anchorX + wave * 0.85) / totalSpan * panelCount;
  float panelFrac = fract(panelCoord);
  float panelId = floor(panelCoord);
  float seamDist = min(panelFrac, 1.0 - panelFrac) * (totalSpan / panelCount);
  float seamW = max(0.013, 0.85 * PIXEL);
  float seam = stroke(seamDist, seamW);

  // Subtle quilted panel camber shading.
  float camber = 0.5 + 0.5 * sin(panelFrac * 3.14159265);
  float altTone = 0.5 + 0.5 * sin(panelId * 2.4 + 0.6);
  float acrossShade = 0.82 + 0.18 * (1.0 - ny * ny);

  // Reinforced top & bottom side hems painted boldly in c2 (accent), with periodic batten lock clips at panel seams.
  float hemH = max(0.056, hh * 0.18);
  float dHem = abs(abs(uv.y) - (hh - hemH * 0.5)) - hemH * 0.5;
  float inHem = fillw(dHem, 0.25) * body;
  float clipMark = step(seamDist, max(0.036, 1.2 * PIXEL)) * inHem;

  // Weighted leading-edge roller batten bar at x = p_x1.
  float barW = min(max(0.055, 1.6 * PIXEL), hw * 0.85);
  float dBar = abs(uv.x - (p_x1 - barW * 0.5)) - barW * 0.5;
  float inBar = fillw(dBar, 0.25) * body;

  // Sweeping diagonal reflective sky-sheen band across the metallic foil bays.
  float sheenBandPos = mix(p_anchorX - 0.18, p_anchorX + totalSpan + 0.22, p_sheenPos);
  float diag = (uv.x - sheenBandPos) + (uv.y - wave) * 0.44;
  float sheenW = 0.1 + 0.08 * clamp(p_sheen, 0.0, 2.0);
  float sheenCore = 1.0 - smoothstep(0.0, sheenW, abs(diag));
  float sheenThin = 1.0 - smoothstep(0.0, sheenW * 0.34, abs(diag - 0.085));
  float sheenAmt = clamp((sheenCore * 0.72 + sheenThin * 0.55) * p_sheen * 0.72, 0.0, 1.0);
  float sheenMask = mix(sheenAmt, step(0.36, sheenAmt) * 0.86, S);

  // Longitudinal centre tension crease.
  float midCrease = stroke(abs(uv.y - wave), max(0.008, 0.65 * PIXEL)) * 0.5;

  // Assemble foil colours from c0 (primary), c1 (secondary), c2 (accent).
  vec3 foil = mix(c1, c0, clamp(0.46 + 0.38 * camber * acrossShade + 0.14 * altTone, 0.0, 1.0));
  // Roll-off contact shadow where the blanket leaves the underside of the turning drum.
  float drumShadow = 1.0 - smoothstep(0.0, 0.18, uv.x - p_anchorX);
  foil = mix(foil, c1, drumShadow * 0.62);
  // Crisp transverse seams & center fold in c1.
  foil = mix(foil, c1, clamp(seam * 0.85 + midCrease * 0.42, 0.0, 1.0));
  // Sweeping metallic sky sheen lifts foil toward c2 and subtle specular brightness.
  vec3 sheenCol = mix(mix(c0, c2, 0.68), mix(c2, vec3(1.0), 0.32 * p_specBoost), 0.52);
  foil = mix(foil, sheenCol, sheenMask * (1.0 - inHem * 0.35));

  // Side hems & lock clips in c2 (accent), with c1 clip notches.
  vec3 hemCol = mix(c2, c1, clipMark * 0.52);
  foil = mix(foil, hemCol, inHem * 0.94);

  // Leading-edge weighted batten bar: crisp c2 accent with hot front glint.
  float frontEdge = smoothstep(barW * 0.2, -barW * 0.45, uv.x - (p_x1 - barW * 0.25));
  vec3 barCol = mix(c2, mix(c0, c2, 0.45) + vec3(0.24 * p_specBoost), 0.48 * frontEdge);
  foil = mix(foil, barCol, inBar);

  vec3 finalRgb = body > 0.01 ? inked(foil, d) : c1;
  float vis = step(max(0.016, 1.2 * px), min(hw, hh));
  float alpha = clamp(max(max(body, shadA), haloA), 0.0, 1.0) * vis;
  return vec4(finalRgb, alpha);
}`,
});

/**
 * Heavy orbital payout drum sitting vertically across the ice shelf at the sheet's left anchor:
 * cylindrical wound-foil barrel that visibly shrinks from full down to its core spindle as the sheet pays out,
 * scrolling foil coil ribs showing smooth rotation, sculpted rounded end-flange wheel rims with rotating teeth,
 * and compact anchor cradle shoes gripping the ice shelf.
 * c0: deep barrel shading, spindle & cradle shoes (secondary), c1: bold wheel flanges & coil accents (accent), c2: narrow lit foil crest (core/primary).
 */
export const orbitalCoverDrum = defineShape({
  name: 'orbital-cover-drum',
  about: 'A rotating orbital spool drum with shrinking wound foil barrel, rounded end-flange hubs and ice anchor shoes.',
  params: {
    /** Half-width of the wound foil barrel in uv (shrinks from full roll down to bare spindle). */
    rollW: 0.36,
    /** Half-height of the drum barrel along the sheet width in uv. */
    barrelH: 0.7,
    /** Half-width of the fixed circular end-flanges in uv (remains constant while wound foil empties). */
    flangeW: 0.48,
    /** Thickness of each end-flange disc in uv. */
    flangeT: 0.12,
    /** Continuous rotation phase of the turning drum (turns). */
    spin: 0,
    /** Clean open/close scale factor 0..1 for crisp flat-theme entry/exit. */
    open: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float drumBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.01) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  float rw = max(0.04, p_rollW * op);
  float bh = max(0.06, p_barrelH * op);
  float fw = max(rw + 0.045, p_flangeW * op);
  float ft = max(0.032, p_flangeT * op);

  // Inner core steel axle protruding slightly past both wheel flanges.
  float axleW = max(0.065, fw * 0.24);
  float axleH = bh + ft * 1.48;
  float dAxle = drumBox(uv, vec2(axleW, axleH), min(0.03, axleW * 0.45));

  // Compact ice-shelf brake cradle shoes anchoring both axle ends on the left side.
  float shoeY = bh + ft * 1.02;
  vec2 sp = vec2(uv.x + fw * 0.38, abs(uv.y) - shoeY);
  float dShoe = drumBox(sp, vec2(fw * 0.34, ft * 0.48), 0.028);

  // Wound reflective foil barrel (shrinks along x as the blanket unrolls).
  float dBarrel = drumBox(uv, vec2(rw, bh), min(0.08, rw * 0.36));

  // Rounded cylindrical end-flange wheel hubs framing top and bottom of the barrel.
  vec2 fp = vec2(uv.x, abs(uv.y) - (bh + ft * 0.46));
  float dFlange = drumBox(fp, vec2(fw, ft * 0.56), min(ft * 0.52, fw * 0.24));

  float dAll = min(min(dBarrel, dFlange), min(dAxle, dShoe));
  float body = fill(dAll);
  float haloA = (1.0 - S) * EDGE * 0.36 * halo(max(dAll, 0.0), 0.1);

  // Cylindrical shading across barrel x (-1 back .. +1 payout side).
  float nx = clamp(uv.x / max(rw, 1e-4), -1.0, 1.0);
  float cyl = sqrt(max(0.0, 1.0 - nx * nx * 0.82));
  // Rotating longitudinal foil coil seams scrolling visibly across the barrel circumference.
  float ang = asin(clamp(nx, -0.98, 0.98));
  float coilPhase = ang * 3.0 - p_spin * 6.2831853;
  float coilBand = 0.5 + 0.5 * sin(coilPhase);
  float ribLine = stroke(abs(fract(coilPhase / 6.2831853 + 0.5) - 0.5) * 0.34, max(0.022, 0.85 * PIXEL));

  // Crisp, narrow cylindrical specular ridge near nx = +0.26 so the barrel keeps rich saturated tone!
  float spec = pow(max(0.0, 1.0 - abs(nx - 0.26) * 2.8), 2.6);
  float specMask = mix(spec, step(0.48, spec) * 0.9, S);

  // Rich barrel shading: c0 deep body, c1 wound foil ribs, c2 crisp specular crest.
  vec3 barrelCol = mix(c0, c1, clamp(0.18 + 0.32 * cyl + 0.24 * coilBand, 0.0, 1.0));
  barrelCol = mix(barrelCol, c0, ribLine * 0.55);
  barrelCol = mix(barrelCol, c2, specMask * 0.78);

  // End-flange wheels: bold c1 (accent) with rotating radial spoke notches & inner bevel rim.
  float fNx = clamp(uv.x / max(fw, 1e-4), -1.0, 1.0);
  float fCyl = sqrt(max(0.0, 1.0 - fNx * fNx * 0.75));
  float fAng = asin(clamp(fNx, -0.98, 0.98));
  float teeth = step(0.58, 0.5 + 0.5 * cos(fAng * 5.0 - p_spin * 6.2831853));
  vec3 flangeCol = mix(c0, c1, 0.55 + 0.45 * fCyl);
  flangeCol = mix(flangeCol, c2, 0.48 * teeth * fCyl);
  float fRim = stroke(dFlange + 0.022, max(0.013, 0.75 * PIXEL));
  flangeCol = mix(flangeCol, c0, fRim * 0.55);

  // Anchor cradle shoes & steel axle in c0 (secondary) with subtle c1 bolt cap.
  vec3 shoeCol = mix(c0, c1, 0.3 * step(0.0, -uv.x));

  vec3 rgb = shoeCol;
  float barrelMask = fillw(dBarrel, 0.35);
  float flangeMask = fillw(dFlange, 0.28);
  rgb = mix(rgb, barrelCol, barrelMask);
  rgb = mix(rgb, flangeCol, flangeMask);

  // Crisp ink join seams between the barrel and end-flanges in flat themes.
  float joinInk = stroke(abs(abs(uv.y) - bh), max(0.012, 0.75 * PIXEL)) * step(abs(uv.x), fw) * S;
  rgb = mix(rgb, INK, joinInk * 0.65);

  float vis = step(max(0.02, 1.2 * px), min(rw, bh));
  float alpha = clamp(max(body, haloA), 0.0, 1.0) * vis;
  return vec4(inked(rgb, dAll), alpha);
}`,
});
