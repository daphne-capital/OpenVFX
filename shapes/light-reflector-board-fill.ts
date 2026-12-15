// Custom SDF shapes for light.reflector-board-fill: a tilted round silver reflector board with a
// sweeping specular sheen, a directional fill-light bounce wash, curved catch-light arc, and sliding glints.
import { defineShape } from '../core/define.ts';

/**
 * Round collapsible studio reflector board foreshortened in 3D perspective with stitched rim collar
 * and a live tilting specular sheen band gliding across its metallic weave.
 * c0: rim & shaded board casing (secondary), c1: bright reflective foil face (primary), c2: specular sheen (core).
 */
export const reflectorDisc = defineShape({
  name: 'reflector-disc',
  about: 'A foreshortened round studio reflector board with stitched rim and a tilting specular sheen.',
  params: { rx: 0.42, ry: 0.8, tilt: 0, sheen: 0, rim: 0.12 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = rot2(-p_tilt) * uv;
  float rx = max(p_rx, 0.08);
  float ry = max(p_ry, 0.08);

  // Smooth ellipse signed distance approximation (accurate and C1 smooth everywhere near the rim).
  vec2 q = p / vec2(rx, ry);
  float ql = max(length(q), 1e-4);
  float scale = min(rx, ry);
  float dDisc = (ql - 1.0) * scale;
  float dInner = (ql - (1.0 - p_rim)) * scale;

  float soft = step(0.2, EDGE);
  float cov = fillw(dDisc, max(scale * 1.4, 0.08));

  // Sweeping specular reflection band sliding across the tilted silver foil surface.
  float bandCoord = q.y * 0.72 + q.x * 0.45 - p_sheen;
  float sheenWide = exp(-bandCoord * bandCoord * 4.5);
  float sheenCore = exp(-bandCoord * bandCoord * 22.0);
  // Subtle quilted metallic reflector diamond weave texture inside the foil.
  float weave = 0.5 + 0.5 * sin(q.x * 20.0) * sin(q.y * 20.0);
  float inFoil = 1.0 - smoothstep(-0.015, 0.015, dInner);

  vec3 softFace = mix(c0, c1, clamp(0.45 + 0.44 * sheenWide + 0.1 * weave, 0.0, 1.0));
  softFace = mix(softFace, c2, clamp(sheenCore * 0.88 + sheenWide * 0.25, 0.0, 0.95));
  vec3 softRim = mix(c0, c1, 0.35);
  vec3 softCol = mix(softRim, softFace, inFoil);

  // Flat themes: crisp two-tone cel-shaded reflector foil (shaded c0, lit c1, specular slash c2) and stitched collar.
  vec3 flatFace = mix(c0, c1, step(0.34, sheenWide));
  flatFace = mix(flatFace, c2, step(0.42, sheenCore));
  vec3 flatCol = mix(c0, flatFace, step(dInner, 0.0));

  vec3 bodyCol = mix(flatCol, softCol, soft);
  bodyCol = inked(bodyCol, dDisc * max(1.0, 0.1 / max(scale, 0.01)));

  float edgeFade = 1.0 - smoothstep(0.76, 0.98, max(abs(uv.x), abs(uv.y)));
  float glowOut = EDGE * halo(max(dDisc, 0.0), 0.14) * (0.34 + 0.34 * sheenWide) * edgeFade;
  float a = mix(cov, max(cov, glowOut), soft);
  vec3 finalCol = mix(softRim, bodyCol, clamp(cov / max(a, 0.001), 0.0, 1.0));
  return vec4(finalCol, a);
}`,
});

/**
 * Directional studio fill-light bounce wash fan thrown broadly forward (+x) from the tilted reflector face.
 * c0: bounced fill-light body (primary), c1: outer soft light fringe (secondary), c2: inner specular ray core (core).
 */
export const reflectorWash = defineShape({
  name: 'reflector-wash',
  about: 'A broad directional fill-light wash fan cast outward from a tilted reflector board.',
  params: { spread: 0.65, tilt: 0, reach: 1.55, power: 1, sweep: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Pivot cleanly around the reflector board centre, then measure the fan from a virtual apex behind the face.
  vec2 p = rot2(-p_tilt) * (uv - vec2(-0.72, 0.0));
  vec2 f = p + vec2(0.64, 0.0);
  float len = length(f);
  float ang = atan(f.y, max(f.x, 0.05));
  float halfSp = max(p_spread * 0.36, 0.08);
  float reach = max(p_reach, 0.5);

  float fwd = smoothstep(-0.08, 0.22, p.x);
  float radFade = 1.0 - smoothstep(reach * 0.56, reach, len);
  float angNorm = abs(ang) / halfSp;
  float angFade = 1.0 - smoothstep(0.26, 1.0, angNorm);

  // Gentle internal bounce shimmer bands inside the fill light synchronized to the board tilt.
  float ray = 0.5 + 0.5 * cos((ang / halfSp) * 6.0 - p_sweep * 6.2831853);
  float soft = step(0.2, EDGE);
  float quadFade = 1.0 - smoothstep(0.76, 0.98, max(abs(uv.x), abs(uv.y)));

  float aSoft = fwd * radFade * angFade * (0.46 + 0.3 * ray) * clamp(p_power, 0.0, 1.5) * quadFade;
  vec3 softCol = mix(c1, c0, smoothstep(0.18, 0.78, angFade * (0.65 + 0.35 * ray)));
  softCol = mix(softCol, c2, pow(clamp(angFade * (1.0 - clamp(p.x / max(reach - 0.64, 0.1), 0.0, 1.0)), 0.0, 1.0), 1.6) * 0.48);

  // Flat themes: three bold parallel-fanned solid light shafts starting cleanly from the board face (zero hairline slivers).
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float tLen = clamp(p.x / max(reach - 0.64, 0.1), 0.0, 1.0);
  float taper = 1.0 - 0.48 * tLen;
  float shaftW = halfSp * 0.32 * clamp(p_power, 0.0, 1.35) * taper;
  float drift = halfSp * 0.04 * sin(p_sweep * 6.2831853);
  float w0 = max(shaftW * 1.1 * len, 0.78 * PIXEL);
  float w1 = max(shaftW * 0.82 * len, 0.72 * PIXEL);
  float d0 = abs(ang - drift) * len - w0;
  float d1 = abs(abs(ang) - halfSp * 0.6) * len - w1;
  float dShaft = min(d0, d1);
  float lenMask = step(0.02, p.x) * step(len, reach * 0.94);
  float aFlat = fillw(dShaft, 0.09) * lenMask * step(max(0.015, 1.45 * px), shaftW * len);
  vec3 flatCol = mix(c1, c0, step(d0, d1));
  flatCol = mix(flatCol, c2, step(abs(ang - drift) * len, w0 * 0.4) * step(tLen, 0.5));
  flatCol = inked(flatCol, dShaft * max(1.0, 0.14 / max(w0, 0.001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});

/**
 * Curved specular catch-light arc sliding along the illuminated contour (cheekbone / jaw rim).
 * c0: luminous catch-light arc (accent), c1: hot pinpoint ridge (core), c2: soft outer sheen (secondary).
 */
export const reflectorCaustic = defineShape({
  name: 'reflector-caustic',
  about: 'A curved specular catch-light arc that slides and narrows along an illuminated edge.',
  params: { radius: 0.64, span: 0.85, width: 0.1, slide: 0, tilt: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 p = rot2(-p_tilt) * uv;
  // Curved arc sitting toward the right side (+x) of the quad, facing the reflector board.
  vec2 c = p - vec2(-0.18, 0.0);
  float r = length(c);
  float ang = atan(c.y, c.x + 1e-6);

  // Smooth tapered envelope along the arc centred at p_slide.
  float diff = ang - p_slide;
  diff = atan(sin(diff), cos(diff));
  float halfSpan = max(p_span * 0.5, 0.08);
  float env = 1.0 - smoothstep(halfSpan * 0.15, halfSpan, abs(diff));
  float hw = p_width * 0.5 * (0.2 + 0.8 * env);
  float on = step(max(0.006, 1.25 * px), hw) * step(0.05, env);
  float drawHw = max(hw, 0.76 * PIXEL);

  float dArc = abs(r - p_radius) - drawHw;
  float soft = step(0.2, EDGE);
  float edgeFade = 1.0 - smoothstep(0.76, 0.98, max(abs(uv.x), abs(uv.y)));

  float bodySoft = fillw(dArc, max(drawHw * 2.4, 0.06)) * smoothstep(0.0, 0.18, env);
  float glowSoft = EDGE * halo(max(dArc, 0.0), max(p_width * 2.3, 0.04)) * env * 0.72 * edgeFade;
  float aSoft = max(bodySoft, glowSoft) * step(0.002, p_width);
  float hot = (1.0 - smoothstep(0.0, max(drawHw * 0.72, 0.004), abs(r - p_radius))) * smoothstep(halfSpan * 0.65, 0.0, abs(diff));
  vec3 softCol = mix(c2, c0, clamp(bodySoft / max(aSoft, 0.001), 0.0, 1.0));
  softCol = mix(softCol, c1, hot * bodySoft);

  float aFlat = fillw(dArc, max(drawHw * 1.9, 0.06)) * on;
  vec3 flatCol = mix(c0, c1, step(abs(diff), halfSpan * 0.35) * step(abs(r - p_radius), drawHw * 0.42));
  flatCol = inked(flatCol, dArc * max(1.0, 0.16 / max(drawHw, 0.0001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});

/**
 * Hard specular four-point star glints that jump onto the lit curve, slide along it, and shrink to a pinpoint.
 * c0: crisp specular glint rays (accent), c1: hard white pinpoint centre (core), c2: prismatic flare halo (primary).
 */
export const reflectorGlints = defineShape({
  name: 'reflector-glints',
  about: 'Hard specular four-point star glints that slide along a curved path and shrink to a pinpoint.',
  params: { radius: 0.64, count: 3, size: 0.28, tilt: 0, phase: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  vec2 p = rot2(-p_tilt) * uv;
  vec2 c = p - vec2(-0.18, 0.0);
  int cnt = int(clamp(floor(p_count + 0.5), 1.0, 6.0));
  float baseSize = max(p_size, 0.0);
  float edgeFade = 1.0 - smoothstep(0.78, 0.98, max(abs(uv.x), abs(uv.y)));

  // Smoothly accumulate coverage, soft glow halo and pinpoint core across all glints so overlapping halos never seam.
  float covSoft = 0.0;
  float haloSoft = 0.0;
  float hotSoft = 0.0;
  float dFlatMin = 1e4;
  float flatHot = 0.0;
  float flatSize = 0.08;

  for (int i = 0; i < 6; i++) {
    if (i < cnt) {
      float fi = float(i);
      float offset = fi / float(cnt);
      float cycle = fract(U * p_motion + offset + p_phase);
      float slideAng = mix(0.72, -0.72, cycle) + 0.14 * sin(fi * 2.1 + p_phase * 6.2831853);
      float rOff = p_radius + (mod(fi, 2.0) - 0.5) * 0.12;
      vec2 gp = rOff * vec2(cos(slideAng), sin(slideAng));

      float lifeEnv = p_motion > 0.5
        ? smoothstep(0.0, 0.12, cycle) * (1.0 - smoothstep(0.32, 0.92, cycle))
        : (0.68 + 0.32 * sin(U * 6.2831853 + fi * 1.9));
      float sr = baseSize * (0.76 + 0.34 * mod(fi + 1.0, 2.0)) * lifeEnv;

      if (sr > max(0.015, 1.35 * px)) {
        vec2 g = c - gp;
        float distG = length(g);
        vec2 rg = rot2(0.18 * (mod(fi, 2.0) - 0.5)) * g;
        vec2 ag = abs(rg);
        float coreDia = (ag.x + ag.y) * 0.7071 - sr * 0.3;
        float rayH = max(ag.x - sr, ag.y - sr * 0.19 * (1.0 - clamp(ag.x / sr, 0.0, 1.0)));
        float rayV = max(ag.y - sr, ag.x - sr * 0.19 * (1.0 - clamp(ag.y / sr, 0.0, 1.0)));
        float dStar = min(min(rayH, rayV), coreDia);

        float ci = fillw(dStar, max(sr * 1.05, 0.04));
        covSoft = max(covSoft, ci);
        haloSoft = max(haloSoft, EDGE * halo(max(distG - sr * 0.12, 0.0), max(sr * 1.05, 0.03)) * 0.68 * edgeFade);
        hotSoft = max(hotSoft, (1.0 - smoothstep(0.0, max(sr * 0.45, 0.01), distG)) * ci);

        if (dStar < dFlatMin) {
          dFlatMin = dStar;
          flatHot = step(distG, sr * 0.36);
          flatSize = sr;
        }
      }
    }
  }

  float on = step(0.01, baseSize);
  float soft = step(0.2, EDGE);
  float aSoft = max(covSoft, haloSoft) * on;
  vec3 softCol = mix(c2, c0, clamp(covSoft / max(aSoft, 0.001), 0.0, 1.0));
  softCol = mix(softCol, c1, hotSoft);

  float aFlat = fillw(dFlatMin, max(flatSize * 1.05, 0.04)) * step(dFlatMin, 50.0) * on;
  vec3 flatCol = mix(c0, c1, flatHot);
  flatCol = inked(flatCol, dFlatMin * max(1.0, 0.12 / max(flatSize * 0.3, 0.001)));

  return vec4(mix(flatCol, softCol, soft), mix(aFlat, aSoft, soft));
}`,
});
