// Custom shapes for ambient.sun-hauling-winch: a rotating wooden capstan drum with radial push-bars and crew
// silhouettes coiling a taut hemp line, a spinning snatch-block pulley wheel, and a heavy radiant sun climbing
// over a silhouetted mountain ridge at dawn.
// Every shader reads U (0..1) and p_phase (from fx.rand) for seamless looping, uses only c0/c1/c2 for colour,
// keeps generous quad margins against clipping, avoids flat-theme alpha smudging, and converts cleanly to WGSL.
import { defineShape } from '../core/define.ts';

export const sunCapstanWheel = defineShape({
  name: 'sun-capstan-wheel',
  about:
    'A wooden capstan winch drum wound with coiling hemp rope, radial push-bars and leaning crew figures walking it in a circle.',
  params: {
    /** Number of radial capstan push-bars & crew markers (2..6). */
    crew: 4.0,
    /** Whole turns per 2 s loop; 0 holds paused under tension. */
    turns: 1.0,
    /** Rope tension / bar sheen multiplier (0.35..1.8). */
    tension: 1.0,
    /** Reveal / close scale (animate to 0 on stop for clean flat-theme exit). */
    open: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float sc = max(p_open, 0.0);
  vec2 p = uv / max(sc, 0.05);

  float crewN = clamp(floor(p_crew + 0.5), 2.0, 6.0);
  float turnRate = floor(p_turns + 0.5);
  // Subtle rhythmic heave cadence layered onto steady circular rotation (strictly periodic in U).
  float basePhase = turnRate * U + p_phase;
  float heaveMod = turnRate > 0.5 ? (0.020 / crewN) * sin(basePhase * 6.2831853 * crewN) : 0.0;
  float spin = (basePhase + heaveMod) * 6.2831853;

  // Slightly foreshortened 3/4 view so the capstan reads as a grounded wooden deck winch.
  vec2 wp = vec2(p.x, p.y * 1.15);
  float r = length(wp);
  float flatMask = step(EDGE, 0.2);

  // Outer deck ring track worn by the walking crew.
  float trackW = 0.032 + 0.012 * flatMask;
  float dTrack = abs(r - 0.65) - trackW;

  // Central timber capstan barrel drum wrapped with moving coiled hemp rope grooves.
  float drumR = 0.27;
  float dDrum = r - drumR;
  float ropeCoil = 0.5 + 0.5 * sin((p.y * 26.0) - basePhase * 6.2831853 * 3.0);

  // Inner iron capstan hub plate.
  float dHub = r - 0.125;

  // Radial wooden push-bars + stylized leaning crew shoulder/lantern silhouettes at each bar tip.
  float dBars = 1e5;
  float dCrew = 1e5;
  float barHalfW = 0.038 + 0.010 * clamp(p_tension, 0.35, 1.8) + 0.010 * flatMask;
  for (int i = 0; i < 6; i++) {
    if (float(i) < crewN - 0.1) {
      float a = spin + (float(i) / crewN) * 6.2831853;
      vec2 dir = vec2(cos(a), sin(a));
      vec2 perp = vec2(-dir.y, dir.x);
      float along = dot(wp, dir);
      float across = abs(dot(wp, perp));
      float dOneBar = max(max(drumR * 0.62 - along, along - 0.63), across - barHalfW);
      dBars = min(dBars, dOneBar);

      // Leaning worker + warm waist lantern positioned just behind the pushing side of each bar tip.
      vec2 crewPos = dir * 0.65 - perp * 0.08;
      float dOneCrew = length(wp - crewPos) - 0.088;
      dCrew = min(dCrew, dOneCrew);
    }
  }

  float dWinch = min(min(dDrum, dBars), dCrew) * sc;
  float dAll = min(dWinch, dTrack * sc);

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, drumR * sc);
  float trackVis = step(0.50 * px, (trackW + 0.03) * sc);

  float winchA = fillw(dWinch, 0.15) * vis;
  float trackA = fillw(dTrack * sc, 0.16) * trackVis;

  float edgeGuard = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.44 * halo(max(dWinch, 0.0), 0.09) * vis * edgeGuard;
  float bodyA = max(winchA, trackA * (0.50 + 0.50 * flatMask));
  float a = max(bodyA, haloA);

  float drumMask = fillw(dDrum * sc, 0.15) * winchA;
  float hubMask = fillw(dHub * sc, 0.15) * winchA;
  float crewMask = fillw(dCrew * sc, 0.15) * winchA;

  // Three-role timber-and-dawn palette:
  // c1 = sturdy weathered oak & worn track shadow, c0 = sunlit capstan bars & wound hemp rope, c2 = iron hub & glowing crew lanterns.
  vec3 col = mix(c1, c0, clamp(0.48 + 0.35 * (1.0 - drumMask), 0.0, 0.92));
  col = mix(col, mix(c1, c0, 0.30 + 0.58 * ropeCoil), drumMask * (1.0 - hubMask));
  col = mix(col, c2, clamp(hubMask * 0.86 + crewMask * 0.84, 0.0, 0.96));
  col = mix(col, c1, clamp(trackA * (1.0 - winchA) * 0.75, 0.0, 0.8));

  vec3 finalRgb = mix(c0, inked(col, dAll), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const haulPulleyBlock = defineShape({
  name: 'haul-pulley-block',
  about: 'A timber-and-iron snatch-block pulley wheel spinning steadily on its mount as the sun-hauling line passes over it.',
  params: {
    /** Whole turns per 2 s loop; 0 holds paused. */
    turns: 1.0,
    /** Rim gleam & load strain intensity (0.35..1.8). */
    tension: 1.0,
    /** Reveal / close scale (animate to 0 on stop). */
    open: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float sc = max(p_open, 0.0);
  vec2 p = uv / max(sc, 0.05);

  float turnRate = floor(p_turns + 0.5);
  float spin = -(turnRate * U * 2.0 + p_phase) * 6.2831853;
  float flatMask = step(EDGE, 0.2);

  // Outer sheave rim + spinning 4-spoke pulley wheel + timber mounting cheek bracket below.
  float r = length(p);
  float dRim = abs(r - 0.45) - (0.09 + 0.02 * flatMask);
  float dAxle = r - 0.16;

  vec2 rp = rot2(spin) * p;
  float spokeW = 0.062 + 0.015 * flatMask;
  float dSpoke1 = max(abs(rp.x) - spokeW, abs(rp.y) - 0.44);
  float dSpoke2 = max(abs(rp.y) - spokeW, abs(rp.x) - 0.44);
  float dWheel = min(min(dRim, dAxle), min(dSpoke1, dSpoke2));

  // Angled timber jib mount post supporting the snatch block from below.
  float dPost = max(abs(p.x + 0.02) - 0.12, max(p.y + 0.04, -p.y - 0.70));
  float dBlock = min(dWheel, dPost) * sc;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, 0.36 * sc);

  float bodyA = fillw(dBlock, 0.15) * vis;
  float rimMask = fillw(dRim * sc, 0.15) * bodyA;
  float axleMask = fillw(dAxle * sc, 0.15) * bodyA;

  float edgeGuard = (1.0 - smoothstep(0.78, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * 0.46 * halo(max(dBlock, 0.0), 0.09) * vis * edgeGuard;
  float a = max(bodyA, haloA);

  float grooveSheen = smoothstep(0.05, 0.45, p.y) * clamp(p_tension * 0.72, 0.32, 1.0);
  vec3 col = mix(c1, c0, clamp(0.32 + 0.50 * rimMask, 0.0, 0.9));
  col = mix(col, c2, clamp(axleMask * 0.85 + rimMask * grooveSheen * 0.78, 0.0, 0.96));
  vec3 finalRgb = mix(c0, inked(col, dBlock), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});

export const ridgeSunBeacon = defineShape({
  name: 'ridge-sun-beacon',
  about:
    'A heavy golden dawn sun orb with rotating corona rays climbing in rhythmic heave pulses over a silhouetted mountain ridge.',
  params: {
    /** Sun radiance & corona ray length (0.3..1.9). */
    glow: 1.1,
    /** Elevation of the sun disc above the mountain ridge (0.1..1.0). */
    height: 0.55,
    /** Whole heave cycles per 2 s loop; 0 holds steady. */
    turns: 1.0,
    /** Reveal / close scale (animate to 0 on stop). */
    open: 1.0,
    /** Per-play random phase in 0..1. */
    phase: 0.0,
  },
  glsl: `
vec4 shape(vec2 uv) {
  float sc = max(p_open, 0.0);
  vec2 p = uv / max(sc, 0.05);

  float glowK = clamp(p_glow, 0.3, 1.9);
  float turnRate = floor(p_turns + 0.5);
  float cyc = (turnRate * U + p_phase) * 6.2831853;
  float flatMask = step(EDGE, 0.2);

  // Gentle rhythmic heave bob + slow dawn ray rotation (strictly periodic in U), keeping generous quad margin at max height/glow.
  float heaveBob = turnRate > 0.5 ? 0.025 * sin(cyc * 2.0) : 0.0;
  float sunY = mix(-0.20, 0.14, clamp(p_height, 0.1, 1.0)) + heaveBob;
  vec2 sp = p - vec2(0.0, sunY);
  float rSun = length(sp);
  float ang = atan(sp.y, sp.x);

  // Heavy sun orb + rotating 8-ray sunburst crown (max reach <= 0.77 even at max height & glow).
  float orbRad = 0.25 + 0.035 * clamp(glowK, 0.3, 1.6);
  float dOrb = rSun - orbRad;
  float rayWave = pow(max(0.0, cos(ang * 8.0 - cyc)), 2.2);
  float rayLen = orbRad + (0.07 + 0.13 * clamp(glowK, 0.3, 1.8)) * rayWave;
  float dRays = rSun - rayLen;

  // Concentric solar dawn halo ring.
  float ringW = 0.022 + 0.010 * clamp(glowK, 0.3, 1.6) + 0.012 * flatMask;
  float ringRad = orbRad + 0.10 + 0.04 * clamp(glowK, 0.3, 1.8);
  float dHaloRing = abs(rSun - ringRad) - ringW;

  // Mountain ridge crest silhouette below the rising sun (clipped cleanly to an oval horizon vignette).
  float ridgeY = -0.26 + 0.095 * sin(p.x * 3.6 + 0.7) + 0.045 * cos(p.x * 7.2 - 0.4);
  float dRidgeClip = length(vec2(p.x * 0.88, (p.y + 0.45) * 2.1)) - 0.64;
  float dRidge = max(p.y - ridgeY, dRidgeClip);

  // Sun & rays stay cleanly above the ridge silhouette (sunrise occlusion!).
  float dSunVis = max(min(dOrb, dRays), -(p.y - ridgeY));
  float dRingVis = max(dHaloRing, -(p.y - ridgeY));
  float dAll = min(min(dSunVis, dRingVis), dRidge) * sc;

  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float vis = step(0.55 * px, orbRad * sc);
  float ringVis = step(0.55 * px, (ringW + 0.025) * sc);

  float sunA = fillw(dSunVis * sc, 0.16) * vis;
  float orbA = fillw(max(dOrb, -(p.y - ridgeY)) * sc, 0.16) * vis;
  float ringA = fillw(dRingVis * sc, 0.16) * ringVis;
  float ridgeA = fillw(dRidge * sc, 0.15) * vis;

  float edgeGuard = (1.0 - smoothstep(0.76, 0.96, abs(uv.x))) * (1.0 - smoothstep(0.76, 0.96, abs(uv.y)));
  float haloA = EDGE * (0.36 + 0.28 * clamp(glowK, 0.3, 1.6)) * halo(max(dSunVis * sc, 0.0), 0.13) * vis * edgeGuard;
  float bodyA = max(max(sunA, ringA), ridgeA);
  float a = max(bodyA, haloA);

  // Three-role dawn sunrise palette:
  // c2 = blazing solar core & bright crest rim, c0 = warm sunburst rays & lit horizon lip, c1 = deep dawn mountain ridge shadow.
  float coreHeat = 1.0 - smoothstep(0.0, orbRad, rSun);
  vec3 sunCol = mix(c0, c2, clamp(0.35 + 0.65 * coreHeat + 0.35 * orbA, 0.0, 1.0));
  sunCol = mix(sunCol, c0, clamp(ringA * (1.0 - sunA) * 0.75, 0.0, 0.8));

  float ridgeRim = smoothstep(-0.08, 0.0, p.y - ridgeY);
  vec3 ridgeCol = mix(c1, c0, clamp(ridgeRim * 0.60 * clamp(glowK, 0.3, 1.4), 0.0, 0.78));

  vec3 col = mix(sunCol, ridgeCol, ridgeA);
  vec3 finalRgb = mix(c2, inked(col, dAll), clamp(bodyA / max(a, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, a);
}`,
});
