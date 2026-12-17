import { defineShape } from '../core/define.ts';

export const mistSurface = defineShape({
  name: 'mist-surface',
  about: 'Rippling shallows or a row of pitched roofs with lit dormers under the fog.',
  params: { town: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  if (p_town > 0.5) {
    float x = 2.7 * uv.x;
    float house = floor(x + 0.5);
    float local = x - house;
    float y = uv.y + 0.065 * abs(house) - 0.12 * sin(11.0 * house + PLAY * 5.0);
    float slope = y + 1.36 * abs(local) - 0.53;
    float stack = max(abs(local - 0.24) - 0.061, abs(y - 0.35) - 0.28);
    float roof = max(slope, -y - 0.18);
    float wall = max(abs(local) - 0.46, max(y - 0.01, -uv.y - 0.73));
    float d = max(min(min(roof, stack), wall), abs(x) - 2.47);
    float pane = max(abs(abs(local) - 0.19) - 0.059, abs(y + 0.31) - 0.09);
    vec3 tile = mix(c0, c1, 0.27 + 0.4 * step(0.0, local));
    vec3 col = mix(c0, tile, fillw(roof, 0.12));
    col = mix(col, c2, max(fillw(pane, 0.06), stroke(slope, 0.053)));
    return vec4(inked(col, 2.8*d), fillw(d, 0.15));
  }
  float t = 6.2831853 * U * p_motion;
  vec2 q = vec2(uv.x, uv.y * 1.46);
  float wave = sin(q.y*27.0 + t + PLAY*6.0 + sin(q.x*9.0 - t));
  float shore = length(q) - 0.88 + 0.018*wave;
  float streak = vnoise(vec2(q.x*7.0 + sin(t), q.y*24.0 + 0.26*wave) + PLAY*7.0);
  float light = smoothstep(0.65, 0.96, streak) * (0.36 + 0.36*wave);
  vec2 pool = (q - vec2(-0.32, -0.19)) * vec2(1.0, 1.48);
  float rings = abs(length(pool) - 0.22 - 0.04*sin(t));
  float rim = max(stroke(rings, 0.034), stroke(abs(rings - 0.1), 0.017));
  vec3 col = mix(c0, c1, 0.07 + 0.46*streak);
  col = mix(col, c2, max(light, rim * (0.58 + 0.42*cos(pool.y*9.0))));
  return vec4(inked(col, 2.5*shore), fillw(shore, 0.22));
}`,
});

export const lakeWisp = defineShape({
  name: 'lake-wisp',
  about: 'A soft bank that splits into curling ribbons as the air warms.',
  params: { phase: 0, curl: 1, drift: 1, thickness: 1, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853 * (p_motion*U + p_phase);
  float x = uv.x * 1.18 - p_drift*0.085*sin(t);
  float arch = sin(8.0*x - t + p_phase*10.0);
  float y = uv.y * 1.46 - p_curl*(0.125*arch + 0.065*sin(15.0*x + t));
  vec2 field = vec2(x*4.8 - p_drift*sin(t), y*2.2 + 0.43*cos(t));
  float cloud = fbm(field + vec2(13.0*p_phase, 9.0*PLAY));
  float height = (0.16 + 0.56*cloud) * p_thickness;
  float d = length(vec2(0.91*x, y)) - height - 0.22 + x*x*0.15;
  d = max(d, length(vec2(x, y * 0.76)) - 0.83);
  float crest = smoothstep(-0.18, 0.56, y + cloud*0.34);
  vec3 col = mix(c0, c1, crest);
  col = mix(col, c2, smoothstep(0.58, 0.81, cloud + y*0.22));
  if (EDGE < 0.2) {
    float seam = abs(y + 0.1 - 0.06*sin(13.0*x+t)) - 0.04;
    col = mix(col, c2, fillw(seam, 0.12)*smoothstep(0.34, 0.58, cloud));
    return vec4(inked(col, 3.0*d), fill(d));
  }
  float a = (1.0 - smoothstep(-0.4, 0.12, d)) * (0.41 + 0.54*cloud);
  return vec4(col, a);
}`,
});
