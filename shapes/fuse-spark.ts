// A sputtering spark cluster for a burning fuse tip: crackling needles of primary and accent light round a hot core.
import { defineShape } from '../core/define.ts';

/**
 * A sputtering incandescent spark head: uneven primary rays (c0) and alternating crackling accent needles (c2) around
 * a bright core bead (c1). Step-flickers at `crackle` Hz for a lively spitting look while staying clean in flat and
 * pixel themes; vanishes cleanly when `radius` drops to zero.
 */
export const fuseSpark = defineShape({
  name: 'fuse-spark',
  about: 'A sputtering fuse spark head: uneven crackling primary rays (c0), alternating accent needles (c2) and a hot core (c1).',
  params: {
    radius: 0.85,
    core: 0.26,
    rays: 6,
    crackle: 14,
    spin: 1.8,
    phase: 0,
    bloom: 1,
  },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float n = max(4.0, floor(p_rays + 0.5));
  float sec = 6.2831853 / n;
  float tick = p_crackle > 0.0 ? floor(T * p_crackle) : 0.0;
  float baseAng = atan(uv.y, uv.x) + p_phase + T * p_spin;

  // Main sputtering primary rays.
  float idx1 = floor(baseAng / sec + 0.5);
  float f1 = baseAng - sec * idx1;
  float h1 = hash21(vec2(fract(idx1 * 0.137 + PLAY * 3.1), fract(tick * 0.193 + 0.17)));
  float len1 = p_radius * (0.56 + 0.44 * h1);
  float s1 = clamp(1.0 - abs(f1) / (sec * 0.5), 0.0, 1.0);
  float d1 = r - mix(p_core, len1, pow(s1, 2.3));

  // Alternating sharper accent needles tucked between the primary rays.
  float ang2 = baseAng - sec * 0.5;
  float idx2 = floor(ang2 / sec + 0.5);
  float f2 = ang2 - sec * idx2;
  float h2 = hash21(vec2(fract(idx2 * 0.271 + PLAY * 5.7), fract((tick + 7.0) * 0.173 + 0.31)));
  float len2 = p_radius * (0.52 + 0.46 * h2);
  float s2 = clamp(1.0 - abs(f2) / (sec * 0.5), 0.0, 1.0);
  float d2 = r - mix(p_core * 0.92, len2, pow(s2, 2.6));

  // Hot centre bead.
  float coreR = min(p_core, p_radius * 0.55);
  float dCore = r - coreR;

  float dAll = min(min(d1, d2), dCore);
  float vis = step(1.2 * px, p_radius);
  float detail = max(p_radius * 0.3, 0.04);
  float cov1 = fillw(d1, detail);
  float cov2 = fillw(d2, detail);
  float covCore = fillw(dCore, max(coreR * 1.1, 0.04));
  float bodyCov = max(max(cov1, cov2), covCore);

  // Soft outer glow only on soft themes, cut cleanly before the quad edge.
  float haloCov = EDGE * p_bloom * 0.5 * halo(max(dAll, 0.0), 0.18) * (1.0 - smoothstep(0.84, 1.0, r));
  float totalCov = max(bodyCov, haloCov) * vis;

  vec3 col1 = mix(c1, c0, smoothstep(coreR * 0.4, max(len1, 0.01), r));
  vec3 col2 = mix(c1, c2, smoothstep(coreR * 0.35, max(len2, 0.01), r));
  float pick1 = smoothstep(-0.012, 0.012, d2 - d1);
  vec3 bodyRgb = mix(col2, col1, pick1);
  bodyRgb = mix(bodyRgb, c1, covCore * 0.9);
  float inkScale = max(1.0, 0.12 / max(coreR, 0.01));
  vec3 inkedRgb = inked(bodyRgb, dAll * inkScale);
  vec3 outRgb = mix(mix(c0, c2, 0.4), inkedRgb, clamp(bodyCov / max(totalCov, 0.0001), 0.0, 1.0));
  return vec4(outRgb, totalCov);
}`,
});
