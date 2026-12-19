import { defineShape } from '../core/define.ts';

// The closest lamp in each row and its neighbours contribute to the same patch of mist.
export const midwayStrand = defineShape({
  name: 'midway-strand',
  about: 'A string of coloured bulbs seen through pools of scattered light.',
  params: { count: 12, sag: 0.4, bulb: 0.04, far: 0, mist: 1, phase: 0, chase: 1, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float n = p_count - 1.0;
  float cell = (uv.x / 0.82 + 1.0) * n * 0.5;
  float nearest = floor(cell + 0.5);
  float wave = 6.2831853 * U;
  float drum = p_motion * sin(wave + p_phase);
  vec3 tint = vec3(0.0);
  float weight = 0.0;
  for (int j = -1; j <= 1; j++) {
    float i = nearest + float(j);
    float onString = step(0.0, i) * step(i, n);
    float x = 2.0 * i / n - 1.0;
    float y = mix(-0.07 + 0.18*x, 0.12 - 0.27*x, p_far) - p_sag * (1.0 - x*x);
    float id = mod(i + p_far, 3.0);
    vec3 bulb = id < 0.5 ? c0 : (id < 1.5 ? c1 : c2);
    float blink = mix(0.5, 0.5 + 0.5*cos(i*1.52 + p_phase - 2.0*wave), p_motion);
    float power = 1.0 - p_chase * (1.0 - blink) * 0.65;
    float radius = p_bulb * (0.9 + 0.18 * hash21(vec2(i, PLAY))) * (0.8 + power*0.2);
    vec2 off = uv - vec2(0.82*x, y);
    float r = length(off * vec2(1.0, 0.87));
    float fog = p_mist * (0.81 + 0.18 * sin(5.5*x + drum*2.0 + p_phase));
    float glow = halo(r, radius * (2.3 + fog));
    float hot = fillw(r - radius, radius);
    float a = (hot * 0.72 + 0.33 * glow * fog) * power * (1.0 - p_far*0.35);
    if (EDGE < 0.2) {
      float d = r - max(radius * (1.0 + fog*0.24), PIXEL * 0.78);
      a = fillw(d, radius);
      bulb = inked(bulb * (0.48 + 0.52*power), d * 4.0);
    }
    a *= onString;
    tint += mix(bulb, c2, hot * 0.32) * a;
    weight += a;
  }
  return vec4(tint / max(weight, 0.0001), min(weight, 1.0));
}`,
});

export const midwayWheel = defineShape({
  name: 'midway-wheel',
  about: 'A distant circle of chasing lights with dotted spokes and a luminous hub.',
  params: { radius: 0.45, phase: 0, motion: 1, mist: 1, chase: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = (uv - vec2(-0.16, 0.24)) / p_radius;
  float r = length(q);
  float angle = atan(q.y, q.x + 0.00001) / 6.2831853 + p_phase;
  float sector = angle*12.0 - U*p_motion;
  float i = floor(sector + 0.5);
  float arc = (sector - i)*0.5235988;
  float rim = length(vec2(r - 1.0, arc));
  float midway = length(vec2(r - 0.93, (fract(sector) - 0.5)*0.49));
  float spoke = length(vec2(r - clamp(floor(4.0*r + 0.5), 1.0, 3.0)*0.25, arc*r));
  float d = min(min(rim, midway*1.45), min(spoke*1.55, r*0.56));
  float chase = 0.5 + 0.5*cos((i + U*p_motion)*1.5707963);
  float power = 1.0 - 0.53*p_chase*chase*smoothstep(0.10, 0.34, r);
  vec3 col = mix(c0, c1, smoothstep(0.74, 0.91, r));
  if (midway*1.45 < rim && r > 0.82) col = c2;
  if (r < 0.16) col = c2;
  float size = 0.071 + 0.035*power;
  float a = (0.55 * fillw(d-size, size) + 0.27*p_mist*halo(d, 0.23)) * power;
  if (EDGE < 0.2) {
    a = fillw(d - max(size, PIXEL*0.7/p_radius), size);
    col *= 0.52 + power*0.38;
  }
  return vec4(col, a);
}`,
});

export const midwayFog = defineShape({
  name: 'midway-fog',
  about: 'Coloured banks of drifting fog interrupted by narrow wisps.',
  params: { mist: 1, drift: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 st = uv * vec2(2.1, 4.6) + vec2(p_drift, p_phase);
  float cloud = vnoise(st) * 0.65 + 0.35*vnoise(st*2.3 + vec2(0.0, p_drift));
  float edge = length(uv * vec2(1.0, 1.12));
  float mask = 1.0 - smoothstep(0.48, 0.99, edge);
  float a = mask * (0.08 + 0.38*cloud) * p_mist;
  vec3 col = mix(c0, c1, smoothstep(0.32, 0.86, cloud));
  if (EDGE < 0.2) {
    float x = uv.x - p_drift*0.16;
    float y = uv.y + 0.05*sin(x*5.0 + p_phase) + 0.05*(cloud - 0.5);
    float upper = length(vec2((x + 0.32)*0.18, y - 0.08)) - 0.065*p_mist;
    float lower = length(vec2((x - 0.18)*0.22, y + 0.32)) - 0.052*p_mist;
    a = fillw(min(upper, lower), 0.045);
    col = mix(c0, c1, 0.52 + 0.35*cloud);
  }
  return vec4(col, a);
}`,
});
