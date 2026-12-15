// Shapes for wind.propeller-wash-grass-bend: a two-blade aircraft propeller blurring into a pale translucent
// cruising disc with sliding edge sunlight, plus its central hub and root collars. Every animated term reads
// U (0..1) with integer revolutions so sustained loops join with no seam.
import { defineShape } from '../core/define.ts';

const WASH_HELPERS = `
vec4 overWash(vec4 top, vec4 under) {
  float a = top.a + under.a * (1.0 - top.a);
  vec3 c = (top.rgb * top.a + under.rgb * under.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(c, a);
}
`;

export const propBlurDisc = defineShape({
  name: 'wind-propeller-wash-grass-bend-prop-blur-disc',
  about:
    'Two propeller blades blurred into a pale translucent cruising disc with an outer tip-stripe track and sliding edge sunlight: c0 disc wash, c1 edge sunlight, c2 safety tip track.',
  params: {
    spins: 2,
    blur: 1,
    opacity: 1,
    glint: 1,
    solid: 0,
    phase: 0,
    rim: 1,
  },
  thin: 'rim',
  glsl: `${WASH_HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float rimScale = clamp(p_rim, 0.0, 1.0);
  float edgeGuard = 1.0 - smoothstep(0.86, 0.98, length(uv));

  float R = 0.80;
  float r = length(uv);
  float dDisc = r - R;
  float inside = fill(dDisc) * edgeGuard;

  // Seamless integer turns per period so sustained looping never jumps.
  float spins = max(1.0, floor(p_spins + 0.5));
  float rotAng = U * TURN * spins + p_phase * TURN;
  float ang = atan(uv.y, uv.x);

  // Two opposing blurred blade wedges (2-fold symmetry: fold angle modulo PI).
  float rel = mod(ang - rotAng + 3.14159265, 3.14159265) - 1.5707963;
  float blurK = clamp(p_blur, 0.3, 1.8);
  // Wide blur merges the two blades into a full continuous disc; narrow blur keeps distinct swept wedges.
  float wedgeHalf = mix(0.22, 1.52, clamp((blurK - 0.3) / 1.4, 0.0, 1.0));
  float bladeSoft = 1.0 - smoothstep(wedgeHalf * 0.45, wedgeHalf + 0.25, abs(rel));
  float bladeFlat = step(abs(rel), wedgeHalf * 0.72);
  float hubHole = smoothstep(0.16, 0.24, r);

  // Concentric painted safety-tip stripe ring near the outer blade tips (r ~ 0.68..0.76).
  float tipW = max(0.058 * rimScale, mix(1e-4, 0.95 * px, S));
  float tipOn = step(mix(0.002, max(0.018, 0.85 * px), S), 0.058 * rimScale);
  float dTip = abs(r - (R - 0.075)) - tipW * 0.5;
  float tipCov = max(fill(dTip), (1.0 - S) * EDGE * 0.55 * halo(max(dTip, 0.0), tipW * 1.8)) * tipOn * edgeGuard;

  // Crisp outer air-rim edge where sunlight slides across with each pass.
  float rimW = max(0.036 * rimScale, mix(1e-4, 0.95 * px, S));
  float dRim = abs(r - R) - rimW * 0.5;
  float sunAng = U * TURN * spins * 1.0 + p_phase * TURN + 0.6;
  float sunArc = pow(max(0.0, cos(ang - sunAng)), 4.5);
  float sunOpp = pow(max(0.0, cos(ang - sunAng - 3.14159265)), 7.0) * 0.55;
  float sunSlide = clamp((sunArc + sunOpp) * clamp(p_glint, 0.3, 1.9), 0.0, 1.2);
  float rimCov = max(fill(dRim), (1.0 - S) * EDGE * 0.72 * halo(max(dRim, 0.0), rimW * 2.4 + 0.02)) * tipOn * edgeGuard;

  // Radial speed-streak modulation inside the disc.
  float streaks = 0.5 + 0.5 * sin(r * 38.0 - U * TURN * spins);
  float opK = clamp(p_opacity, 0.35, 1.65);

  // Soft themes: pale translucent disc with radial motion sheen and sweeping blade shadows.
  float discSoftA = inside * hubHole * clamp((0.18 + 0.34 * bladeSoft + 0.08 * streaks) * opK, 0.0, 0.85) * rimScale;
  // Flat themes: opaque swept comic speed-arcs (zero translucent grey ghost or pixel checkerboard!).
  float arcBand = step(0.32, r) * step(r, R - 0.13) * bladeFlat * step(0.28, rimScale);
  float arcStripe = step(0.32, fract(r * 5.2 + 0.15));
  float discFlatA = inside * arcBand * mix(arcStripe, 1.0, smoothstep(0.95, 1.5, opK));

  vec3 discRgb = mix(c0, c1, clamp(bladeSoft * 0.32 + sunSlide * 0.42, 0.0, 0.85));
  vec4 col = vec4(discRgb, clamp(mix(discSoftA, discFlatA, S), 0.0, 1.0));

  // Painted tip-stripe track in c2 (accent), modulating subtly with the blade pass.
  float tipA = tipCov * mix(clamp((0.36 + 0.44 * bladeSoft) * opK, 0.25, 0.92), 1.0, S);
  col = overWash(vec4(mix(c2, c1, sunSlide * 0.35), clamp(tipA, 0.0, 1.0)), col);

  // Gleaming sliding sunlight edge along the outer propeller rim in c1 (core) + c0 (primary).
  float rimA = rimCov * mix(clamp(0.28 + 0.68 * sunSlide, 0.0, 1.0), step(0.25, sunSlide + 0.35), S);
  vec3 rimRgb = mix(c0, c1, clamp(0.4 + 0.6 * sunSlide, 0.0, 1.0));
  col = overWash(vec4(rimRgb, clamp(rimA, 0.0, 1.0)), col);

  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});

export const propHub = defineShape({
  name: 'prop-hub',
  about:
    'A central aircraft propeller spinner hub with opposing blade-root collars: c0 metallic hub body, c1 dawn specular dome, c2 root collar trim.',
  params: {
    spins: 2,
    solid: 0,
    phase: 0,
  },
  thin: '',
  glsl: `${WASH_HELPERS}
vec4 shape(vec2 uv) {
  const float TURN = 6.2831853;
  float S = clamp(p_solid, 0.0, 1.0);
  float edgeGuard = 1.0 - smoothstep(0.88, 0.99, length(uv));

  float spins = max(1.0, floor(p_spins + 0.5));
  float rotAng = U * TURN * spins + p_phase * TURN;
  vec2 rp = rot2(-rotAng) * uv;

  // Twin opposing blade-root sockets emerging left and right from the spinner hub.
  vec2 rootQ = abs(rp) - vec2(0.76, 0.16);
  float dRoots = length(max(rootQ, 0.0)) + min(max(rootQ.x, rootQ.y), 0.0) - 0.04;
  float rootsA = fill(dRoots) * edgeGuard;

  // Central machined spinner cone dome.
  float R = 0.58;
  float r = length(uv);
  float dHub = r - R;
  float hubA = max(fill(dHub), (1.0 - S) * EDGE * 0.35 * halo(max(dHub, 0.0), 0.10)) * edgeGuard;

  // Subtle curved dome shading + concentric flange ring.
  vec2 s = uv / R;
  float z = sqrt(max(0.0, 1.0 - min(dot(s, s), 1.0)));
  float spec = smoothstep(0.32, 0.92, dot(normalize(vec3(s, z + 0.35)), normalize(vec3(-0.4, 0.56, 0.72))));
  float flange = abs(r - R * 0.74) - 0.04;
  float flangeA = fill(flange) * fill(dHub);

  // Blade roots in c0 (secondary) with c2 (accent) root collar bands.
  float collar = step(0.46, abs(rp.x)) * step(abs(rp.x), 0.68);
  vec3 rootCol = mix(c0, c2, collar * 0.75);
  vec4 col = vec4(inked(rootCol, dRoots), clamp(rootsA * mix(0.95, 1.0, S), 0.0, 1.0));

  // Hub dome in c0 (secondary) with c1 (core) dawn glint and c2 (accent) flange ring.
  vec3 hubCol = mix(c0, c2, flangeA * 0.45);
  hubCol = mix(hubCol, c1, spec * 0.65);
  col = overWash(vec4(inked(hubCol, dHub), clamp(hubA * mix(0.96, 1.0, S), 0.0, 1.0)), col);
  return vec4(col.rgb, clamp(col.a, 0.0, 1.0));
}`,
});
