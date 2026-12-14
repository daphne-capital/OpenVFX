// A radiant multi-petal flower of light for awakenings, transformations and blooms.
import { defineShape } from '../core/define.ts';

/**
 * A symmetric flower of light with pointed outer petals (c0 shading to c1 at the heart), alternating inner accent
 * petals tucked between them (c2), and a bright central bud (c1). Shrinks cleanly to nothing when radius or width
 * approaches zero, so flat and pixel themes never leave a faded ghost or checker.
 */
export const lightFlower = defineShape({
  name: 'light-flower',
  about: 'A radiant flower of light: pointed main petals (c0), alternating inner accent petals (c2) and a glowing heart (c1).',
  params: {
    petals: 6,
    radius: 0.85,
    width: 0.44,
    inner: 0.2,
    spin: 0.35,
    phase: 0,
    bloom: 1,
  },
  glsl: `float petalSdf(vec2 pt, float len, float wid) {
  float halfL = max(len * 0.5, 0.001);
  float halfW = max(halfL * clamp(wid, 0.03, 0.9), 0.001);
  float rc = (halfL * halfL + halfW * halfW) / (2.0 * halfW);
  float dc = rc - halfW;
  vec2 q = vec2(abs(pt.x - halfL), abs(pt.y));
  float tip = length(q - vec2(halfL, 0.0));
  float arc = length(q + vec2(0.0, dc)) - rc;
  return dc * (q.x - halfL) > halfL * q.y ? tip : arc;
}
vec4 shape(vec2 uv) {
  float r = length(uv);
  float px = max(PIXEL, 0.7071 * length(fwidth(uv)));
  float n = max(3.0, floor(p_petals + 0.5));
  float sector = 6.2831853 / n;
  float ang = atan(uv.y, uv.x) - p_phase - p_spin * U;

  // Main petals in folded angular sector.
  float f1 = ang - sector * floor(ang / sector + 0.5);
  vec2 p1 = vec2(r * cos(f1), r * sin(f1));
  float dMain = petalSdf(p1, p_radius, p_width);

  // Alternating accent petals tucked halfway between the main petals.
  float ang2 = ang - sector * 0.5;
  float f2 = ang2 - sector * floor(ang2 / sector + 0.5);
  vec2 p2 = vec2(r * cos(f2), r * sin(f2));
  float dSub = petalSdf(p2, p_radius * 0.78, p_width * 0.86);

  // Bright heart at the centre.
  float budR = min(p_inner, p_radius * 0.34);
  float dBud = r - budR;

  float dFlower = min(min(dMain, dSub), dBud);
  float vis = step(1.2 * px, p_radius) * step(0.035, p_width);

  // Proportional ink outline so shrinking petals keep their colour instead of turning all ink.
  float petalScale = max(p_radius * p_width * 0.35, 0.001);
  float inkScale = max(1.0, 0.11 / petalScale);
  float covMain = fillw(dMain, max(p_radius * 0.24, 0.04));
  float covSub = fillw(dSub, max(p_radius * 0.2, 0.04));
  float covBud = fillw(dBud, max(budR * 1.1, 0.04));
  float solidCov = max(max(covMain, covSub), covBud);

  // Soft outer aura only on glowing themes, kept subtle so individual pointed petals stay razor-crisp.
  float haloCov = EDGE * p_bloom * 0.35 * halo(max(dFlower, 0.0), 0.14) * (1.0 - smoothstep(0.86, 1.0, r));
  float totalCov = max(solidCov, haloCov) * vis;

  // Colour layers: alternating accent petals behind main primary petals, hot core bud on top.
  float radMix = smoothstep(0.0, max(p_radius, 0.01), r);
  vec3 mainRgb = mix(c1, c0, 0.32 + 0.68 * radMix);
  vec3 subRgb = mix(c1, c2, 0.38 + 0.62 * radMix);
  float mainOverSub = smoothstep(-0.01, 0.01, dSub - dMain);
  vec3 bodyRgb = mix(subRgb, mainRgb, mainOverSub);
  bodyRgb = mix(bodyRgb, c1, covBud * 0.88);
  vec3 inkedRgb = inked(bodyRgb, dFlower * inkScale);
  vec3 outRgb = mix(mix(c0, c2, 0.4), inkedRgb, clamp(solidCov / max(totalCov, 0.0001), 0.0, 1.0));
  return vec4(outRgb, totalCov);
}`,
});
