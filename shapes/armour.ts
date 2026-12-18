// Fitted armour plates for buff.defense-up: discrete hexagonal or pointed shield plates arranged on an upright body
// shell, never a continuous round dome. Supports staggered snap-in with per-plate lock glints, a quiet standing shell
// with faint plate seams, an upward metallic shine sweep every period (driven seamlessly by U), and an unlock drop.
import { defineShape } from '../core/define.ts';

export const armourShell = defineShape({
  name: 'armour-shell',
  about:
    'Discrete hexagonal or shield-shaped armour plates fitted around a body shell: c0 plate tint and seams, c1 hot ' +
    'bevel glints and upward shine, c2 deeper inner bevel. Supports opening snap-in, standing seams, upward shine ' +
    'sweep, and stop unlock.',
  params: {
    /** Number of armour plates around the shell (3..8, rounded). */
    count: 6,
    /** Body shell size inside the quad (rx = 0.74 * shell, ry = 0.96 * shell). */
    shell: 0.54,
    /** Plate width and thickness scale relative to the shell. */
    plateSize: 1,
    /** Plate profile: 0 is a balanced bevelled hexagon, 1 is a pointed heraldic shield plate. */
    taper: 0.35,
    /** Plate seam / bevel stroke half-width in uv units. */
    seam: 0.024,
    /** Translucent plate body opacity (soft themes only; flat themes keep the interior clear). */
    fillAlpha: 0.06,
    /** Standing plate seam opacity (soft themes; flat themes draw opaque seams). */
    seamAlpha: 0.48,
    /** Opening snap-in progress 0..1 (1 when locked in place). */
    open: 1,
    /** Radial snap-in start distance or unlock kick distance, in uv units. */
    spread: 0.34,
    /** Unlock and tumble progress 0..1 on stop (0 while opening or standing). */
    drop: 0,
    /** Per-plate size multiplier (1 normally; animated to 0 on stop in flat themes so plates shrink cleanly). */
    shrink: 1,
    /** Upward shine sweep strength (> 0 sweeps bottom-to-top over U; < 0 calm reduced-motion breath; 0 off). */
    sweep: 0,
    /** 1 draws plate bodies and seams; 0 omits them (for a separate shine pass). */
    body: 1,
    /** 1 draws opaque flat-theme geometry with clear plate interiors (pass 1 when fx.look.solid > 0). */
    solid: 0,
    /** Extra uniform bevel flash 0..1 (used right at lock-in or unlock). */
    flash: 0,
    /** Gravity direction multiplier (-1..1) for per-plate drop stagger (0 when Styling.gravity is 0). */
    grav: 1,
  },
  glsl: `
// Signed distance to a crisp faceted hexagonal / heraldic shield armour plate in local coordinates
// (x along the body-shell tangent, +y radially outward from the character).
// Exact Euclidean distance on every face: smooth, continuous, zero jumps.
float armourPlateSd(vec2 p, float w, float h, float taper) {
  float ax = abs(p.x);
  float tipH = h * (1.0 + 0.62 * taper);
  vec2 topPt = vec2(w * 0.74 * (1.0 - taper), tipH);
  vec2 shoulderPt = vec2(w, h * mix(0.24, 0.05, taper));
  vec2 eOut = shoulderPt - topPt;
  vec2 nOut = normalize(vec2(-eOut.y, eOut.x));
  float dOut = dot(vec2(ax, p.y) - topPt, nOut);

  vec2 botPt = vec2(w * 0.80, -h);
  vec2 lowPt = vec2(w, -h * 0.28);
  vec2 eIn = lowPt - botPt;
  vec2 nIn = normalize(vec2(eIn.y, -eIn.x));
  float dIn = dot(vec2(ax, p.y) - botPt, nIn);

  return max(max(-p.y - h, p.y - tipH), max(ax - w, max(dOut, dIn)));
}

vec4 armourOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  const float HALF_PI = 1.5707963;
  float S = clamp(p_solid, 0.0, 1.0);
  float N = clamp(floor(p_count + 0.5), 3.0, 8.0);
  float rx = p_shell * 0.74;
  float ry = p_shell * 0.96;
  float arc = TURN * sqrt(0.5 * (rx * rx + ry * ry)) / N;
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Upward metallic shine wave across the whole shell (seamless over U in 0..1).
  float sweepAmt = abs(p_sweep);
  float band = 0.0;
  float bandSharp = 0.0;
  if (p_sweep > 0.001) {
    float swU = (U - 0.05) / 0.58;
    float swOn = step(0.0, swU) * step(swU, 1.0);
    float swY = mix(-ry * 1.48, ry * 1.48, clamp(swU, 0.0, 1.0));
    float env = sin(clamp(swU, 0.0, 1.0) * 3.14159265);
    // Slight diagonal metallic slant so the shine slices cleanly across bevelled facets.
    float along = uv.y + uv.x * 0.26;
    float bw = p_shell * (0.24 + 0.14 * min(sweepAmt, 2.5));
    band = swOn * env * (1.0 - smoothstep(0.0, bw, abs(along - swY)));
    bandSharp = swOn * env * (1.0 - smoothstep(0.0, bw * 0.34, abs(along - swY)));
  } else if (p_sweep < -0.001) {
    // Reduced-motion calm mode: subtle synchronized metallic bevel breath instead of sweeping motion.
    float breath = 0.5 - 0.5 * cos(U * TURN);
    band = 0.42 * breath;
    bandSharp = 0.22 * breath * breath;
  }

  vec4 col = vec4(0.0);
  float minD = 10.0;
  // Flat themes keep a sturdy seam thickness so the primary colour clearly fills the rim inside the thin ink border.
  float seamW = max(p_seam, mix(0.006, max(1.3 * px, 0.85 * PIXEL), S));

  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float used = step(fi, N - 0.5);
    // Equal-arc re-parameterization around the upright torso ellipse so every armour seam has uniform spacing.
    float a0 = HALF_PI + fi * (TURN / N);
    float a = a0 - 0.125 * sin(2.0 * a0);
    float ca = cos(a);
    float sa = sin(a);
    vec2 center = vec2(rx * ca, ry * sa);
    vec2 norm = normalize(vec2(ry * ca, rx * sa));
    vec2 tang = vec2(norm.y, -norm.x);

    // Per-plate staggered snap-in during opening (p_open 0..1).
    float st = (fi / max(N - 1.0, 1.0)) * 0.34;
    float en = st + 0.56;
    float tp = p_open >= 0.999 ? 1.0 : clamp((p_open - st) / 0.56, 0.0, 1.0);
    float easeIn = 1.0 - pow(1.0 - tp, 3.0);
    float recoil = p_open >= 0.999 ? 0.0 : sin(smoothstep(0.72, 1.0, tp) * 3.14159265) * 0.036 * p_shell;
    float lockAge = p_open >= 0.999 ? 1.0 : clamp((p_open - en) / 0.28, 0.0, 1.0);
    float lockFlash = p_open >= 0.999 ? 0.0 : step(en - 0.04, p_open) * (1.0 - lockAge);

    // Radial offset: flies in from p_spread during open, unlocks outward cleanly on stop.
    float side = ca >= -0.001 ? 1.0 : -1.0;
    float unlockOut = p_drop > 0.001 ? sin(min(p_drop * 3.2, HALF_PI)) * p_spread * 0.38 + p_drop * 0.14 * p_shell : 0.0;
    float rOff = p_spread * (1.0 - easeIn) - recoil + unlockOut;
    // Per-plate vertical drop stagger scaled by p_grav (0 when Styling.gravity is 0).
    float staggerSeed = 0.4 + 0.6 * hash21(vec2(fi + 1.3, 4.1));
    float dropStagger = p_drop * p_drop * p_shell * 0.26 * staggerSeed * p_grav;
    vec2 pos = center + norm * rOff + vec2(0.0, -dropStagger);

    // Slight inward pitch while snapping in; outward tumble as plates unlock and drop away.
    float tilt = 0.24 * (1.0 - easeIn) * side - p_drop * 0.65 * side;
    float arriveScale = p_open >= 0.999 ? 1.0 : mix(0.68, 1.0, smoothstep(0.0, 0.32, tp));
    float sc = arriveScale * p_shrink;

    // Fitted plate dimensions: wide enough to sit snug against neighbours with crisp narrow armour seams.
    float pwRaw = min(min(arc * 0.435, p_shell * 0.45) * p_plateSize * sc, arc * 0.475 * sc);
    float phRaw = p_shell * 0.195 * p_plateSize * sc;
    float on = used * step(0.02, sc) * step(0.8 * px, pwRaw) * step(0.8 * px, phRaw);
    float pw = max(pwRaw, 1e-4);
    float ph = max(phRaw, 1e-4);

    vec2 rel = uv - pos;
    vec2 lp = vec2(dot(rel, tang), dot(rel, norm));
    lp = rot2(tilt) * lp;

    float d = armourPlateSd(lp, pw, ph, p_taper);
    minD = mix(minD, min(minD, d), on);

    float inside = fillw(d, min(pw, ph)) * on;
    float plateFlash = clamp(max(lockFlash, p_flash), 0.0, 1.0);
    // Crisp bevel seam band inset inside the plate edge.
    float bandHalf = seamW * mix(0.62, 0.92, S);
    float dRim = abs(d + bandHalf) - bandHalf;
    float rimFill = fillw(dRim, bandHalf * 2.2) * on;
    float rimGlow = (1.0 - S) * EDGE * 0.6 * halo(max(dRim, 0.0), seamW * 2.6 + 0.012) * on;
    // Inner chamfer ridge + subtle central armour facet crease.
    float bevelIn = min(pw, ph) * 0.42;
    float dRidge = abs(d + bevelIn);
    float ridge = stroke(dRidge, max(seamW * 0.38, 0.55 * PIXEL)) * inside * step(bevelIn, min(pw, ph) * 0.68);
    // Sharp central crest ridge along local x = 0 on the outer half of the plate.
    float dCrest = max(abs(lp.x), -lp.y);
    float crest = stroke(dCrest, max(seamW * 0.34, 0.5 * PIXEL)) * inside * smoothstep(-ph * 0.2, ph * 0.4, lp.y);

    // ---- Body pass: almost-invisible translucent plate face + crisp fitted plate seams.
    if (p_body > 0.5) {
      // Soft themes: very faint glassy plate interior when standing, brighter on snap-in lock flash.
      float faceA = (1.0 - S) * inside * clamp(p_fillAlpha + 0.42 * plateFlash, 0.0, 0.85);
      float grad = clamp(0.5 + lp.y / max(ph * 2.0, 0.01), 0.0, 1.0);
      vec3 faceC = mix(c2, mix(c0, c1, 0.22 + 0.72 * plateFlash), grad);
      // Flat themes: clear interior while standing (zero checkerboard/grey); flashes solid c1 on lock-in!
      float flatFlashA = S * inside * step(0.38, plateFlash);
      col = armourOver(vec4(mix(faceC, c1, S), max(faceA, flatFlashA)), col);

      // Inner bevel ridge & central crest: gives unmistakably armoured, faceted metallic depth.
      float detail = max(ridge, crest * 0.75);
      float detailA = detail * mix(p_seamAlpha * 0.48 + 0.52 * plateFlash, step(0.28, plateFlash) * 0.9, S);
      vec3 detailC = mix(c0, c1, 0.3 + 0.7 * plateFlash);
      col = armourOver(vec4(detailC, clamp(detailA, 0.0, 1.0)), col);

      // Outer plate seam / bevel border: vivid c0/c1 inside the edge so toon & pixel keep strong theme colour.
      float rimA = max(rimFill, rimGlow) * mix(clamp(p_seamAlpha + 0.5 * plateFlash, 0.0, 1.0), 1.0, S);
      // Separate the inward shadow, side facets and outer lip even on a one-pixel seam.
      float height = lp.y / ph;
      vec3 bevel = mix(c2, c0, smoothstep(-0.55, -0.18, height));
      bevel = mix(bevel, c1, smoothstep(0.28, 0.62, height));
      vec3 rimC = mix(bevel, c1, 0.72 * plateFlash);
      col = armourOver(vec4(rimC, clamp(rimA, 0.0, 1.0)), col);
    }

    // ---- Shine pass: upward metallic specular sweep slicing across plate faces, bevels and seams.
    if (sweepAmt > 0.001 && band > 0.001) {
      float shineStr = min(sweepAmt, 2.5);
      // Specular metallic sheen across the plate face + bright bevel catch-light.
      float faceShine = inside * (0.28 * band + 0.58 * bandSharp) * clamp(0.85 * shineStr, 0.0, 1.15);
      float rimShine = max(rimFill, rimGlow) * band * clamp(0.95 * shineStr, 0.0, 1.0);
      float detailShine = max(ridge, crest) * band * clamp(0.9 * shineStr, 0.0, 1.0);
      // Flat themes: crisp opaque diagonal specular stripe across the plate face + bright bevel highlight.
      float flatSlash = S * inside * step(0.42, bandSharp * min(shineStr, 1.6));
      float flatRim = S * rimFill * step(0.2, band * min(shineStr, 1.6));
      float sA = mix(max(faceShine, max(rimShine, detailShine)), max(flatSlash, flatRim), S);
      vec3 sC = mix(c0, c1, clamp(0.55 + 0.45 * bandSharp + 0.25 * S, 0.0, 1.0));
      col = armourOver(vec4(sC, clamp(sA, 0.0, 1.0)), col);
    }
  }

  // Keep ink outline strictly to the thin outer skin of the plate seam so the seam's primary colour reads vividly in toon!
  float inkScale = max(1.0, 0.14 / max(seamW * 2.0, 1e-4));
  float inkD = minD * inkScale;
  return vec4(inked(col.rgb, inkD), col.a);
}
`,
});
