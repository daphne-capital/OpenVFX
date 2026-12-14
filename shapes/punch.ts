// Punch impact shapes: a solid, slightly squashed blunt contact disc and comic-style impact wedges favouring +x.
import { defineShape } from '../core/define.ts';

/**
 * A round, slightly squashed solid contact disc that pops at the moment of impact.
 * c0 is the main colour, c1 the hot flat core.
 */
export const punchDisc = defineShape({
  name: 'punch-disc',
  about: 'A round, slightly squashed solid contact disc that pops cleanly on blunt impacts and snaps shut with no ghost.',
  params: {
    /** Outer radius as a fraction of the quad half-size. */
    radius: 0.72,
    /** Compression along x (0 is a circle, 0.55 is a blunt flattened oval perpendicular to +x). */
    squash: 0.32,
    /** Soft bloom strength on glowing themes. */
    bloom: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_radius <= 0.008) return vec4(c0, 0.0);
  float sx = max(0.38, 1.0 - p_squash * 0.65);
  float sy = 1.0 + p_squash * 0.2;
  vec2 q = vec2(uv.x / sx, uv.y / sy);
  float r = length(q);
  float d = (r - p_radius) * sx;
  float body = fill(d);
  float edgeFade = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float glowA = EDGE * 0.52 * p_bloom * halo(max(d, 0.0), 0.16) * edgeFade;
  float a = clamp(max(body, glowA), 0.0, 1.0);
  float hot = smoothstep(p_radius * 0.92, p_radius * 0.25, r);
  float inkD = d * max(1.0, 0.14 / max(p_radius * sx, 0.02));
  vec3 fillRgb = inked(mix(c0, c1, hot), inkD);
  vec3 rgb = mix(c0, fillRgb, clamp(body / max(a, 0.001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});

/**
 * Short, thick comic-style radial impact wedges arranged around the contact point, bunched and elongated toward +x.
 * Animate `inner`, `len`, and `width` to flick outward and snap back.
 */
export const punchLines = defineShape({
  name: 'punch-lines',
  about: 'Short, thick comic-style radial impact wedges around a blunt contact point, strongly favouring +x.',
  params: {
    /** Number of lines around the ring (4..14, rounded to a whole number). */
    lines: 8,
    /** Inner start radius of the lines in uv units. */
    inner: 0.26,
    /** Base length of the lines in uv units. */
    len: 0.44,
    /** Half-thickness of the lines in uv units. */
    width: 0.056,
    /** Forward +x bias (0 is even all round, 1 clusters and lengthens them forward along +x). */
    bias: 0.65,
    /** Per-play angular phase offset, in turns 0..1. */
    phase: 0,
    /** Soft glow strength on glowing themes. */
    glow: 0.75,
  },
  glsl: `vec4 shape(vec2 uv) {
  if (p_width <= 0.002 || p_len <= 0.005) return vec4(c0, 0.0);
  float n = clamp(floor(p_lines + 0.5), 4.0, 14.0);
  float cell = 6.2831853 / n;
  // Monotonic angular warp gathers sectors toward +x (angle 0) without overlapping.
  float rawAng = atan(uv.y, uv.x);
  float invAng = rawAng + sin(rawAng) * 0.34 * p_bias;
  float baseIdx = floor(invAng / cell + 0.5);
  float playS = floor(fract(PLAY) * 97.0);
  float d = 10.0;
  float bestT = 0.0;
  float bestW = p_width;

  for (int i = -1; i <= 1; i++) {
    float k = baseIdx + float(i);
    float idx = mod(k + n * 8.0, n);
    float h1 = hash21(vec2(idx + 2.3, playS + 5.7));
    float h2 = hash21(vec2(idx + 13.9, playS + 9.1));
    float a0 = k * cell + (h1 - 0.5) * cell * 0.3 + (p_phase - 0.5) * cell * 0.32;
    float ca = a0 - sin(a0) * 0.34 * p_bias;
    vec2 dir = vec2(cos(ca), sin(ca));
    float fwd = 0.5 + 0.5 * dir.x;
    float biasLen = mix(1.0, 0.26 + 1.02 * fwd, p_bias);
    float biasW = mix(1.0, 0.65 + 0.48 * fwd, p_bias);

    float r0 = p_inner * (0.88 + 0.24 * h2);
    float r1 = min(0.93, r0 + p_len * biasLen * (0.78 + 0.38 * h1));
    float span = max(r1 - r0, 0.002);
    float along = dot(uv, dir);
    float clamped = clamp(along, r0, r1);
    float t = clamp((along - r0) / span, 0.0, 1.0);
    // Classic comic wedge: thick near the flick base, tapering cleanly to a blunt comic tip.
    float profile = mix(0.98, 0.3, t * t) * (0.58 + 0.42 * smoothstep(0.0, 0.22, t));
    float halfW = p_width * biasW * profile;
    float dSeg = length(uv - dir * clamped) - halfW;
    float closer = step(dSeg, d);
    d = min(d, dSeg);
    bestT = mix(bestT, t, closer);
    bestW = mix(bestW, halfW, closer);
  }

  float shut = smoothstep(0.002, 0.01, p_width);
  float dPix = d - max(0.0, 0.45 * PIXEL - bestW) * shut;
  float body = fillw(dPix, 0.16);
  float edgeFade = 1.0 - smoothstep(0.88, 0.99, length(uv));
  float glowA = EDGE * 0.52 * p_glow * halo(max(d, 0.0), p_width * 2.4 + 0.04) * edgeFade;
  float a = clamp(max(body, glowA), 0.0, 1.0) * shut;

  // Scale ink distance with local wedge thickness so toon outlines stay a crisp rim instead of turning thin lines all black.
  float inkD = dPix * max(1.0, 0.095 / max(bestW, 0.006));
  vec3 baseRgb = mix(c1, c0, smoothstep(0.05, 0.72, bestT));
  vec3 solidRgb = inked(baseRgb, inkD);
  vec3 rgb = mix(c0, solidRgb, clamp(body / max(a, 0.001), 0.0, 1.0));
  return vec4(rgb, a);
}`,
});
