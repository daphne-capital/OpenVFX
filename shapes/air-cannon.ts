// Compressed-air cannon shapes: a foreshortened rippling air vortex ring travelling along +x, and a directional
// burst of shattered air-line arcs and radial streaks when it hits or reaches the end of its range.
import { defineShape } from '../core/define.ts';

/**
 * A sleek, foreshortened ring of compressed, rippling air travelling along +x.
 * c0 is the main air band, c1 the hot leading compression crest, c2 the trailing ripple edge and echo ring.
 */
export const airRing = defineShape({
  name: 'air-ring',
  about: 'A foreshortened travelling ring of rippling compressed air along +x, with a hot leading bow and trailing echo.',
  params: {
    /** Outer vertical radius as a share of the quad half-size. */
    radius: 0.74,
    /** Horizontal-to-vertical foreshortening ratio (0.35..0.55 reads as a ring flying sideways along +x). */
    aspect: 0.42,
    /** Band thickness in UV units. Thinned to 0 on flat themes to vanish cleanly. */
    width: 0.18,
    /** Strength of pressure-wave ripples along the ring perimeter. */
    ripple: 0.75,
    /** Number of pressure ripples around the ring. */
    ripples: 7,
    /** Visibility of the thinner trailing inner pressure ring (0..1). */
    echo: 0.8,
    /** Soft-theme halo strength (0..1); ignored on flat themes. */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float asp = max(p_aspect, 0.18);
  float wHalf = p_width * 0.5;
  float minW = mix(0.012, 0.004, step(0.2, EDGE));
  float vis = step(minW, wHalf);

  // Foreshortened ellipse coordinates centred slightly forward so the trailing echo stays inside the quad.
  vec2 pMain = uv - vec2(0.1 * p_radius, 0.0);
  vec2 q = vec2(pMain.x / asp, pMain.y);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float cs = cos(ang);
  float sn = sin(ang);

  // Leading (+x) bow is taut and hot; trailing (-x) side carries stronger air-pressure ripples.
  float front = smoothstep(-0.25, 0.85, cs);
  float phase = p_ripples * ang - U * 16.0 + SEED * 6.2831853;
  float wave = 0.6 * sin(phase) + 0.4 * sin(phase * 1.7 + 1.1);
  float radMod = p_ripple * 0.062 * wave * (0.38 + 0.62 * (1.0 - front));

  // Scale ellipse radial distance by local gradient length so stroke width stays uniform in UV units.
  float grad = length(vec2(cs / asp, sn));
  float rDiff = (r - (p_radius + radMod)) / max(grad, 0.1);
  float bandW = wHalf * (0.86 + 0.34 * front + 0.18 * p_ripple * wave);
  float dMain = abs(rDiff) - bandW;

  // Inner trailing echo ring: a secondary pressure ripple lagging behind (-x) the main ring.
  vec2 pEcho = uv - vec2(-asp * 0.5 * p_radius, 0.0);
  vec2 qe = vec2(pEcho.x / (asp * 0.9), pEcho.y);
  float re = length(qe);
  float ange = atan(qe.y, qe.x);
  float grade = length(vec2(cos(ange) / (asp * 0.9), sin(ange)));
  float waveE = sin(p_ripples * ange - U * 20.0 + 2.1 + SEED * 6.2831853);
  float echoRad = p_radius * 0.81 + p_ripple * 0.044 * waveE;
  float rDiffE = (re - echoRad) / max(grade, 0.1);
  float echoW = wHalf * 0.6 * p_echo;
  float echoVis = step(minW * 0.75, echoW) * step(0.02, p_echo);
  float dEcho = abs(rDiffE) - echoW;

  // Coverage: crisp solid strokes on flat themes, tight luminous halo on glowing themes.
  float mainSolid = fill(dMain) * vis;
  float echoSolid = fillw(dEcho, max(echoW * 2.4, 0.08)) * echoVis;
  float haloMask = 1.0 - smoothstep(0.84, 0.99, length(uv));
  float mainGlow = EDGE * p_bloom * 0.48 * halo(max(dMain, 0.0), p_width * 1.15 + 0.025) * haloMask * vis;
  float echoGlow = EDGE * p_bloom * 0.42 * halo(max(dEcho, 0.0), p_width * 0.95 + 0.025) * haloMask * echoVis;

  float cover = max(max(mainSolid, echoSolid), max(mainGlow, echoGlow));

  // Colouring: c0 main band, c1 hot leading crest & centre ridge, c2 trailing ripple & echo ring.
  float ridge = 1.0 - clamp(abs(rDiff) / max(bandW, 0.001), 0.0, 1.0);
  float leadHot = clamp(front * 0.72 + ridge * 0.34, 0.0, 1.0);
  float trailTint = clamp((1.0 - front) * 0.75 + (0.5 - 0.5 * wave) * 0.25, 0.0, 1.0);
  vec3 mainCol = mix(c0, c2, trailTint * 0.75);
  mainCol = mix(mainCol, c1, leadHot * (0.42 + 0.42 * EDGE));
  vec3 echoCol = mix(c2, c0, 0.2 * smoothstep(-0.2, 0.8, cos(ange)));

  float echoShare = clamp(echoSolid * (1.0 - mainSolid * 0.88), 0.0, 1.0);
  vec3 baseCol = mix(mainCol, echoCol, echoShare);

  // Keep ink outlines proportional to band thickness so thin rings never turn all-ink on flat themes.
  float dInk = min(dMain * max(1.0, 0.12 / max(bandW, 0.0001)), dEcho * max(1.0, 0.12 / max(echoW, 0.0001)));
  vec3 solidRgb = inked(baseCol, dInk);
  float solidAmt = max(mainSolid, echoSolid);
  vec3 glowCol = mix(c0, c2, clamp(echoGlow / max(mainGlow + echoGlow, 0.0001), 0.0, 1.0));
  vec3 finalCol = mix(glowCol, solidRgb, clamp(solidAmt / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});

/**
 * A directional burst of shattered wind-ring arcs and crisp radial air lines for the air cannon's end-of-range pop.
 * c0 is the shattered pressure arcs, c1 the hot core lines, c2 the outer air-line tips.
 */
export const airBurst = defineShape({
  name: 'air-burst',
  about: 'Shattered wind-ring arcs and radiating air lines for a compressed-air burst.',
  params: {
    /** Expansion radius in UV units. */
    radius: 0.8,
    /** Line and arc thickness in UV units. Thinning to 0 removes the shape cleanly. */
    width: 0.15,
    /** Number of radial air-line rays puffing outward. */
    rays: 12,
    /** How wide the gaps between shattered ring arcs grow (0..0.95). */
    gaps: 0.45,
    /** Soft-theme halo strength (0..1). */
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float wHalf = p_width * 0.5;
  float minW = mix(0.012, 0.004, step(0.2, EDGE));
  float vis = step(minW, wHalf);

  // Foreshortened along +x so the burst breaks directly out of the travelling ring's oval silhouette.
  vec2 q = vec2(uv.x / 0.78, uv.y);
  float r = length(q);
  float ang = atan(q.y, q.x);
  float cs = cos(ang);
  float sn = sin(ang);
  float grad = length(vec2(cs / 0.78, sn));

  // Four shattered pressure-ring arc slivers snapping outward and dissolving cleanly.
  float segWave = abs(sin(ang * 2.0 + 0.4 + SEED * 6.2831853));
  float arcGate = smoothstep(p_gaps - 0.12, p_gaps + 0.1, segWave);
  float arcDiff = (r - p_radius * 0.78) / max(grad, 0.1);
  float arcW = wHalf * 0.9 * arcGate;
  float dArc = abs(arcDiff) - arcW;
  float arcVis = step(minW, arcW) * vis;

  // Crisp radiating air-line streaks puffing outward, slightly biased forward along +x.
  float rayCount = max(5.0, floor(p_rays + 0.5));
  float sector = 6.2831853 / rayCount;
  float idx = floor((ang + 3.14159265) / sector);
  float rayAng = (idx + 0.5) * sector - 3.14159265;
  float j = hash21(vec2(idx, floor(SEED * 73.0)));
  float dirBias = 0.84 + 0.24 * cos(rayAng);
  float rMin = p_radius * (0.2 + 0.24 * U + 0.12 * j);
  float rMax = min(0.95, p_radius * (0.84 + 0.2 * j) * dirBias);

  // Signed distance to the radial air-line segment in uv space.
  vec2 dir = vec2(cos(rayAng), sin(rayAng));
  float along = dot(uv, dir);
  float clamped = clamp(along, rMin, max(rMin + 0.01, rMax));
  float segPos = clamp((along - rMin) / max(rMax - rMin, 0.001), 0.0, 1.0);
  float taper = sin(segPos * 3.14159265);
  float rayW = wHalf * 0.82 * taper;
  float dRay = length(uv - dir * clamped) - rayW;
  float rayVis = step(minW * 0.75, rayW) * step(rMin + 0.04, rMax) * vis;

  float arcSolid = fillw(dArc, max(arcW * 2.2, 0.08)) * arcVis;
  float raySolid = fillw(dRay, max(rayW * 2.4, 0.07)) * rayVis;
  float haloMask = 1.0 - smoothstep(0.86, 0.99, length(uv));
  // Taper each halo with arcGate / taper so soft themes draw razor air needles rather than blunt glowing paddles.
  float arcGlow = EDGE * p_bloom * 0.45 * halo(max(dArc, 0.0), arcW * 1.9 + 0.025) * arcGate * arcVis * haloMask;
  float rayGlow = EDGE * p_bloom * 0.5 * halo(max(dRay, 0.0), rayW * 1.8 + 0.022) * taper * rayVis * haloMask;
  float glowA = max(arcGlow, rayGlow);

  float solidAmt = max(arcSolid, raySolid);
  float cover = max(solidAmt, glowA);

  vec3 arcCol = mix(c0, c1, 0.28 + 0.38 * smoothstep(-0.3, 0.8, cs));
  vec3 rayCol = mix(c1, c2, smoothstep(0.08, 0.72, segPos));
  float rayShare = clamp(raySolid * (1.0 - arcSolid * 0.45), 0.0, 1.0);
  vec3 baseCol = mix(arcCol, rayCol, rayShare);

  float dInk = min(dArc * max(1.0, 0.12 / max(arcW, 0.0001)), dRay * max(1.0, 0.12 / max(rayW, 0.0001)));
  vec3 solidRgb = inked(baseCol, dInk);
  vec3 glowCol = mix(c0, c2, clamp(rayGlow / max(arcGlow + rayGlow, 0.0001), 0.0, 1.0));
  vec3 finalCol = mix(glowCol, solidRgb, clamp(solidAmt / max(cover, 0.0001), 0.0, 1.0));
  return vec4(finalCol, cover);
}`,
});
