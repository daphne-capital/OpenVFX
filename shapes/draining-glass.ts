import { defineShape } from '../core/define.ts';

export const drainingGlass = defineShape({
  name: 'draining-glass',
  about: 'A tapered wet wall with a descending meniscus, buoyant air cells and sliding traces of film.',
  params: { pass: 0, breadth: 0.56, level: 0.9, time: 0, ripple: 0.032, columns: 5, radius: 0.072,
    rise: 2.6, runoff: 0.22, roundness: 0, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y;
  float a = abs(x);
  float t = p_time;
  float curve = 0.34 * p_roundness + 0.66 * smoothstep(0.85, 1.0, p_roundness);
  float w = p_breadth * (0.9 + 0.125 * y);
  float side = mix(w, sqrt(max(0.001, 0.81 - y*y)), curve);
  float nx = x / max(side, 0.15);
  float bend = sqrt(max(0.0, 1.0 - nx*nx));
  float base = -0.7 - 0.085 * bend;
  float edge = mix(max(a - w + 0.044, max(base - y, y - 0.79)), length(uv) - 0.89, curve);
  float wave = p_ripple * (sin(6.5*x + 18.0*t + 6.28*p_seed) + 0.45*sin(13.0*x - 29.0*t));
  float surface = -0.86 + 1.62 * p_level + wave + 0.04 * nx*nx;
  float dy = y - surface;
  float lip = 0.072 * bend;
  float pool = max(edge, dy - lip);
  float bowl = smoothstep(0.68, 1.0, curve);
  float r = length(uv);
  // Interference stripes follow the same draining front, curving back up at the sides.
  float stripe = (dy - 0.33*x*x + 0.06*sin(5.0*y + 4.0*x + 8.0*t)) / (0.34 + p_runoff);
  float band = fract(stripe);
  float film = max(edge, abs(dy - 0.33*x*x) - 0.78);
  float body = mix(pool, film, bowl);
  if (p_pass < 0.5) {
    float depth = clamp(0.18 - 0.44 * dy + 0.4 * nx*nx + 0.12*nx, 0.0, 1.0);
    vec3 water = mix(c0, c1, depth);
    water = mix(water, c2, 0.36 * smoothstep(0.45, 0.95, -nx));
    water = mix(water, mix(c2, c0, 0.5 + 0.45*nx), smoothstep(-0.012, 0.0, dy + lip));
    vec3 spectrum = mix(mix(c0, c1, smoothstep(0.0, 0.4, band)), c2, smoothstep(0.4, 0.72, band));
    spectrum = mix(spectrum, c0, smoothstep(0.72, 1.0, band));
    float d = body;
    float alpha = mix(0.82 + 0.17*depth, 0.28 + 0.59*r + 0.12*sin(6.283*band), bowl);
    if (EDGE < 0.2) alpha = 1.0;
    return vec4(inked(mix(water, spectrum, bowl), d*3.0), fillw(d, 0.2) * alpha);
  }
  if (p_pass < 1.5) {
    // Each lane has a different velocity. A stable cell key travels up with each bubble.
    float pitch = 1.45 * p_breadth / p_columns;
    float lane = floor(x / pitch + 0.5*p_columns);
    float phase = hash21(vec2(lane, p_seed * 29.0));
    float stepY = 0.265 + 0.15 * phase;
    float row = (y + 0.78 - U*p_rise*(0.8 + 0.34*phase)) / stepY + fract(phase*3.7 + lane*0.41);
    float pick = hash21(vec2(lane + p_seed*19.0, floor(row)));
    float bx = (lane + 0.5 - 0.5*p_columns + 0.11*sin(17.0*t + pick*19.0) + (phase - 0.5)*0.14) * pitch;
    vec2 q = vec2(x - bx, (fract(row) - 0.5) * stepY);
    float rad = min(0.37*pitch, 0.1) * (0.26 + 7.55*p_radius) * (0.57 + 0.53*pick) * smoothstep(-0.79, -0.57, y-q.y);
    float d = length(q) - rad;
    float rim = fillw(abs(d + 0.008) - max(0.009, rad*0.17), 0.035);
    float glint = fillw(length(q - vec2(-0.34,0.4)*rad) - 0.26*rad, 0.026);
    vec3 shade = mix(c1, c2, 0.21 + 0.18*q.y/max(rad,0.001));
    shade = mix(shade, c0, rim*(0.9 - 0.1*sin(38.0*(q.x - q.y))));
    shade = mix(shade, c2, glint);
    shade = inked(shade, d*4.0);
    float visible = max(body, max(d, max(-lane, lane - p_columns + 1.0) * 0.2 - 0.1));
    return vec4(shade, fillw(visible, 0.05) * step(0.007, rad));
  }
  if (p_pass < 2.5) {
    float meniscus = max(edge, abs(dy + lip) - 0.018);
    float strip = (nx + 1.0) * 3.5;
    float key = hash21(vec2(floor(strip), 11.0*p_seed));
    float slip = fract(t*(1.22 + 0.82*key) + 3.0*key);
    float bead = 0.74 - 1.59*slip;
    float dx = (fract(strip) - 0.5 - 0.12*sin(8.0*y + 13.0*key)) * side / 3.5;
    float h = y - bead;
    float trail = max(abs(dx) - (0.009 + 0.007*key), max(-h, h - p_runoff*(0.6 + key)));
    float drop = length(vec2(dx, h*0.78)) - 0.022 - 0.019*key;
    float streak = max(max(edge, -dy - lip), min(trail, drop));
    float d = min(meniscus, streak);
    vec3 wet = mix(c0, c1, smoothstep(0.0, 0.03, dx));
    wet = mix(wet, c2, max(fillw(meniscus + 0.009, 0.03), fillw(length(vec2(dx+0.009,h-0.013))-0.009,0.02)));
    float sheen = max(edge, abs(band - 0.73) * 0.5 - 0.032 * (1.0 - smoothstep(0.52, 0.72, abs(dy - 0.33*x*x))));
    float rim = abs(r - 0.875) - 0.025;
    float reflection = max(abs(r - 0.77) - 0.042, abs(x + 0.43) - 0.22);
    reflection = max(reflection, 0.31 - y);
    float skin = min(min(rim, reflection), max(sheen, abs(dy - 0.33*x*x) - 0.64));
    vec3 lustre = mix(c0, c2, max(fillw(reflection,0.08), 0.5 + 0.5*sin(3.0*x + 6.0*y)));
    return vec4(mix(wet, lustre, bowl), fillw(mix(d, skin, bowl), 0.055));
  }
  // Thick heel, narrow side lights and an elliptical rolled lip.
  float wall = max(abs(a - side + 0.014) - 0.019, max(y - 0.794, -0.74 - y));
  float heel = max(abs(y + 0.735 + bend*0.09) - 0.036, a - side);
  float neck = mix(p_breadth, 0.412, curve);
  float mouth = abs(length(vec2(x, (y - 0.8)*5.3)) - neck) / 3.7 - 0.016;
  float gleam = max(abs(nx + 0.795) * side - 0.019, abs(y - 0.27) - 0.35);
  float d = min(min(wall, heel), min(mouth, gleam));
  d = mix(d, abs(r - 0.903) - 0.012, bowl);
  vec3 glass = mix(c1, c0, 0.47 + 0.42*sin(6.3*nx + 1.5*y));
  glass = mix(glass, c2, max(fillw(gleam, 0.05), 0.8*fillw(d + 0.011, 0.035)));
  return vec4(glass, fillw(d, 0.06));
}`,
});
