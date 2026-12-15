// Custom shapes for ambient.convoy-war-rig-dust-trail: rattling salvaged door plates and kinetic rattle arcs.
import { defineShape } from '../core/define.ts';

/**
 * Salvaged bolted truck door plate assembly: a chamfered industrial hull door with stamped corrugation,
 * recessed vent louvres, metallic beveled rim, prominent corner bolts, and overlapping loose salvage patch
 * sheets that shudder and hinge-tilt against their upper bolts on each track bump, opening a bright seam gap.
 * Uses c0 (base door hull), c1 (loose salvage sheet & corrugations) and c2 (bolts, seam gap & extra patches).
 */
export const scrapDoorPlate = defineShape({
  name: 'scrap-door-plate',
  about: 'Chamfered salvaged truck door with bolted loose patch sheets and a seam gap that rattles on each bump.',
  thin: '',
  params: {
    plates: 2,
    bumps: 2,
    rattle: 0.65,
    gap: 0.065,
    width: 0.62,
    height: 0.68,
    bolts: 0.058,
    rib: 0.52,
    bloom: 0.7,
  },
  glsl: `float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

// Industrial salvaged door panel: rounded box with a chamfered upper cab corner.
float sdDoorPanel(vec2 p, vec2 b, float r, float chamfer) {
  float box = sdRoundBox(p, b, r);
  float cut = (p.x + p.y - (b.x + b.y - chamfer)) * 0.7071068;
  return max(box, cut);
}

vec4 shape(vec2 uv) {
  float bumps = max(floor(p_bumps + 0.5), 1.0);
  float phase = fract(U * bumps);
  // Smooth attack and decay to zero before phase wraps, so loops repeat with zero seam.
  float env = smoothstep(0.0, 0.065, phase) * exp(-phase * 4.2) * (1.0 - smoothstep(0.74, 0.97, phase));
  float shake = sin(phase * 6.2831853 * 4.0) * env * p_rattle;
  float tilt = cos(phase * 6.2831853 * 3.0) * env * p_rattle;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minDetail = max(px * 1.1, 0.015);

  // 1. Base structural cab door hull (taller chamfered steel panel, slight bump jolt).
  vec2 baseUv = uv - vec2(0.0, env * p_rattle * 0.055);
  vec2 baseHalf = vec2(p_width, p_height);
  float dBase = sdDoorPanel(baseUv, baseHalf, 0.055, 0.28);

  // Horizontal stamped structural ribs + diagonal brace + crisp beveled weld rim.
  float ribY = smoothstep(0.32, 0.72, 0.5 + 0.5 * sin(baseUv.y * 25.0)) * p_rib;
  float brace = 1.0 - smoothstep(0.05, 0.14, abs(baseUv.x * 0.7 - baseUv.y * 0.55 - 0.08));
  float panelInner = fillw(sdDoorPanel(baseUv, baseHalf - vec2(0.09, 0.09), 0.03, 0.24), 0.22);
  float bevelRim = fillw(abs(dBase + 0.04) - 0.018, 0.14);
  vec3 baseCol = mix(c0, c1, clamp(ribY * 0.36 + brace * 0.24, 0.0, 0.55) * panelInner);
  baseCol = mix(baseCol, c2, bevelRim * 0.25 * EDGE);

  // Welded vent louvre slots on the upper-left of the door hull so it reads unmistakably as a truck door.
  vec2 slotUv = baseUv - vec2(-p_width * 0.22, p_height * 0.36);
  float dSlotA = sdRoundBox(slotUv - vec2(0.0, 0.075), vec2(p_width * 0.34, max(minDetail * 1.1, 0.028)), 0.015);
  float dSlotB = sdRoundBox(slotUv + vec2(0.0, 0.075), vec2(p_width * 0.34, max(minDetail * 1.1, 0.028)), 0.015);
  float dSlots = min(dSlotA, dSlotB);
  float slotFill = fillw(dSlots, 0.14);

  // 2. Exposed bright seam gap under the loose rattling patch sheet along the lower-right edge.
  vec2 seamPos = vec2(p_width * 0.14, -p_height * 0.56 - p_gap * 0.55 * env);
  vec2 seamHalf = vec2(p_width * 0.72, max(minDetail * 1.3, 0.038 + p_gap * 1.05 * env));
  float dSeam = sdRoundBox(baseUv - seamPos, seamHalf, 0.02);

  // 3. Main loose salvaged patch sheet: bolted off-centre & overhanging the lower-right so it visibly flaps and tilts.
  vec2 hingePivot = vec2(p_width * 0.12, p_height * 0.08);
  vec2 p1Local = uv - (hingePivot + vec2(shake * 0.09, -abs(shake) * 0.045 - p_gap * 0.4 * env));
  vec2 p1Uv = rot2(-0.08 + tilt * 0.28) * p1Local - vec2(0.06, -p_height * 0.22);
  vec2 p1Half = vec2(p_width * 0.68, p_height * 0.42);
  float dP1 = sdDoorPanel(p1Uv, p1Half, 0.045, 0.14);
  float p1Rib = smoothstep(0.35, 0.78, 0.5 + 0.5 * sin(p1Uv.x * 24.0 + 0.9)) * p_rib;
  vec3 p1Col = mix(c1, c0, p1Rib * 0.28);

  // 4. Additional loose bolted salvage plates controlled by p_plates (1..4).
  float has2 = step(1.5, p_plates);
  vec2 p2Center = vec2(-p_width * 0.44 - shake * 0.075, -p_height * 0.26 + shake * 0.05);
  vec2 p2Uv = rot2(0.09 - tilt * 0.34) * (uv - p2Center);
  float dP2 = mix(10.0, sdRoundBox(p2Uv, vec2(p_width * 0.4, p_height * 0.34), 0.035), has2);

  float has3 = step(2.5, p_plates);
  vec2 p3Center = vec2(-p_width * 0.1 + shake * 0.06, p_height * 0.58 + abs(shake) * 0.045);
  vec2 p3Uv = rot2(-0.06 + tilt * 0.28) * (uv - p3Center);
  float dP3 = mix(10.0, sdRoundBox(p3Uv, vec2(p_width * 0.48, p_height * 0.19), 0.03), has3);

  float has4 = step(3.5, p_plates);
  vec2 p4Center = vec2(p_width * 0.58 + shake * 0.09, p_height * 0.12 - shake * 0.06);
  vec2 p4Uv = rot2(0.07 - tilt * 0.36) * (uv - p4Center);
  float dP4 = mix(10.0, sdRoundBox(p4Uv, vec2(p_width * 0.24, p_height * 0.38), 0.03), has4);

  // 5. Prominent steel bolt & rivet heads along the hull corners and the loose plate hinge line.
  float boltR = max(p_bolts, minDetail * 1.2);
  vec2 cBL = baseUv - vec2(-baseHalf.x + 0.12, -baseHalf.y + 0.12);
  vec2 cTL = baseUv - vec2(-baseHalf.x + 0.12, baseHalf.y - 0.12);
  vec2 cBR = baseUv - vec2(baseHalf.x - 0.12, -baseHalf.y + 0.12);
  float dBaseBolts = min(length(cBL), min(length(cTL), length(cBR))) - boltR;
  vec2 hL = p1Uv - vec2(-p1Half.x + 0.12, p1Half.y - 0.11);
  vec2 hR = p1Uv - vec2(p1Half.x - 0.15, p1Half.y - 0.11);
  vec2 hM = p1Uv - vec2(0.0, p1Half.y - 0.11);
  float dHingeBolts = min(length(hL), min(length(hR), length(hM))) - boltR * 0.92;
  float dBolts = min(dBaseBolts, dHingeBolts);

  // Composite back-to-front with crisp metallic edges even in soft themes.
  float dUnion = min(min(dBase, dP1), min(dP2, min(dP3, dP4)));
  float baseFill = fillw(dBase, 0.55);
  float seamFill = fillw(dSeam, 0.16);
  float p1Fill = fillw(dP1, 0.48);
  float p2Fill = fillw(dP2, 0.42);
  float p3Fill = fillw(dP3, 0.4);
  float p4Fill = fillw(dP4, 0.4);
  float boltFill = fillw(dBolts, boltR * 2.5);

  vec3 col = inked(baseCol, dBase);
  col = mix(col, inked(c2, dSlots * 1.6), slotFill * baseFill * 0.85);
  col = mix(col, c2, seamFill * (0.72 + 0.28 * env));
  col = mix(col, inked(p1Col, dP1), p1Fill);
  col = mix(col, inked(mix(c2, c1, 0.22), dP2), p2Fill);
  col = mix(col, inked(mix(c0, c2, 0.38), dP3), p3Fill);
  col = mix(col, inked(mix(c2, c0, 0.2), dP4), p4Fill);
  col = mix(col, inked(c2, dBolts * 1.4), boltFill);

  float bodyAlpha = max(baseFill, max(p1Fill, max(p2Fill, max(p3Fill, p4Fill))));
  // Soft seam/edge bloom in soft themes only; zero in flat themes so no ghost or dither appears.
  float edgeGlow = EDGE * p_bloom * 0.38 * halo(max(dUnion, 0.0), 0.12);
  float seamGlow = EDGE * p_bloom * (0.42 + 0.55 * env) * halo(max(dSeam, 0.0), 0.15);
  float glowAlpha = max(edgeGlow, seamGlow);
  float alpha = max(bodyAlpha, glowAlpha);

  vec3 glowCol = mix(c0, c2, clamp(seamGlow / max(glowAlpha, 0.0001), 0.0, 1.0));
  vec3 finalCol = mix(glowCol, col, clamp(bodyAlpha / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(finalCol, alpha);
}`,
});

/**
 * Tapered curved kinetic rattle brackets that snap outward from the loose corners of the door plate on each bump.
 * Thins cleanly to zero in flat themes so no ghost or checkerboard appears between bumps.
 */
export const rattleArcs = defineShape({
  name: 'rattle-arcs',
  about: 'Tapered kinetic vibration brackets that pop out around a rattling plate on each bump.',
  thin: '',
  params: {
    bumps: 2,
    reach: 0.8,
    thickness: 0.075,
    arcs: 2,
    spread: 0.92,
    bloom: 0.7,
  },
  glsl: `float taperedArcDist(vec2 p, float radius, float halfSpan, float halfW) {
  float a = atan(p.y, p.x);
  float ca = clamp(a, -halfSpan, halfSpan);
  vec2 nearest = vec2(cos(ca), sin(ca)) * radius;
  // Taper thickness cleanly toward the bracket tips for crisp kinetic comic/action lines.
  float endTaper = 1.0 - 0.65 * pow(abs(ca) / max(halfSpan, 0.001), 2.0);
  return length(p - nearest) - halfW * endTaper;
}

vec4 shape(vec2 uv) {
  float bumps = max(floor(p_bumps + 0.5), 1.0);
  float phase = fract(U * bumps);
  float env = smoothstep(0.0, 0.06, phase) * (1.0 - smoothstep(0.46, 0.88, phase));
  float kick = smoothstep(0.0, 0.44, phase);

  // Paired kinetic brackets framing the rattling lower-right loose flap and upper-left bolt corner.
  vec2 qA = rot2(0.65) * uv;
  vec2 qB = rot2(-2.4916) * uv;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r1 = p_reach * (0.68 + 0.18 * kick);
  float r2 = p_reach * (0.85 + 0.13 * kick);
  float r3 = p_reach * (0.55 + 0.15 * kick);

  float pulseW = 0.38 + 0.62 * env;
  float w1 = p_thickness * 0.54 * pulseW;
  float w2 = p_thickness * 0.44 * env;
  float w3 = p_thickness * 0.36 * env;

  float span1 = p_spread * 0.52;
  float span2 = p_spread * 0.42;
  float span3 = p_spread * 0.34;

  float d1 = min(taperedArcDist(qA, r1, span1, w1), taperedArcDist(qB, r1, span1, w1));
  float d2 = mix(10.0, min(taperedArcDist(qA, r2, span2, w2), taperedArcDist(qB, r2, span2, w2)), step(1.5, p_arcs));
  float d3 = mix(10.0, min(taperedArcDist(qA, r3, span3, w3), taperedArcDist(qB, r3, span3, w3)), step(2.5, p_arcs));

  float cut1 = step(0.6 * px, w1);
  float cut2 = step(0.6 * px, w2);
  float cut3 = step(0.6 * px, w3);

  float a1 = fillw(d1, max(w1 * 3.0, 0.04)) * cut1;
  float a2 = fillw(d2, max(w2 * 3.0, 0.04)) * cut2;
  float a3 = fillw(d3, max(w3 * 3.0, 0.04)) * cut3;
  float solid = max(a1, max(a2, a3));

  float dMin = min(d1, min(d2, d3));
  float bloom = EDGE * p_bloom * 0.48 * pulseW * halo(max(dMin, 0.0), 0.11);
  float alpha = max(solid, bloom);

  float inkScale = max(1.0, 0.08 / max(w1, 0.005));
  vec3 cArc1 = inked(mix(c0, c1, 0.35 * env), d1 * inkScale);
  vec3 cArc2 = inked(c2, d2 * inkScale);
  vec3 cArc3 = inked(c1, d3 * inkScale);

  vec3 solidCol = cArc1;
  solidCol = mix(solidCol, cArc2, a2 * (1.0 - a1 * 0.5));
  solidCol = mix(solidCol, cArc3, a3 * (1.0 - a1 * 0.5));

  vec3 glowCol = mix(c0, c1, 0.4);
  vec3 col = mix(glowCol, solidCol, clamp(solid / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(col, alpha);
}`,
});
