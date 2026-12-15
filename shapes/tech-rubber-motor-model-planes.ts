// Shapes for tech.rubber-motor-model-planes: a wooden bench-mounted hand winder, its meshed brass gear train
// and crank, its snapping side-mounted ratchet pawl, its turn-count index dial arc, and the click flash that
// jumps across the pawl on every tooth click.
//
// Every animated term reads U (layer time 0..1) with integer repeats per period so the sustained loop has zero
// seam jump. All colours come strictly from c0, c1, c2 and inked().
import { defineShape } from '../core/define.ts';

/** Wooden hand-winder housing and flat workshop bench plinth. */
export const winderHousing = defineShape({
  name: 'winder-housing',
  about: 'Wooden hand-winder frame sitting on a flat bench base: c0 wood body, c1 bevel trim, c2 brass bolts and pivot lug.',
  params: {
    /** Clicks per period for a subtle bench micro-jolt synced to each snap. Rounded. */
    clicks: 4,
    /** Strength of the subtle jolt on each click (0 for calm/reduced). */
    jolt: 1,
    /** Per-play seed offset for subtle wood grain variation. */
    phase: 0,
    /** 1 for flat themes with no see-through paint; 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float whBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float whSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 whOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float clk = fract(U * max(1.0, floor(p_clicks + 0.5)));
  float kick = p_jolt * exp(-clk * 14.0) * sin(clk * 28.0) * 0.012;
  // Local effect-unit coordinates matching quad half-size (1.24, 0.76) centred at (-0.10, -0.22).
  vec2 p = uv * vec2(1.24, 0.76);
  p.y -= kick;

  // Flat bench base plinth along the bottom.
  float dBase = whBox(p - vec2(-0.02, -0.50), vec2(1.08, 0.13), 0.045);
  // Main wooden cradle body rising behind main gear (-0.14, 0.28) and pinion (+0.64, 0.28).
  float dMainBody = whBox(p - vec2(-0.14, -0.06), vec2(0.56, 0.38), 0.14);
  float dPinBody = whBox(p - vec2(0.54, -0.14), vec2(0.32, 0.28), 0.10);
  // Sloped strut connecting bench base to left pawl mounting lug at (-0.94, 0.38).
  float dLugArm = whSeg(p, vec2(-0.76, -0.44), vec2(-0.92, 0.34)) - 0.12;
  float dLugHead = length(p - vec2(-0.94, 0.38)) - 0.15;
  // Bearing boss behind main gear.
  float dArch = length(p - vec2(-0.14, 0.28)) - 0.36;

  float dWood = min(min(dBase, dMainBody), min(dPinBody, min(dLugArm, min(dLugHead, dArch))));
  // Normalize distance to uv scale (~0.76) for clean fillw() and inked().
  float dN = dWood / 0.76;
  float bodyA = fillw(dN, 0.35);

  // Wood grain striations modulated subtly between c0 and c1.
  float grain = vnoise(vec2(p.x * 2.6 + p_phase * 7.3, p.y * 14.0 + p_phase * 3.1));
  float grainBand = mix(grain, step(0.52, grain), S);
  vec3 woodCol = mix(c0, c1, 0.18 * grainBand);

  // Bench top chamfer line and recessed frame bevel in c1.
  float dBevel = abs(dWood + 0.055) - 0.018;
  float bevelA = fillw(dBevel / 0.76, 0.35) * bodyA;
  float dShelf = abs(p.y + 0.38) - 0.018;
  float shelfMask = step(abs(p.x + 0.02), 1.02) * bodyA;
  float shelfA = fillw(dShelf / 0.76, 0.3) * shelfMask;
  woodCol = mix(woodCol, c1, clamp(max(bevelA * 0.55, shelfA * 0.65), 0.0, 1.0));

  // Brass mounting plate, bench front trim bar, rivets and pawl pivot collar in c2 (accent).
  float dPlate = whBox(p - vec2(-0.14, -0.14), vec2(0.36, 0.16), 0.045);
  float dRailTrim = whBox(p - vec2(-0.02, -0.50), vec2(0.96, 0.042), 0.02);
  float dBoltL = length(p - vec2(-0.88, -0.50)) - 0.062;
  float dBoltM = length(p - vec2(-0.14, -0.50)) - 0.062;
  float dBoltR = length(p - vec2(0.76, -0.50)) - 0.062;
  float dLugPin = length(p - vec2(-0.94, 0.38)) - 0.095;
  float dBrass = min(min(dPlate, dRailTrim), min(min(dBoltL, dBoltM), min(dBoltR, dLugPin)));
  float brassA = fillw(dBrass / 0.76, 0.3) * bodyA;
  woodCol = mix(woodCol, c2, brassA);

  vec4 col = vec4(inked(woodCol, dN), bodyA);
  // Subtle edge lift on soft themes only.
  float rimGlow = (1.0 - S) * EDGE * 0.35 * halo(max(dN, 0.0), 0.09);
  col = whOver(col, vec4(c1, rimGlow));
  return col;
}`,
});

/** Meshed brass ratchet wheel, driven pinion gear, axle hook, revolving crank arm, and sliding gear glint. */
export const winderGearTrain = defineShape({
  name: 'winder-gear-train',
  about: 'Meshed brass ratchet wheel, pinion gear, hook shaft and revolving crank arm: c0 brass gears, c1 specular glint and hubs, c2 crank arm and spoke web.',
  params: {
    /** Main ratchet gear tooth count (8..16). Rounded. */
    teeth: 12,
    /** Ratchet clicks per period (integer advance in teeth). Rounded. */
    clicks: 4,
    /** Whole revolutions of the crank handle per period. Rounded. */
    crankTurns: 1,
    /** Strength and width of the sliding gear glint sheen (0.25..2). */
    glint: 1,
    /** Per-play seed offset for crank and glint starting angle. */
    phase: 0,
    /** 1 when calm (reduced motion: holds still), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float wgSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 wgOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float N = max(6.0, floor(p_teeth + 0.5));
  float clicks = max(1.0, floor(p_clicks + 0.5));
  float crankT = max(1.0, floor(p_crankTurns + 0.5));

  // Local effect-unit coords matching quad half-size (1.04, 0.90) centred at (0.06, 0.06).
  vec2 p = uv * vec2(1.04, 0.90);
  float uAnim = U * (1.0 - C);
  float clk = fract(uAnim * clicks);
  // Crisp ratchet detent: zero at clk=0 and clk=1 so loop is seamless.
  float detent = (1.0 - C) * 0.28 * (TURN / N) * (clk - pow(clk, 2.4));
  float clickPop = (1.0 - C) * exp(-clk * 8.0);

  // ---- Main brass ratchet wheel at (-0.30, 0.00) -> world (-0.24, 0.06)
  vec2 g1 = p - vec2(-0.30, 0.0);
  float r1 = length(g1);
  float ang1 = -uAnim * clicks * (TURN / N) - detent + p_phase * (TURN / N);
  float a1 = atan(g1.y, g1.x) - ang1;
  float f1 = fract(a1 * N / TURN);
  // Crisp asymmetric sawtooth-ratchet tooth profile.
  float tooth1 = smoothstep(0.04, 0.48, f1) * (1.0 - smoothstep(0.68, 0.86, f1));
  float rRim1 = mix(0.46, 0.63, tooth1);
  float dG1 = (r1 - rRim1) * 0.80;

  // ---- Driven pinion gear at (+0.48, 0.00) -> world (+0.54, 0.06)
  vec2 g2 = p - vec2(0.48, 0.0);
  float r2 = length(g2);
  float N2 = 8.0;
  float ang2 = uAnim * clicks * (TURN / N2) + detent * (N / N2) + 0.39 - p_phase * (TURN / N2);
  float a2 = atan(g2.y, g2.x) - ang2;
  float f2 = fract(a2 * N2 / TURN);
  float tooth2 = smoothstep(0.08, 0.36, f2) * (1.0 - smoothstep(0.56, 0.84, f2));
  float rRim2 = mix(0.19, 0.31, tooth2);
  float dG2 = (r2 - rRim2) * 0.80;

  // Winder spindle shaft and small wire hook extending right from pinion (+0.48 -> +0.82).
  float dShaft = wgSeg(p, vec2(0.48, 0.0), vec2(0.76, 0.0)) - 0.058;
  float dHookArc = abs(length(p - vec2(0.81, 0.03)) - 0.068) - 0.026;
  float dHook = min(dShaft, max(dHookArc, -(p.x - 0.75)));

  float dGears = min(min(dG1, dG2), dHook);
  float dGearsN = dGears / 0.90;
  float gearsA = fillw(dGearsN, 0.24);

  // Recessed spoke pockets on main gear (4 clean cutout sectors coloured in c2 so the spokes read clearly).
  float spokeAng = atan(g1.y, g1.x) + uAnim * crankT * TURN - p_phase * TURN;
  float spokeWave = cos(spokeAng * 4.0);
  float webMask = step(0.16, r1) * step(r1, 0.39) * smoothstep(-0.08, 0.16, spokeWave);
  float rimGroove = step(0.39, r1) * step(r1, 0.44);
  float pinRing = step(0.08, r2) * step(r2, 0.145);

  // Sliding specular gearGlint band sweeping diagonally across the brass teeth.
  float glintPos = mix(-1.05, 1.05, fract(uAnim * max(1.0, floor(clicks * 0.5 + 0.5)) + p_phase));
  float diag = dot(p, vec2(0.7071, 0.7071));
  float glintW = 0.09 + 0.11 * p_glint;
  float glintBand = (1.0 - smoothstep(0.0, glintW, abs(diag - glintPos))) * (1.0 - webMask * 0.65);
  float glintRim = smoothstep(0.45, 0.60, r1) * (0.20 + 0.52 * clickPop) * clamp(p_glint * 0.6, 0.0, 1.0);
  float glintAmt = clamp(glintBand * (0.36 + 0.34 * p_glint) + glintRim, 0.0, 1.0);
  glintAmt = mix(glintAmt, step(0.42, glintAmt) * 0.85, S);

  vec3 gearCol = mix(c0, c2, clamp(webMask * 0.84 + rimGroove * 0.45 + pinRing * 0.62, 0.0, 1.0));
  // Crisp brass hub rings without blowing out the gear centre.
  float dHubs = min(r1 - 0.125, r2 - 0.075);
  float hubA = fillw(dHubs / 0.90, 0.35);
  gearCol = mix(gearCol, c1, clamp(glintAmt * 0.72 + hubA * 0.55, 0.0, 1.0));
  vec4 col = vec4(inked(gearCol, dGearsN), gearsA);

  // Controlled brass rim glow behind gears on soft themes only.
  float glowA = (1.0 - S) * EDGE * (0.18 + 0.16 * p_glint * (0.5 + 0.5 * clickPop)) * halo(max(dGearsN, 0.0), 0.11);
  col = wgOver(col, vec4(mix(c0, c1, 0.35), glowA));

  // ---- Revolving wooden/brass hand crank arm on main gear hub.
  float cAng = (-uAnim * crankT + p_phase) * TURN + 0.65;
  vec2 cEnd = vec2(-0.30, 0.0) + 0.46 * vec2(cos(cAng), sin(cAng));
  float dArm = wgSeg(p, vec2(-0.30, 0.0), cEnd) - 0.062;
  float dKnob = length(p - cEnd) - 0.125;
  float dCrank = min(dArm, dKnob);
  float dCrankN = dCrank / 0.90;
  float crankA = fillw(dCrankN, 0.28);
  float knobCap = fillw((length(p - cEnd) - 0.052) / 0.90, 0.25);
  float armStripe = fillw((wgSeg(p, vec2(-0.30, 0.0), cEnd) - 0.022) / 0.90, 0.25);
  vec3 crankCol = mix(c2, c0, armStripe * 0.55);
  crankCol = mix(crankCol, c1, knobCap * 0.85);
  col = wgOver(vec4(inked(crankCol, dCrankN), crankA), col);

  return col;
}`,
});

/** Side-mounted brass ratchet pawl lever, pivot pin, and curved tension leaf spring. */
export const winderPawl = defineShape({
  name: 'winder-pawl',
  about: 'Side-mounted brass ratchet pawl and leaf spring that kicks up and snaps down on each click: c0 pawl arm and spring, c1 contact glint, c2 pivot collar.',
  params: {
    /** Ratchet clicks per period. Rounded. */
    clicks: 4,
    /** Pawl kick amplitude (0.3..2). */
    swing: 1,
    /** Glint strength along the pawl edge on snap (0.25..2). */
    glint: 1,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float wpSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
vec4 wpOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float clicks = max(1.0, floor(p_clicks + 0.5));
  // Local effect-unit coords matching square quad half-size 0.48 centred at (-0.88, 0.24).
  vec2 p = uv * 0.48;
  vec2 piv = vec2(-0.16, -0.08);

  float uAnim = U * (1.0 - C);
  float clk = fract(uAnim * clicks);
  // Ramp up as tooth lifts the pawl, then snap sharply down at clk -> 0/1.
  float lift = (1.0 - C) * smoothstep(0.10, 0.84, clk) * (1.0 - smoothstep(0.84, 0.98, clk));
  float kick = 0.24 * p_swing * lift;
  float snapFlash = (1.0 - C) * exp(-clk * 9.0) * clamp(0.45 + 0.45 * p_glint, 0.0, 1.2);

  // Curved leaf tension spring beneath the pawl arm.
  vec2 spStart = vec2(-0.22, -0.34);
  vec2 spMid = vec2(-0.18 + 0.05 * lift * p_swing, -0.20);
  vec2 spEnd = piv + rot2(kick) * vec2(-0.08, -0.02);
  float dSpring = min(wpSeg(p, spStart, spMid), wpSeg(p, spMid, spEnd)) - (0.026 + 0.008 * p_swing);

  // Pawl body rotated around pivot.
  vec2 q = rot2(-kick) * (p - piv);
  float dTail = wpSeg(q, vec2(-0.13, -0.06), vec2(0.0, 0.0)) - 0.045;
  float dArm = wpSeg(q, vec2(0.0, 0.0), vec2(0.39, 0.24)) - (0.058 + 0.012 * p_swing);
  // Hooked brass catch beak biting down toward the ratchet tooth notch.
  float dBeak = wpSeg(q, vec2(0.39, 0.24), vec2(0.37, 0.12)) - 0.044;
  float dBoss = length(q) - 0.095;
  float dPawl = min(min(dTail, dArm), min(dBeak, dBoss));

  float dAll = min(dPawl, dSpring);
  float dN = dAll / 0.48;
  float alpha = fillw(dN, 0.30);

  // Highlight stripe along upper ridge of pawl and bright contact snap on the beak.
  float ridge = fillw((abs(wpSeg(q, vec2(0.04, 0.05), vec2(0.38, 0.26)) - 0.014)) / 0.48, 0.3);
  float beakGlow = (1.0 - smoothstep(0.02, 0.24, length(q - vec2(0.38, 0.19)))) * (0.25 + 0.75 * snapFlash);
  vec3 colRgb = mix(c0, c1, clamp(max(ridge * 0.45, beakGlow), 0.0, 1.0));
  // Pivot collar in c2 with bright centre pin.
  float dCollar = (length(q) - 0.062) / 0.48;
  colRgb = mix(colRgb, c2, fillw(dCollar, 0.35));
  float dPin = (length(q) - 0.028) / 0.48;
  colRgb = mix(colRgb, c1, fillw(dPin, 0.25));

  vec4 outC = vec4(inked(colRgb, dN), alpha);
  float haloA = (1.0 - S) * EDGE * (0.32 + 0.45 * snapFlash) * halo(max(dN, 0.0), 0.16);
  outC = wpOver(outC, vec4(mix(c0, c1, 0.5), haloA));
  return outC;
}`,
});

/** Turn-count index arc curving over the main ratchet wheel, lighting up discrete counter ticks. */
export const winderDial = defineShape({
  name: 'winder-dial',
  about: 'Turn-count index arc above the gear train with stepped counter ticks: c0 lit ticks, c1 active pulse tick, c2 arc bezel rail.',
  params: {
    /** Number of counter ticks along the arc (2..12). Rounded. */
    turns: 6,
    /** Clicks per period driving the active tick step. Rounded. */
    clicks: 4,
    /** 1 when calm (reduced motion), 0 normal. */
    calm: 0,
    /** 1 for flat themes, 0 for soft themes. */
    solid: 0,
  },
  glsl: `
vec4 wdOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float N = clamp(floor(p_turns + 0.5), 2.0, 12.0);
  float clicks = max(1.0, floor(p_clicks + 0.5));

  // Local effect-unit coords matching quad half-size (0.98, 0.62) centred at (-0.24, 0.52).
  vec2 p = uv * vec2(0.98, 0.62);
  // Gear centre sits at (0.0, -0.46) in dial-local coords (world -0.24, 0.06).
  vec2 q = p - vec2(0.0, -0.46);
  float r = length(q);
  // Angle measured clockwise from top (+y = 0, left = -a, right = +a).
  float ang = atan(q.x, q.y);
  float halfSpan = mix(0.36, 0.94, (N - 2.0) / 10.0);

  // Slim curved bezel rail along inner edge of the ticks (kept at least ~1.5 art pixels thick in pixel themes).
  float railHalfW = max(0.036, 0.78 * PIXEL * 0.62);
  float dRailR = abs(r - 0.74) - railHalfW;
  float dRailA = (abs(ang) - (halfSpan + 0.05)) * 0.74;
  float dRail = max(dRailR, dRailA);
  float dRailN = dRail / 0.62;
  float railA = fillw(dRailN, 0.30);
  vec4 col = vec4(inked(c2, dRailN), railA);

  // Discrete radial counter ticks evenly distributed across [-halfSpan, +halfSpan].
  float span = max(halfSpan * 2.0, 0.01);
  float t = (ang + halfSpan) / span; // 0..1 across the arc
  float idx = clamp(floor(t * N), 0.0, N - 1.0);
  float cellCenter = ((idx + 0.5) / N) * span - halfSpan;
  float tickHalfW = min(0.066, (span / N) * 0.38);
  float dTickA = (abs(ang - cellCenter) - tickHalfW) * 0.88;
  float dTickR = abs(r - 0.90) - 0.096;
  float dTick = max(dTickR, dTickA);
  // Clip cleanly outside the arc endpoints.
  float inArc = step(-0.001, t) * step(t, 1.001);
  float dTickN = dTick / 0.62;
  float tickA = fillw(dTickN, 0.30) * inArc;

  // Active stepping tick synced to U (exact whole cycle per period -> seamless).
  float stepPos = floor(fract(U * (1.0 - C)) * N);
  float clk = fract(U * (1.0 - C) * clicks);
  float pulse = 0.55 + 0.45 * exp(-clk * 5.0);
  float isActive = 1.0 - step(0.5, abs(idx - stepPos));
  float filled = step(idx, stepPos + 0.01);

  vec3 tickCol = mix(mix(c2, c0, 0.78), c0, filled);
  tickCol = mix(tickCol, c1, isActive * (C > 0.5 ? 0.65 : pulse));
  col = wdOver(vec4(inked(tickCol, dTickN), tickA), col);

  // Soft highlight halo on active tick in soft themes only.
  float glowA = (1.0 - S) * EDGE * 0.48 * (0.4 + 0.6 * isActive) * halo(max(dTickN, 0.0), 0.14) * inArc;
  col = wdOver(col, vec4(mix(c0, c1, isActive), glowA));
  return col;
}`,
});

/** Crisp click flash star at the pawl tooth tip and a jumping streak of light racing across the pawl lever. */
export const winderClickFlash = defineShape({
  name: 'winder-click-flash',
  about: 'Sharp click flash at the pawl tooth tip and a light streak jumping across the pawl arm on every click: c0 streak, c1 hot star core, c2 outer flare.',
  params: {
    /** Clicks per period. Rounded. */
    clicks: 4,
    /** Strength and size of the glint and jumping streak (0.25..2). */
    glint: 1,
    /** Spread of the click arc matching pawl swing (0.3..2). */
    swing: 1,
    /** 1 when calm (reduced motion: steady soft diamond glint), 0 normal. */
    calm: 0,
    /** 1 for flat themes (opaque shrinking star & bar), 0 for soft themes. */
    solid: 0,
  },
  glsl: `
float wfSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0);
  return length(pa - ba * h);
}
float wfEaseOut(float x) {
  float t = clamp(x, 0.0, 1.0);
  return 1.0 - (1.0 - t) * (1.0 - t);
}
vec4 wfOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float C = clamp(p_calm, 0.0, 1.0);
  float clicks = max(1.0, floor(p_clicks + 0.5));
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Local effect-unit coords matching quad half-size (0.62, 0.56) centred at (-0.74, 0.38).
  vec2 p = uv * vec2(0.62, 0.56);
  // Tooth contact point at (+0.12, +0.08) -> world (-0.62, 0.46).
  vec2 tip = vec2(0.12, 0.08);
  // Pawl pivot point at (-0.30, -0.22) -> world (-1.04, 0.16).
  vec2 tail = vec2(-0.30, -0.22);

  float clk = fract(U * clicks);
  // Envelope peaks swiftly after click snap and reaches 0 cleanly by clk = 0.68.
  float env = smoothstep(0.0, 0.05, clk) * (1.0 - smoothstep(0.10, 0.68, clk));
  float scale = mix(env, 0.62, C) * (0.50 + 0.55 * p_glint);

  // ---- 1. Crisp 4-point mechanical star glint right at the pawl-tooth contact.
  vec2 q = rot2(0.28) * (p - tip);
  float rayLen = 0.29 * scale;
  float rayW = max(0.015, 0.038 * scale);
  float dH = wfSeg(q, vec2(-rayLen, 0.0), vec2(rayLen, 0.0)) - rayW * (1.0 - clamp(abs(q.x) / max(rayLen, 1e-4), 0.0, 0.82));
  float dV = wfSeg(q, vec2(0.0, -rayLen * 0.88), vec2(0.0, rayLen * 0.88)) - rayW * (1.0 - clamp(abs(q.y) / max(rayLen * 0.88, 1e-4), 0.0, 0.82));
  float dCore = length(q) - 0.065 * scale;
  float dStar = min(min(dH, dV), dCore);
  float starOn = step(mix(0.02, max(0.07, 2.0 * px), S), rayLen);
  float dStarN = dStar / 0.56;
  float starA = max(fillw(dStarN, 0.35), (1.0 - S) * EDGE * 0.72 * halo(max(dStarN, 0.0), 0.22 * scale + 0.02)) * starOn;

  // ---- 2. Jumping light streak racing from tooth contact tip across the pawl arm toward the pivot.
  float travel = clamp((clk - 0.02) / 0.50, 0.0, 1.0);
  float streakEnv = (1.0 - C) * smoothstep(0.02, 0.08, clk) * (1.0 - smoothstep(0.36, 0.58, clk));
  vec2 jHead = mix(tip, tail, wfEaseOut(travel));
  vec2 jTail = mix(tip, tail, max(0.0, wfEaseOut(travel) - 0.48));
  // Crisp upward arch hugging the pawl back.
  vec2 perp = normalize(vec2(-(tail.y - tip.y), tail.x - tip.x));
  vec2 jMid = mix(jHead, jTail, 0.5) + perp * (0.05 + 0.035 * p_swing);
  float streakW = (0.032 + 0.020 * p_glint) * streakEnv;
  float dJump = min(wfSeg(p, jHead, jMid), wfSeg(p, jMid, jTail)) - streakW;
  float jumpOn = step(mix(0.005, max(0.015, 0.85 * px), S), streakW);
  float dJumpN = dJump / 0.56;
  float jumpA = max(fillw(dJumpN, 0.3), (1.0 - S) * EDGE * 0.65 * halo(max(dJumpN, 0.0), 0.14)) * jumpOn;

  // ---- 3. Brief outer click arc expanding off the tooth contact.
  float arcR = (0.08 + 0.24 * p_swing * wfEaseOut(clamp(clk / 0.50, 0.0, 1.0)));
  float arcW = (0.032 * p_glint) * (1.0 - C) * (1.0 - smoothstep(0.06, 0.50, clk));
  float angTip = atan(p.y - tip.y, p.x - tip.x);
  float dArcMask = (abs(angTip - 1.95) - 0.92) * max(arcR, 0.05);
  float dArc = max(abs(length(p - tip) - arcR) - arcW, dArcMask);
  float arcOn = step(mix(0.005, max(0.015, 0.85 * px), S), arcW);
  float dArcN = dArc / 0.56;
  float arcA = max(fillw(dArcN, 0.3), (1.0 - S) * EDGE * 0.5 * halo(max(dArcN, 0.0), 0.12)) * arcOn;

  vec4 col = vec4(inked(c2, dArcN), arcA * mix(0.85, 1.0, S));
  col = wfOver(vec4(inked(mix(c0, c1, 0.45), dJumpN), jumpA), col);
  vec3 starCol = mix(c1, c0, smoothstep(0.02, max(0.20 * scale, 0.03), length(q)));
  col = wfOver(vec4(inked(starCol, dStarN), starA), col);
  return col;
}`,
});
