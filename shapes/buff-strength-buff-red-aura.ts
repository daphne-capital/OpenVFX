// Custom shapes for buff.strength-buff-red-aura: an organic breathing cinnabar flame-haze mantle that rises around
// the shoulders on inhale and sinks toward the hips on exhale, a flexing forged ground ring, and crisp strength chevrons.
import { defineShape } from '../core/define.ts';

/**
 * An organic rising cinnabar hearth-breath aura wrapping a fighter's torso.
 * Smooth curved flame-cloak silhouette (never boxy): twin sweeping shoulder flame plumes and a gentle rising hearth
 * crest that swell upward around the shoulders on inhale and sink into a sleek low hip-crescent on exhale.
 */
export const hearthBreath = defineShape({
  name: 'hearth-breath',
  about: 'An organic rising cinnabar flame-haze aura that lifts around the shoulders on inhale and sinks toward the hips on exhale.',
  params: {
    breath: 0.5,
    softness: 0.65,
    phase: 0,
    width: 0.82,
    height: 0.88,
    c2mix: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float flatMode = step(EDGE, 0.2);

  // Lift smoothly toward the shoulders on inhale and settle down toward the hips on exhale
  float liftY = mix(-0.24, 0.06, p_breath);
  vec2 q = uv - vec2(0.0, liftY);

  // Curved flame-plume coordinates: smooth organic dome tapering gently into rising flame licks at top
  float rx = max(p_width * (0.64 + 0.28 * p_breath), 0.05);
  float ry = max(p_height * (0.50 + 0.38 * p_breath), 0.05);
  vec2 p = vec2(q.x / rx, (q.y + 0.14) / ry);
  float yUp = clamp(p.y * 0.5 + 0.5, 0.0, 1.0);

  // Taper inward smoothly toward rising flame peaks above the shoulders, broad around chest/shoulders
  float flameTaper = mix(0.95, 0.54, pow(yUp, 1.4));
  vec2 pe = vec2(p.x / max(flameTaper, 0.25), p.y);
  float er = length(pe);

  // Seamless rising organic flame tongues (periodic in p_phase * TAU)
  float ang = atan(pe.y, pe.x);
  float upperMask = smoothstep(-0.25, 0.65, p.y);
  float tongues = (0.07 + 0.11 * p_softness) * upperMask * (
    0.58 * sin(ang * 5.0 - p_phase * 6.2831853 + p.y * 2.2) +
    0.42 * cos(ang * 3.0 + p_phase * 6.2831853)
  );
  // Subtle lower hip crescent sway
  float sway = 0.035 * sin(p.y * 4.0 - p_phase * 6.2831853);
  float avgR = 0.5 * (rx + ry);
  float dOuter = (er - 1.0 - tongues - sway) * avgR;

  // Smooth curved oval inner torso cavity (no sharp corners!) open slightly downward so it wraps like a flame cloak
  vec2 pi = vec2(p.x / (0.60 - 0.10 * p_breath), (p.y + 0.16) / (0.68 - 0.08 * p_breath));
  float dInner = (length(pi) - 1.0) * avgR * 0.65;

  // Crescent/mantle shell around the fighter's torso & shoulders
  float dMantle = max(dOuter, -dInner);

  float bodySolid = fill(dMantle);
  float softFeather = (1.0 - flatMode) * EDGE * (0.48 + 0.42 * p_softness) * (0.48 + 0.52 * p_breath)
    * halo(max(dMantle, 0.0), 0.10 + 0.18 * p_softness)
    * (1.0 - smoothstep(0.86, 1.0, max(abs(uv.x), abs(uv.y))));
  // Warm translucent rosy film filling the torso softly on soft themes (zero in flat themes)
  float innerFilmSoft = (1.0 - flatMode) * fill(dOuter) * (0.14 + 0.26 * p_breath) * (0.4 + 0.6 * yUp);

  float cover = max(bodySolid, max(softFeather, innerFilmSoft));

  // Colour: deep crimson hearth (c0), secondary flame tint when recoloured (c2 via p_c2mix), warm core flame rim (c1)
  vec3 baseCol = mix(c0, c2, p_c2mix * (0.35 + 0.5 * yUp));
  float flameRim = (1.0 - smoothstep(-0.15, 0.0, dMantle)) * (0.35 + 0.45 * p_breath) + 0.28 * yUp * p_breath;
  vec3 mantleCol = mix(baseCol, c1, clamp(flameRim * (1.0 - 0.35 * flatMode), 0.0, 0.85));

  float inkD = dMantle * 1.15;
  vec3 inkedCol = inked(mantleCol, inkD);
  vec3 hazeCol = mix(baseCol, c1, 0.24 * p_breath);
  vec3 rgb = mix(hazeCol, inkedCol, clamp(bodySolid / max(cover, 1e-4), 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});

/**
 * A grounded flexing strength stance ring (`space: 'ground'`) with four forged bracket lugs that expand and tighten
 * cleanly with each breath. Solid and cleanly inked on flat themes, softly glowing on soft themes.
 */
export const strengthRing = defineShape({
  name: 'strength-ring',
  about: 'A flexing ground stance ring with four forged bracket lugs that expand and tighten with each breath.',
  params: {
    radius: 0.76,
    width: 0.11,
    breath: 0.5,
    spin: 0,
    c2mix: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float flatMode = step(EDGE, 0.2);

  vec2 q = rot2(p_spin) * uv;
  float r = length(q);
  float rad = p_radius * (0.93 + 0.11 * p_breath);
  float w = max(p_width * (0.88 + 0.26 * p_breath), 1.1 * PIXEL);

  float dRing = abs(r - rad) - w * 0.5;

  // Four bold forged bracket lugs around the flexing ring
  float ang = atan(q.y, q.x);
  float cell = 1.5707963;
  float ka = floor(ang / cell + 0.5) * cell;
  vec2 dir = vec2(cos(ka), sin(ka));
  vec2 perp = vec2(-dir.y, dir.x);
  vec2 local = vec2(dot(q, dir) - (rad + w * 0.12), dot(q, perp));
  vec2 lugBox = abs(local) - vec2(w * 0.85, w * 1.15);
  float dLug = length(max(lugBox, vec2(0.0))) + min(max(lugBox.x, lugBox.y), 0.0);

  float d = min(dRing, dLug);
  float solid = fill(d);
  float bloom = (1.0 - flatMode) * EDGE * (0.45 + 0.32 * p_breath)
    * halo(max(d, 0.0), w * 1.8 + 0.04) * (1.0 - smoothstep(0.88, 1.0, r));

  float cover = max(solid, bloom);
  float inkD = d * max(1.0, 0.11 / max(w * 0.5, 1e-4));

  float isLug = 1.0 - smoothstep(-0.01, 0.01, dLug - dRing);
  vec3 ringCol = mix(c0, c1, 0.25 + 0.35 * p_breath);
  vec3 lugTint = mix(mix(c0, c1, 0.55), c2, p_c2mix);
  vec3 bodyCol = inked(mix(ringCol, lugTint, isLug), inkD);
  vec3 rgb = mix(c0, bodyCol, clamp(solid / max(cover, 1e-4), 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});

/**
 * A bold double-stacked upward strength chevron glyph (`^^`) that floats beside the fighter's shoulders and lifts on
 * each inhale, glowing warmly in neon and reading with crisp inked edges in toon and pixel.
 */
export const powerChevron = defineShape({
  name: 'power-chevron',
  about: 'A bold stacked upward strength chevron glyph that lifts and brightens on each inhale.',
  params: {
    scale: 1,
    width: 0.22,
    breath: 0.5,
    c2mix: 0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float flatMode = step(EDGE, 0.2);

  float s = max(p_scale, 0.001) * 0.72;
  vec2 q = uv / s;
  float w = min(max(p_width, 1.1 * PIXEL / s), 0.30);

  // Upper bold chevron (comfortably inside [-0.68, 0.68] of the quad so glow never touches the quad border)
  vec2 q1 = vec2(abs(q.x), q.y - 0.32);
  float arm1 = abs(q1.y + q1.x * 0.9) * 0.74 - w * 0.5;
  float bound1 = max(q1.x - 0.62, max(-0.70 - q1.y, q1.y - 0.16));
  float d1 = max(arm1, bound1);

  // Lower echo chevron
  vec2 q2 = vec2(abs(q.x), q.y + 0.22);
  float arm2 = abs(q2.y + q2.x * 0.9) * 0.74 - w * 0.44;
  float bound2 = max(q2.x - 0.50, max(-0.58 - q2.y, q2.y - 0.14));
  float d2 = max(arm2, bound2);

  float d = min(d1, d2) * s;
  float solid = fill(d) * step(max(abs(uv.x), abs(uv.y)), 0.92);
  float bloom = (1.0 - flatMode) * EDGE * (0.58 + 0.34 * p_breath)
    * halo(max(d, 0.0), 0.11 + 0.07 * p_breath) * (1.0 - smoothstep(0.72, 0.90, max(abs(uv.x), abs(uv.y))));

  float cover = max(solid, bloom);
  float inkD = d * max(1.0, 0.12 / max(w * 0.5 * s, 1e-4));

  float isUpper = 1.0 - smoothstep(-0.01, 0.01, d1 - d2);
  vec3 upperCol = mix(c0, c1, 0.45 + 0.38 * p_breath);
  vec3 lowerCol = mix(mix(c0, c1, 0.18 * p_breath), c2, p_c2mix);
  vec3 bodyCol = inked(mix(lowerCol, upperCol, isUpper), inkD);
  vec3 rgb = mix(mix(c0, c1, 0.35), bodyCol, clamp(solid / max(cover, 1e-4), 0.0, 1.0));

  return vec4(rgb, clamp(cover, 0.0, 1.0));
}`,
});
