// Custom shapes for ice.ice-block-cart-melt: the slatted wooden ice-seller's cart holding a glossy wet crystal ice
// block, and the draped burlap-and-sawdust blanket whose upper-right corner curls back in a passing breeze.
// Both share one unified [0, 0] coordinate frame. GLSL ES 3.00 and WGSL-portable.
import { defineShape } from '../core/define.ts';

/**
 * Wooden market cart bed holding a thick beveled clear wet ice block:
 * displays horizontal wooden cart slats with corner brackets, a translucent chamfered crystal ice block inside,
 * wet meltwater rim highlights, internal ice fracture veins, and a bright diagonal lantern-light wet gloss sheen
 * that flares vividly across the upper-right exposed patch when the blanket corner lifts!
 * c0: clear wet ice face & melt sheen (primary), c1: wooden cart bed slats & ice depth shadow (secondary), c2: lantern-light wet gloss glint & iron corner straps (accent).
 */
export const cartIceBlock = defineShape({
  name: 'cart-ice-block',
  about: 'A slatted wooden cart bed carrying a beveled glossy wet ice block that catches lantern light.',
  params: {
    /** Brightness and width of the wet lantern-light sheen across the ice (0.3..1.85). */
    gloss: 1,
    /** Current corner exposure fraction (0 = covered, 1 = corner lifted wide open). */
    exposed: 0.5,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float cartBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.05) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Shift cart body slightly left (-0.06 uv) so twin wooden hand-cart pull shafts extend cleanly off the right (+x) end!
  vec2 cp = uv - vec2(-0.05 * cl, 0.0);
  float cartW = 0.72 * cl;
  float cartH = 0.6 * cl;
  if (min(cartW, cartH) <= max(0.05, 0.9 * px)) return vec4(0.0);

  // Outer slatted wooden cart bed frame.
  float dBed = cartBox(cp, vec2(cartW, cartH), 0.055 * cl);

  // Twin wooden pushcart pull-handles protruding off the right (+x) side of the cart bed!
  vec2 hp = vec2(cp.x - (cartW + 0.08 * cl), abs(cp.y) - cartH * 0.64);
  float dHandles = cartBox(hp, vec2(0.11 * cl, 0.048 * cl), 0.02 * cl);

  float dCart = min(dBed, dHandles);
  float cartBody = fill(dCart);
  float bedBody = fill(dBed);
  float cartHalo = (1.0 - S) * EDGE * 0.34 * halo(max(dCart, 0.0), 0.085);

  // Wooden plank seams across the cart bed floor.
  float plankCoord = ((cp.y / cartH) * 0.5 + 0.5) * 5.0;
  float plankSeam = stroke(abs(fract(plankCoord) - 0.5) * (cartH * 0.4), max(0.01 * cl, 0.6 * PIXEL)) * bedBody;

  // Cart corner iron strap clasps on all four corners in c2 (accent).
  vec2 q = abs(cp);
  float inCorner = step(cartW - 0.13 * cl, q.x) * step(cartH - 0.13 * cl, q.y) * bedBody;

  // Thick beveled wet ice block seated snugly inside the wooden cart bed.
  float iceW = 0.59 * cl;
  float iceH = 0.47 * cl;
  float dIce = cartBox(cp, vec2(iceW, iceH), 0.042 * cl);
  float iceBody = fillw(dIce, 0.28);

  // Subtle wet meltwater puddle lip around the base of the ice block inside the cart planks.
  float dWet = cartBox(cp, vec2(iceW + 0.042 * cl, iceH + 0.04 * cl), 0.062 * cl);
  float wetLip = fillw(dWet, 0.3) * (1.0 - iceBody) * bedBody;

  // Internal crystalline ice facets & clarity ripples.
  vec2 ip = cp / max(cl, 1e-4);
  float facet1 = stroke(abs(ip.x * 0.8 - ip.y * 1.1 + 0.12 + 0.15 * fract(PLAY * 7.3)), max(0.011, 0.7 * PIXEL)) * iceBody;
  float facet2 = stroke(abs(ip.x * 1.2 + ip.y * 0.7 - 0.24 - 0.12 * fract(PLAY * 11.1)), max(0.009, 0.6 * PIXEL)) * iceBody;
  float iceRim = stroke(dIce + max(0.014 * cl, 0.7 * PIXEL), max(0.011 * cl, 0.6 * PIXEL)) * iceBody;

  // Wet lantern-light specular sheen sweeping across the exposed upper-right ice face!
  float glossK = clamp(p_gloss, 0.3, 1.85);
  float sheenShift = 0.18 + 0.16 * sin(U * 6.2831853 + PLAY * 6.283);
  float diag = (ip.x + ip.y) - sheenShift;
  float sheenW = 0.14 + 0.09 * glossK;
  float sheen1 = 1.0 - smoothstep(0.0, sheenW, abs(diag - 0.18));
  float sheen2 = 1.0 - smoothstep(0.0, sheenW * 0.38, abs(diag - 0.34));
  float sheenRaw = clamp((sheen1 * 0.75 + sheen2 * 0.85) * (0.45 + 0.55 * p_exposed) * glossK * 0.85, 0.0, 1.0);
  float sheenMask = mix(sheenRaw, step(0.36, sheenRaw) * 0.9, S) * iceBody;

  // Wet glint hotspot near the upper-right exposed corner catching lantern light.
  float hotDist = length(ip - vec2(0.32, 0.2));
  float wetHot = clamp(1.0 - hotDist / (0.28 * (0.65 + 0.35 * glossK)), 0.0, 1.0) * p_exposed * iceBody;

  // Colour assembly:
  // - Wooden cart bed: deep c1 (secondary) with crisp plank seams & subtle corner brackets.
  vec3 cartCol = mix(c1 * 0.72, c1, 0.45 + 0.35 * step(0.5, fract(plankCoord)));
  cartCol = mix(cartCol, c1 * 0.45, plankSeam * 0.7);
  cartCol = mix(cartCol, mix(c0, c2, 0.45), wetLip * 0.58);
  cartCol = mix(cartCol, c2, inCorner * 0.75);

  // - Wet clear ice block: vibrant c0 (primary) crystal face with bright c2 lantern gloss!
  vec3 iceCol = mix(c1, c0, 0.52 + 0.36 * clamp((ip.x + ip.y) * 0.5 + 0.5, 0.0, 1.0));
  iceCol = mix(iceCol, c0, clamp(iceRim * 0.82 + (facet1 + facet2) * 0.45, 0.0, 1.0));
  vec3 glossCol = mix(c0, c2, 0.65);
  iceCol = mix(iceCol, glossCol, clamp(sheenMask * 0.88 + wetHot * 0.65, 0.0, 1.0));

  vec3 col = mix(cartCol, iceCol, iceBody);

  // Crisp ink boundary around the ice block inside the cart in flat themes.
  float iceEdgeInk = stroke(dIce, max(0.012 * cl, 0.65 * PIXEL)) * S * cartBody;
  col = mix(col, INK, iceEdgeInk * 0.75);

  float alpha = clamp(max(cartBody * mix(0.92, 1.0, S), cartHalo), 0.0, 1.0);
  return vec4(inked(col, dCart), alpha);
}`,
});

/**
 * Burlap & sawdust insulating blanket draped over the ice block, with a real geometric curled-back corner flap
 * on the upper-right (+x, +y) lifted by the passing breeze:
 * - Cuts away cleanly past the diagonal fold line so the gleaming wet ice face underneath shines right through!
 * - Renders the curled-back underside cloth flap reflected across the fold crease with burlap weave, sprinkled
 *   sawdust grain flecks, and a crisp fold-crease shadow line!
 * c0: warm burlap & sawdust blanket body (accent), c1: coarse burlap cross-hatch weave & crease shadow (secondary), c2: pale sawdust flecks & lit curl crest (core/primary).
 */
export const sawdustBlanketFlap = defineShape({
  name: 'sawdust-blanket-flap',
  about: 'A woven burlap and sawdust blanket over an ice block whose upper-right corner curls back in a passing breeze.',
  params: {
    /** Corner peel/lift amount (0 = draped nearly flat, 1 = wide open diagonal peel revealing wet ice). */
    lift: 0.55,
    /** Prominence of coarse burlap weave & pale sawdust flecks (0.35..1.8). */
    weave: 1,
    /** Clean open/close scale factor (1 open, 0 closed). */
    close: 1,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `
float clothBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  float cl = clamp(p_close, 0.0, 1.0);
  if (cl <= 0.05) return vec4(0.0);

  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Align draped blanket snugly over the slightly left-shifted ice block inside the cart bed!
  vec2 cp = uv - vec2(-0.05 * cl, 0.0);
  float halfW = 0.61 * cl;
  float halfH = 0.49 * cl;
  if (min(halfW, halfH) <= max(0.04, 0.8 * px)) return vec4(0.0);

  // Diagonal fold plane normal pointing toward upper-right corner (+x, +y).
  vec2 n = normalize(vec2(0.76, 0.65));
  float maxCorner = dot(vec2(halfW, halfH), n);
  float liftK = clamp(p_lift, 0.0, 1.0);
  float foldPos = maxCorner - (0.08 + 0.62 * liftK) * cl;
  float foldSigned = dot(cp, n) - foldPos;

  // Base draped cloth silhouette clipped cleanly at the fold crease.
  float dBaseRect = clothBox(cp, vec2(halfW, halfH), 0.046 * cl);
  float dDraped = max(dBaseRect, foldSigned);

  // Reflected curled-back flap: reflect cp across the fold line with subtle wind-billow lift offset!
  vec2 reflUv = cp - 2.0 * foldSigned * n;
  vec2 flapSample = reflUv - n * (0.036 * liftK * cl);
  float dFlapRect = clothBox(flapSample, vec2(halfW, halfH), 0.046 * cl);
  float dFlap = max(dFlapRect, foldSigned);

  float drapedBody = fillw(dDraped, 0.28);
  float flapBody = fillw(dFlap, 0.26) * step(0.04, liftK);
  float body = max(drapedBody, flapBody);
  float dAll = min(dDraped, liftK > 0.04 ? dFlap : 1.0);
  float haloA = (1.0 - S) * EDGE * 0.3 * halo(max(dAll, 0.0), 0.07);

  // Subtle woven burlap cross-hatch weave & organic randomly-jittered sawdust grain flecks (zero pegboard grid!).
  vec2 texP = cp / max(cl, 1e-4);
  float wGain = clamp(p_weave, 0.35, 1.8);
  float weaveX = 0.5 + 0.5 * sin(texP.x * 58.0);
  float weaveY = 0.5 + 0.5 * sin(texP.y * 58.0);
  float burlap = (weaveX * 0.5 + weaveY * 0.5 - 0.5) * 0.24 * min(wGain, 1.4);

  vec2 gScaled = texP * 15.0 + vec2(PLAY * 17.0, PLAY * 23.0);
  vec2 grainCell = floor(gScaled);
  vec2 grainLoc = fract(gScaled) - 0.5;
  vec2 jitter = vec2(hash21(grainCell + vec2(3.1, 7.4)), hash21(grainCell + vec2(9.7, 2.3))) * 0.56 - 0.28;
  float grainRnd = hash21(grainCell);
  float grainRad = 0.14 + 0.13 * hash21(grainCell + vec2(5.5, 1.9));
  float sawdustDot = step(0.62 - 0.1 * min(wGain, 1.5), grainRnd) * step(length(grainLoc - jitter), grainRad) * drapedBody;

  // Soft crease shadow cast by the curled flap onto the draped blanket right behind the fold line.
  float creaseShad = exp(-max(0.0, -foldSigned) / max(0.09 * cl, 1e-4)) * (1.0 - flapBody) * drapedBody * liftK;

  // Draped cloth colour: rich warm c0 (accent) with c1 burlap weave & c2 pale sawdust flecks.
  vec3 drapedCol = mix(c1, c0, clamp(0.64 + burlap, 0.25, 0.95));
  drapedCol = mix(drapedCol, c2, sawdustDot * 0.78);
  drapedCol = mix(drapedCol, c1, creaseShad * 0.52);

  // Curled underside flap: slightly lighter/lit highlight along the curved fold ridge so the 3D curl pops!
  float curlHighlight = exp(-max(0.0, -foldSigned) / max(0.11 * cl, 1e-4));
  vec3 flapCol = mix(c0, c2, clamp(0.28 + 0.45 * curlHighlight, 0.0, 0.85));
  flapCol = mix(flapCol, c1, clamp(-burlap * 0.8, 0.0, 0.35));

  // Crisp fold-ridge seam line between flap and draped cloth.
  float flapEdge = stroke(dFlap, max(0.011 * cl, 0.65 * PIXEL)) * flapBody;
  vec3 col = mix(drapedCol, flapCol, flapBody);
  col = mix(col, c1, flapEdge * 0.55);
  // Subtle ink crease edge in flat themes so the curled-back triangle reads with crisp comic clarity!
  col = mix(col, INK, flapEdge * S * 0.72);

  float inkD = dAll * max(1.0, 0.08 / max(halfH, 1e-4));
  float alpha = clamp(max(body, haloA), 0.0, 1.0);
  return vec4(inked(col, inkD), alpha);
}`,
});
