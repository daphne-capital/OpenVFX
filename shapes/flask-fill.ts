import { defineShape } from '../core/define.ts';

// The cut foot, shoulder and bore are common to the glass and its contents.
const vessel = `
float flaskWall(vec2 q) {
  float bulb = length(vec2(q.x / p_breadth, q.y + 0.405)) - 0.545;
  float bore = max(abs(q.x) - p_neck, max(q.y - 0.346, -q.y - 0.28));
  float join = max(0.0, 0.09 - abs(bulb - bore));
  return max(min(bulb, bore) - join * join / 0.36, -q.y - 0.898);
}`;

export const flaskGlass = defineShape({
  name: 'flask-fill-glass',
  about: 'Hollow round flask with a rolled rim, broad foot and curved window reflections.',
  params: { breadth: 1, neck: 0.146, gleam: 0 },
  glsl: `${vessel}
vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float wall = flaskWall(uv);
  float edge = abs(wall + 0.019) - max(0.034, PIXEL * 0.74);
  float lip = length(max(abs(vec2(x, uv.y - 0.344)) - vec2(p_neck + 0.031, 0.017), 0.0)) - 0.032;
  float mouth = length(vec2(uv.x / (p_neck + 0.02), (uv.y - 0.364) / 0.022)) - 1.0;
  float stop = max(x - 0.246 * p_breadth, abs(uv.y + 0.861) - 0.017);
  vec2 ball = vec2(uv.x / p_breadth, uv.y + 0.405);
  float reflection = max(abs(length(ball) - 0.447) - 0.023, abs(ball.y - 0.184) - 0.123);
  reflection = max(reflection, ball.x);
  float glint = length((ball - vec2(-0.302, 0.335)) * vec2(0.85, 1.35)) - 0.029;
  float flank = max(abs(length(ball) - 0.469) - 0.012, abs(ball.y + 0.164) - 0.15);
  flank = max(flank, -ball.x);
  float shine = min(min(reflection, glint), flank);
  float d = min(min(edge, lip), min(shine, stop));
  vec3 glass = mix(c1, c0, smoothstep(-0.045, 0.012, wall));
  glass = mix(glass, c2, 0.86 * smoothstep(0.05, 0.48, -ball.x + ball.y * 0.32));
  if (lip < 0.0) {
    glass = mix(c1, c2, smoothstep(0.296, 0.37, uv.y));
    glass = mix(glass, c1, fillw(mouth * 0.022, 0.035));
  }
  glass = mix(glass, c2, fillw(shine, 0.04));
  glass = mix(glass, c2, 0.68 * exp(-320.0 * pow(abs(uv.y - p_gleam), 2.0)));
  return vec4(inked(glass, d * 2.65), fillw(d, 0.06));
}`,
});

export const flaskPool = defineShape({
  name: 'flask-fill-pool',
  about: 'Liquid with a rippled elliptical meniscus and a refracted band along the foot.',
  params: { breadth: 1, neck: 0.146, level: -0.4, wave: 0.03, phase: 0 },
  glsl: `${vessel}
vec4 shape(vec2 uv) {
  float inside = flaskWall(uv) + 0.051;
  float x = uv.x / p_breadth;
  float r = abs(x);
  float wave = p_wave * (sin(r * 26.0 - p_phase) * 0.64 + sin(x * 9.0 + p_phase * 0.43) * 0.36);
  float depth = p_level - uv.y + wave;
  float span = sqrt(max(0.0001, 0.494 * 0.494 - (p_level + 0.405) * (p_level + 0.405)));
  float surface = 0.052 * sqrt(max(0.0, 1.0 - x * x / (span * span + 0.001)));
  float d = max(inside, -depth - surface);
  vec3 fluid = mix(c0, c1, smoothstep(0.03, 0.46, depth + 0.55 * r));
  float caustic = abs(length(vec2(x - 0.043, uv.y + 0.356)) - 0.427);
  fluid = mix(fluid, c2, 0.56 * fillw(caustic - 0.022, 0.05) * smoothstep(0.51, 0.76, -uv.y));
  fluid = mix(fluid, c2, 0.85 * fillw(abs(depth) - surface, 0.07));
  fluid = mix(fluid, c0, fillw(abs(depth) - surface * 0.52, 0.045) * 0.68);
  float impact = abs(length(vec2(x, depth * 3.6)) - (0.098 + 0.041 * sin(p_phase))) - 0.017;
  fluid = mix(fluid, c2, fillw(impact, 0.04) * smoothstep(0.0, 0.012, p_wave));
  return vec4(inked(fluid, d * 3.0), fillw(d, 0.11));
}`,
});

export const flaskThread = defineShape({
  name: 'flask-fill-thread',
  about: 'A curved pouring filament narrows through the mouth and pinches into a last drop.',
  params: { bend: 0.36, thickness: 0.034, phase: 0, head: -0.4, tail: 0.92, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = clamp(uv.y, p_head, p_tail);
  float bend = max(0.0, (y - 0.33) / 0.56);
  float x = uv.x + p_bend * bend * bend + 0.009 * p_motion * sin(12.0 * y + p_phase);
  float run = sin(24.0 * y + p_phase);
  float swell = pow(max(0.0, run), 6.0) * p_motion;
  float w = max(max(0.0001, PIXEL * 0.89), p_thickness * (0.81 + 0.53 * bend + 0.28 * swell));
  float strand = length(vec2(x, uv.y - y)) - w;
  float drop = length(vec2(x, (uv.y - p_head) * 0.87)) - p_thickness * 1.48;
  float d = min(strand, drop);
  vec3 syrup = mix(c1, c0, smoothstep(-1.0, 0.2, -x / w));
  syrup = mix(syrup, c2, fillw(abs(x + w * 0.18) - w * (0.47 + swell * 0.18), 0.022));
  float a = max(fillw(d, 0.045), 0.38 * EDGE * halo(max(d, 0.0), 1.6 * w));
  return vec4(inked(syrup, d * 5.0), a);
}`,
});

export const flaskFoam = defineShape({
  name: 'flask-fill-foam',
  about: 'Little air pockets caught under the surface, breaking around the pour point.',
  params: { breadth: 1, neck: 0.146, level: -0.4, phase: 0, count: 6 },
  glsl: `${vessel}
vec4 shape(vec2 uv) {
  float d = 1.0;
  float glint = 1.0;
  for (int i = 0; i < 8; i++) {
    float n = float(i);
    if (n < p_count) {
      float seed = fract(0.618 * n + PLAY);
      float t = fract(p_phase * (0.75 + 0.4 * seed) + seed);
      float x = (0.065 + 0.31 * seed) * (0.74 + 0.26 * t) * p_breadth;
      vec2 q = uv - vec2(mod(n, 2.0) < 1.0 ? -x : x, mix(-0.83, p_level + 0.021, t));
      float size = (0.023 + 0.025 * seed) * sin(3.14159 * t);
      d = min(d, abs(length(q) - size) - size * 0.29);
      glint = min(glint, length(q + vec2(0.5, -0.44) * size) - 0.5 * size);
    }
  }
  float clip = max(flaskWall(uv) + 0.062, uv.y - p_level);
  float mask = max(clip, min(d, glint));
  return vec4(mix(c0, c1, fillw(glint, 0.024)), fillw(mask, 0.022));
}`,
});
