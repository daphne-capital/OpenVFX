// Shapes for impact.takedown-dust-cloud: a padded tatami mat dip & traveling rebound wave, and a scalloped chalk dust crown.
import { defineShape } from '../core/define.ts';

/**
 * A padded grappling mat flexing under a takedown: a sunken central dip with a lifted rebound lip and a soft
 * circular foam wave (plus subtle trailing rebound ripple) traveling outward and dying out before the corners.
 * c0 is the main wave swell (primary), c1 the sunken dip & trailing trough (secondary), c2 the lifted crest (core).
 */
export const tatamiMatWave = defineShape({
  name: 'tatami-mat-wave',
  about: 'A padded mat depression with rebound lip and traveling circular foam wave with woven mat grain.',
  thin: 'strength',
  params: {
    dip: 0.9,
    dipR: 0.3,
    waveR: 0.48,
    waveW: 0.16,
    strength: 1.0,
    weave: 7.0,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float str = clamp(p_strength, 0.0, 1.0);
  // Clean flat-theme cutoff well above hairline thickness so toon/pixel never break into dotted outlines.
  float minThick = mix(max(1.55 * px, 0.016), 0.65 * px, step(0.2, EDGE));
  float halfW = p_waveW * 0.5 * (0.22 + 0.78 * str);
  float waveAlive = step(minThick, halfW) * step(0.03, str);

  // Primary soft rise traveling outward from the dip.
  float dWave = abs(r - p_waveR) - halfW;
  float waveCov = fillw(dWave, max(halfW * 1.9, 0.075)) * waveAlive;

  // Subtle trailing rebound ripple just behind the main swell.
  float r2 = max(0.06, p_waveR - halfW * 2.45);
  float w2 = halfW * 0.52;
  float trailAlive = step(minThick, w2) * step(0.28, p_waveR) * waveAlive;
  float dTrail = abs(r - r2) - w2;
  float trailCov = fillw(dTrail, max(w2 * 2.0, 0.06)) * trailAlive * (0.55 + 0.45 * step(0.2, EDGE));

  // Central round foam dip with a sunken bowl and raised rebound rim.
  float dipRad = max(0.03, p_dipR * (0.4 + 0.6 * clamp(p_dip, 0.0, 1.5)));
  float dDip = r - dipRad;
  float dipAlive = step(0.08, p_dip) * step(minThick, dipRad * 0.4) * step(0.03, str);
  float dipCov = fillw(dDip, max(dipRad * 0.85, 0.08)) * dipAlive;

  // Strictly die out before reaching the quad corners (never clip).
  float borderSafe = 1.0 - smoothstep(0.8, 0.96, r);
  float solidCov = max(max(waveCov, trailCov), dipCov * 0.95) * borderSafe;

  // Soft-theme cushioned light over the traveling foam swell.
  float bloom = EDGE * 0.48 * halo(max(dWave, 0.0), halfW * 2.2 + 0.05) * str * borderSafe * waveAlive;
  float cover = max(solidCov, bloom);

  // Subtle woven tatami seam lines visible where the mat flexes.
  float seamFreq = clamp(p_weave, 3.0, 12.0);
  float weavePat = 0.5 + 0.5 * sin(uv.x * seamFreq * 6.2831853);
  float crossPat = 0.5 + 0.5 * cos(uv.y * seamFreq * 3.1415926);
  float matGrain = 0.16 * smoothstep(0.62, 0.95, weavePat) + 0.1 * smoothstep(0.68, 0.95, crossPat);

  // Shade the traveling wave from trailing trough (c1) through foam body (c0) to lifted crest (c2).
  float crest = 1.0 - clamp(abs(r - p_waveR) / max(halfW, 1e-4), 0.0, 1.0);
  float leadEdge = smoothstep(-halfW, halfW, r - p_waveR);
  vec3 waveCol = mix(c1, c0, 0.22 + 0.78 * leadEdge);
  waveCol = mix(waveCol, c2, (0.32 + 0.3 * EDGE) * crest * crest + matGrain * 0.3);

  // Trailing ripple carries strong secondary tone for clear two-tone rebound depth.
  vec3 trailCol = mix(c1, c0, 0.28 + matGrain * 0.3);

  // Central dip: deep sunken secondary bowl surrounded by a bright lifted rebound lip.
  float dipNorm = clamp(r / max(dipRad, 1e-4), 0.0, 1.0);
  float lip = smoothstep(0.65, 0.98, dipNorm);
  vec3 dipCol = mix(c1, c0, lip * 0.72 + matGrain * 0.25);
  dipCol = mix(dipCol, c2, lip * lip * (0.35 + 0.35 * EDGE));

  float inkWave = dWave * max(1.0, 0.13 / max(halfW, 1e-4));
  float inkTrail = dTrail * max(1.0, 0.15 / max(w2, 1e-4));
  float inkDip = dDip * max(1.0, 0.11 / max(dipRad, 1e-4));

  vec3 cWave = inked(waveCol, inkWave);
  vec3 cTrail = inked(trailCol, inkTrail);
  vec3 cDip = inked(dipCol, inkDip);

  // Pick nearest active feature cleanly.
  vec3 solidRgb = cWave;
  float bestD = waveAlive > 0.5 ? dWave : 10.0;
  if (trailAlive > 0.5 && dTrail < bestD) {
    solidRgb = mix(solidRgb, cTrail, smoothstep(-0.015, 0.015, bestD - dTrail));
    bestD = min(bestD, dTrail);
  }
  if (dipAlive > 0.5 && dDip < bestD) {
    solidRgb = mix(solidRgb, cDip, smoothstep(-0.015, 0.015, bestD - dDip));
  }

  vec3 bloomCol = mix(c1, c0, 0.55);
  vec3 finalRgb = mix(bloomCol, solidRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});

/**
 * A stylized cartoon billow ring of chalk dust rolling outward from a takedown crater.
 * Plump scalloped cloud puffs along the ring create a grounded rolling dust torus without looking like a thin wire.
 * c0 is the main cloud body (primary), c1 the inner rolled shadow scallops (accent), c2 the lit upper puff crest (core).
 */
export const dustBillowRing = defineShape({
  name: 'dust-billow-ring',
  about: 'A plump scalloped cartoon ring of billowing chalk dust puffs rolling outward from a takedown.',
  thin: 'puff',
  params: {
    radius: 0.48,
    puff: 0.24,
    lobes: 9,
    spin: 0,
    seed: 0.25,
  },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float nLobes = clamp(floor(p_lobes + 0.5), 5.0, 12.0);
  float halfPuff = max(0.0, p_puff * 0.5);
  float minThick = mix(max(1.5 * px, 0.018), 0.7 * px, step(0.2, EDGE));
  float visible = step(minThick, halfPuff);

  // Overlapping plump cloud scallops around the perimeter.
  float a1 = ang * nLobes + p_spin + p_seed * 6.2831853;
  float a2 = ang * (nLobes - 2.0) - p_spin * 0.6 + p_seed * 11.3;
  float scallop = abs(sin(a1 * 0.5)) * 0.68 + (0.5 + 0.5 * cos(a2)) * 0.32;

  float ringR = p_radius + (scallop - 0.45) * halfPuff * 0.95;
  float localW = halfPuff * (0.72 + 0.58 * scallop);
  float dCloud = abs(r - ringR) - localW;

  float borderSafe = 1.0 - smoothstep(0.82, 0.97, r);
  float solidCov = fillw(dCloud, max(localW * 1.7, 0.08)) * visible * borderSafe;
  float bloom = EDGE * 0.52 * halo(max(dCloud, 0.0), localW * 2.0 + 0.055) * borderSafe * visible;
  float cover = max(solidCov, bloom);

  // Upper/outer puffs catch bright core light, mid billow is primary, inner curled pockets take accent.
  float radial = clamp((r - (ringR - localW)) / max(localW * 2.0, 1e-4), 0.0, 1.0);
  float topLit = clamp(0.5 + 0.5 * (uv.y / max(r, 0.05)), 0.0, 1.0);
  vec3 cloudCol = mix(c1, c0, smoothstep(0.12, 0.62, radial));
  cloudCol = mix(cloudCol, c2, smoothstep(0.45, 0.98, radial) * (0.4 + 0.4 * topLit) * (0.55 + 0.45 * scallop));

  float inkD = dCloud * max(1.0, 0.12 / max(localW, 1e-4));
  vec3 solidRgb = inked(cloudCol, inkD);
  vec3 bloomCol = mix(c1, c0, 0.55);
  vec3 finalRgb = mix(bloomCol, solidRgb, clamp(solidCov / max(cover, 1e-4), 0.0, 1.0));
  return vec4(finalRgb, cover);
}`,
});
