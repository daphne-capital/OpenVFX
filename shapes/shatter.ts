// A faceted crystal body silhouette with racing jagged crack lines that split the body into shrinking facets.
import { defineShape } from '../core/define.ts';

export const shatterBody = defineShape({
  name: 'shatter-body',
  about:
    'An upright faceted crystal creature silhouette (c0 main body, c1 blazing cracks and rim highlight, c2 deeper ' +
    'facets). Animate crack 0..1 to race jagged fracture lines across the body, then split 0..1 to fracture and ' +
    'shrink the facets away cleanly.',
  params: {
    /** How far cracks have raced from the fracture centre across the body, 0..1. */
    crack: 0,
    /** Half-width of the bright crack lines in uv units. */
    crackWidth: 0.028,
    /** How far the facets have pulled apart and shrunk away after cracking, 0..1. */
    split: 0,
    /** Bright internal flash as the body reaches breaking point, 0..1. */
    flare: 0,
    /** Thickness of the crisp crystalline body rim, in uv units. */
    rim: 0.036,
    /** 1 for flat/stepped themes with no translucent paint; 0 for soft translucent crystal. */
    solid: 0,
  },
  glsl: `
float shatterSilhouette(vec2 p) {
  vec2 q = vec2(abs(p.x), p.y);
  // Faceted upright creature silhouette: pointed crown, broad shoulders, tapered lower body, grounded base.
  float d1 = dot(q - vec2(0.0, 0.78), vec2(0.6585, 0.7526));
  float d2 = dot(q - vec2(0.48, 0.36), vec2(0.9955, 0.0948));
  float d3 = dot(q - vec2(0.52, -0.06), vec2(0.9685, -0.2490));
  float d4 = -q.y - 0.76;
  return max(max(d1, d2), max(d3, d4));
}

vec4 shatterOver(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}

vec4 shape(vec2 uv) {
  float S = clamp(p_solid, 0.0, 1.0);
  float sSeed = fract(PLAY * 17.31 + SEED * 5.13);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));

  // Slight smooth noise warp for organic angular crystal cracks.
  vec2 nOff = vec2(sSeed * 11.7, fract(sSeed * 7.3) * 13.1);
  vec2 jw = vec2(vnoise(uv * 5.5 + nOff), vnoise(uv * 5.5 + nOff + 4.3)) - 0.5;
  vec2 p = uv + jw * 0.055;

  float dBody = shatterSilhouette(uv);
  if (p_split >= 0.999) return vec4(0.0);

  // Eight seeded Voronoi crystal facets spanning the body silhouette (fixed 8-step loop).
  vec2 v1 = vec2(10.0), v2 = vec2(10.0);
  float d1 = 1e4, d2 = 1e4;
  float id1 = 0.0;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float rx = hash21(vec2(fi * 1.73 + 0.4, sSeed * 9.1));
    float ry = hash21(vec2(fi * 2.41 + 3.1, sSeed * 9.1));
    vec2 base;
    if (i == 0) base = vec2(0.0, 0.52);
    else if (i == 1) base = vec2(-0.30, 0.24);
    else if (i == 2) base = vec2(0.30, 0.22);
    else if (i == 3) base = vec2(0.0, 0.02);
    else if (i == 4) base = vec2(-0.32, -0.22);
    else if (i == 5) base = vec2(0.32, -0.24);
    else if (i == 6) base = vec2(-0.14, -0.56);
    else base = vec2(0.16, -0.58);
    vec2 site = base + (vec2(rx, ry) - 0.5) * 0.16;
    vec2 diff = site - p;
    float dd = dot(diff, diff);
    if (dd < d1) {
      d2 = d1; v2 = v1;
      d1 = dd; v1 = diff; id1 = fi;
    } else if (dd < d2) {
      d2 = dd; v2 = diff;
    }
  }
  vec2 dv = v2 - v1;
  float edgeD = dot(0.5 * (v1 + v2), dv / max(length(dv), 1e-4));

  // As split rises 0..1, facets shrink inward from both the cracks and the body rim until completely gone.
  float gap = p_split * 0.62;
  float dPiece = max(dBody + p_split * 0.56, gap - edgeD);
  float pieceFill = fillw(dPiece, 0.65);

  // Faceted crystalline body colour: deeper c2 facets, brighter c0 planes, upper-left specular bevel.
  float facetTone = hash21(vec2(id1 * 3.19 + 0.7, sSeed * 7.7));
  float bevel = clamp(dot(uv, vec2(-0.55, 0.75)) * 0.55 + 0.45, 0.0, 1.0);
  vec3 bodyCol = mix(c2, c0, clamp(0.25 + 0.55 * facetTone + 0.25 * bevel, 0.0, 1.0));
  bodyCol = mix(bodyCol, c1, clamp(0.18 * bevel + 0.65 * p_flare, 0.0, 1.0));
  // Soft themes: translucent crystal body (brighter near rim); flat themes: crisp opaque crystal facets.
  float rimFactor = smoothstep(-0.38, 0.0, dBody);
  float bodyA = pieceFill * mix(0.38 + 0.36 * rimFactor + 0.22 * p_flare, 1.0, S);
  vec4 col = vec4(inked(bodyCol, dPiece), bodyA);

  // Crisp outer body outline rim so the silhouette reads immediately on dark and light backgrounds.
  float rimW = p_rim * (1.0 - p_split);
  float rimOn = step(mix(1e-4, 0.65 * px, S), rimW) * (1.0 - step(0.85, p_split));
  float dRim = abs(dBody + rimW) - rimW;
  float rimCov = max(fillw(dRim, 0.5), (1.0 - S) * EDGE * 0.75 * halo(max(dRim, 0.0), 0.12)) * rimOn;
  vec3 rimCol = mix(c0, c1, clamp(0.5 + 0.5 * p_flare, 0.0, 1.0));
  col = shatterOver(vec4(rimCol, clamp(rimCov * mix(0.95, 1.0, S), 0.0, 1.0)), col);

  // Racing bright crack lines expanding from an off-centre fracture point across the body area.
  vec2 epi = vec2((hash21(vec2(1.1, sSeed * 5.3)) - 0.5) * 0.18, 0.06 + (hash21(vec2(2.7, sSeed * 5.3)) - 0.5) * 0.16);
  float distE = length(uv - epi);
  float front = (0.18 + 1.18 * p_crack);
  float reached = smoothstep(front + 0.02, front - 0.16, distE) * step(0.005, p_crack);
  float insideBody = 1.0 - smoothstep(-0.01, 0.02, dBody);
  float cw = max(p_crackWidth * (0.55 + 0.75 * reached) * (1.0 + 0.55 * p_flare), 0.75 * PIXEL);
  float crackLine = stroke(edgeD, cw);
  float crackGlow = (1.0 - S) * EDGE * 0.8 * halo(max(edgeD - cw * 0.5, 0.0), cw * 2.8);
  float crackCov = max(crackLine, crackGlow) * reached * insideBody * (1.0 - p_split);

  // Central impact fracture node where cracks originate.
  float epiR = (0.055 + 0.065 * p_flare) * min(1.0, p_crack * 3.0) * (1.0 - p_split);
  float epiCov = max(fillw(distE - epiR, 0.3), (1.0 - S) * EDGE * 0.7 * halo(max(distE - epiR, 0.0), 0.12)) * step(0.01, p_crack);

  float brightCrack = clamp(max(crackCov, epiCov), 0.0, 1.0);
  vec3 crackCol = mix(c0, c1, clamp(0.65 + 0.35 * max(crackLine, p_flare), 0.0, 1.0));
  col = shatterOver(vec4(crackCol, brightCrack), col);

  return col;
}`,
});
