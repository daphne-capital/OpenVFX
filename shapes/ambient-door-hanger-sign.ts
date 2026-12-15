// Shapes for ambient.door-hanger-sign:
// 1. hangerShadow: swaying cast silhouette of the door hanger card against the door wood behind the knob.
// 2. doorHangerCard: classic die-cut hotel door hanger card with hook slot, ornamental border, crescent hush medallion and caption bars pivoting around the knob.
// 3. brassDoorKnob: polished round brass doorknob on an oval vintage escutcheon backplate at the hanger pivot.
import { defineShape } from '../core/define.ts';

const SHARED_GLSL = `
vec4 dhOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
float dhRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// Signed distance to the classic die-cut door hanger card in local coordinates centered on the knob hole (0, 0).
float dhCardSdf(vec2 hp) {
  // Top hook arch wrapped around the knob at (0, 0).
  float dArchOuter = length(hp) - 0.225;
  float dHole = length(hp) - 0.125;
  // Slender neck connecting the arch down to the main hanging sign body.
  float dNeck = dhRoundBox(hp - vec2(0.0, -0.2), vec2(0.165, 0.18), 0.04);
  // Main rounded rectangular sign card hanging below the knob.
  float dBody = dhRoundBox(hp - vec2(0.0, -0.58), vec2(0.29, 0.35), 0.065);
  float dUnion = min(min(dArchOuter, dNeck), dBody);
  // Classic diagonal slip-slot opening on the upper-right side of the hook ring.
  vec2 sp = rot2(0.68) * (hp - vec2(0.155, 0.092));
  float dSlot = dhRoundBox(sp, vec2(0.09, 0.025), 0.008);
  return max(max(dUnion, -dHole), -dSlot);
}
`;

export const hangerShadow = defineShape({
  name: 'hanger-shadow',
  about:
    'The swaying cast shadow of the door hanger card against the door wood: c0 deep shadow tone, c1 soft penumbra edge.',
  params: {
    /** Swing angle in radians around the doorknob pivot. */
    angle: 0,
    /** Shadow opacity and offset multiplier, 0..1.8. */
    depth: 1,
    /** 1 for crisp opaque cel shadow (flat themes), 0 for soft feathered cast shadow. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float dep = clamp(p_depth, 0.0, 2.0);
  if (dep < 0.02) return vec4(0.0);

  vec2 pivot = vec2(0.0, 0.44);
  vec2 off = vec2(0.075, -0.055) * (0.65 + 0.45 * dep);
  vec2 p = uv - pivot - off;
  vec2 hp = rot2(p_angle) * p;
  float d = dhCardSdf(hp);

  float softA = (1.0 - smoothstep(-0.04, 0.09 + 0.04 * dep, d)) * clamp(0.45 + 0.24 * dep, 0.0, 0.82);
  float flatA = fillw(d, 0.4) * step(0.08, dep);
  vec3 col = mix(c0 * mix(0.72, 0.54, S), c1 * 0.65, smoothstep(-0.05, 0.06, d) * 0.25);
  return vec4(col, clamp(mix(softA, flatA, S), 0.0, 1.0));
}`,
});

export const doorHangerCard = defineShape({
  name: 'door-hanger-card',
  about:
    'A die-cut hotel door hanger card swinging from its hook: c0 card face, c1 ornamental border, hush medallion and lower trim band, c2 bright crescent moon and caption bars.',
  params: {
    /** Swing angle in radians around the doorknob pivot. */
    angle: 0,
    /** 1 for crisp opaque cel-shaded card (flat themes), 0 for softly lit card with warm sheen. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 pivot = vec2(0.0, 0.44);
  vec2 hp = rot2(p_angle) * (uv - pivot);

  float dCard = dhCardSdf(hp);
  float cardA = max(fillw(dCard, 0.4), (1.0 - S) * EDGE * 0.36 * halo(max(dCard, 0.0), 0.055));
  if (cardA < 0.002) return vec4(0.0);

  // Subtle directional paper shading across the card as it tilts under the corridor lamp.
  float tiltLight = clamp(0.5 + 0.45 * (hp.x * 1.6 + sin(p_angle) * 0.65) + 0.22 * (hp.y + 0.45), 0.0, 1.0);
  vec3 cardSoft = mix(c0 * 0.76, c0, 0.45 + 0.55 * tiltLight);
  cardSoft = mix(cardSoft, c2, pow(tiltLight, 4.0) * 0.2);
  vec3 cardFlat = mix(c0 * 0.84, c0, step(0.45, tiltLight));
  vec4 col = vec4(mix(cardSoft, cardFlat, S), cardA);

  float inCard = fillw(dCard, 0.3);

  // Lower accent trim footer band at the bottom of the hotel card (bold accent colour share).
  float footerBand = fillw(hp.y - (-0.79), 0.25) * inCard;
  col = dhOver(vec4(c1, footerBand * mix(0.85, 1.0, S)), col);

  // Ornamental inner trim rectangle framing the sign face.
  float dTrimBox = dhRoundBox(hp - vec2(0.0, -0.56), vec2(0.23, 0.27), 0.04);
  float trimW = max(0.018, 0.9 * PIXEL * S);
  float dTrim = abs(dTrimBox) - trimW;
  float trimA = max(fillw(dTrim, 0.3), (1.0 - S) * EDGE * 0.52 * halo(max(dTrim, 0.0), 0.035)) * inCard;
  col = dhOver(vec4(c1, clamp(trimA * mix(0.92, 1.0, S), 0.0, 1.0)), col);

  // Circular accent medallion badge behind the crescent moon emblem.
  vec2 mp = hp - vec2(0.0, -0.45);
  float dMedallion = length(mp) - 0.132;
  float medA = fillw(dMedallion, 0.3) * inCard;
  col = dhOver(vec4(c1, medA * mix(0.86, 1.0, S)), col);

  // Iconic "Do Not Disturb" quiet crescent-moon & star emblem inside the medallion.
  float dMoonOuter = length(mp) - 0.088;
  float dMoonCut = length(mp - vec2(0.04, 0.024)) - 0.076;
  float dMoon = max(dMoonOuter, -dMoonCut);
  vec2 stP = abs(mp - vec2(0.044, 0.026)) / 0.032;
  float dStar = (sqrt(stP.x + 0.001) + sqrt(stP.y + 0.001) - 1.0) * 0.022;
  float dEmblem = min(dMoon, dStar);
  float embA = max(fillw(dEmblem, 0.28), (1.0 - S) * EDGE * 0.7 * halo(max(dEmblem, 0.0), 0.04));
  col = dhOver(vec4(c2, clamp(embA, 0.0, 1.0)), col);

  // Two clean horizontal typographic caption stripes below the medallion.
  float dBar1 = dhRoundBox(hp - vec2(0.0, -0.655), vec2(0.15, 0.022), 0.01);
  float dBar2 = dhRoundBox(hp - vec2(0.0, -0.735), vec2(0.105, 0.018), 0.009);
  float dBars = min(dBar1, dBar2);
  float barA = max(fillw(dBars, 0.28), (1.0 - S) * EDGE * 0.5 * halo(max(dBars, 0.0), 0.03));
  col = dhOver(vec4(c2, clamp(barA * mix(0.92, 1.0, S), 0.0, 1.0)), col);

  return vec4(inked(col.rgb, dCard), col.a);
}`,
});

export const brassDoorKnob = defineShape({
  name: 'brass-door-knob',
  about:
    'A polished round brass doorknob on a vertical hotel escutcheon backplate at the hanger pivot: c0 escutcheon backplate, c1 metallic brass dome, c2 specular lamp gleam.',
  params: {
    /** Overall knob radius multiplier, 0.6..1.55. */
    knobScale: 1,
    /** Specular corridor lamp gleam pulse, 0..1. */
    gleam: 0.5,
    /** 1 for crisp cel-shaded knob (flat themes), 0 for polished metallic gradient. */
    solid: 0,
  },
  glsl: `${SHARED_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  vec2 pivot = vec2(0.0, 0.44);
  vec2 p = uv - pivot;
  float sc = clamp(p_knobScale, 0.5, 1.7);
  float len = length(p);

  // Classic vintage hotel vertical escutcheon plate mounted on the door behind the knob.
  float dPlate = dhRoundBox(p - vec2(0.0, 0.04 * sc), vec2(0.185 * sc, 0.26 * sc), 0.14 * sc);
  float plateA = max(fillw(dPlate, 0.4), (1.0 - S) * EDGE * 0.42 * halo(max(dPlate, 0.0), 0.05));
  vec3 plateCol = mix(c0 * 0.78, c0, 0.45 + 0.45 * clamp(p.y / max(0.24 * sc, 0.05) + 0.5, 0.0, 1.0));
  vec4 col = vec4(plateCol, clamp(plateA, 0.0, 1.0));

  // Bevel trim rim around the escutcheon plate.
  float dPlateRim = abs(dPlate + 0.022 * sc) - max(0.014 * sc, 0.75 * PIXEL * S);
  col = dhOver(vec4(c1, clamp(fillw(dPlateRim, 0.3) * mix(0.7, 1.0, S), 0.0, 1.0)), col);

  // Raised polished spherical brass doorknob in the center.
  float knobR = 0.142 * sc;
  float dKnob = len - knobR;
  float knobA = max(fillw(dKnob, 0.35), (1.0 - S) * EDGE * 0.5 * halo(max(dKnob, 0.0), 0.04));
  vec2 kn = p / max(knobR, 0.02);
  float r2 = min(dot(kn, kn), 1.0);
  float z = sqrt(1.0 - r2);
  float lambert = clamp(dot(normalize(vec3(kn, z)), normalize(vec3(-0.38, 0.52, 0.76))), 0.0, 1.0);
  vec3 knobSoft = mix(c0 * 0.72, c1, 0.22 + 0.78 * lambert);
  vec3 knobFlat = mix(c0 * 0.82, c1, step(0.42, lambert));
  col = dhOver(vec4(mix(knobSoft, knobFlat, S), clamp(knobA, 0.0, 1.0)), col);

  // Bright overhead corridor lamp specular crescent on upper-left of brass dome.
  vec2 sp = p - vec2(-0.044, 0.05) * sc;
  float dSpec = length(sp) - 0.044 * sc;
  float specA = max(fillw(dSpec, 0.3), (1.0 - S) * EDGE * 0.85 * halo(max(dSpec, 0.0), 0.055 * sc)) * (0.72 + 0.28 * p_gleam);
  col = dhOver(vec4(c2, clamp(specA, 0.0, 1.0)), col);

  return vec4(inked(col.rgb, min(dPlate, dKnob)), col.a);
}`,
});
