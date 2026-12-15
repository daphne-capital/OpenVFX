// Custom shapes for weather.pegasus-cloud-gallop: a sculpted multi-lobe cumulus cloud bank
// that compresses on crouch and rebounds on kickoff, plus a scalloped billowing cumulus puff ring.
import { defineShape } from '../core/define.ts';

/** A puffy multi-lobe cumulus bank lip that dips under crouch weight and rebounds upward on launch. */
export const cumulusBank = defineShape({
  name: 'cumulus-bank',
  about: 'A multi-lobe cumulus cloud bank: c0 sunlit tops, c1 shaded cloud underside, c2 bright sunlit rim.',
  params: {
    /** Vertical crouch/rebound deformation of the central lip (-1 crouched down, +1 rebounding up). */
    dip: 0,
    /** Strength of the bright sunlit rim along the upper puffs, 0..1. */
    rim: 0.78,
  },
  glsl: `float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 1e-4), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

vec4 shape(vec2 uv) {
  // Keep generous margin inside the quad so crouch widening and soft neon halos never touch the border.
  vec2 q = uv * 1.28;
  float dip = clamp(p_dip, -1.0, 1.0);
  // Compresses downward and widens gently during crouch; swells buoyantly upward on kickoff.
  q.x /= 1.0 - 0.12 * dip;
  float centerShift = 0.16 * dip;
  float sideLift = -0.05 * dip;

  // Classic fluffy cumulus silhouette: tall central crown flanked by stepped billowing cloud domes.
  float dMid = length(q - vec2(0.0, 0.20 + centerShift)) - 0.36;
  float dL1 = length(q - vec2(-0.34, 0.05 + sideLift)) - 0.31;
  float dR1 = length(q - vec2(0.35, 0.07 + sideLift)) - 0.32;
  float dL2 = length(q - vec2(-0.64, -0.10 + sideLift * 0.5)) - 0.24;
  float dR2 = length(q - vec2(0.65, -0.09 + sideLift * 0.5)) - 0.25;
  float dBase = length((q - vec2(0.0, -0.14)) * vec2(0.52, 1.35)) - 0.36;

  float d = smin(dMid, smin(dL1, dR1, 0.12), 0.13);
  d = smin(d, smin(dL2, dR2, 0.10), 0.12);
  d = smin(d, dBase, 0.14);

  // Gently level the underside of the cumulus bank so it floats like a sky shelf.
  float dFlat = -0.38 - q.y;
  d = -smin(-d, -dFlat, 0.11);
  // Convert SDF distance back to quad uv units so fill(), halo() and inked() keep accurate thickness.
  float dUv = d / 1.28;

  // Sculpted cumulus lighting: c1 shaded cloud belly, c0 bright billowy crown, c2 sunlit upper rim.
  float crown = smoothstep(-0.36, 0.24, q.y - 0.05 * abs(q.x));
  float innerBillow = smoothstep(-0.26, -0.02, d) * smoothstep(-0.18, 0.22, q.y);
  vec3 col = mix(c1, c0, clamp(crown * 0.88 + 0.12 * (1.0 - innerBillow), 0.0, 1.0));

  // Crisp sunlit rim highlight hugging the top contour of the cumulus domes.
  float rimBand = smoothstep(-0.14, -0.02, d) * smoothstep(-0.02, 0.30, q.y);
  col = mix(col, c2, clamp(rimBand * p_rim * 0.82, 0.0, 1.0));

  float a = max(fill(dUv), EDGE * 0.36 * halo(max(dUv, 0.0), 0.11));
  return vec4(inked(col, dUv), a);
}`,
});

/** A scalloped ring of soft cumulus cloud puffs expanding outward from the launch spot. */
export const cumulusRing = defineShape({
  name: 'cumulus-ring',
  about: 'A scalloped billowing cloud ring: c0 sunlit puffs, c1 inner cloud shade, c2 crisp bright crest.',
  params: {
    /** Mean ring radius in uv units. */
    radius: 0.68,
    /** Ring band thickness in uv units; 0 draws nothing. */
    width: 0.20,
    /** Number of cumulus puff lobes around the ring. */
    lobes: 9,
    /** Puffiness of the scalloped outer lobes, 0..1. */
    puff: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = p_width * 0.5;
  if (halfW <= 0.85 * px || p_width <= 0.008) return vec4(0.0);

  float r = length(uv);
  float ang = atan(uv.y, uv.x) + SEED * 6.2831853;
  float lobes = max(4.0, floor(p_lobes + 0.5));
  // Pillowy outward cumulus scallops with softly tucked seams.
  float scallop = abs(sin(ang * 0.5 * lobes));
  float outerR = p_radius + halfW * (0.62 + 0.62 * p_puff * scallop);
  float innerR = max(0.02, p_radius - halfW * (0.68 + 0.24 * p_puff * (1.0 - scallop)));
  float d = max(r - outerR, innerR - r);

  float across = clamp((r - innerR) / max(outerR - innerR, 1e-4), 0.0, 1.0);
  vec3 col = mix(c1, c0, smoothstep(0.10, 0.72, across));
  col = mix(col, c2, smoothstep(0.68, 0.96, across) * 0.65);

  float a = max(fill(d), EDGE * 0.44 * halo(max(d, 0.0), halfW * 1.1 + 0.02));
  float inkD = d * max(1.0, 0.12 / max(halfW, 1e-4));
  return vec4(inked(col, inkD), a);
}`,
});
