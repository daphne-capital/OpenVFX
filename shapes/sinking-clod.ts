import { defineShape } from '../core/define.ts';

/** Local y follows the sod, while the cut across its face stays at world ground level. */
export const sinkingClod = defineShape({
  name: 'sinking-clod',
  about: 'A torn plug of stratified soil with a tufted turf cap and a rising burial line.',
  params: { level: -1, shift: 0, lean: 0, tuft: 0.26, grain: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv + vec2(0.0, p_shift);
  vec2 v = q + vec2(q.y, -q.x) * p_lean;
  float x = v.x;
  float y = v.y;
  float seed = PLAY * 15.0;
  float rough = vnoise(8.0 * v + seed) - 0.5;
  float flank = abs(x + 0.07 * y) - 0.79;
  float wedge = max(abs(x - 0.05) * 0.76 - 0.61 - y * 0.61, -y - 0.76 - 0.14*x);
  float soil = max(max(flank, wedge), y - 0.34 + 0.18*x*x) + 0.145 * rough;
  float lip = 0.32 + 0.05 * sin(6.0*x + seed) - 0.17*x*x;
  float scallop = vnoise(vec2(11.0*x, seed));
  float sod = max(abs(x) - 0.84 + abs(y-0.28)*0.22, abs(y-lip) - 0.13 - 0.115*scallop);
  float blades = 2.0;
  for (int i = 0; i < 7; i++) {
    float n = float(i);
    float origin = -0.63 + 0.21*n;
    float h = p_tuft * (0.58 + 0.42*sin(n*4.2 + seed));
    float t = y - (0.41 - 0.17*origin*origin);
    float dx = x - origin - t * (0.49*sin(n*2.4) + 0.56*origin);
    blades = min(blades, max(max(abs(dx) - 0.093 + 0.19*t, t - h), -t - 0.11));
  }
  float turf = min(sod + rough*0.055, blades);
  float strata = y + 0.10 * sin(5.0*x + seed) + 0.065 * rough;
  float ledge = smoothstep(-0.34, -0.30, strata) - smoothstep(-0.22, -0.18, strata);
  float facet = smoothstep(-0.03, 0.03, 0.32 - x + 0.38*y + 0.16 * rough);
  vec3 dirt = mix(c1, c0, (0.24 + facet*0.52 + ledge*0.22) * (0.82 + rough*0.35));
  vec2 cell = v * vec2(5.6, 7.4) * p_grain + seed;
  float stone = hash21(floor(cell));
  float chip = length((fract(cell)-0.5) * vec2(0.85,1.2)) - 0.23*stone;
  dirt = mix(dirt, mix(c1, c0, step(0.87,stone)), fillw(chip,0.07) * step(0.49,stone));
  vec3 grass = mix(c0, c2, 0.45 + 0.55*smoothstep(-0.09,0.01,y-lip));
  vec3 paint = mix(dirt, grass, fillw(turf,0.16));
  float d = max(min(soil,turf), p_level - q.y);
  return vec4(inked(paint,d), fillw(d,0.24));
}`,
});
