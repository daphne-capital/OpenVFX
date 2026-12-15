// Ward circle shapes: a sequential-ignition floor rune ring and a low standing curtain of light around its edge.
import { defineShape } from '../core/define.ts';

/**
 * A protective floor ring with sequential glyph ignition and reverse-order extinction.
 * - `reveal` (0..1): draws the ring and lights glyphs one by one during opening; animated 1..0 on close to extinguish
 *   them in reverse order.
 * - `c0` (primary): outer ring and main glyph frames; `c1` (accent): inner ring, glyph cores, ignition flare and hit
 *   pulse; `c2` (secondary): outer guard bevel, ticks and floor rim halo.
 * - `solid` (0 soft, 1 flat): flat themes skip translucent halos and draw crisp inked solid arcs and glyphs.
 */
export const wardRing = defineShape({
  name: 'ward-ring',
  about: 'A protective floor circle whose geometric ward glyphs ignite one by one around the rim and extinguish in reverse order.',
  params: {
    radius: 0.78,
    width: 0.055,
    glyphs: 8,
    inner: 0.58,
    glyphSize: 0.1,
    turn: 1,
    reveal: 1,
    bloom: 1,
    hit: 0,
    hitAng: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float tau = 6.2831853;
  float count = max(floor(p_glyphs + 0.5), 1.0);
  float cell = tau / count;
  float spin = U * cell * p_turn;
  float rawAng = atan(uv.y, uv.x);
  float relAng = mod(rawAng - spin + tau * 2.0, tau);
  float aNorm = relAng / tau;

  // Slot index 0..(count-1) and local progress as reveal sweeps 0..1 (forward) or 1..0 (reverse).
  float slot = floor(aNorm * count);
  float slotStart = slot / count;
  float gProg = clamp((p_reveal - slotStart) * count, 0.0, 1.0);
  float gOn = smoothstep(0.02, 0.55, gProg);
  float gFlare = gProg * (1.0 - gProg) * 4.0 * step(p_reveal, 0.995);

  // Soft vs flat mode.
  float softMode = 1.0 - step(0.5, p_solid);
  // Smooth leading/trailing arc cut in soft themes (no razor pizza-slice through the halo); crisp cut in flat themes.
  float softArc = smoothstep(aNorm - 0.03, aNorm + 0.012, p_reveal) * smoothstep(0.0, 0.025, aNorm + step(0.99, p_reveal));
  float flatArc = step(aNorm, p_reveal) * step(0.01, p_reveal);
  float arcVis = mix(flatArc, softArc, softMode) * step(0.008, p_reveal);
  // Hot moving ember tip where the ring draws on or burns out.
  float tipDist = abs(aNorm - p_reveal);
  float tipGlow = softMode * exp(-tipDist * 55.0) * step(p_reveal, 0.992) * step(0.01, p_reveal);

  // Double protective floor ring: outer main band (c0) and inner arcane seam (c1), revealed along the circle.
  float wOut = p_width * 0.52;
  float wIn = mix(max(p_width * 0.44, 0.85 * PIXEL), p_width * 0.36, softMode);
  float innerR = p_radius * 0.72;
  float dOut = abs(r - p_radius) - wOut;
  float dIn = abs(r - innerR) - wIn;

  // Decorative guard ticks halfway between each glyph on the outer bezel (c2).
  float tickA = mod(relAng + cell * 0.5, cell) - cell * 0.5;
  vec2 tickP = vec2(r - (p_radius + p_width * 0.65), tickA * max(r, 0.05));
  float dTick = max(abs(tickP.x) - p_width * 0.46, abs(tickP.y) - p_width * 0.3);

  // Geometric protective ward glyph centred between inner and outer rings, oriented radially outward.
  float ca = (slot + 0.5) * cell + spin;
  vec2 dirR = vec2(cos(ca), sin(ca));
  vec2 dirT = vec2(-dirR.y, dirR.x);
  vec2 delta = uv - p_inner * dirR;
  float gs = max(p_glyphSize * (0.28 + 0.72 * gOn), 0.001);
  vec2 q = vec2(dot(delta, dirT), dot(delta, dirR)) / gs;

  // Bold diamond ward frame + variant inner rune stroke (spear / chevron / cross bar) per glyph slot.
  float diam = abs(q.x) + abs(q.y);
  float dFrame = abs(diam - 0.78) - 0.19;
  float kind = mod(slot, 3.0);
  float dSpear = max(abs(q.x) - 0.16, abs(q.y) - 0.66);
  float dChev = abs(q.y + abs(q.x) * 0.85 - 0.32) - 0.16;
  float dChevClip = max(dChev, max(abs(q.x) - 0.58, abs(q.y) - 0.58));
  float dCross = min(max(abs(q.x) - 0.15, abs(q.y) - 0.54), max(abs(q.y) - 0.15, abs(q.x) - 0.46));
  float dInner = mix(mix(dSpear, dChevClip, step(0.5, kind)), dCross, step(1.5, kind));
  float dGlyph = min(dFrame, dInner) * gs;
  float dCore = (diam - 0.36) * gs;

  // Hit side ripple when game sets handle.set('hit', 0..1).
  float hitAlign = smoothstep(-0.15, 1.0, cos(rawAng - p_hitAng));
  float hitPulse = p_hit * hitAlign * (0.65 + 0.35 * sin(r * 28.0 - T * 16.0));

  // Soft vs flat coverage: soft themes get luminous rim halo; flat themes stay crisp and opaque with zero ghosts.
  float outFill = mix(stroke(r - p_radius, max(wOut, 0.8 * PIXEL)) * step(0.75 * px, wOut), fill(dOut), softMode) * arcVis;
  float inFill = mix(stroke(r - innerR, max(wIn, 0.8 * PIXEL)) * step(0.75 * px, wIn), fill(dIn), softMode) * arcVis;
  float tickFill = mix(fillw(dTick, 0.12) * step(0.75 * px, p_width * 0.3), fillw(dTick, 0.12), softMode) * arcVis;
  float glyphFill = fillw(dGlyph, max(gs * 1.4, 0.04)) * step(0.08, gOn) * arcVis;
  float coreFill = fillw(dCore, max(gs, 0.04)) * step(0.25, gOn) * arcVis;

  // Radial taper guarantees zero bleed at the quad border (quad-clipped = 0%).
  float edgeGuard = 1.0 - smoothstep(0.88, 0.98, r);
  float ringHalo = softMode * EDGE * p_bloom * (0.44 + 0.45 * tipGlow + 0.35 * hitPulse) * halo(max(dOut, 0.0), p_width * 2.0 + 0.05) * arcVis * edgeGuard;
  float inHalo = softMode * EDGE * p_bloom * 0.36 * halo(max(dIn, 0.0), p_width * 1.6 + 0.04) * arcVis * edgeGuard;
  float glyphHalo = softMode * EDGE * (0.42 + 0.6 * gFlare) * halo(max(dGlyph, 0.0), gs * 0.85) * gOn * arcVis * edgeGuard;
  float rimBand = softMode * 0.13 * smoothstep(innerR * 0.72, p_radius, r) * fill(r - p_radius) * arcVis * edgeGuard;

  float solidCov = max(max(outFill, inFill), max(tickFill, glyphFill));
  float softCov = max(max(ringHalo, inHalo), max(glyphHalo, rimBand));
  float cov = max(solidCov, softCov);

  // Colour roles: c0 (primary) outer ring & glyph frame, c1 (accent) inner ring, glyph core, flare & hit, c2 (secondary) ticks & halo.
  float inkOut = dOut * max(1.0, 0.11 / max(wOut, 0.001));
  float inkIn = dIn * max(1.0, 0.11 / max(wIn, 0.001));
  vec3 outerCol = inked(mix(c0, c1, clamp(tipGlow * 0.85 + hitPulse * 0.75, 0.0, 1.0)), inkOut);
  vec3 innerCol = inked(c1, inkIn);
  vec3 tickCol = inked(c2, dTick);
  // Alternate primary (c0) and secondary (c2) glyph frames around the ring so 2- and 3-colour palettes read richly in every theme.
  vec3 frameCol = mix(c0, c2, step(0.5, mod(slot, 2.0)));
  vec3 glyphCol = mix(frameCol, c1, clamp(coreFill * 0.85 + gFlare * 0.9 + hitPulse * 0.6, 0.0, 1.0));

  vec3 solidRgb = tickCol;
  solidRgb = mix(solidRgb, outerCol, clamp(outFill, 0.0, 1.0));
  solidRgb = mix(solidRgb, innerCol, clamp(inFill, 0.0, 1.0));
  solidRgb = mix(solidRgb, glyphCol, clamp(glyphFill, 0.0, 1.0));

  vec3 haloRgb = mix(c2, c1, clamp(inHalo + glyphHalo * 0.75 + tipGlow * 0.8 + hitPulse * 0.7, 0.0, 1.0));
  vec3 col = mix(haloRgb, solidRgb, clamp(solidCov / max(cov, 0.0001), 0.0, 1.0));
  return vec4(col, clamp(cov, 0.0, 1.0));
}`,
});

/**
 * A low protective curtain of light standing around the ward circle's perimeter.
 * - Soft themes: curved cylindrical Fresnel veil with rising ward bands and glyph pillars fading smoothly upward.
 * - Flat themes (`solid = 1`): crisp solid luminous tapered energy pillars and side guard beams (coloured directly
 *   with c0/c1/c2 without ink overload, thinning cleanly to zero at the top -> 0% ghosts and 0% checkerboards).
 * - `hit` (0..1) and `hitAng`: brightens and ripples the struck side of the curtain.
 */
export const wardCurtain = defineShape({
  name: 'ward-curtain',
  about: 'A low standing curtain of light rising around a ward circle, rippling on the struck side and collapsing cleanly on stop.',
  params: {
    rad: 0.82,
    height: 1.0,
    glyphs: 8,
    turn: 1,
    glowAmt: 1,
    hit: 0,
    hitAng: 0,
    solid: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float tau = 6.2831853;
  float rad = max(p_rad, 0.05);
  float hx = uv.x / rad;
  float ax = abs(hx);
  float insideX = 1.0 - smoothstep(0.92, 1.02, ax);

  // Curved floor seam hugs the front arc of the floor ring without slicing harshly across a top-down view.
  float curve = sqrt(max(0.0, 1.0 - min(1.0, hx * hx)));
  float baseY = -0.64 - 0.18 * curve;
  float spanH = max(p_height * 1.42, 0.001);
  float h = (uv.y - baseY) / spanH;
  float inY = step(0.0, h) * step(h, 1.0) * step(0.02, p_height);

  // Cylindrical azimuth across the front of the circle (-pi/2 .. pi/2).
  float theta = asin(clamp(hx, -0.998, 0.998));
  float count = max(floor(p_glyphs + 0.5), 1.0);
  float cell = tau / count;
  float spin = U * cell * p_turn;
  float pAng = theta - spin;
  float pillarCell = abs(mod(pAng + cell * 0.5, cell) - cell * 0.5) / cell;

  // Hit side amplification and vertical shock ripple.
  float hitSide = smoothstep(-0.25, 1.0, cos(theta - p_hitAng));
  float hitWave = p_hit * hitSide * (0.6 + 0.4 * sin(h * 20.0 - T * 16.0));

  // Quad edge safety guard: strictly zero near all four borders so quad-clipped = 0%.
  float borderGuard = (1.0 - smoothstep(0.88, 0.97, abs(uv.x))) * (1.0 - smoothstep(0.86, 0.97, abs(uv.y)));

  // Soft-theme translucent cylindrical energy curtain (strong Fresnel walls + rising rune ribs, silky soft base so
  // there is never a hard horizontal shelf cutting across a top-down ring).
  float fresnel = 0.22 + 0.78 * pow(clamp(ax, 0.0, 1.0), 1.55);
  float vertFade = pow(max(0.0, 1.0 - h), 1.45) * smoothstep(0.0, 0.24, h);
  float rimSeat = exp(-h * 5.2) * smoothstep(0.0, 0.2, h) * (0.14 + 0.86 * pow(clamp(ax, 0.0, 1.0), 1.7));
  float riseBands = 0.74 + 0.26 * sin(h * 14.0 - U * tau * 2.0);
  float pillarSoft = 0.56 + 0.66 * exp(-pillarCell * pillarCell * 30.0);
  float softCov = clamp((fresnel * vertFade * riseBands * pillarSoft * (0.52 + 0.24 * p_glowAmt) + rimSeat * 0.44 + hitWave * vertFade * 0.72) * insideX * inY * borderGuard, 0.0, 0.9);
  vec3 softCol = mix(c2, c0, clamp(fresnel * 0.78 + rimSeat * 0.4, 0.0, 1.0));
  softCol = mix(softCol, c1, clamp(rimSeat * 0.55 + (pillarSoft - 0.58) * 0.85 + hitWave * 0.95, 0.0, 1.0));

  // Flat-theme luminous tapered light pillars & outer wall spires: coloured cleanly without dark ink wash,
  // shrinking to zero width at h = 1 so there are zero alpha ghosts or pixel checkerboards.
  float taper = pow(max(0.0, 1.0 - h), 0.92);
  float pillarW = (0.048 + 0.036 * min(p_glowAmt, 1.8)) * taper * (1.0 + 0.35 * hitWave);
  float dPillar = pillarCell - pillarW;
  float pillarSolid = step(dPillar, 0.0) * step(0.012, pillarW) * step(ax, 0.92);
  // Crisp outer left/right wall spires rising from the ring's side edges.
  float wallW = (0.048 + 0.028 * min(p_glowAmt, 1.8)) * taper;
  float dWall = abs(ax - (0.95 - wallW * 0.5)) - wallW * 0.5;
  float wallSolid = step(dWall, 0.0) * step(0.75 * px, wallW * rad);
  // Rising highlight notch travelling up each pillar (synced to 2 waves per period for seamless looping).
  float crest = smoothstep(0.35, 0.9, sin(h * 10.0 - U * tau * 2.0));
  float flatCov = max(pillarSolid, wallSolid) * inY * step(0.01, borderGuard);

  // Bright layered barrier colours: c2 (secondary) strong base, c0 (primary) mid body, c1 (accent) rising crests & tips.
  vec3 pillarCol = mix(c2, c0, smoothstep(0.35, 0.65, h));
  pillarCol = mix(pillarCol, c1, clamp(crest * 0.72 + step(0.68, h) * 0.45 + hitWave * 0.85, 0.0, 1.0));
  vec3 wallCol = mix(c2, c0, smoothstep(0.28, 0.58, h));
  wallCol = mix(wallCol, c1, clamp(step(0.62, h) * 0.55 + crest * 0.35 + hitWave * 0.8, 0.0, 1.0));
  vec3 flatCol = mix(pillarCol, wallCol, wallSolid);

  float isFlat = step(0.5, p_solid);
  return vec4(mix(softCol, flatCol, isFlat), mix(softCov, flatCov, isFlat));
}`,
});
