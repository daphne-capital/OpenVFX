// A caustic net: the bright web of lines that sunlight draws on a pale floor under rippling water.
//
// It is the edge map of a cellular pattern: wherever the two nearest cell points are almost the same distance away,
// the light is focused, so the lines are the cell borders. Every cell point circles in a small orbit and the orbits
// are out of step with each other along `wave`, so a swell seems to cross the net and the cells swell and shrink.
// Every animated term reads U (layer time 0..1) as a whole number of orbits, never T or SEED, so a looping layer
// closes without a jump. The pattern is placed with PLAY, which is fixed for the whole play.
import { defineShape } from '../core/define.ts';

export const causticNet = defineShape({
  name: 'tropical-caustic-net',
  about:
    'A web of bright water-caustic lines (mode 0) or dappled sunlit lagoon floor patches (mode 1) inside an organic ' +
    'rippling boundary: c0 the hot centre, c1 the main body, c2 the outer fringe. Cell points orbit in whole cycles of U.',
  params: {
    /** Cells across the quad. */
    cells: 5,
    /** Radius of each cell point's orbit, in cells. 0 holds the pattern still. */
    swing: 0.3,
    /** Orbits each point makes per period. Rounded to a whole number, so the loop closes. */
    orbits: 1,
    /** Line width in cells (a flat theme thins it as the layer fades). */
    width: 0.07,
    /** How far out of step the orbits are along the swell's direction; 0 swells every cell together. */
    wave: 1,
    /** Brightness: scales line weight and glow strength. */
    gain: 1,
    /** Share of the quad's half-size left clear at the rim, where the patch fades out. */
    margin: 0.2,
    /** 0 = bright caustic web lines with junction cusps, 1 = dappled sunlit floor pool patches. */
    mode: 0,
  },
  thin: 'width',
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = uv * p_cells * 0.5 + vec2(PLAY * 13.0 + p_mode * 5.3, PLAY * 7.0 + p_mode * 3.1);
  vec2 base = floor(p);
  float f1 = 9.0;
  float f2 = 9.0;
  float orbits = floor(p_orbits + 0.5);
  float phaseU = orbits * U;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = base + vec2(float(i), float(j));
      float h = hash21(mod(c, 31.0));
      float h2 = hash21(mod(c + 17.0, 31.0));
      float ph = 6.2831853 * (phaseU + h + p_wave * 0.11 * dot(c, vec2(0.8, 0.6)));
      vec2 pt = c + 0.5 + p_swing * vec2(cos(ph), sin(ph + 6.2831853 * h2)) + (vec2(h, h2) - 0.5) * 0.48;
      float d = length(p - pt);
      float lower = step(d, f1);
      f2 = mix(min(f2, d), f1, lower);
      f1 = min(f1, d);
    }
  }
  // Organic undulating outer boundary so the patch reads as a natural lagoon floor pool, never a hard disc.
  float r = length(uv);
  float ang = atan(uv.y, uv.x);
  float ripple = 0.055 * sin(ang * 3.0 + PLAY * 6.2831853 + 6.2831853 * phaseU)
               + 0.035 * cos(ang * 5.0 - PLAY * 4.1 - 6.2831853 * phaseU);
  float edgeR = 1.0 - p_margin + ripple;
  float softFade = smoothstep(edgeR + 0.14, edgeR - 0.22, r);
  float flatFade = fillw(r - edgeR, 0.25);
  float fade = mix(flatFade, softFade, smoothstep(0.05, 0.25, EDGE));

  if (p_mode > 0.5) {
    // Dappled sunlit lagoon floor pool: organic undulating light patches inside the cells.
    // Well-separated dapples in flat themes keep negative space around the caustic web while carrying secondary light.
    float soft = smoothstep(0.05, 0.25, EDGE);
    float patchR = mix(0.25, 0.36, soft) + 0.055 * p_gain;
    float patchDist = (f1 - patchR) * (2.0 / p_cells);
    float inner = fillw(patchDist + 0.02, 0.35);
    float outer = fillw(patchDist, 0.45);
    float softPool = EDGE * halo(max(r - (edgeR - 0.25), 0.0), 0.38) * (0.45 + 0.45 * (1.0 - clamp(f1 * 1.1, 0.0, 1.0)));
    float a = max(outer, softPool) * fade;
    vec3 rgb = mix(c1, c0, clamp(inner + 0.35 * (1.0 - r), 0.0, 1.0));
    return vec4(rgb, a);
  }

  // Caustic web lines with brighter, slightly fuller cusps where three filaments meet (larger f1).
  float edge = (f2 - f1) * 0.5;
  float toUv = 2.0 / p_cells;
  float cusp = 1.0 + 0.45 * smoothstep(0.32, 0.68, f1);
  float w = max(p_width * (0.65 + 0.35 * p_gain) * cusp, 0.004);
  float d = edge * toUv;
  float wuv = w * toUv;
  float coreCov = stroke(d, wuv * 0.42);
  float lineCov = stroke(d, wuv);
  float ringCov = stroke(d, wuv * 1.55);
  float body = EDGE * 0.48 * p_gain * halo(d, wuv * 2.2 + 0.025);
  float a = max(ringCov, body) * fade;
  vec3 rgb = mix(mix(c2, c1, lineCov), c0, coreCov);
  return vec4(rgb, a);
}`,
});
