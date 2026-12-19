import { defineShape } from '../core/define.ts';

export const bootLeather = defineShape({
  name: 'boot-leather-flex',
  about: 'Profile of a welted boot with a yielding quarter and pinched, tapering wrinkles.',
  params: { breadth: 0.34, height: 0.08, polish: 0.7, bias: 0, folds: 4, push: 0, pull: 0, part: 0 },
  glsl: `float leatherBox(vec2 q, vec2 halfSize, float corner) {
  vec2 a = abs(q) - halfSize + corner;
  return length(max(a, 0.0)) + min(0.0, max(a.x, a.y)) - corner;
}
float leatherBell(float t) {
  return exp(-t*t);
}
vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float y0 = p_height + p_bias * 0.45;
  float dy = y - y0;
  float spread = dy / (0.212 + 0.093 * p_push);
  float swell = exp(-spread * spread * (0.57 + 0.41 * spread * spread))
              * smoothstep(-0.48, -0.21, y) * (1.0 - smoothstep(0.44, 0.62, y));
  float cuff = -0.31;
  float stem = cuff + p_breadth;
  float back = cuff - p_breadth + 0.058 * leatherBell((y + 0.14) * 3.9) - 0.19 * p_push * swell;
  float front = stem - 0.046 * leatherBell(y * 3.6) + p_push * swell;
  float ankle = max(max(back - x, x - front), max(y - 0.724, -0.56 - y));
  float instep = -0.09 - 0.24 * smoothstep(stem - 0.1, 0.46, x);
  float toe = leatherBox(uv - vec2(0.10, -0.437), vec2(0.765, 0.166), 0.132);
  float vamp = max(max(back - x, x - 0.55), max(y - instep, -0.56 - y));
  float join = min(toe, vamp);
  float k = max(0.0, 0.13 - abs(join - ankle));
  float hide = min(join, ankle) - k*k / 0.52;
  float arch = 0.068 * leatherBell((x + 0.02) / 0.25);
  float base = -0.602 + arch + 0.052 * smoothstep(0.54, 0.88, x);
  float shaftX = (x - back) / (front - back);
  float seamX = back + 0.16 + 0.30 * p_push * swell + 0.064 * smoothstep(0.1, 0.68, y);
  if (p_part < 0.5) {
    float side = leatherBell((shaftX - 0.56) * 2.35);
    float foot = smoothstep(-0.55, -0.28, y);
    float grain = vnoise(uv * vec2(76.0, 102.0) + 20.0 * p_bias);
    float face = mix(foot, side, smoothstep(-0.47, -0.06, y));
    vec3 leather = mix(c1 * 0.72, c0, 0.16 + 0.76 * face);
    float quarter = 1.0 - smoothstep(-0.016, 0.0, x - seamX);
    leather = mix(leather, c1 * (0.72 + 0.26 * side), quarter);
    leather *= 0.87 + 0.2 * grain;
    float cap = x - 0.47 - 0.21 * (y + 0.4);
    leather = mix(leather, c1 * (0.7 + 0.24 * foot), 0.9 * smoothstep(-0.01, 0.01, cap));
    float shine = leatherBell((y + 0.342 + 0.36*(x-0.62)*(x-0.62)) * 33.0) * leatherBell((x-0.63)*6.6);
    float edge = leatherBell((shaftX - 0.77) * 8.0) * smoothstep(-0.32, -0.05, y);
    float dome = leatherBell((shaftX - 0.74) * 4.7) * leatherBell((dy - 0.068) * 8.5) * p_pull;
    leather = mix(leather, c2, p_polish * max(0.86 * shine + 0.49 * edge, 0.76 * dome));
    return vec4(inked(leather, hide * 1.8), fillw(hide, 0.17));
  }
  if (p_part < 1.5) {
    float welt = leatherBox(vec2(x - 0.09, y - base), vec2(0.81, 0.085), 0.051);
    float notch = 0.037 * smoothstep(0.25, 0.38, abs(fract(x * 8.5) - 0.5));
    float heel = leatherBox(vec2(x + 0.455, y + 0.72 - notch), vec2(0.231, 0.102), 0.025);
    float tread = leatherBox(vec2(x - 0.495, y - base + 0.079 - notch), vec2(0.359, 0.076), 0.043);
    float sole = min(welt, min(heel, tread));
    vec3 rubber = mix(c0 * 0.33, c1 * 0.69, smoothstep(-0.046, 0.05, y - base));
    float thread = stroke(y - base - 0.027, 0.019) * step(0.34, fract(12.0*x));
    return vec4(inked(mix(rubber, c2, thread), sole * 2.4), fillw(sole, 0.09));
  }
  if (p_part < 2.5) {
    float rimY = 0.706 + 0.036 * (x - cuff);
    float rim = leatherBox(vec2(x - cuff, y - rimY), vec2(p_breadth + 0.049, 0.112), 0.038);
    float seam = min(abs(x - seamX), abs(x - 0.47 - 0.21 * (y + 0.4)));
    float piping = max(seam - 0.019, max(hide + 0.019, base + 0.075 - y));
    float stitch = step(0.38, fract(11.0*y + 0.25));
    vec3 thread = mix(c1 * 0.48, c0, stitch);
    vec3 band = mix(c1 * 0.7, c0, 0.33 + 0.58 * leatherBell((x - cuff) * 5.0));
    band = mix(band, c2, stroke(y - rimY + 0.063, 0.024));
    band *= 1.0 - 0.51 * stroke(y - rimY - 0.059, 0.031);
    return vec4(inked(mix(thread, band, fillw(rim, 0.1)), rim * 2.2), fillw(min(piping, rim), 0.045));
  }
  // Each fold is pinned at the quarter seam. Its free end travels with the bulge.
  float along = clamp((x - seamX) / max(0.18, front - seamX), 0.0, 1.0);
  float shade = 0.0;
  float lit = 0.0;
  for (int i = 0; i < 6; ++i) {
    float f = float(i);
    if (f < p_folds) {
      float row = (f + 0.5) / p_folds - 0.5;
      float tilt = sin(2.6*f + p_bias*19.0);
      float line = y0 + row * (0.46 + 0.16 * p_pull * along) + 0.071 * tilt * (along - 0.5);
      line -= (0.066 + p_bias * 0.36) * sin(3.14159 * along) * (1.0 - p_pull * 0.77);
      float span = clamp(4.0 * along * (1.0 - along), 0.0, 1.0);
      float pinch = span * (1.0 - 0.46 * p_pull) * (1.0 + 0.19 * tilt);
      float w = min(0.046, 0.145 / p_folds) * pinch;
      shade = max(shade, fillw(abs(y - line) - w, 0.026) * smoothstep(0.0, 0.13, span));
      lit = max(lit, fillw(abs(y - line - w * 1.35) - 0.54 * w, 0.02) * smoothstep(0.0, 0.32, span));
    }
  }
  vec3 crease = mix(c1 * 0.32, c0, 0.25 * along);
  crease = mix(crease, c2, lit * (0.65 + 0.3 * p_polish));
  float coverage = min(fillw(hide + 0.015, 0.06), max(shade, lit));
  return vec4(crease, EDGE < 0.2 ? step(0.5, coverage) : coverage);
}`,
});
