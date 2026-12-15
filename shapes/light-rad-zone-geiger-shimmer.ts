// Rad-zone warning placard and triangular Geiger pulse wave shapes.
import { defineShape } from '../core/define.ts';

const TRI_SDF_GLSL = `
// Exact SDF of an upright rounded equilateral triangle, shifted so the visual box stays centred inside [-1, 1].
float radEquiTri(vec2 p, float r) {
  float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) {
    p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  }
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
`;

/**
 * A hanging rounded-triangle radiation warning placard with a 3-blade trefoil emblem and pulsing radioactive rim.
 * c0 paints the warning plate, c1 the trefoil symbol and outer frame, and c2 the pulsing Geiger shimmer rim.
 */
export const radPlacard = defineShape({
  name: 'rad-placard',
  about: 'A rounded equilateral warning placard with a centred trefoil emblem and a pulsing radioactive rim shimmer.',
  params: {
    /** Half-base scale of the triangle inside the quad (keep <= 0.62 so sway + glow never clip). */
    scale: 0.58,
    /** Corner rounding radius in uv units. */
    round: 0.065,
    /** Width multiplier for the glowing rim around the trefoil and inner bezel (0.45..2). */
    edge: 1,
    /** Pulse intensity driving the Geiger rim shimmer and soft outer halo (0.25..2). */
    glow: 1,
    /** Integer pulses per layer period (read from U so the loop is seamless). */
    pulses: 2,
    /** 0 in normal mode, 1 in reduced-motion mode (steady gentle breath, no fast ripple). */
    calm: 0,
  },
  thin: '',
  glsl: `${TRI_SDF_GLSL}
vec4 shape(vec2 uv) {
  float r = p_scale;
  vec2 q = uv + vec2(0.0, 0.22 * r);
  float dTri = radEquiTri(q, r) - p_round;

  // Centred 3-blade radiation trefoil emblem inside the triangle's inscribed circle.
  float rq = length(q);
  float ang = atan(q.y, q.x) - 0.5235988;
  float sector = 2.0943951;
  float aFold = mod(ang + sector * 0.5, sector) - sector * 0.5;
  float sNorm = r / 0.58;
  float dDot = rq - 0.072 * sNorm;
  float rIn = 0.112 * sNorm;
  float rOut = 0.315 * sNorm;
  float dBlade = max(max(rq - rOut, rIn - rq), rq * sin(abs(aFold) - 0.49));
  float dTrefoil = min(dDot, dBlade);

  // Seamless periodic Geiger pulse + subtle traveling shimmer wave along the placard edges.
  float pulses = max(1.0, floor(p_pulses + 0.5));
  float phase = U * 6.2831853 * pulses;
  float breath = 0.55 + 0.45 * sin(phase - 1.5707963);
  float tickRip = 0.5 + 0.5 * sin(phase * 2.0 + atan(q.y, q.x) * 3.0);
  float shimmer = mix(0.65 + 0.35 * breath + 0.22 * tickRip, 0.75 + 0.25 * sin(U * 6.2831853), clamp(p_calm, 0.0, 1.0));
  float gStr = clamp(p_glow * 0.55, 0.18, 1.25);

  // Weathered industrial plate grain in local triangle coordinates (sways with the placard).
  float grain = fbm(q * 5.2 + vec2(2.4, 1.3));
  vec3 plateCol = c0 * (0.88 + 0.22 * grain);

  // Bold outer warning border frame (c1) + crisp trefoil emblem (c1) over the warning plate (c0).
  float borderW = max(PIXEL * 1.9, 0.088 * clamp(0.75 + 0.25 * p_edge, 0.7, 1.35));
  float inBorder = smoothstep(-borderW - 0.015, -borderW + 0.01, dTri);
  float inSymbol = fillw(dTrefoil, 0.2);
  float darkMask = max(inBorder, inSymbol);
  vec3 baseCol = mix(plateCol, c1, darkMask);

  // Pulsing radioactive shimmer rim hugging the OUTSIDE of the trefoil symbol and the placard rim,
  // so the c1 trefoil blades and border stay crisp and readable even in chunky pixel art.
  float rimW = max(PIXEL * 0.9, 0.022 * clamp(p_edge, 0.45, 2.0));
  float trefoilRim = max(stroke(dTrefoil - rimW * 0.55, rimW * 0.65), EDGE * 0.72 * halo(max(dTrefoil, 0.0), rimW * 2.1));
  // Keep trefoil rim outside the solid symbol interior so c1 blades stay rich.
  trefoilRim *= (1.0 - smoothstep(-0.02, 0.005, -dTrefoil));
  float outerRim = max(stroke(dTri + rimW * 0.35, rimW * 0.6), EDGE * 0.72 * halo(max(dTri, 0.0), 0.12 * gStr));
  float rimAmt = clamp(max(trefoilRim, outerRim * 0.9) * (0.5 + 0.5 * shimmer) * clamp(0.65 + 0.45 * p_glow, 0.4, 1.35), 0.0, 1.0);

  vec3 col = mix(baseCol, c2, rimAmt);

  // Soft outer Geiger glow halo on soft themes only, tapered cleanly before quad edge.
  float body = fill(dTri);
  float outerHalo = EDGE * 0.52 * gStr * shimmer * halo(max(dTri, 0.0), 0.18 + 0.07 * p_edge) * (1.0 - smoothstep(0.84, 0.99, length(uv)));
  float cover = max(body, outerHalo);
  vec3 finalRgb = mix(c2, inked(col, dTri), clamp(body / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * An expanding rounded-triangle Geiger pulse wave radiating from the swaying placard.
 * Solidly thins away on flat themes (no grey ghosts or pixel checkerboards).
 */
export const radRimWave = defineShape({
  name: 'rad-rim-wave',
  about: 'A rounded triangular Geiger shimmer ring expanding outward from a warning placard; thins cleanly to zero.',
  params: {
    /** Half-base scale of the expanding triangle (0.3..0.82). */
    scale: 0.65,
    /** Corner rounding radius in uv units. */
    round: 0.08,
    /** Band thickness in uv units; fades to 0 on flat themes. */
    width: 0.06,
    /** Outer soft bloom strength on glowing themes. */
    bloom: 1,
  },
  glsl: `${TRI_SDF_GLSL}
vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 q = uv + vec2(0.0, 0.22 * p_scale);
  float dLine = radEquiTri(q, p_scale) - p_round;
  float halfW = p_width * 0.5;
  float d = abs(dLine) - halfW;
  float solidCov = stroke(dLine, max(halfW, 1.05 * PIXEL)) * step(0.95 * px, halfW);
  float softCov = max(fill(d), EDGE * 0.65 * p_bloom * halo(max(d, 0.0), p_width * 2.0 + 0.04) * (1.0 - smoothstep(0.85, 0.99, length(uv))));
  float a = mix(solidCov, softCov, smoothstep(0.08, 0.28, EDGE));
  float coreMix = 1.0 - clamp(abs(dLine) / max(halfW, 1e-4), 0.0, 1.0);
  float inkD = d * max(1.0, 0.12 / max(halfW, 1e-4));
  vec3 rgb = mix(c0, c1, coreMix * 0.65);
  return vec4(inked(rgb, inkD), a);
}`,
});
