// Shapes for energy.bowl-hum-water-rings: a humming resonant bowl rim with inner standing waves,
// and concentric harmonic standing water rings radiating outward across a water surface.
import { defineShape } from '../core/define.ts';

/**
 * The struck bronze bowl rim and vibrating inner water surface.
 * c0: bowl rim body (primary), c1: orbiting rim sheen & crest glint (core), c2: inner standing-wave crests (accent).
 */
export const bowlShell = defineShape({
  name: 'bowl-shell',
  about: 'A humming bowl rim with an orbiting sheen wave and concentric harmonic standing crests inside.',
  params: { radius: 0.72, rim: 0.11, nodes: 6, vibe: 0.028, sheen: 1, fill: 0.26, phase: 0 },
  thin: 'rim',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float cut = PIXEL > 0.0 ? 0.52 * PIXEL : 0.85 * px;
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float n = max(floor(p_nodes + 0.5), 2.0);
  float seedA = PLAY * 6.2831853;

  // Standing-wave rim vibration
  float lobe = cos(ang * n + seedA);
  float rimR = p_radius + p_vibe * lobe * sin(p_phase * 3.0);
  float halfRim = p_rim * 0.5;
  float drRim = r - rimR;
  float dRim = abs(drRim) - halfRim;

  // Orbiting metallic glint wave sweeping around the rim lip
  float glintA = ang - p_phase * 2.4 - seedA;
  float glint = pow(0.5 + 0.5 * cos(glintA), 3.0) + 0.5 * pow(0.5 + 0.5 * cos(glintA + 3.14159265), 5.0);
  float rimHot = clamp(glint * p_sheen, 0.0, 1.0);

  // Two inner concentric harmonic standing crests inside the bowl water
  float lobeAlt = cos(ang * n + seedA + 1.5708);
  float rIn1 = p_radius * 0.62 + p_vibe * 0.75 * lobeAlt * cos(p_phase * 2.6);
  float rIn2 = p_radius * 0.34 + p_vibe * 0.45 * lobe * sin(p_phase * 2.6);
  float baseIn1 = halfRim * 0.56;
  float baseIn2 = halfRim * 0.48;
  float wIn1 = baseIn1 * (0.78 + 0.32 * (0.5 + 0.5 * lobeAlt));
  float wIn2 = baseIn2 * (0.78 + 0.32 * (0.5 + 0.5 * lobe));
  float drIn1 = r - rIn1;
  float drIn2 = r - rIn2;
  float dIn1 = abs(drIn1) - wIn1;
  float dIn2 = abs(drIn2) - wIn2;

  // Threshold flat/pixel bands on their base width so whole rings disappear cleanly without stray antinode dots
  float rimCov = EDGE < 0.2
    ? stroke(drRim, max(halfRim, 0.75 * PIXEL)) * step(cut, halfRim)
    : fillw(dRim, 0.62) * step(0.002, halfRim);
  float in1Cov = EDGE < 0.2
    ? stroke(drIn1, max(wIn1, 0.75 * PIXEL)) * step(cut, baseIn1)
    : fillw(dIn1, 0.38) * step(0.002, baseIn1);
  float in2Cov = EDGE < 0.2
    ? stroke(drIn2, max(wIn2, 0.75 * PIXEL)) * step(cut, baseIn2)
    : fillw(dIn2, 0.38) * step(0.002, baseIn2);
  float innerCov = max(in1Cov, in2Cov);

  // Outer resonant bloom and translucent basin shimmer (soft themes only; strictly 0 when EDGE < 0.2)
  float softOnly = step(0.2, EDGE) * step(0.002, halfRim);
  float bloom = softOnly * EDGE * 0.66 * clamp(p_sheen, 0.35, 1.6)
    * halo(max(dRim, 0.0), p_rim * 2.1 + 0.07)
    * (1.0 - smoothstep(0.88, 1.0, r));
  float rn = clamp(r / max(p_radius, 0.05), 0.0, 1.0);
  float pool = softOnly * p_fill * fill(r - rimR) * (0.26 + 0.74 * rn * rn);

  float solidCov = max(rimCov, innerCov * (EDGE < 0.2 ? 1.0 : 0.88));
  float cover = max(solidCov, max(bloom, pool));

  // Colouring: inked rim in c0->c1, inner harmonic crests in c2->c1, soft basin in c2/c0
  float lipMid = 1.0 - clamp(abs(drRim) / max(halfRim, 0.001), 0.0, 1.0);
  vec3 rimBase = mix(c0, c1, clamp(rimHot * 0.82 + EDGE * lipMid * 0.5, 0.0, 1.0));
  vec3 rimCol = inked(rimBase, dRim * max(1.0, 0.11 / max(halfRim, 0.0001)));

  float dIn = min(dIn1, dIn2);
  float wIn = max(wIn1, wIn2);
  vec3 inBase = mix(c2, c1, clamp(rimHot * 0.45 + (0.5 + 0.5 * lobe) * 0.26, 0.0, 1.0));
  vec3 inCol = EDGE < 0.2 ? inked(inBase, dIn * max(1.0, 0.13 / max(wIn, 0.0001))) : inBase;

  vec3 solidRgb = mix(inCol, rimCol, clamp(rimCov / max(solidCov, 0.0001), 0.0, 1.0));
  vec3 softRgb = mix(mix(c2, c0, 0.45), c0, clamp(bloom / max(bloom + pool, 0.0001), 0.0, 1.0));
  vec3 rgb = mix(softRgb, solidRgb, clamp(solidCov / max(cover, 0.0001), 0.0, 1.0));
  return vec4(rgb, cover);
}`,
});

/**
 * Concentric harmonic standing water rings radiating across a surface.
 * c0: outer water rings (secondary), c1: harmonic standing-wave antinode crests (accent), c2: inner resonant rings (primary).
 */
export const waterRings = defineShape({
  name: 'energy-bowl-hum-water-rings-water-rings',
  about: 'Concentric harmonic water rings with standing-wave crests expanding across water.',
  params: { rings: 4, inner: 0.24, outer: 0.92, width: 0.046, nodes: 6, ripple: 0.022, progress: 0.5, decay: 1 },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float cut = PIXEL > 0.0 ? 0.52 * PIXEL : 0.85 * px;
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float count = clamp(floor(p_rings + 0.5), 2.0, 7.0);
  float n = max(floor(p_nodes + 0.5), 2.0);
  float seedA = PLAY * 6.2831853;
  float softOnly = step(0.2, EDGE);

  float bestCov = 0.0;
  vec3 bestRgb = c0;

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    if (fi < count) {
      // Stagger each concentric ring evenly so clear water gaps separate the harmonic ripples
      float spacing = 0.54 / max(count, 2.0);
      float lag = fi * spacing;
      float span = max(1.0 - lag * 0.58, 0.32);
      float lp = clamp((p_progress - lag) / span, 0.0, 1.0);
      float inv = 1.0 - lp;
      float e = 1.0 - inv * inv;

      // Alternating standing-wave lobes across consecutive rings
      float lobe = cos(ang * n + fi * 1.5708 + seedA);
      float osc = cos(p_progress * 9.42477 - fi * 1.2);
      float targetR = max(p_inner + 0.16, p_outer - fi * 0.035);
      float rk = mix(p_inner, targetR, e) + p_ripple * lobe * osc * (1.0 - 0.35 * e);

      float lifeEnv = smoothstep(0.0, 0.08, lp) * (1.0 - smoothstep(0.6, 0.94, lp));
      float baseWk = p_width * 0.5 * p_decay * lifeEnv * (1.0 - 0.055 * fi);
      float nodeBoost = 0.78 + 0.38 * (0.5 + 0.5 * lobe);
      float wk = baseWk * nodeBoost;

      float dr = r - rk;
      float d = abs(dr) - wk;
      // Cut off flat/pixel rings on baseWk so each ring vanishes cleanly whole without stray dots or ghosts
      float ringCov = EDGE < 0.2
        ? stroke(dr, max(wk, 0.75 * PIXEL)) * step(cut, baseWk)
        : max(
            fillw(d, 0.4),
            softOnly * EDGE * 0.62 * halo(max(d, 0.0), wk * 2.5 + 0.025) * (1.0 - smoothstep(0.9, 1.0, r))
          ) * step(0.001, baseWk);

      // Paint rings vividly across c0 (secondary), c1 (accent crests) and c2 (primary inner harmonics)
      float innerMix = clamp(fi / max(count - 1.0, 1.0), 0.0, 1.0);
      vec3 baseCol = mix(c0, c2, innerMix * 0.72);
      float crestAmt = clamp((0.5 + 0.5 * lobe) * 0.85, 0.0, 1.0);
      vec3 ringCol = mix(baseCol, c1, crestAmt * (0.58 + 0.34 * (1.0 - innerMix)));
      if (EDGE < 0.2) {
        ringCol = inked(ringCol, d * max(1.0, 0.12 / max(wk, 0.0001)));
      }

      if (ringCov > bestCov) {
        bestRgb = mix(bestRgb, ringCol, clamp(ringCov / max(ringCov + bestCov * 0.3, 0.0001), 0.0, 1.0));
        bestCov = ringCov;
      }
    }
  }

  return vec4(bestRgb, bestCov);
}`,
});
