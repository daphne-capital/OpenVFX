// Shapes for energy.diode-one-way-gate: a glowing schematic PN diode gate and flowing one-way chevron pulses.
import { defineShape } from '../core/define.ts';

/**
 * A sleek schematic diode one-way gate pointing along +x:
 * anode rail (left) -> forward-pointing PN triangle -> glowing junction seam -> cathode barrier bar (right) -> cathode rail.
 * Colours: c0 = diode shell & circuit rails (primary), c1 = doped semiconductor body & frame (secondary), c2 = PN seam & cathode strip glow (core).
 */
export const diodeGateBody = defineShape({
  name: 'diode-gate-body',
  about:
    'A horizontal schematic diode gate pointing along +x with anode/cathode leads, a forward triangle, a glowing PN seam and a vertical cathode bar.',
  params: {
    /** Half-height of the diode triangle and cathode bar in uv units, 0.25..0.75. */
    height: 0.56,
    /** Stroke thickness of the diode outline, leads and cathode strip in uv units. */
    width: 0.072,
    /** Brightness of the PN junction seam and forward conduction sheen, 0.2..1.6. */
    seam: 0.9,
    /** Integer conduction wave cycles per loop period for seamless looping. */
    cycles: 2,
    /** Breathing pulse amplitude 0..1. */
    pulse: 0.4,
    /** Overall reveal scale 0..1 for crisp open/close without ghosting. */
    open: 1,
  },
  thin: 'width',
  glsl: `vec4 diodeOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}
// Exact signed distance to an isosceles triangle pointing along +x with base at x0 and apex at x1.
float sdRightTri(vec2 p, float x0, float x1, float hh) {
  float e1 = sdSeg(p, vec2(x0, -hh), vec2(x0, hh));
  float e2 = sdSeg(p, vec2(x0, hh), vec2(x1, 0.0));
  float e3 = sdSeg(p, vec2(x1, 0.0), vec2(x0, -hh));
  float dist = min(e1, min(e2, e3));
  float s1 = p.x - x0;
  float dx = max(x1 - x0, 0.01);
  float maxY = hh * (x1 - p.x) / dx;
  float inside = step(0.0, s1) * step(p.x, x1) * step(abs(p.y), maxY);
  return mix(dist, -dist, inside);
}
vec4 shape(vec2 uv) {
  float openS = clamp(p_open, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = EDGE < 0.2 ? max(0.024, 0.9 * px) : max(0.008, 0.5 * px);
  if (openS < (EDGE < 0.2 ? 0.30 : 0.04) || p_width < minW) return vec4(0.0);

  float hh = clamp(p_height, 0.24, 0.80) * openS;
  float w = max(p_width * openS, PIXEL * 0.8);
  float xBase = -0.46 * openS;
  float xTip = 0.40 * openS;
  float xCath = xTip + w * 0.72;
  float xLeadEnd = 0.90 * openS;

  // Anode (left) and cathode (right) circuit lead rails with terminal pads.
  float dAnode = sdBox(vec2(uv.x - 0.5 * (-xLeadEnd + xBase), uv.y), vec2(0.5 * (xBase + xLeadEnd), w * 0.54));
  float dCathLead = sdBox(vec2(uv.x - 0.5 * (xCath + xLeadEnd), uv.y), vec2(0.5 * (xLeadEnd - xCath), w * 0.54));
  float dAnodePad = length(uv - vec2(-xLeadEnd + w * 0.6, 0.0)) - w * 1.1;
  float dCathPad = length(uv - vec2(xLeadEnd - w * 0.6, 0.0)) - w * 1.1;
  float dLeads = min(min(dAnode, dCathLead), min(dAnodePad, dCathPad));

  // Forward-pointing diode triangle (|>) interior + crisp shell rim.
  float dTri = sdRightTri(uv, xBase, xTip, hh);
  float dTriRim = abs(dTri) - w * 0.54;

  // Vertical cathode barrier bar (|) standing cleanly at the triangle's tip.
  float dBar = sdBox(vec2(uv.x - xCath, uv.y), vec2(w * 0.68, hh * 1.04)) - w * 0.14;

  // Glowing vertical PN junction seam inside the diode.
  float seamX = mix(xBase, xTip, 0.40);
  float seamHalfH = hh * (xTip - seamX) / max(xTip - xBase, 0.01) * 0.88;
  float dSeam = sdBox(vec2(uv.x - seamX, uv.y), vec2(max(w * 0.36 * clamp(p_seam, 0.4, 1.5), PIXEL * 0.65), seamHalfH));

  // Seamless looping conduction wave traveling left -> right across the semiconductor interior.
  float cycles = max(1.0, floor(p_cycles + 0.5));
  float phase = 6.2831853 * cycles * U;
  float wave = 0.5 + 0.5 * sin(uv.x * 9.0 - phase);
  float breath = 0.82 + 0.18 * p_pulse * cos(phase);

  float inkScale = max(1.0, 0.092 / max(w, 1e-4));
  float edgeMask = 1.0 - smoothstep(0.88, 1.0, max(abs(uv.x), abs(uv.y)));

  // Soft outer glow halo on soft themes only.
  float dFrame = min(min(dTriRim, dBar), dLeads);
  float bloom = EDGE * (0.34 + 0.24 * clamp(p_seam, 0.0, 1.6)) * breath * halo(max(dFrame, 0.0), w * 1.6 + 0.06) * edgeMask;
  vec4 outCol = vec4(mix(c0, c2, 0.3), bloom);

  // 1. Doped semiconductor interior fill inside the diode triangle (c1: secondary, with subtle forward wave).
  float aFill = fillw(dTri, hh * 0.6);
  float pSide = smoothstep(seamX - 0.12, seamX + 0.12, uv.x);
  vec3 bodyCol = mix(c1, mix(c0, c1, 0.42), pSide * 0.52 + wave * 0.28 * clamp(p_seam, 0.0, 1.4));
  float fillAlpha = aFill * mix(0.90, 0.54 + 0.22 * wave, EDGE);
  outCol = diodeOver(vec4(bodyCol, fillAlpha), outCol);

  // 2. Anode & cathode circuit rails + diode triangle outer rim (c0: primary).
  float dShell = min(dLeads, dTriRim);
  float aShell = fillw(dShell, w * 1.5);
  vec3 shellCol = inked(mix(c0, c2, 0.22 * wave * breath), dShell * inkScale);
  outCol = diodeOver(vec4(shellCol, aShell), outCol);

  // 3. Glowing PN junction seam inside the triangle (c2: core + c0 tint).
  float aSeam = fillw(dSeam, w * 1.4);
  float seamHot = clamp(0.45 + 0.5 * p_seam * breath, 0.0, 1.0);
  vec3 seamCol = mix(c0, c2, seamHot);
  outCol = diodeOver(vec4(seamCol, aSeam), outCol);

  // 4. Vertical cathode barrier strip (c0 body with hot c2 landing edge facing left).
  float aBar = fillw(dBar, w * 1.5);
  float leftEdge = 1.0 - smoothstep(-w * 0.7, w * 0.5, uv.x - (xCath - w * 0.5));
  vec3 barCol = inked(mix(c0, c2, leftEdge * (0.48 + 0.44 * clamp(p_seam, 0.0, 1.4)) * breath), dBar * inkScale);
  outCol = diodeOver(vec4(barCol, aBar), outCol);

  return outCol;
}`,
});

/**
 * Sleek directional one-way pulse chevrons (>>>) nested neatly along the diode channel from anode to cathode.
 * Colours: c0 = glowing chevrons (accent), c1 = hot leading chevron crests (core), c2 = trailing wake (secondary).
 */
export const junctionPulse = defineShape({
  name: 'junction-pulse',
  about:
    'A clean train of forward-pointing directional chevrons nested along the diode channel, streaming left-to-right into the cathode strip.',
  params: {
    /** Half-height of the chevrons in uv units. */
    height: 0.34,
    /** Stroke half-width of each chevron arm in uv units. */
    width: 0.056,
    /** Integer scroll cycles per loop period for seamless looping. */
    cycles: 2,
    /** Spacing of chevrons along x, 2..5 visible at once. */
    count: 3,
    /** Overall reveal scale 0..1 for crisp open/close. */
    open: 1,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float openS = clamp(p_open, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float minW = EDGE < 0.2 ? max(0.022, 0.9 * px) : max(0.006, 0.45 * px);
  if (openS < (EDGE < 0.2 ? 0.30 : 0.04) || p_width < minW) return vec4(0.0);

  float hh = clamp(p_height, 0.16, 0.58) * openS;
  float w = max(p_width * openS, PIXEL * 0.75);
  float xMin = -0.82 * openS;
  float xMax = 0.42 * openS;
  float span = max(xMax - xMin, 0.2);

  // Wrap chevron phase seamlessly across U with integer cycles.
  float cycles = max(1.0, floor(p_cycles + 0.5));
  float cnt = clamp(floor(p_count + 0.5), 2.0, 5.0);
  float cellW = span / cnt;
  float scroll = fract(U * cycles) * cellW;

  // Sleek forward-pointing chevron '>'.
  float slant = 0.62;
  float xSkew = uv.x + abs(uv.y) * slant;
  float localX = mod(xSkew - xMin - scroll + cellW * 4.0, cellW) - cellW * 0.5;

  float dChev = abs(localX) / sqrt(1.0 + slant * slant) - w;
  // Taper channel envelope cleanly to match the narrowing diode triangle toward the cathode tip.
  float xNorm = clamp((uv.x - xMin) / span, 0.0, 1.0);
  float envH = hh * (1.0 - 0.52 * smoothstep(0.28, 1.0, xNorm));
  float dBox = max(abs(uv.y) - envH, max(xMin - uv.x, uv.x - xMax));
  float d = max(dChev, dBox);

  // Fade gently at anode entry and dissolve cleanly right at the cathode strip.
  float endFade = smoothstep(0.0, 0.18, xNorm) * (1.0 - smoothstep(0.76, 1.0, xNorm));
  float envMask = mix(step(0.28, endFade), endFade, EDGE);

  float aFill = fillw(d, w * 1.45) * envMask;
  float edgeMask = 1.0 - smoothstep(0.88, 1.0, max(abs(uv.x), abs(uv.y)));
  float bloom = EDGE * 0.55 * halo(max(d, 0.0), w * 1.4 + 0.04) * envMask * edgeMask;
  float cover = clamp(max(aFill, bloom), 0.0, 1.0);

  // Hot leading edge (c1: core), vibrant chevron body (c0: accent), trailing wake (c2: secondary).
  float lead = smoothstep(-w * 0.3, w * 0.65, localX);
  float wake = smoothstep(w * 0.2, -w * 0.9, localX);
  vec3 col = mix(c0, c2, wake * 0.55);
  col = mix(col, c1, lead * 0.78);

  float inkScale = max(1.0, 0.095 / max(w, 1e-4));
  vec3 fillCol = inked(col, d * inkScale);
  vec3 finalRgb = mix(c0, fillCol, clamp(aFill / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
