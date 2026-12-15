// Shapes for tech.transformer-coil-hum: a laminated silicon-steel transformer core and drifting electromagnetic hum rings.
import { defineShape } from '../core/define.ts';

/**
 * A squared stack of thin silicon-steel lamination sheets with four corner rivets and a central enamelled copper
 * winding bobbin. A pale wave climbs the stack seamlessly over U in 0..1, lifting each sheet's ruled edge sheen
 * and rolled-steel grain into view one layer at a time.
 * c0 is the silicon-steel lamination stack (secondary), c1 the enamelled copper coil and sheen wave (primary),
 * c2 the bright climbing wave crest and ruled sheet edge glint (core).
 */
export const laminatedCore = defineShape({
  name: 'laminated-core',
  about: 'A squared stack of laminated silicon-steel sheets and copper coil winding with a climbing metallic shimmer wave.',
  params: { open: 1, sheets: 8, sheen: 1, grain: 1 },
  thin: '',
  glsl: `float boxD(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv;
  float px = max(PIXEL, 0.004);

  // Squared silicon-steel lamination frame sitting safely inside [-0.72, +0.72].
  float dOuter = boxD(p, vec2(0.7, 0.66)) - 0.03;
  // Two rectangular winding windows cut into the left and right halves of the E-I core.
  float winX = abs(p.x) - 0.34;
  float dWin = boxD(vec2(winX, p.y), vec2(0.14, 0.36)) - 0.02;
  float dCore = max(dOuter, -dWin);

  // Central enamelled copper bobbin wrapping the middle leg of the transformer core.
  float dCoil = boxD(p, vec2(0.24, 0.4)) - 0.025;

  // Four corner clamping bolts holding the lamination stack.
  vec2 boltP = abs(p) - vec2(0.57, 0.54);
  float dBolt = length(boltP) - max(0.045, 1.3 * px);

  float dAll = min(dCore, dCoil);
  float edgeFade = 1.0 - smoothstep(0.78, 0.96, max(abs(uv.x), abs(uv.y)));

  float covCore = fill(dCore) * edgeFade;
  float covCoil = fill(dCoil) * edgeFade;
  float covBolt = fillw(dBolt, 0.1) * edgeFade;
  float solidCov = max(covCore, covCoil);

  // Seamless wave climbing the stack bottom-to-top once per loop period U in 0..1.
  float yNorm = clamp((p.y + 0.68) / 1.36, 0.0, 1.0);
  float nSheets = clamp(floor(p_sheets + 0.5), 4.0, 12.0);
  float sheetCoord = yNorm * nSheets;
  float sheetIdx = floor(sheetCoord);
  float sheetFrac = fract(sheetCoord);
  float sheetY = (sheetIdx + 0.5) / nSheets;

  // Periodic wrap distance between the climbing wave and each horizontal lamination sheet.
  float wrapDiff = abs(fract(sheetY - U + 0.5) - 0.5);
  float waveBand = exp(-wrapDiff * wrapDiff * 24.0);
  float waveContinuous = exp(-pow(abs(fract(yNorm - U + 0.5) - 0.5), 2.0) * 30.0);

  // Crisp ruled horizontal lamination edge line on each sheet + brushed rolled-steel grain streaks.
  float groove = 1.0 - smoothstep(0.0, max(0.18, 1.35 * px * nSheets), min(sheetFrac, 1.0 - sheetFrac));
  float sheetEdge = smoothstep(0.68, 0.94, sheetFrac);
  float gHash = sin(p.x * 24.0 + sheetIdx * 5.7 + PLAY * 6.2831853) * 0.5 + 0.5;
  float gFine = sin(p.x * 52.0 - sheetIdx * 9.3) * 0.5 + 0.5;
  float grainVal = (gHash * 0.65 + gFine * 0.35) * clamp(p_grain, 0.2, 2.0);

  float sheenK = clamp(p_sheen, 0.25, 1.8);
  // Steel stack: deep silicon steel (c0) lifted one layer at a time by the climbing wave, ruled edges and grain streaks.
  float lift = clamp((0.14 + 0.72 * waveBand) * sheenK * (0.28 + 0.5 * grainVal + 0.4 * sheetEdge), 0.0, 1.0);
  vec3 steelRgb = mix(c0, c1, clamp(lift * 0.72, 0.0, 0.78));
  steelRgb = mix(steelRgb, c2, clamp((sheetEdge * 0.36 + waveBand * (0.55 + 0.3 * grainVal)) * sheenK * 0.78, 0.0, 0.92));
  // Ruled groove contrast between sheets using deeper c0 (never hardcoded black).
  steelRgb = mix(steelRgb, c0 * 0.6, clamp(groove * 0.65, 0.0, 0.65));

  // Enamelled copper coil turns on the centre bobbin in c1 (primary) with specular sheen highlights.
  float wireTurns = 0.5 + 0.5 * sin(p.y * 62.0);
  float cylShade = 1.0 - clamp(abs(p.x) / 0.24, 0.0, 1.0);
  vec3 coilRgb = mix(mix(c1, c0, 0.22), c2, clamp((wireTurns * 0.26 + cylShade * 0.34 + waveContinuous * 0.45) * sheenK * 0.72, 0.0, 0.82));

  vec3 bodyRgb = mix(steelRgb, coilRgb, clamp(covCoil, 0.0, 1.0));
  bodyRgb = mix(bodyRgb, mix(c1, c2, 0.5), clamp(covBolt * 0.85, 0.0, 0.85));

  float bloom = EDGE * (0.42 + 0.42 * waveContinuous * sheenK) * halo(max(dAll, 0.0), 0.16) * edgeFade;
  float alpha = max(solidCov, bloom);

  vec3 inkedRgb = inked(bodyRgb, dAll * 1.15);
  vec3 outRgb = mix(mix(c0, c1, 0.55), inkedRgb, clamp(solidCov / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});

/**
 * Drifting concentric electromagnetic hum rings pulsing seamlessly outward from the transformer coil.
 * Soft themes draw luminous inductive wave rings; flat themes draw crisp solid rings that cut cleanly to nothing
 * before turning into hairlines or dotted pixel specks.
 * c0 is the electromagnetic hum ring (accent), c1 the inner inductive glow (primary), c2 the resonant crest (core).
 */
export const coilHumField = defineShape({
  name: 'coil-hum-field',
  about: 'Two staggered electromagnetic hum rings drifting seamlessly outward from a transformer coil.',
  params: { open: 1, strength: 1, cycles: 2 },
  thin: '',
  glsl: `vec4 shape(vec2 uv) {
  if (p_open <= 0.02) return vec4(0.0);
  vec2 p = uv;
  float px = max(PIXEL, 0.004);
  float r = length(p);
  float ang = atan(p.y, p.x);

  float cyc = max(floor(p_cycles + 0.5), 1.0);
  float str = clamp(p_strength, 0.25, 1.8);
  // Two staggered seamless expanding waves (offset by half a cycle).
  float t1 = fract(U * cyc);
  float t2 = fract(U * cyc + 0.5);

  float r1 = mix(0.32, 0.84, t1);
  float r2 = mix(0.32, 0.84, t2);
  float dipole = 1.0 + 0.06 * cos(ang * 2.0);
  float rd = r / dipole;

  float env1 = sin(t1 * 3.14159265);
  float env2 = sin(t2 * 3.14159265);
  float w1 = (0.048 + 0.042 * str) * env1;
  float w2 = (0.048 + 0.042 * str) * env2;

  // Flat themes require a minimum band thickness so rings never thin into dark ink hairlines or broken pixel dots.
  float minW = EDGE < 0.2 ? max(0.028, 1.65 * px) : 0.004;
  float d1 = w1 > minW ? abs(rd - r1) - w1 * 0.5 : 10.0;
  float d2 = w2 > minW ? abs(rd - r2) - w2 * 0.5 : 10.0;
  float dRing = min(d1, d2);

  float edgeFade = 1.0 - smoothstep(0.78, 0.96, r);
  float cov1 = w1 > minW ? fillw(d1, max(w1 * 1.8, 0.1)) * edgeFade : 0.0;
  float cov2 = w2 > minW ? fillw(d2, max(w2 * 1.8, 0.1)) * edgeFade : 0.0;
  float solidCov = max(cov1, cov2);

  float bloom1 = EDGE * 0.72 * env1 * str * halo(max(d1, 0.0), w1 * 2.3 + 0.06) * edgeFade;
  float bloom2 = EDGE * 0.72 * env2 * str * halo(max(d2, 0.0), w2 * 2.3 + 0.06) * edgeFade;
  float softCov = max(bloom1, bloom2);
  float alpha = max(solidCov, softCov);

  // Colouring: vibrant c0 (accent) hum wave rings with c1 inner warmth and c2 resonant peak line.
  float hot1 = (1.0 - clamp(abs(rd - r1) / max(w1 * 0.5, 0.005), 0.0, 1.0)) * cov1;
  float hot2 = (1.0 - clamp(abs(rd - r2) / max(w2 * 0.5, 0.005), 0.0, 1.0)) * cov2;
  float hot = max(hot1, hot2);

  vec3 baseRgb = mix(c0, c1, 0.16 * (1.0 - clamp(rd, 0.0, 1.0)));
  vec3 rgb = mix(baseRgb, c2, clamp(hot * (0.22 + 0.45 * EDGE), 0.0, 0.7));

  float activeW = d1 < d2 ? w1 : w2;
  float inkD = dRing * max(1.0, 0.14 / max(activeW, 0.001));
  vec3 inkedRgb = inked(rgb, inkD);
  vec3 outRgb = mix(c0, inkedRgb, clamp(solidCov / max(alpha, 0.0001), 0.0, 1.0));
  return vec4(outRgb, alpha);
}`,
});
