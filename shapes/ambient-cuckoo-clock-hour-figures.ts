// Shapes for ambient.cuckoo-clock-hour-figures: a painted Black Forest cuckoo-clock chalet and wooden parade stage,
// an eight-figure carved villager procession with stretching overhead lamp shadows, and a swinging brass pendulum.
import { defineShape } from '../core/define.ts';

const CUCKOO_GLSL = `
float ckRBoxSd(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float ckSegSd(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
float ckTriSd(vec2 p, float w, float h) {
  vec2 q = vec2(abs(p.x), p.y);
  vec2 e = vec2(w, -h);
  vec2 a = q - e * clamp(dot(q, e) / max(dot(e, e), 1e-5), 0.0, 1.0);
  vec2 b = q - vec2(clamp(q.x, 0.0, w), -h);
  float s = -sign(e.y);
  vec2 d = min(
    vec2(dot(a, a), s * (q.x * e.y - q.y * e.x)),
    vec2(dot(b, b), s * (q.y + h))
  );
  return -sqrt(d.x) * sign(d.y);
}
vec4 ckOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/**
 * Carved painted cuckoo-clock chalet cabinet, twin arched parade doorways, wide wooden balcony stage deck,
 * decorative clock dial medallion, and overhead brass stage lamp casting a warm cone across the floorboards.
 * c0: carved chalet timber & roof eaves (secondary), c1: lit wooden floorboards & clock dial (primary), c2: brass lamp, chalet roof trim & balcony apron (accent).
 */
export const cuckooClockStage = defineShape({
  name: 'cuckoo-clock-stage',
  about: 'A painted wooden cuckoo-clock chalet facade, twin doorway huts, balcony stage and overhead brass lamp.',
  params: {
    /** Horizontal span scale of the wooden parade stage (0.65..1.25). */
    stageLen: 1,
    /** Warmth and intensity of the central overhead lamp cone (0.25..2.0). */
    lamp: 1,
    /** Clock dial hand progress over the loop (0..1). */
    phase: 0,
    /** 1 for flat themes (fx.look.solid > 0); 0 for soft themes. */
    solid: 0,
  },
  glsl: `${CUCKOO_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float halfW = clamp(0.66 * p_stageLen, 0.42, 0.80);

  // Carved wooden chalet wall backing & peaked alpine gable roof with generous accent eaves.
  float dBackWall = ckRBoxSd(uv - vec2(0.0, 0.06), vec2(halfW * 0.92, 0.29), 0.025);
  float dRoof = ckTriSd(uv - vec2(0.0, 0.74), halfW * 1.06, 0.40);
  float dRoofTrim = abs(dRoof) - max(0.042, 1.15 * PIXEL);

  // Wide 3/4-perspective wooden parade floorboards & carved scalloped balcony apron below.
  float dStageDeck = ckRBoxSd(uv - vec2(0.0, -0.25), vec2(halfW, 0.068), 0.018);
  float dStageApron = ckRBoxSd(uv - vec2(0.0, -0.345), vec2(halfW * 0.88, 0.046), 0.018);
  float dStage = min(dStageDeck, dStageApron);

  // Twin arched painted hut doorways at left and right ends of the stage where villagers enter & exit.
  float doorX = halfW * 0.77;
  float dDoorL = ckRBoxSd(uv - vec2(-doorX, -0.065), vec2(0.072, 0.13), 0.052);
  float dDoorR = ckRBoxSd(uv - vec2(doorX, -0.065), vec2(0.072, 0.13), 0.052);
  float dDoors = min(dDoorL, dDoorR);
  float dDoorFrames = min(
    ckRBoxSd(uv - vec2(-doorX, -0.06), vec2(0.105, 0.158), 0.068),
    ckRBoxSd(uv - vec2(doorX, -0.06), vec2(0.105, 0.158), 0.068)
  );

  // Decorative round cuckoo-clock dial medallion nestled under the carved gable peak.
  vec2 dialP = uv - vec2(0.0, 0.45);
  float dDial = length(dialP) - 0.125;
  float dDialRim = abs(dDial) - max(0.024, 0.95 * PIXEL);
  float angM = p_phase * 6.2831853;
  vec2 handM = vec2(sin(angM), cos(angM)) * 0.085;
  float dHandM = ckSegSd(dialP, vec2(0.0), handM) - max(0.012, 0.8 * PIXEL);
  float dHandH = ckSegSd(dialP, vec2(0.0), vec2(0.045, 0.042)) - max(0.014, 0.85 * PIXEL);
  float dHands = min(dHandM, dHandH);

  // Overhead hanging brass stage lamp centered above the parade boards.
  float dLampStem = ckSegSd(uv, vec2(0.0, 0.30), vec2(0.0, 0.22)) - max(0.014, 0.85 * PIXEL);
  float dLampHood = ckTriSd(uv - vec2(0.0, 0.25), 0.11, 0.068);
  float dLampBulb = length(uv - vec2(0.0, 0.175)) - 0.038;
  float dLamp = min(dLampStem, min(dLampHood, dLampBulb));

  // Complete architectural chalet silhouette.
  float dChalet = min(min(dBackWall, dRoof), min(dStage, dLamp));
  float inChalet = fill(dChalet);

  // Warm overhead triangular lamp cone shining down onto the wooden floorboards.
  float coneY = clamp((0.18 - uv.y) / 0.44, 0.0, 1.0);
  float coneW = 0.06 + coneY * (0.38 + 0.12 * clamp(p_lamp, 0.25, 2.0));
  float inConeY = step(-0.24, uv.y) * step(uv.y, 0.18);
  float coneSoft = smoothstep(coneW, coneW * 0.14, abs(uv.x)) * inConeY * smoothstep(-0.26, -0.17, uv.y);
  float coneA = coneSoft * clamp(0.18 + 0.22 * p_lamp, 0.1, 0.48) * edgeFade;

  // Horizontal wood plank grooves across the chalet wall.
  float plankLine = smoothstep(0.015, 0.002, abs(fract(uv.y * 11.0) - 0.5) * 0.08);

  // Soft-theme richly shaded wooden chalet with distinct primary, secondary & accent architectural zones.
  vec3 wallRgb = mix(c0 * 0.72, c0, 0.55 + 0.35 * smoothstep(-0.2, 0.3, uv.y));
  wallRgb = mix(wallRgb, c0 * 0.54, plankLine * 0.35);
  vec3 bodyRgb = mix(wallRgb, mix(c0, c2, 0.22), fill(dRoof));
  bodyRgb = mix(bodyRgb, c2, fill(dRoofTrim) * 0.95);
  bodyRgb = mix(bodyRgb, mix(c2, c1, 0.32), fill(dDoorFrames) * 0.92);
  bodyRgb = mix(bodyRgb, c0 * 0.28, fill(dDoors) * 0.96);
  // Bright illuminated wooden floorboards directly under the lamp so dark stretching shadows pop sharply!
  float stageLit = smoothstep(0.62, 0.0, abs(uv.x)) * clamp(0.55 + 0.42 * p_lamp, 0.35, 1.15);
  vec3 deckRgb = mix(mix(c0, c1, 0.75), c1, stageLit);
  bodyRgb = mix(bodyRgb, deckRgb, fill(dStageDeck));
  bodyRgb = mix(bodyRgb, c2, fill(dStageApron) * 0.92);
  // Clock dial medallion & crisp hands (using sharper fillw so hands remain legible in soft themes).
  bodyRgb = mix(bodyRgb, c1, fillw(dDial, 0.35));
  bodyRgb = mix(bodyRgb, c2, fillw(dDialRim, 0.35));
  bodyRgb = mix(bodyRgb, c0 * 0.35, fillw(dHands, 0.25));
  // Overhead brass lamp hood & warm bulb.
  bodyRgb = mix(bodyRgb, c2, fillw(min(dLampStem, dLampHood), 0.32));
  bodyRgb = mix(bodyRgb, mix(c1, c2, 0.3), fillw(dLampBulb, 0.35));
  // Warm lamp light washing across the chalet stage wall behind the marching troupe.
  bodyRgb = mix(bodyRgb, mix(c1, c2, 0.58), coneSoft * fill(dBackWall) * (1.0 - fill(dDoors)) * clamp(0.24 + 0.22 * p_lamp, 0.16, 0.56));

  float rimHalo = (1.0 - S) * EDGE * 0.30 * halo(max(dChalet, 0.0), 0.085) * edgeFade;
  vec4 softCol = vec4(mix(c1, c2, 0.55), rimHalo);
  softCol = ckOver(vec4(bodyRgb, inChalet * 0.98), softCol);
  softCol = ckOver(vec4(mix(c1, c2, 0.65), coneA), softCol);

  // Flat-theme crisp cel-shaded chalet stage (strictly opaque alpha = 1 inside silhouette, zero flat-fades!).
  float flatCone = step(abs(uv.x), coneW * 0.78) * inConeY * fill(dBackWall) * (1.0 - fill(dDoors));
  vec3 flatRgb = c0;
  flatRgb = mix(flatRgb, c1, flatCone * 0.95);
  flatRgb = mix(flatRgb, c2, fill(dRoofTrim));
  flatRgb = mix(flatRgb, c2, fill(dDoorFrames));
  flatRgb = mix(flatRgb, c0 * 0.48, fill(dDoors));
  flatRgb = mix(flatRgb, c1, fill(dStageDeck));
  flatRgb = mix(flatRgb, c2, fill(dStageApron));
  flatRgb = mix(flatRgb, c1, fill(dDial));
  flatRgb = mix(flatRgb, c2, fill(dDialRim));
  flatRgb = mix(flatRgb, c0, fill(dHands));
  flatRgb = mix(flatRgb, c2, fill(dLamp));
  vec4 flatCol = vec4(inked(flatRgb, dChalet), inChalet);

  return mix(softCol, flatCol, S);
}`,
});

/**
 * Single-file procession of up to 8 carved wooden villagers marching across the cuckoo-clock balcony stage.
 * As each figure passes under the central overhead lamp, its floor shadow swings and stretches boldly along the floorboards.
 * c0: lit villager cloak (primary), c1: carved face, alpine hat highlight & lamp rim (core), c2: painted alternate tunic & cap (accent).
 */
export const cuckooMarchFigures = defineShape({
  name: 'cuckoo-march-figures',
  about: 'A marching single-file parade of carved wooden villagers with stretching overhead lamp shadows.',
  params: {
    /** Number of marching carved figures (3..8). */
    count: 8,
    /** Normalized procession loop progress (0..1). */
    phase: 0,
    /** Horizontal span scale matching the wooden stage (0.65..1.25). */
    stageLen: 1,
    /** Length of each figure shadow stretching away from the centre lamp (0.25..1.85). */
    shadow: 1,
    /** Rhythmic vertical marching step bob amplitude (0.0..1.5). */
    bob: 1,
    /** 1 for flat themes; 0 for soft themes. */
    solid: 0,
  },
  glsl: `${CUCKOO_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));
  float halfW = clamp(0.66 * p_stageLen, 0.42, 0.80);
  float span = halfW * 0.76;
  float cnt = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float floorY = -0.21;
  float minW = max(0.018, 0.95 * PIXEL);

  vec4 shadowAccum = vec4(0.0);
  vec4 figAccum = vec4(0.0);

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float isOn = step(fi + 0.5, cnt);
    float prog = fract(p_phase + fi / cnt);
    float fx = mix(-span, span, prog);

    // Smooth doorway emergence from the left hut and re-entry into the right hut.
    float doorGate = smoothstep(0.0, 0.085, prog) * smoothstep(1.0, 0.915, prog);
    float flatDoor = step(0.045, prog) * step(prog, 0.955);
    float vis = isOn * mix(doorGate, flatDoor, S);

    // Rhythmic wooden marching step bob as each villager walks across the boards.
    float stepBob = abs(sin(prog * 14.0 * 3.14159265)) * 0.025 * clamp(p_bob, 0.0, 1.5);
    float figScale = mix(0.68 + 0.32 * doorGate, 1.0, S);

    // Bold stretching shadow sweeping along the lit wooden floorboards away from the central overhead lamp (x = 0).
    // Clipped cleanly to the wooden balcony deck width so shadows never overhang into empty air.
    float shLen = (0.055 + abs(fx) * 0.42 * clamp(p_shadow, 0.2, 2.0)) * figScale;
    float shCenter = fx + sign(fx) * shLen * 0.54;
    float dSh = ckRBoxSd(uv - vec2(shCenter, floorY - 0.036), vec2(shLen * 0.58 + minW, max(0.020, 0.95 * PIXEL)), 0.014);
    float onDeck = smoothstep(halfW - 0.01, halfW - 0.04, abs(uv.x));
    float onDeckFlat = step(abs(uv.x), halfW - 0.025);
    float shSoftA = fillw(dSh, 0.32) * onDeck * vis * 0.82 * edgeFade;
    float shFlatA = fill(dSh) * onDeckFlat * vis * edgeFade;
    vec3 shRgb = mix(c0 * 0.20, c0 * 0.36, S);
    shadowAccum = ckOver(vec4(shRgb, mix(shSoftA, shFlatA, S)), shadowAccum);

    // Larger, crisp carved wooden villager silhouette: base plinth feet, painted cloak tunic, carved round head & alpine peaked hat.
    vec2 fp = (uv - vec2(fx, floorY + stepBob)) / max(figScale, 0.25);
    float dFeet = ckRBoxSd(fp - vec2(0.0, 0.018), vec2(max(0.030, minW * 1.1), 0.020), 0.008);
    float dTunic = ckRBoxSd(fp - vec2(0.0, 0.095), vec2(max(0.042, minW * 1.45), 0.068), 0.020);
    float dHead = length(fp - vec2(0.0, 0.192)) - max(0.036, minW * 1.3);
    float dHat = ckTriSd(fp - vec2(0.0, 0.278), max(0.044, minW * 1.5), 0.066);
    float dFig = min(min(dFeet, dTunic), min(dHead, dHat));
    float inFig = mix(fillw(dFig, 0.26), fill(dFig), S) * vis * edgeFade;

    // Alternate painted cloak colors between primary (c0) and accent (c2) so the parade reads as vivid painted woodcraft.
    float alt = mod(fi, 2.0);
    vec3 cloakRgb = mix(c0, c2, alt);
    vec3 hatRgb = mix(c2, c0, alt);
    float underLamp = smoothstep(0.36, 0.0, abs(fx));

    vec3 figRgb = cloakRgb;
    figRgb = mix(figRgb, c1, fillw(dHead, 0.26));
    figRgb = mix(figRgb, hatRgb, fillw(dHat, 0.26));
    // Crisp dark carved contour in soft themes so every villager silhouette pops sharply off the lit lamp cone!
    float softContour = (1.0 - S) * smoothstep(-0.016, 0.004, dFig) * 0.55;
    figRgb = mix(figRgb, c0 * 0.22, softContour);
    float lampRim = smoothstep(0.08, 0.24, fp.y) * (0.28 + 0.52 * underLamp);
    figRgb = mix(figRgb, c1, lampRim * (1.0 - 0.55 * S));

    vec3 finalFigRgb = mix(figRgb, inked(figRgb, dFig), S);
    figAccum = ckOver(vec4(finalFigRgb, inFig), figAccum);
  }

  // Layer carved wooden villagers cleanly over their stretching stage shadows.
  return ckOver(figAccum, shadowAccum);
}`,
});

/**
 * Swinging carved wooden pendulum rod and polished brass bob disc hanging beneath the cuckoo-clock balcony.
 * c0: carved pendulum stem (secondary), c1: polished brass pendulum bob disc (accent), c2: specular highlight glint (core).
 */
export const cuckooPendulum = defineShape({
  name: 'cuckoo-pendulum',
  about: 'A swinging brass cuckoo-clock pendulum hanging beneath the carved balcony stage.',
  params: {
    /** Signed pendulum swing angle in radians (-0.7..+0.7). */
    angle: 0,
    /** 1 for flat themes; 0 for soft themes. */
    solid: 0,
  },
  glsl: `${CUCKOO_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float edgeFade = 1.0 - smoothstep(0.84, 0.98, max(abs(uv.x), abs(uv.y)));

  vec2 pivot = vec2(0.0, -0.35);
  float len = 0.37;
  vec2 dir = vec2(sin(p_angle), -cos(p_angle));
  vec2 bobPos = pivot + dir * len;

  float rodW = max(0.018, 0.9 * PIXEL);
  float dRod = ckSegSd(uv, pivot, bobPos) - rodW;
  float dBob = length(uv - bobPos) - 0.105;
  float dInner = length(uv - bobPos) - 0.056;
  float dAll = min(dRod, dBob);

  float inside = mix(fillw(dAll, 0.28), fill(dAll), S) * edgeFade;
  if (inside <= 0.001 && S > 0.5) return vec4(0.0);

  // Soft-theme metallic pendulum bob with specular core highlight and warm edge halo.
  vec3 softRgb = c0;
  float sheen = smoothstep(0.095, -0.02, length(uv - (bobPos + vec2(-0.025, 0.030))));
  vec3 bobRgb = mix(c1, c2, 0.25 + 0.65 * sheen);
  softRgb = mix(softRgb, bobRgb, fillw(dBob, 0.28));
  float rimHalo = (1.0 - S) * EDGE * 0.38 * halo(max(dBob, 0.0), 0.11) * edgeFade;
  vec4 softCol = vec4(mix(c1, c2, 0.5), rimHalo);
  softCol = ckOver(vec4(softRgb, inside * 0.98), softCol);

  // Flat-theme crisp inked pendulum rod + bold brass bob disc with sunlit core crescent.
  vec3 flatRgb = mix(c0, c1, fill(dBob));
  flatRgb = mix(flatRgb, c2, fill(dInner) * step(-0.01, (uv.y - bobPos.y) - (uv.x - bobPos.x) * 0.5));
  vec4 flatCol = vec4(inked(flatRgb, dAll), inside);

  return mix(softCol, flatCol, S);
}`,
});
