// Shapes for trail.flow-form-petal-trails: damp courtyard flagstones catching dawn dew shine beneath
// a sweeping wrist arc, and a delicate turning quince-blossom wrist focus gliding along the arc.
//
// All periodic terms read U (0..1 per loop period) with integer cycle counts so the loop is seamless.
// Every construct is strictly WGSL-portable (no discard, while, break, isnan, isinf, or loops > 8 steps).
import { defineShape } from '../core/define.ts';

const OVER_GLSL = `
vec4 courtOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}`;

/** Wet courtyard flagstones in perspective catching a sliding dawn dew shine beneath the wrist arc. */
export const wetFlagstones = defineShape({
  name: 'wet-flagstones',
  about:
    'A damp stone courtyard terrace beneath a sweeping martial form: c0 wet slate flagstones, c1 reflected ' +
    'arc mist pooling under the sweeping hand, c2 crisp dawn dew shine along stone edges.',
  params: {
    /** Horizontal position (-1..1) of the sweeping hand overhead, casting a sliding reflection on the wet stone. */
    sweepX: 0.0,
    /** Strength of the dawn dew shine and wet bevel reflections (0.35..1.85). */
    dew: 1.0,
    /** Reflected mist intensity from the arc above (0..1.5). */
    mist: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float dew = clamp(p_dew, 0.25, 2.0);
  float mist = clamp(p_mist, 0.0, 1.8);

  // Perspective oval courtyard terrace of fitted wet flagstones with generous quad margin (radius 0.76).
  vec2 q = uv / 0.82;
  float r = length(q);
  float dEdge = r - 0.92;
  float mask = mix(1.0 - smoothstep(0.62, 0.94, r), fillw(dEdge * 0.82, 0.28), S);
  if (mask < 0.002) return vec4(0.0);

  // Perspective-foreshortened stone grid: 3 staggered rows of wet rectangular flagstones.
  vec2 st = vec2(q.x * 2.4, q.y * 1.9);
  float row = floor(st.y + 2.0);
  float gx = fract(st.x + 0.5 * mod(row, 2.0));
  float gy = fract(st.y + 2.0);
  float seamX = min(gx, 1.0 - gx);
  float seamY = min(gy, 1.0 - gy);
  float seam = max(1.0 - smoothstep(0.0, 0.065, seamX), 1.0 - smoothstep(0.0, 0.095, seamY));
  // Subtle per-flagstone shade variation using bounded coordinates.
  float tileId = hash21(vec2(mod(floor(st.x + 0.5 * mod(row, 2.0)) + 8.0, 16.0), mod(row + 8.0, 16.0)));

  // Wet slate base in rich c0 so secondary holds strongly over both dark and light backdrops.
  vec3 stone = c0 * (0.58 + 0.24 * tileId);
  // Darkened damp mortar seams between the flagstones.
  stone = mix(stone, c0 * 0.34, seam * 0.85);

  // Sliding dawn reflection pooled on the wet stones directly under the sweeping wrist (c1).
  vec2 reflP = (q - vec2(p_sweepX * 0.68, 0.08)) * vec2(1.15, 1.65);
  float reflDist = length(reflP);
  float reflGlow = (1.0 - smoothstep(0.05, 0.72, reflDist)) * mist;
  stone = mix(stone, c1, clamp(reflGlow * 0.64, 0.0, 0.78));

  // Dawn dew shine catching the top chamfered edges of the wet flagstones and outer terrace rim (c2).
  float bevelLip = (1.0 - smoothstep(0.0, 0.17, abs(gy - 0.86))) * (1.0 - seam);
  float dewPool = (1.0 - smoothstep(0.08, 0.90, length((q - vec2(p_sweepX * 0.52, -0.04)) * vec2(0.82, 1.40))));
  float dewSpec = clamp((bevelLip * 0.82 + dewPool * 0.44) * dew, 0.0, 0.95);
  // Crisp terrace rim highlight on flat themes, soft wet sheen on soft themes.
  float rimHighlight = (1.0 - smoothstep(0.0, 0.12, abs(dEdge))) * 0.65 * dew;
  stone = mix(stone, c2, clamp(dewSpec * 0.74 + rimHighlight, 0.0, 0.94));

  float a = mix(mask * clamp(0.76 + 0.16 * dew, 0.62, 0.96), mask, S);
  return vec4(inked(stone, dEdge * 0.9), a);
}`,
});

/** Delicate turning quince-petal wrist crest gliding along the sweeping dawn arc. */
export const quinceWrist = defineShape({
  name: 'quince-wrist',
  about:
    'A delicate five-petal quince blossom crest riding the tip of the sweeping wrist arc: c0 bright pearl ' +
    'centre, c1 petal glow, c2 outer dawn aura.',
  params: {
    /** Rotation angle in radians as the wrist slowly turns. */
    rot: 0.0,
    /** Openness / visibility scale (0..1). */
    open: 1.0,
    /** 1 for flat/solid themes, 0 for soft themes. */
    solid: 0,
  },
  thin: '',
  glsl: `${OVER_GLSL}
vec4 shape(vec2 uv) {
  float op = clamp(p_open, 0.0, 1.0);
  if (op < 0.02) return vec4(0.0);
  float S = clamp(p_solid, 0.0, 1.0);

  vec2 q = rot2(-p_rot) * (uv / max(op, 1e-4));
  float r = length(q);
  float ang = atan(q.y, q.x);

  // Five soft rounded quince petals radiating gently from the wrist focus.
  float petalWave = 0.5 + 0.5 * cos(ang * 5.0);
  float edge = 0.38 + 0.28 * pow(petalWave, 0.75);
  float dPetal = r - edge;

  // Soft outer dawn bloom around the turning wrist on soft themes.
  float glowA = (1.0 - S) * EDGE * 0.62 * halo(max(dPetal, 0.0), 0.36);
  vec4 outCol = vec4(c2, glowA);

  // Crisp five-petal blossom silhouette (c1 petals shading into c2 edge and c0 pearl core).
  float bodyA = fillw(dPetal, 0.24);
  vec3 petalCol = mix(c1, c2, smoothstep(0.18, 0.66, r) * 0.45);
  outCol = courtOver(vec4(inked(petalCol, dPetal * 1.2), bodyA), outCol);

  // Luminous pearl heart at the centre of the quince blossom (c0).
  float dCore = r - 0.22;
  float coreA = fillw(dCore, 0.22);
  outCol = courtOver(vec4(c0, coreA), outCol);

  return vec4(outCol.rgb, outCol.a * op);
}`,
});
