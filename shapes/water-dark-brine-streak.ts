import { defineShape } from '../core/define.ts';

// All three passes sample the same sheared current. The thinner the brine,
// the farther its strands travel from the centre of the salt front.
export const brineStreak = defineShape({
  name: 'brine-streak',
  about: 'A ribbon of concentrated brine fraying into surface currents and broken reflections.',
  params: { phase: 0, clock: 0, bend: 0.14, width: 0.24, shear: 0.5, folds: 5, front: 0.9, back: -0.9, pass: 0, shade: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float t = p_clock;
  float k = p_phase;
  float q = (x - p_back) / max(0.01, p_front - p_back);
  float edge = max(p_back - x, x - p_front);
  float reach = clamp(q, 0.0, 1.0);
  float nose = sqrt(max(0.0, 1.0 - pow(max(0.0, (reach-0.8)*5.0), 2.0)));
  float profile = nose * smoothstep(0.0, 0.34, reach) * (0.6 + 0.4 * reach);
  float wave = x * 4.1 - t + k;
  float axis = p_bend * (sin(wave) + 0.34 * sin(2.4*wave + 0.75*t)) + 0.085*x;
  float y = uv.y - axis;
  float slip = x * p_folds - 0.8*t + k;
  float whorl = sin(2.7*slip + sin(4.1*slip + t) + y*8.0);
  float grain = vnoise(vec2(4.8*slip + y*4.0, 22.0*y + k + t));
  float swash = 0.24*sin(1.9*slip + y*5.0) + 0.17*whorl + 0.34*(grain - 0.5);
  float w = p_width * profile * (0.89 + p_shear * swash);
  // Break up thin water at the tail rather than leaving a hairline on the axis.
  edge = max(edge, 0.028 + 0.065*(grain - 0.5) - w*1.6);
  float dist = abs(y) - w;
  float coast = max(dist, edge);
  if (p_pass < 0.5) {
    float stream = abs(y - 0.38*w*sin(slip)) - w*(1.45 + 0.32*p_shear*whorl);
    float filament = abs(abs(y) - w*(1.78+0.24*sin(slip*3.0))) - w*(0.16+0.21*whorl);
    float d = max(edge, min(stream, filament));
    vec3 wash = mix(c0, c1, smoothstep(-0.14, 0.15, dist + 0.055*whorl));
    float a = fillw(d, 0.38);
    if (EDGE > 0.2) a *= 0.58 + 0.4*grain;
    return vec4(inked(wash*p_shade, d*3.0), a);
  }
  if (p_pass < 1.5) {
    float vein = abs(y + w*(0.12 + 0.38*sin(1.6*slip + k + 0.6*whorl)));
    float salt = smoothstep(0.56, 1.0, abs(y)/max(0.01,w) + 0.22*whorl);
    float fold = 1.0 - smoothstep(0.0, 0.38*w+0.001, vein);
    vec3 color = mix(c0, c1, salt*0.63);
    color = mix(color, c2, 0.22*fold*grain);
    float depth = p_shade + (1.0-p_shade)*(salt*0.38 + fold*0.14);
    return vec4(inked(color*depth, coast*3.5), fillw(coast, 0.25));
  }
  // Reflected sky catches only the crests. The cross current keeps those
  // little strokes much flatter than the meander underneath them.
  float chop = sin(uv.y*34.0 + 1.7*sin(x*5.0 - t) - t + k);
  float gleam = vnoise(vec2(x*9.0 - t*1.3 + k, uv.y*16.0 + 0.5*t));
  float cut = max((0.72 - chop)*0.09, (0.54 - gleam)*0.46);
  float d = max(max(edge, abs(y) - w*2.55), max(cut, w*0.66 - abs(y)));
  return vec4(mix(c0, c1, smoothstep(0.5, 0.78, gleam)), fillw(d, 0.09));
}`,
});
