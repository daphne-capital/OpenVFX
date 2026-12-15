// Shapes for pickup.token-bucket-refill: a single water drop gathering and falling into an empty tin bucket base,
// popping a liquid splash crown and sending bright concentric rings out to the bucket wall.
import { defineShape } from '../core/define.ts';

/** Empty tin bucket base: recessed circular metal floor with a crisp beveled wall rim and wet centre sheen. */
export const tokenBucketBase = defineShape({
  name: 'token-bucket-base',
  about: 'The recessed circular base and beveled wall rim of an empty tin bucket catching a drop.',
  params: {
    radius: 0.80,
    rimWidth: 0.095,
    wetness: 0,
    wallFlash: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float dDisc = r - p_radius;
  float dRim = abs(r - (p_radius - p_rimWidth * 0.5)) - p_rimWidth * 0.5;

  // Recessed brushed tin interior: quieter and deeper inside so the bright crown and ripples pop over dark and light.
  float rings = 0.5 + 0.5 * sin(r * 26.0);
  float radialShade = smoothstep(0.0, p_radius, r);
  float ang = atan(uv.y, uv.x);
  float sheen = 0.5 + 0.5 * cos(2.0 * ang - 0.9);
  vec3 floorRgb = c0 * (0.34 + 0.18 * (1.0 - radialShade) + 0.10 * sheen + 0.04 * rings);

  // Subtle wet darkening & reflected sheen at the impact centre once the drop lands.
  float wetPool = (1.0 - smoothstep(0.0, p_radius * 0.62, r)) * clamp(p_wetness, 0.0, 1.0);
  floorRgb = mix(floorRgb, mix(c0, c1, 0.52), wetPool * 0.48);

  // Crisp beveled metal rim wall catching c1 (primary) and c2 (accent) as the bright ring reaches the wall.
  float rimCover = fillw(dRim, 0.35);
  vec3 rimRgb = mix(c0 * 0.78, c1, 0.45 + 0.25 * sheen);
  rimRgb = mix(rimRgb, c2, 0.18 + clamp(p_wallFlash, 0.0, 1.0) * 0.76);

  float floorAlpha = (EDGE < 0.2 ? 1.0 : 0.72) * fill(dDisc);
  float a = max(floorAlpha, rimCover);
  vec3 body = mix(floorRgb, rimRgb, rimCover);

  // Subtle outer rim glow on soft themes, tapered cleanly well before quad edge.
  float rimGlow = EDGE * 0.34 * (0.35 + 0.65 * clamp(p_wallFlash, 0.0, 1.0))
    * halo(max(dDisc, 0.0), 0.10)
    * (1.0 - smoothstep(0.88, 0.96, r));
  float outA = max(a, rimGlow);
  vec3 finalCol = mix(c2, inked(body, dDisc), clamp(a / max(outA, 1e-4), 0.0, 1.0));
  return vec4(finalCol, outA);
}`,
});

/** Single water droplet gathering at the lip, stretching into a pear/teardrop, and falling cleanly. */
export const tokenBeadDrop = defineShape({
  name: 'token-bead-drop',
  about: 'A glossy single water droplet that gathers round, stretches into a teardrop neck and falls.',
  params: {
    radius: 0.54,
    stretch: 0.2,
    glowAmt: 0.8,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Pear/teardrop SDF: round bottom bulb tapering upward into a pointed crown as stretch increases.
  float st = clamp(p_stretch, 0.0, 1.0);
  vec2 q = uv;
  q.y /= (1.0 + 0.52 * st);
  float taper = 1.0 - clamp((q.y + p_radius * 0.25) / max(p_radius * 1.45, 0.01), 0.0, 0.88) * (0.35 + 0.50 * st);
  vec2 p = vec2(q.x / max(taper, 0.22), q.y + 0.12 * p_radius * st);
  float d = (length(p) - p_radius) * max(taper, 0.35);

  float body = fillw(d, 0.55);
  // Glossy specular crescent on upper-left cheek and luminous meniscus rim.
  vec2 hlPos = vec2(-0.26 * p_radius, -0.10 * p_radius);
  float hlD = length((q - hlPos) * vec2(1.4, 1.0)) - 0.17 * p_radius;
  float hl = fillw(hlD, 0.25) * body;
  float rimEdge = smoothstep(-0.24 * p_radius, -0.02 * p_radius, d) * body;

  // Main bead body in c0 (primary), luminous meniscus rim in c2 (accent), crisp specular highlight in c1 (core).
  vec3 col = mix(c0 * 0.84, c0, smoothstep(-p_radius, 0.0, q.y));
  col = mix(col, c2, rimEdge * 0.62);
  col = mix(col, c1, hl * 0.90);

  float outerHalo = EDGE * 0.42 * p_glowAmt
    * halo(max(d, 0.0), 0.17)
    * (1.0 - smoothstep(0.84, 0.96, length(uv)));
  float a = max(body, outerHalo);
  vec3 finalCol = mix(c2, inked(col, d), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Sculpted liquid splash crown popping up where the drop lands, with arching tines and glistening tips. */
export const tokenSplashCrown = defineShape({
  name: 'token-splash-crown',
  about: 'A scalloped crown of liquid tines arching upward and outward from a drop impact.',
  params: {
    spread: 0.74,
    height: 0.78,
    tines: 7,
    open: 1,
    thickness: 0.15,
  },
  glsl: `vec4 shape(vec2 uv) {
  // Crown stands from y = -0.45 up to y = +0.76 inside the quad, well clear of every quad edge.
  float op = clamp(p_open, 0.0, 1.0);
  if (op <= 0.001) return vec4(0.0);

  vec2 q = uv - vec2(0.0, -0.42);
  float x = abs(q.x);
  float y = q.y;
  float w = max(p_spread * (0.45 + 0.55 * op), 0.05);
  float h = max(p_height * op, 0.04);

  // Chalice walls flare smoothly outward with height; scalloped top rim forms n arching splash tines.
  float yn = clamp(y / max(h, 0.01), 0.0, 1.3);
  float outerX = w * (0.42 + 0.58 * sqrt(clamp(yn, 0.0, 1.0)));
  float innerX = max(0.0, outerX - p_thickness * (1.0 - 0.30 * yn));

  float nTines = max(3.0, floor(p_tines + 0.5));
  float nx = clamp(q.x / max(outerX, 0.01), -1.0, 1.0);
  float scallop = 0.5 + 0.5 * cos(nx * 3.14159265 * (nTines - 1.0));
  float rimY = h * (0.46 + 0.54 * scallop * scallop) * (1.0 - 0.16 * nx * nx);

  float dSide = x - outerX;
  float dTop = y - rimY;
  // Curved elliptical base arc so the splash crown sits naturally inside the round bucket floor.
  float baseCurve = 0.07 * nx * nx - 0.06;
  float dBot = baseCurve - y;
  float dOuter = max(max(dSide, dTop), dBot);
  float bowlFloor = h * 0.24 + 0.05 * nx * nx;
  float dHollow = max(bowlFloor - y, x - innerX);
  float dRimLip = abs(y - rimY) - p_thickness * 0.46;
  float dCrown = min(max(dOuter, -dHollow), max(dOuter, dRimLip));

  float body = fillw(dCrown, 0.42);
  // Crisp glistening tips right at the peaks of the splash tines.
  float tipMask = smoothstep(h * 0.72, h * 0.98, y) * smoothstep(0.62, 0.96, scallop);
  // Bold c0 (accent) crown body with a subtle c2 (primary) base kiss and narrow c1 (core) tine tips.
  vec3 col = mix(c2, c0, smoothstep(-0.02, h * 0.16, y));
  col = mix(col, c1, tipMask * (EDGE < 0.2 ? 0.42 : 0.72));

  float glowA = EDGE * 0.45 * op
    * halo(max(dCrown, 0.0), 0.10)
    * (1.0 - smoothstep(0.84, 0.96, length(uv)));
  float a = max(body, glowA);
  vec3 finalCol = mix(c0, inked(col, dCrown), clamp(body / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/** Concentric bright water ripple running outward from the impact center to the bucket wall. */
export const tokenBucketRipple = defineShape({
  name: 'token-bucket-ripple',
  about: 'A primary bright ring with optional trailing concentric echo ripples spreading to the bucket wall.',
  params: {
    radius: 0.45,
    width: 0.10,
    rings: 2,
    echoFade: 1,
    wallRadius: 0.80,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float w = max(p_width, 0.0);
  if (w <= 0.0005) return vec4(0.0);

  // Primary expanding bright ring clipped neatly inside the bucket wall.
  float insideWall = 1.0 - smoothstep(p_wallRadius - 0.02, p_wallRadius + 0.015, r);
  float d1 = abs(r - p_radius) - w * 0.5;
  float a1 = fillw(d1, 0.35);

  // Second and third trailing concentric echo rings inside the primary wave.
  float r2 = p_radius * 0.66;
  float w2 = w * 0.76 * step(1.5, p_rings);
  float d2 = abs(r - r2) - w2 * 0.5;
  float a2 = w2 > 0.001 ? fillw(d2, 0.35) * p_echoFade : 0.0;

  float r3 = p_radius * 0.36;
  float w3 = w * 0.58 * step(2.5, p_rings);
  float d3 = abs(r - r3) - w3 * 0.5;
  float a3 = w3 > 0.001 ? fillw(d3, 0.35) * p_echoFade * 0.85 : 0.0;

  float solid = max(a1, max(a2, a3)) * insideWall;
  float dMin = min(d1, min(w2 > 0.001 ? d2 : 9.0, w3 > 0.001 ? d3 : 9.0));

  float bloom = EDGE * 0.52
    * halo(max(dMin, 0.0), w * 1.35 + 0.04)
    * insideWall
    * (1.0 - smoothstep(0.86, 0.96, r));
  float a = max(solid, bloom);

  // Primary ring shows c0 (primary) with a bright c1 (accent)/c2 (core) crest; echo rings carry vivid c1 (accent).
  float crest1 = 1.0 - smoothstep(0.0, max(w * 0.45, 0.008), abs(r - p_radius));
  vec3 ring1Col = mix(c0, mix(c1, c2, 0.35), crest1 * 0.78);
  vec3 echoCol = mix(c1, c0, 0.18);
  vec3 col = mix(echoCol, ring1Col, clamp(a1 / max(max(a1, max(a2, a3)), 1e-4), 0.0, 1.0));
  vec3 bloomCol = mix(c0, c1, 0.55);
  vec3 finalCol = mix(bloomCol, col, clamp(solid / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});
