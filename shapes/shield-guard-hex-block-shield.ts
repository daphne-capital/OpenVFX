// Custom WGSL-portable fragment shapes for shield.guard-hex-block-shield:
// the flat hexagonal honeycomb guard lattice snapping open on impact, the crossed-forearm X-brace warm rim,
// and the sharp six-pointed parry contact flare.
import { defineShape } from '../core/define.ts';

/**
 * A flat hexagonal honeycomb guard lattice that fans outward from the contact point, flashes across its true
 * interlocking hex cells, and drops cleanly back inward onto the crossed forearms.
 * c0 is the main hexagonal lattice seams, c1 the expanding impact wave & outer rim, c2 the hot contact centre.
 */
export const hexGuardLattice = defineShape({
  name: 'hex-guard-lattice',
  about: 'A flat hexagonal honeycomb barrier with an expanding shockwave rim that snaps open and retracts.',
  params: {
    fan: 1,
    cells: 3.6,
    width: 0.055,
    wave: 0.5,
    glow: 0.72,
  },
  glsl: `float hexPoly(vec2 p, float r) {
  vec2 q = abs(p);
  return max(q.x * 0.5 + q.y * 0.8660254, q.x) - r;
}

// Exact analytical distance to the nearest edge of a regular honeycomb hex grid (aligned with basis (1, sqrt(3))).
float hexGridEdge(vec2 p) {
  vec2 s = vec2(1.0, 1.7320508);
  vec2 h = s * 0.5;
  vec2 a = mod(p, s) - h;
  vec2 b = mod(p - h, s) - h;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  vec2 aq = abs(gv);
  float edgeDist = 0.5 - max(aq.x * 0.5 + aq.y * 0.8660254, aq.x);
  return max(edgeDist, 0.0);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_fan, 0.0);
  float halfW = max(p_width, 0.0) * 0.5;
  float live = step(0.004, halfW) * step(0.06, sc);

  // Outer hexagonal buckler silhouette (max radius 0.72 so halos never touch the quad border).
  float outerR = 0.72 * sc;
  float dOuter = hexPoly(uv, outerR);
  float inside = 1.0 - smoothstep(-0.015, 0.015, dOuter);

  // Crisp outer hexagonal guard rim.
  float rimW = max(halfW * 1.45, 0.68 * px);
  float dRim = abs(dOuter) - rimW;

  // True interlocking honeycomb lattice lines scaled by p_cells.
  float cellScale = max(p_cells, 1.8);
  float edgeD = hexGridEdge(uv * cellScale / max(sc, 0.25)) * (sc / cellScale);
  float lineW = max(halfW * 0.75, 0.55 * px);
  float dGrid = edgeD - lineW;

  // Expanding impact shockwave ring racing across the hex cells from centre outward.
  float r = length(uv);
  float waveR = outerR * clamp(p_wave, 0.0, 1.15);
  float waveBand = exp(-pow((r - waveR) / max(0.15 * sc, 0.04), 2.0));

  float d = min(dRim, max(dGrid, dOuter));
  float rimFill = fillw(dRim, max(rimW * 2.2, 0.035)) * live;
  float gridFill = fillw(dGrid, max(lineW * 2.2, 0.03)) * inside * live;

  // Soft themes get subtle translucent energy fill inside cells lit by the shockwave; flat themes keep crisp solid lines.
  float softTheme = smoothstep(0.15, 0.35, EDGE);
  float cellFill = softTheme * inside * (0.14 + 0.30 * waveBand) * live;
  float haloA = EDGE * 0.40 * p_glow * halo(max(d, 0.0), rimW * 2.0 + 0.024) * live;

  float lineA = max(rimFill, gridFill);
  float alpha = max(max(lineA, cellFill), haloA);

  float hotCenter = exp(-pow(r / max(0.24 * sc, 0.05), 2.0)) * (1.0 - smoothstep(0.3, 0.9, p_wave));
  vec3 col = mix(c0, c1, clamp(waveBand * 0.85 + rimFill * 0.40, 0.0, 1.0));
  col = mix(col, c2, clamp(hotCenter * 0.9 + rimFill * waveBand * 0.55, 0.0, 1.0));

  float inkD = d * max(1.0, 0.13 / max(rimW, 1e-3));
  vec3 outCol = mix(col, inked(col, inkD), 0.72 * (1.0 - softTheme));
  return vec4(outCol, alpha);
}`,
});

/**
 * Two crossed forearm guard bars forming a martial-arts X-brace that flashes at the crossing point
 * and holds a warm lingering skin-hugging rim after the hex lattice drops away.
 * c0 is the braced forearm inner body, c1 the warm lingering rim sheen, c2 the hot contact crosspoint.
 */
export const crossedGuardBrace = defineShape({
  name: 'crossed-guard-brace',
  about: 'Two crossed forearm guard bars holding a warm lingering contact rim after a block.',
  params: {
    angle: 0.62,
    width: 0.13,
    reach: 0.72,
    hot: 1,
    glow: 0.62,
  },
  glsl: `float segDistG(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float halfW = max(p_width, 0.0) * 0.5;
  float live = step(0.005, halfW);
  float drawW = max(halfW, 0.65 * px);

  float ang = clamp(p_angle, 0.25, 1.15);
  float len = clamp(p_reach, 0.25, 0.74);
  vec2 dir1 = vec2(sin(ang), cos(ang));
  vec2 dir2 = vec2(-sin(ang), cos(ang));

  // Taper each forearm guard smoothly toward wrist and elbow ends.
  float t1 = abs(dot(uv, dir1)) / max(len, 1e-3);
  float t2 = abs(dot(uv, dir2)) / max(len, 1e-3);
  float w1 = drawW * (1.0 - 0.34 * clamp(t1, 0.0, 1.0));
  float w2 = drawW * (1.0 - 0.34 * clamp(t2, 0.0, 1.0));

  float d1 = segDistG(uv, -dir1 * len, dir1 * len) - w1;
  float d2 = segDistG(uv, -dir2 * len, dir2 * len) - w2;
  float d = min(d1, d2);

  // Bold secondary inner guard core with a crisp warm accent rim along the outer skin edge of both forearms.
  float rimLine = smoothstep(-drawW * 0.48, -drawW * 0.06, d);
  float crossHit = exp(-pow(length(uv) / 0.24, 2.0)) * clamp(p_hot, 0.0, 1.2);

  vec3 col = mix(c0, c1, clamp(rimLine * 0.85, 0.0, 1.0));
  col = mix(col, c2, clamp(crossHit * 0.90 + rimLine * p_hot * 0.35, 0.0, 1.0));

  float inkD = d * max(1.0, 0.12 / max(drawW, 1e-3));
  float bodyA = fillw(d, max(drawW * 2.0, 0.035)) * live;
  float haloA = EDGE * 0.40 * p_glow * halo(max(d, 0.0), drawW * 2.0 + 0.025) * live;
  float alpha = max(bodyA, haloA);
  return vec4(inked(col, inkD), alpha);
}`,
});

/**
 * A crisp six-pointed hexagonal contact flare snapping at the exact moment the strike hits the guard.
 * c0 is the flare rays, c1 the inner hex shock diamond, c2 the white-hot contact core.
 */
export const blockContactStar = defineShape({
  name: 'block-contact-star',
  about: 'A crisp six-pointed impact star flashing at the moment a strike meets a hex guard.',
  params: {
    open: 1,
    sharp: 2.2,
    glow: 0.85,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float sc = max(p_open, 0.0);
  float live = step(max(0.75 * px, 0.05), sc);

  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  // Six crisp hexagonal impact rays aligned with the hex lattice vertices.
  float spoke = abs(cos(ang * 3.0));
  float rayLen = mix(0.20, 0.72, pow(spoke, max(p_sharp, 1.2))) * sc;
  float d = r - rayLen;

  float coreGlow = 1.0 - smoothstep(0.0, 0.24 * sc + 0.02, r);
  float midRing = smoothstep(0.12 * sc, 0.45 * sc, r);

  vec3 col = mix(c1, c0, clamp(midRing, 0.0, 1.0));
  col = mix(col, c2, clamp(coreGlow * 0.92, 0.0, 1.0));

  float inkD = d * max(1.0, 0.12 / max(0.18 * sc, 1e-3));
  float bodyA = fillw(d, max(0.22 * sc, 0.04)) * live;
  float haloA = EDGE * 0.48 * p_glow * halo(max(d, 0.0), 0.14 * sc + 0.02) * live;
  float alpha = max(bodyA, haloA);
  return vec4(inked(col, inkD), alpha);
}`,
});
