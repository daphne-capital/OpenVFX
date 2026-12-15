// Dispel shapes: an origin cancellation seal, a thin bright sweeping floor ring with
// secondary filigree and accent nodes, and a radial field of floating arcane runes that
// crack open and split apart right as the ring sweeps past them.
import { defineShape } from '../core/define.ts';

/**
 * Brief arcane cancellation seal at the origin: a crisp 4-point star inside a null ring
 * that snaps open and collapses as the sweeping dispel ring launches outward.
 */
export const dispelSeal = defineShape({
  name: 'dispel-seal',
  about: 'A brief four-point arcane cancellation seal at the origin that launches the dispel ring.',
  params: { radius: 0.72, width: 0.085, spin: 0 },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  vec2 q = rot2(p_spin) * uv;
  float r = length(q);
  float soft = smoothstep(0.15, 0.4, EDGE);

  float w = max(p_width * 0.5, 0.52 * PIXEL);
  float valid = step(0.012, p_width);

  // Outer crisp cancellation ring.
  float dRing = abs(r - p_radius) - w;

  // Four-point cancellation cross spanning the seal.
  vec2 a = abs(q);
  float sw = max(w * 0.75, 0.5 * PIXEL);
  float dStarH = segDist(a, vec2(0.0, 0.0), vec2(p_radius * 0.94, 0.0)) - sw;
  float dStarV = segDist(a, vec2(0.0, 0.0), vec2(0.0, p_radius * 0.94)) - sw;
  float dStar = min(dStarH, dStarV);

  // Inner rotated diamond core.
  float dCore = (a.x + a.y) * 0.7071 - max(p_radius * 0.34, 0.75 * PIXEL);

  float aRing = fillw(dRing, 0.3) * valid;
  float aStar = fillw(dStar, 0.25) * valid;
  float aCore = fillw(dCore, 0.25) * valid;

  float edgeFade = 1.0 - smoothstep(0.84, 0.96, r);
  float bloom = soft * 0.42 * halo(max(min(dRing, dStar), 0.0), p_width * 2.0 + 0.04) * edgeFade * valid;

  float solid = max(aRing, max(aStar, aCore));
  float cover = max(solid, bloom);

  vec3 ringRgb = inked(c0, dRing * max(1.0, 0.14 / max(w, 0.015)));
  vec3 starRgb = inked(c1, dStar * max(1.0, 0.16 / max(sw, 0.015)));
  vec3 coreRgb = inked(c2, dCore * 1.6);

  vec3 solidRgb = ringRgb;
  if (aStar > aRing) solidRgb = starRgb;
  if (aCore >= max(aRing, aStar)) solidRgb = coreRgb;

  vec3 glowRgb = mix(c0, c2, smoothstep(p_radius, 0.0, r));
  vec3 rgb = mix(glowRgb, solidRgb, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Thin, bright floor cancellation ring (`space: 'ground'`): a sharp leading primary rim,
 * a crisp secondary inner filigree ring just behind it, and evenly spaced accent rune nodes
 * riding the perimeter. Behind the ring the air is completely still and clear.
 */
export const dispelRing = defineShape({
  name: 'dispel-ring',
  about: 'A thin, bright floor dispel ring with a secondary trailing filigree band and accent perimeter nodes.',
  params: { radius: 0.5, width: 0.06, ticks: 12, spin: 0.15 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float soft = smoothstep(0.15, 0.4, EDGE);

  // Stay crisp at least one art pixel wide in pixel themes, and shut off cleanly when p_width hits 0.
  float valid = step(0.008, p_width);
  float w = max(p_width * 0.5, 0.55 * PIXEL);

  // Leading razor-thin bright ring (primary c0).
  float dLead = abs(r - p_radius) - w;

  // Tight secondary filigree band immediately behind the leading rim (secondary c1), leaving interior clear.
  float trailGap = max(p_width * 1.55, PIXEL * 1.65);
  float trailR = max(0.02, p_radius - trailGap);
  float trailW = max(p_width * 0.34, 0.52 * PIXEL);
  float dTrail = abs(r - trailR) - trailW;
  float trailOn = step(trailGap * 1.5, p_radius) * valid;

  // Crisp accent diamond nodes emerge cleanly once the ring expands clear of the origin seal.
  float n = max(4.0, floor(p_ticks + 0.5));
  float cell = 6.2831853 / n;
  float rot = U * p_spin * 6.2831853;
  float k = floor((atan(uv.y, uv.x) - rot) / cell + 0.5);
  float ca = k * cell + rot;
  vec2 nodePos = p_radius * vec2(cos(ca), sin(ca));
  vec2 qNode = abs(rot2(-ca) * (uv - nodePos));
  float nodeScale = smoothstep(0.18, 0.36, p_radius);
  float nodeRad = max(p_width * 1.05 * nodeScale, 0.85 * PIXEL * nodeScale);
  float dNode = (qNode.x + qNode.y) * 0.7071 - nodeRad;
  float nodeOn = step(0.20, p_radius) * valid * step(0.01, nodeRad);

  float aLead = stroke(r - p_radius, w) * valid;
  float aTrail = stroke(r - trailR, trailW) * trailOn;
  float aNode = fillw(dNode, 0.25) * nodeOn;

  // Soft themes get a clean thin luminous bloom around the leading edge, zeroed before quad edge.
  float edgeFade = 1.0 - smoothstep(0.86, 0.98, r);
  float bloom = soft * 0.55 * halo(max(dLead, 0.0), p_width * 2.4 + 0.035) * edgeFade * valid;

  float solid = max(aLead, max(aTrail, aNode));
  float cover = max(solid, bloom);

  vec3 leadRgb = inked(c0, dLead * max(1.0, 0.16 / max(w, 0.01)));
  vec3 trailRgb = inked(c1, dTrail * max(1.0, 0.16 / max(trailW, 0.01)));
  vec3 nodeRgb = inked(c2, dNode * max(1.0, 0.18 / max(nodeRad, 0.01)));

  vec3 solidRgb = leadRgb;
  if (aTrail > aLead) solidRgb = trailRgb;
  if (aNode >= max(aLead, aTrail)) solidRgb = nodeRgb;

  vec3 glowRgb = mix(c1, c0, smoothstep(trailR, p_radius, r));
  vec3 rgb = mix(glowRgb, solidRgb, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Radial field of floating arcane glyphs and runes (two non-overlapping tiers, O(1) polar
 * sectoring with zero loops). As the sweeping dispel ring (`wave`) approaches each rune,
 * it floats upward; right as `wave` crosses the rune's radius, a bright accent crack slices
 * through it, splitting the rune into two separating halves that shrink cleanly to zero.
 */
export const dispelGlyphs = defineShape({
  name: 'dispel-glyphs',
  about: 'Floating arcane glyphs and runes that rise in the dispel ring path, crack open as the ring passes, and break into shrinking halves.',
  params: { pad: 1, wave: 0.5, count: 10, size: 0.12, lift: 0.12, crack: 0.39, phase: 0 },
  glsl: `float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

// Four distinct geometric arcane runes in normalized local space [-1..1].
// Returns vec2(outerFrameSdf, innerMarkSdf) so secondary (c1) and primary (c0) both read clearly.
vec2 runeSdf(vec2 p, float kind) {
  vec2 a = abs(p);
  float w = 0.175;

  // Kind 0: Diamond Eye sigil (outer diamond + horizontal bar + inner center diamond).
  float d0Out = abs((a.x + a.y) * 0.7071 - 0.64) - w;
  float d0In = min(segDist(a, vec2(0.0, 0.0), vec2(0.56, 0.0)) - w * 0.72, length(p) - 0.24);

  // Kind 1: Arcane Trident stave (vertical staff + upward V fork + lower crossbar).
  float d1Out = min(segDist(p, vec2(0.0, -0.78), vec2(0.0, 0.78)), segDist(a, vec2(0.0, 0.06), vec2(0.64, 0.68))) - w;
  float d1In = segDist(a, vec2(0.0, -0.34), vec2(0.46, -0.34)) - w * 0.85;

  // Kind 2: Hourglass / Cancellation X-seal (X-cross capped top & bottom).
  float d2Out = min(segDist(a, vec2(0.0, 0.0), vec2(0.60, 0.68)), segDist(a, vec2(0.0, 0.68), vec2(0.60, 0.68))) - w;
  float d2In = (a.x + a.y) * 0.7071 - 0.30;

  // Kind 3: Triangle Ward seal (upright triangle outline + central vertical ward line).
  float d3Top = segDist(a, vec2(0.0, 0.76), vec2(0.66, -0.52));
  float d3Bot = segDist(a, vec2(0.0, -0.52), vec2(0.66, -0.52));
  float d3Out = min(d3Top, d3Bot) - w;
  float d3In = min(segDist(p, vec2(0.0, -0.26), vec2(0.0, 0.38)) - w * 0.85, abs(length(p - vec2(0.0, -0.02)) - 0.25) - w * 0.68);

  vec2 r01 = mix(vec2(d0Out, d0In), vec2(d1Out, d1In), step(0.5, kind));
  vec2 r23 = mix(vec2(d2Out, d2In), vec2(d3Out, d3In), step(2.5, kind));
  return mix(r01, r23, step(1.5, kind));
}

// Evaluate one concentric tier of runes with O(1) polar sectoring.
vec4 evalTier(vec2 uv, float nTier, float rMin, float rMax, float tierId, float rotOff, float soft) {
  if (nTier < 0.5) return vec4(0.0);
  float cell = 6.2831853 / nTier;
  // Move each tier's polar origin with the rising symbols. A fixed set of sectors would clip the sides
  // off the upper symbols as soon as the offset approached half of the space between neighbours.
  float middle = 0.5 * (rMin + rMax);
  float rise = smoothstep(middle - 0.23, middle + 0.21, p_wave);
  vec2 local = uv - vec2(0.0, p_lift * rise);
  float angRaw = atan(local.y, local.x) - rotOff;
  float k = floor(angRaw / cell + 0.5);
  float kWrap = mod(k + nTier * 4.0, nTier);
  float seedKey = floor(fract(p_phase + tierId * 0.31) * 97.0);

  float hR = hash21(vec2(kWrap + tierId * 17.0, seedKey));
  float hKind = hash21(vec2(kWrap + tierId * 31.0, seedKey + 7.0));
  float hCrack = hash21(vec2(kWrap + tierId * 47.0, seedKey + 13.0));
  float hAng = hash21(vec2(kWrap + tierId * 61.0, seedKey + 23.0));

  float rk = mix(rMin, rMax, hR);
  // Keep angular jitter tight so large runes never cross their sector boundary even at high counts.
  float ca = (k + (hAng - 0.5) * 0.16) * cell + rotOff;

  // Timing against the sweeping dispel ring (p_wave):
  // Wakes cleanly once the ring leaves the origin, floats up in its path, cracks on contact, gone behind it.
  float launchEnv = smoothstep(0.08, 0.16, p_wave);
  float pre = smoothstep(rk - 0.24, rk - 0.02, p_wave) * launchEnv;
  float hit = clamp((p_wave - rk) / 0.24, 0.0, 1.0);
  float sc = (0.30 + 0.70 * pre) * (1.0 - smoothstep(0.16, 0.85, hit));
  float alive = step(0.03, pre) * step(hit, 0.85) * step(0.14, sc);

  // Cap rune radius cleanly inside its sector chord width so neighbours never clip each other.
  float maxSectorRad = rk * sin(min(cell * 0.42, 1.2)) * 0.72;
  // Ease large runes into the available chord without flattening the upper size range.
  float room = min(0.19, maxSectorRad);
  float runeRad = p_size * room * sc / length(vec2(p_size, 0.82 * room));

  vec2 q = local - rk * vec2(cos(ca), sin(ca));

  // Fracture frame: split the glyph cleanly into two halves moving apart along the crack normal.
  float crackAng = (hCrack - 0.5) * 1.4;
  vec2 qr = rot2(crackAng) * q;
  float side = qr.x >= 0.0 ? 1.0 : -1.0;
  // Crack controls the fraction of each sector the halves can use, including on the crowded inner tier.
  float split = hit * hit * p_crack * room;
  vec2 qrShifted = qr - vec2(side * split, 0.0);
  vec2 pLocal = (rot2(-crackAng) * qrShifted) / max(runeRad, 0.002);

  float kind = floor(hKind * 4.0);
  vec2 sdf = runeSdf(pLocal, kind);
  // Clip each half cleanly to its own side of the crack so a sharp gap opens right through the rune.
  float clipCrack = -side * qrShifted.x / max(runeRad, 0.002);
  float dOut = max(sdf.x, clipCrack) * runeRad - 0.28 * PIXEL;
  float dIn = max(sdf.y, clipCrack) * runeRad - 0.22 * PIXEL;
  float dBoth = min(dOut, dIn);

  float valid = alive * step(0.01, runeRad);
  float aOut = fillw(dOut, 0.25) * valid;
  float aIn = fillw(dIn, 0.25) * valid;

  // Bright accent crack-line flash right as the ring strikes the rune (hit in 0.005..0.34).
  float flashEnv = step(0.005, hit) * step(hit, 0.34);
  float dCrack = max(abs(qr.x) - max(runeRad * 0.16, 0.48 * PIXEL), abs(qr.y) - runeRad * 0.88);
  float crackLine = fillw(dCrack, 0.2) * flashEnv * valid;

  float edgeFade = 1.0 - smoothstep(0.86, 0.98, length(uv) / p_pad);
  float bloom = soft * 0.46 * halo(max(dBoth, 0.0), runeRad * 0.45 + 0.016) * edgeFade * valid;

  float solid = max(max(aOut, aIn), crackLine);
  float cover = max(solid, bloom);

  // Keep ink outline light on fine rune strokes so toon/pixel keep vivid secondary/primary/accent colours.
  float inkScale = max(1.6, 0.22 / max(runeRad * 0.18, 0.01));
  vec3 outRgb = inked(mix(c1, c2, smoothstep(0.0, 0.25, hit) * 0.42), dOut * inkScale);
  vec3 inRgb = inked(c0, dIn * inkScale);
  vec3 crackRgb = inked(c2, dCrack * 2.2);

  vec3 solidRgb = outRgb;
  if (aIn > aOut) solidRgb = inRgb;
  if (crackLine >= max(aOut, aIn)) solidRgb = crackRgb;

  vec3 glowRgb = mix(c1, c2, step(0.01, hit));
  vec3 rgb = mix(glowRgb, solidRgb, clamp(solid / max(cover, 1e-4), 0.0, 1.0));
  return vec4(rgb, cover);
}

vec4 shape(vec2 uv) {
  float soft = smoothstep(0.15, 0.4, EDGE);
  float total = max(0.0, floor(p_count + 0.5));
  if (total < 0.5) return vec4(0.0);

  float nInner = floor(total * 0.42);
  float nOuter = total - nInner;
  float rotBase = p_phase * 6.2831853;

  vec4 inner = evalTier(uv * p_pad, nInner, 0.28, 0.44, 0.0, rotBase, soft);
  vec4 outer = evalTier(uv * p_pad, nOuter, 0.54, 0.74, 1.0, rotBase + 0.52, soft);

  // Composite the two non-overlapping tiers cleanly.
  float a = max(inner.a, outer.a);
  vec3 rgb = outer.a >= inner.a ? outer.rgb : inner.rgb;
  return vec4(rgb, a);
}`,
});
