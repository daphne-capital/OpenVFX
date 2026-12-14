// Horizontal saintly halo ring shape: a foreshortened ring of light hovering above a character's head with a
// travelling specular shine and smooth upward lift on stop.
import { defineShape } from '../core/define.ts';

/**
 * A foreshortened horizontal halo ring with a slow travelling shine and built-in upward lift parameter (`lift`) so a
 * sustained halo can rise smoothly out of any phase of its bob on `stop()` without a hand-off jump. Uses isotropic
 * coordinates scaled by `ASPECT` and exact 3-step Newton ellipse distance so flat tilts and thick rims never pinch.
 */
export const haloRing = defineShape({
  name: 'halo-ring',
  about: 'A horizontal foreshortened halo ring of c0 with a hot c1 travelling shine and clean pixel-safe thinning.',
  params: {
    /** Horizontal half-axis as a share of the quad half-width. */
    radius: 0.66,
    /** Vertical foreshortening (height over width): 0.18 nearly edge-on, 0.62 elevated view. */
    tilt: 0.34,
    /** Rim thickness in quad half-width units; animates to 0 to vanish cleanly on flat themes. */
    width: 0.11,
    /** Strength of the travelling shine bead around the ring (0..1.5). */
    shine: 1,
    /** Whole turns the shine makes per layer period (read from U for seamless loops). */
    shineTurns: 1,
    /** Constant per-play starting phase of the shine, in turns. */
    phase: 0,
    /** Standing vertical offset in quad half-width units (negative leaves headroom above for the stop lift). */
    baseY: -0.18,
    /**
     * Upward lift displacement in quad half-width units. Keep a tiny standing sentinel (0.001, ignored below 0.005)
     * so `close.p.lift` can scale it smoothly upward when the halo ends.
     */
    lift: 0.001,
    /** Soft outer glow strength on glowing themes (0..1). */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float invA = 1.0 / max(ASPECT, 0.25);
  vec2 p = vec2(uv.x, uv.y * invA);
  // One art pixel in isotropic quad-half-width units (PIXEL is in uv.y units).
  float pxArt = PIXEL * invA;
  float px = max(pxArt, 0.7071 * length(fwidth(p)));

  float liftY = p_lift > 0.005 ? p_lift : 0.0;
  vec2 pc = p - vec2(0.0, p_baseY + liftY);

  float a = max(p_radius, 0.04);
  float b = max(a * clamp(p_tilt, 0.12, 0.9), 0.025);
  // Exact Euclidean signed distance to the horizontal ellipse via 3 Newton steps in the first quadrant.
  vec2 ap = abs(pc);
  float t = atan(ap.y * a, ap.x * b);
  for (int i = 0; i < 3; i += 1) {
    float ct = cos(t);
    float st = sin(t);
    float rx = a * ct - ap.x;
    float ry = b * st - ap.y;
    float f = -rx * a * st + ry * b * ct;
    float df = a * a * st * st + b * b * ct * ct - rx * a * ct - ry * b * st;
    t = clamp(t - f / max(df, 0.1 * b * b), 0.0, 1.5707963);
  }
  vec2 ce = vec2(a * cos(t), b * sin(t));
  vec2 q = pc / vec2(a, b);
  float k0 = length(q);
  float sd = (k0 < 1.0 ? -1.0 : 1.0) * length(ap - ce);

  vec2 nrm = k0 < 1e-4 ? vec2(0.0, -1.0) : q / k0;
  float baseHalf = p_width * 0.5;
  // Crisp visibility cutoff: pixel themes stay solid down to p_width 0.015 (never vanishing at normal rim sizes),
  // while smooth/toon themes cut cleanly before sub-pixel breakup even at small cell sizes.
  float visible = PIXEL > 0.0 ? step(0.015, p_width) : step(max(0.015, 1.15 * px), baseHalf);

  // Subtle front-arc weight in smooth themes; solid uniform thickness in pixel themes so thin sides never break.
  float front = smoothstep(0.85, -0.85, nrm.y);
  float halfW = baseHalf * mix(1.0, 0.86 + 0.16 * front, step(PIXEL, 0.0));
  float d = abs(sd) - halfW;
  // In pixel art, keep any visible ring at least ~1.05 art pixels wide so the ellipse stays unbroken everywhere.
  float ringCover = PIXEL > 0.0 ? step(abs(sd), max(halfW, 1.05 * pxArt)) * visible : fill(d) * visible;

  // Travelling specular shine gliding round the ring every period, plus a crisp star glint at its crest.
  float ang = atan(q.y, q.x);
  float sAng = 6.2831853 * (p_shineTurns * U + p_phase);
  float dAng = atan(sin(ang - sAng), cos(ang - sAng));
  float glintBand = clamp(p_shine, 0.0, 1.5) * exp(-dAng * dAng * 6.5);

  vec2 sPos = vec2(a * cos(sAng), b * sin(sAng));
  vec2 gRel = pc - sPos;
  float gLen = max(p_width * 2.5 + 0.05, pxArt * 2.4);
  float gArm = max(p_width * 0.36, pxArt * 0.9);
  float dCross = min(
    max(abs(gRel.x) - gLen, abs(gRel.y) - gArm * max(0.28, 1.0 - abs(gRel.x) / max(gLen, 1e-4))),
    max(abs(gRel.y) - gLen * 0.85, abs(gRel.x) - gArm * max(0.28, 1.0 - abs(gRel.y) / max(gLen * 0.85, 1e-4)))
  );
  float starMask = step(0.05, p_shine) * visible;
  float starCover = (PIXEL > 0.0 ? step(dCross, 0.0) : fillw(dCross, gLen * 1.4)) * starMask;

  // Soft outer halo and shine bloom on glowing themes, kept strictly inside the quad border.
  float haloR = min(0.22, p_width * 1.35 + 0.055);
  float edgeFade = (1.0 - smoothstep(0.9, 1.0, abs(uv.x))) * (1.0 - smoothstep(0.9, 1.0, abs(uv.y)));
  float glowA = EDGE * 0.72 * p_bloom * halo(max(d, 0.0), haloR) * (1.0 + 0.55 * glintBand) * edgeFade * visible;
  float starGlow = EDGE * 0.76 * p_bloom * clamp(p_shine, 0.0, 1.5) * halo(length(gRel), gLen * 1.6) * edgeFade * starMask;
  float solidCover = max(ringCover, starCover);
  float cover = max(solidCover, max(glowA, starGlow));

  // Proportional ink distance keeps toon outlines crisp even as the halo thins.
  float inkD = d * max(1.0, 0.1 / max(halfW, 1e-4));
  float innerCore = clamp(1.0 - abs(sd) / max(halfW * 1.15, 1e-4), 0.0, 1.0);
  // Subtle depth shading from back arc to bright front arc, catching hot c1 along the core and travelling shine.
  vec3 ringTone = c0 * (0.76 + 0.24 * front);
  vec3 ringHot = mix(ringTone, c1, clamp(innerCore * (0.38 + 0.3 * EDGE) + glintBand * 0.85, 0.0, 1.0));
  vec3 rimRgb = inked(ringHot, inkD);
  vec3 solidRgb = mix(rimRgb, c1, clamp(starCover, 0.0, 1.0));
  vec3 outRgb = mix(mix(c0, c1, clamp(glintBand * 0.65, 0.0, 1.0)), solidRgb, clamp(solidCover / max(cover, 1e-4), 0.0, 1.0));
  return vec4(outRgb, cover);
}`,
});
