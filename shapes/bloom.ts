// Flower sprout shape: one springing sprout that grows into a curved stem with twin leaves and an
// opening, swaying, closing multi-petal blossom with a bright pollen centre.
// Painted with c0 (stem and leaves), c1 (flower petals) and c2 (flower centre / warm inner throat).
// Animating p_grow to 0 sinks the entire flower smoothly into the ground so flat themes show zero ghosts.
import { defineShape } from '../core/define.ts';

export const flowerSprout = defineShape({
  name: 'flower-sprout',
  about:
    'A growing sprout with twin leaves and an opening multi-petal blossom: c0 stem and leaves, c1 petals, c2 stamen ' +
    'centre. Drive p_grow (0..1..0) and p_open (0..1..0) to spring up, bloom, sway, close and sink back cleanly.',
  params: {
    /** Growth height 0..1: 0 is underground, 0.3 is a small sprout, 1 is full stem height. */
    grow: 1,
    /** Blossom opening 0..1: 0 is a tight bud, 1 is a wide-open flower. */
    open: 1,
    /** Horizontal sway of the upper stem and blossom (-0.35..0.35). */
    sway: 0,
    /** Natural gentle curve of the stem (-1..1). */
    curve: 0.4,
    /** Number of flower petals (4..8); rounded to a whole number. */
    petals: 5,
    /** Blossom rotation offset, in radians. */
    spin: 0,
    /** Soft glow strength on glowing themes (0..1.2). */
    bloom: 0.85,
  },
  glsl: `float bloomEllipse(vec2 p, vec2 r) {
  vec2 q = p / max(r, vec2(0.005));
  float k0 = length(q);
  float k1 = length(p / max(r * r, vec2(0.0001)));
  return k0 * (k0 - 1.0) / max(k1, 0.0001);
}
vec4 bloomOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
vec4 shape(vec2 uv) {
  if (p_grow <= 0.025) return vec4(0.0);

  float y0 = -0.84;
  float yTop = y0 + 1.16 * clamp(p_grow, 0.0, 1.05);
  float span = max(yTop - y0, 0.02);

  // Plump curved swaying stem from y0 (floor) up to yTop (blossom head).
  float yc = clamp(uv.y, y0, yTop);
  float hc = (yc - y0) / span;
  float sx = p_sway * hc * hc + p_curve * sin(hc * 3.14159265) * 0.12 * clamp(p_grow, 0.0, 1.0);
  float stemR = (0.088 - 0.022 * hc) * clamp(p_grow * 2.2, 0.35, 1.0);
  float dStem = length(vec2(uv.x - sx, uv.y - yc)) - stemR;

  // Bold twin sprout leaves budding off opposite sides of the stem as it pokes up.
  float leafGrow = clamp((p_grow - 0.06) / 0.38, 0.0, 1.0);
  float dLeaves = 10.0;
  if (leafGrow > 0.02) {
    float h1 = 0.36;
    float y1 = mix(y0, yTop, h1);
    float x1 = p_sway * h1 * h1 + p_curve * sin(h1 * 3.14159265) * 0.12 * clamp(p_grow, 0.0, 1.0);
    vec2 q1 = rot2(-0.58 - p_sway * 0.5) * (uv - vec2(x1, y1)) - vec2(0.18 * leafGrow, 0.0);
    float dL1 = bloomEllipse(q1, vec2(0.22 * leafGrow, 0.105 * leafGrow));

    float h2 = 0.56;
    float y2 = mix(y0, yTop, h2);
    float x2 = p_sway * h2 * h2 + p_curve * sin(h2 * 3.14159265) * 0.12 * clamp(p_grow, 0.0, 1.0);
    vec2 q2 = rot2(0.58 - p_sway * 0.5) * (uv - vec2(x2, y2)) + vec2(0.18 * leafGrow, 0.0);
    float dL2 = bloomEllipse(q2, vec2(0.21 * leafGrow, 0.098 * leafGrow));

    dLeaves = min(dL1, dL2);
  }
  float dPlant = min(dStem, dLeaves);

  // Blossom head anchored cleanly at the top of the stem.
  float topX = p_sway;
  vec2 bq = rot2(-(p_spin + p_sway * 0.65)) * (uv - vec2(topX, yTop));
  float open = clamp(p_open, 0.0, 1.15);
  float budScale = clamp(p_grow * 1.75, 0.0, 1.0);
  float nPetals = max(4.0, floor(p_petals + 0.5));
  float sec = 6.2831853 / nPetals;
  float ang = atan(bq.y, bq.x);
  float fold = mod(ang + sec * 0.5, sec) - sec * 0.5;
  float rp = length(bq);
  vec2 pq = vec2(cos(fold) * rp, sin(fold) * rp);

  // Lush petals unfurling outward from a tight bud into an open blossom.
  float petalLen = (0.11 + 0.21 * open) * budScale;
  float petalWid = (0.072 + 0.105 * open) * budScale * clamp(5.5 / nPetals, 0.74, 1.15);
  float petalOff = (0.065 + 0.2 * open) * budScale;
  float dPetal = bloomEllipse(pq - vec2(petalOff, 0.0), vec2(petalLen, petalWid));
  float dCenter = rp - (0.075 + 0.075 * open) * budScale;

  // Clip everything neatly below floor line y0 so the sprout rises out of the ground cleanly.
  float dFloor = y0 - uv.y;
  dPlant = max(dPlant, dFloor);
  dPetal = max(dPetal, dFloor);
  dCenter = max(dCenter, dFloor);

  // Soft outer glow on glowing themes, fading strictly to 0 before the quad edge.
  float edgeFade = 1.0 - smoothstep(0.82, 0.98, max(abs(uv.x), abs(uv.y)));
  float dAll = min(dPlant, min(dPetal, dCenter));
  vec4 outCol = vec4(mix(c0, c1, smoothstep(-0.2, 0.35, uv.y - yTop + 0.3)),
    EDGE * 0.48 * p_bloom * halo(max(dAll, 0.0), 0.18) * edgeFade * clamp(p_grow * 1.5, 0.0, 1.0));

  // Layer 1: stem and twin sprout leaves (c0); scale ink distance so thin stems keep vivid green in toon.
  float plantA = fillw(dPlant, 0.45);
  if (plantA > 0.001) {
    vec3 plantRgb = inked(c0 * (0.88 + 0.24 * hc), dPlant * 1.45);
    outCol = bloomOver(vec4(plantRgb, plantA), outCol);
  }

  // Layer 2: flower petals (c1 outer tip shading gently toward c2 near the throat).
  float petalA = fillw(dPetal, 0.55);
  if (petalA > 0.001) {
    float throat = 1.0 - smoothstep(0.05, max(0.32 * budScale, 0.08), rp);
    vec3 petalCol = mix(c1, c2, throat * 0.35);
    vec3 petalRgb = inked(petalCol, dPetal * 1.2);
    outCol = bloomOver(vec4(petalRgb, petalA), outCol);
  }

  // Layer 3: warm pollen-filled stamen centre (c2, slightly brightened in the middle without hardcoded white).
  float centerA = fillw(dCenter, 0.34);
  if (centerA > 0.001) {
    float hi = 1.0 - smoothstep(0.0, max(0.095 * budScale, 0.02), rp);
    vec3 centerRgb = inked(clamp(c2 * (1.0 + 0.28 * hi), 0.0, 1.0), dCenter * 1.7);
    outCol = bloomOver(vec4(centerRgb, centerA), outCol);
  }

  return outCol;
}`,
});
