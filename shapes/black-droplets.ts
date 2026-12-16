// Shapes for black droplets drifting in light: a slanted luminous light veil and a glossy suspended liquid bead.
import { defineShape } from '../core/define.ts';

/**
 * A slanted luminous light shaft and soft pool behind drifting droplets.
 * c0 is the main beam (primary), c1 the outer luminous veil (secondary), c2 bright inner caustic streaks (accent).
 */
export const lightVeil = defineShape({
  name: 'light-veil',
  about: 'A slanted volumetric veil of light with breathing caustic ribbons. c0 primary shaft, c1 outer veil, c2 bright streaks.',
  params: {
    slope: 0.48,
    width: 0.56,
    strength: 1,
    retract: 1,
    calm: 0,
    flat: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float isFlat = max(step(0.5, p_flat), step(EDGE, 0.201));
  float isCalm = step(0.5, p_calm);
  float open = clamp(p_retract, 0.0, 1.0);
  if (open <= 0.005) return vec4(c0, 0.0);

  // Soft margins so the quad boundary never clips the light shaft.
  float edgeX = 1.0 - smoothstep(0.72, 0.96, abs(uv.x));
  float edgeY = (1.0 - smoothstep(0.72, 0.96, uv.y)) * smoothstep(-0.96, -0.68, uv.y);

  // Coordinates along and across the slanted shaft.
  float down = clamp((0.92 - uv.y) / 1.84, 0.0, 1.0);
  float center = -p_slope * (uv.y * 0.62);
  float dx = uv.x - center;
  float halfW = max(0.06, p_width * (0.64 + 0.32 * down) * open);
  float nx = dx / halfW;
  float anx = abs(nx);

  float seedKey = floor(PLAY * 83.0) + 0.5;

  // Flat (toon / pixel) mode: 4 slender, separated slanted light shafts with real breathing room between them
  // (no chunky solid rectangle, no semi-transparent ghosts or pixel checkerboards).
  if (isFlat > 0.5) {
    float inBox = step(abs(uv.x), 0.93) * step(abs(uv.y), 0.93);
    float isPixel = PIXEL > 0.0 ? 1.0 : 0.0;
    float minW = PIXEL > 0.0 ? 0.55 * PIXEL : 0.006;
    float fHit = 0.0;
    float fPri = 0.0;
    float fAcc = 0.0;

    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float r0 = hash21(vec2(fi * 3.17 + 1.1, seedKey));
      float r1 = hash21(vec2(fi * 5.41 + 2.3, seedKey + 1.0));
      float r2 = hash21(vec2(fi * 7.13 + 3.7, seedKey + 2.0));

      // Spread 4 distinct slender shafts across the beam width with crisp breathing room between them.
      float slot = (fi + 0.5) / 4.0 - 0.5;
      float shaftCx = center + (slot * 1.56 + (r0 - 0.5) * 0.14) * max(0.34, p_width) * (0.80 + 0.32 * down);
      float wave = 0.5 + 0.5 * sin(6.2831853 * (U + r1 + fi * 0.23));
      float breathe = mix(0.78 + 0.26 * wave, 0.92, isCalm);
      float strBoost = 0.78 + 0.22 * clamp(p_strength, 0.3, 1.8);
      float sW = max(0.025, p_width * (0.11 + 0.08 * r1) * mix(1.0, 0.92, isPixel) * breathe * strBoost * open) * (0.74 + 0.38 * down);

      // Organic staggered top entries and lower tips so shafts read as natural light beams, never a cut box.
      float sTop = 0.05 + 0.16 * r2;
      float sBot = clamp(0.76 + 0.18 * r0 - 0.07 * (1.0 - wave), 0.36, 0.93);
      float signedX = (uv.x - shaftCx) / max(sW, 0.002);
      float aX = abs(signedX);
      float diag = signedX * 0.028 * sign(p_slope + 0.001);
      float uLen = clamp((down - sTop) / max(sBot - sTop, 0.08), 0.0, 1.0);
      float tipBound = 1.0 - 0.42 * smoothstep(0.64, 1.0, uLen);

      float inShaft = inBox * step(sTop + diag, down) * step(down, sBot + diag) * step(aX, tipBound) * step(minW, sW);

      // Calm, clean colour blocking across the 4 shafts (no busy multi-stripe noise inside each thin ray):
      // Shafts 0 & 2 carry primary with a soft secondary tail; shaft 1 carries bright accent; shaft 3 carries secondary.
      float isAccentShaft = step(0.5, fi) * step(fi, 1.5);
      float isSecShaft = step(2.5, fi);
      float inP = inShaft * (1.0 - isAccentShaft) * (1.0 - isSecShaft) * step(uLen, 0.80);
      float inA = inShaft * max(isAccentShaft * step(uLen, 0.88), (1.0 - isSecShaft) * step(aX, 0.34) * step(uLen, 0.42));

      fHit = max(fHit, inShaft);
      fPri = max(fPri, inP);
      fAcc = max(fAcc, inA);
    }

    if (fHit < 0.5) return vec4(c0, 0.0);
    vec3 col = mix(c1, c0, fPri);
    col = mix(col, c2, fAcc);
    return vec4(col, 1.0);
  }

  // Soft mode: broad luminous backlit veil + organically staggered breathing volumetric shafts.
  float broad = exp(-1.35 * anx * anx);
  float coreBand = exp(-2.8 * anx * anx);
  float topSoft = smoothstep(0.04, 0.34, down);
  float botSoft = 1.0 - smoothstep(0.58, 0.97, down);
  float baseEnv = topSoft * botSoft;

  float ribSum = 0.0;
  float accSum = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float r0 = hash21(vec2(fi * 3.7 + 1.3, seedKey));
    float r1 = hash21(vec2(fi * 6.1 + 2.7, seedKey + 1.0));
    float r2 = hash21(vec2(fi * 8.3 + 4.1, seedKey + 2.0));
    float offset = ((fi + 0.5) / 4.0 - 0.5) * 1.55 + (r0 - 0.5) * 0.22;
    float sway = mix(0.08 * sin(6.2831853 * (U + r1)), 0.0, isCalm);
    float rDist = abs(nx - offset - sway);
    float rWidth = 0.26 + 0.16 * r1;
    float wave = 0.5 + 0.5 * sin(6.2831853 * (U * (1.0 + step(0.5, r0)) + r1 + fi * 0.25));
    float pulse = mix(mix(0.54, 1.0, wave), 0.84, isCalm);
    // Stagger top and bottom fade per ribbon so the upper light entry feels natural and airy.
    float ribTop = smoothstep(0.02 + 0.14 * r2, 0.24 + 0.18 * r2, down);
    float ribBot = 1.0 - smoothstep(0.52 + 0.14 * r0, 0.96, down);
    float rib = exp(-2.2 * (rDist / rWidth) * (rDist / rWidth)) * pulse * ribTop * ribBot;
    ribSum += rib * 0.68;
    accSum += rib * (0.48 + 0.52 * step(0.5, mod(fi, 2.0))) * (1.0 - smoothstep(0.20, 0.88, down)) * 0.76;
  }

  float raw = (broad * 0.52 * baseEnv + ribSum * 0.82) * edgeX * edgeY * p_strength * open;
  float alpha = clamp((1.0 - exp(-raw * 1.75)) * 0.92, 0.0, 0.95);
  if (alpha <= 0.002) return vec4(c0, 0.0);

  // Rich three-role gradient: luminous secondary outer veil, glowing primary heart, bright accent caustics.
  float secWeight = clamp(0.24 + 0.56 * smoothstep(0.24, 1.08, anx) + 0.30 * smoothstep(0.35, 0.90, down), 0.0, 0.86);
  float accWeight = clamp((coreBand * 0.36 + accSum * 0.76) * clamp(p_strength, 0.4, 1.6), 0.0, 0.86);
  vec3 col = mix(c0, c1, secWeight);
  col = mix(col, c2, accWeight);
  return vec4(col, alpha);
}`,
});

/**
 * A single suspended glossy dark liquid droplet with subtle surface-tension wobble,
 * a crisp directional backlit crescent rim and a wet specular catch-light dot.
 * c0 is the droplet body, c1 the deep shadow shade, c2 the backlit rim and specular glint.
 */
export const inkBead = defineShape({
  name: 'ink-bead',
  about: 'A glossy suspended liquid droplet with subtle wobble, backlit rim and specular glint. c0 body, c1 shade, c2 rim/glint.',
  params: {
    radius: 0.74,
    taper: 0.45,
    wobble: 0.06,
    lightX: -0.62,
    lightY: 0.78,
    rim: 0.85,
    phase: 0,
    calm: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float isFlat = step(EDGE, 0.201);
  float isCalm = step(0.5, p_calm);

  // Subtle organic liquid breathing / surface-tension oscillation (seamless over U 0..1).
  float ang = atan(uv.y, uv.x);
  float ph = 6.2831853 * (U * mix(2.0, 0.0, isCalm) + p_phase);
  float wob = p_wobble * (0.65 * sin(ang * 2.0 + ph) + 0.35 * cos(ang * 3.0 - ph));

  // Unmistakable liquid teardrop / suspended bead silhouette: fuller heavy belly below, liquid taper above.
  vec2 q = uv;
  float yNorm = clamp((q.y + 0.55) / 1.38, 0.0, 1.0);
  float squeeze = 1.0 + p_taper * (yNorm * yNorm * 0.82 - 0.16);
  q.x *= squeeze;
  q.y *= (1.0 - p_taper * 0.20);

  float rad = max(0.06, p_radius * (1.0 + wob));
  float d = length(q) - rad;
  // Use tighter fillw so even in soft themes the liquid droplet has a crisp, glossy dark silhouette (not a fuzzy cloud).
  float body = (isFlat > 0.5) ? fill(d) : fillw(d, 0.32);

  // Light direction for backlit rim crescent and specular highlight.
  vec2 lDir = normalize(vec2(p_lightX, p_lightY) + vec2(0.0001, 0.0001));
  vec2 n = q / max(length(q), 0.001);
  float ndl = dot(n, lDir);

  // Solid deep glossy interior shading from deep shadow (c1) to glossy body (c0).
  float shade = smoothstep(-0.55, 0.65, ndl);
  vec3 col = mix(c1, c0, 0.28 + 0.72 * shade);

  // Tight directional backlit crescent rim along ONLY the light-facing edge (reads as glossy liquid, never a hollow bubble).
  float edgeBand = smoothstep(-rad * 0.22, -rad * 0.02, d) * (1.0 - smoothstep(0.0, rad * 0.05, d));
  float rimArc = smoothstep(0.32, 0.88, ndl);
  float rimMask = edgeBand * rimArc * clamp(p_rim, 0.0, 1.0);

  // Small sharp wet specular catch-light dot on the upper light-facing shoulder.
  vec2 specPos = lDir * (rad * 0.42);
  float specDist = length((q - specPos) * vec2(1.22, 0.9));
  float specR = max(rad * 0.14, PIXEL > 0.0 ? PIXEL * 0.85 : 0.035);
  float spec = (isFlat > 0.5)
    ? step(specDist, specR)
    : smoothstep(specR * 1.3, specR * 0.2, specDist);

  float hi = clamp(rimMask * 0.82 + spec * 0.9 * clamp(p_rim, 0.2, 1.0), 0.0, 1.0);
  if (isFlat > 0.5) {
    float flatRim = step(0.55, ndl) * step(-rad * 0.18, d) * step(d, 0.0);
    float flatHi = max(flatRim * step(0.25, p_rim), spec * step(0.15, p_rim));
    col = mix(col, c2, flatHi);
    return vec4(inked(col, d), body);
  }

  col = mix(col, c2, hi);
  // Delicate directional backlit glow hugging ONLY the lit side, smoothly fading before the quad border.
  float quadEdge = 1.0 - smoothstep(0.82, 0.97, max(abs(uv.x), abs(uv.y)));
  float backHalo = EDGE * 0.34 * clamp(p_rim, 0.0, 1.0) * halo(max(d, 0.0), 0.11) * smoothstep(0.05, 0.85, ndl) * quadEdge;
  vec3 outCol = mix(c2, col, body);
  float outA = max(body, backHalo);
  return vec4(outCol, outA);
}`,
});
