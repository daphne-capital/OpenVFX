import { defineShape } from '../core/index.ts';

// Each instrument samples the same air column before measuring its own lines.
export const cockpitGlass = defineShape({
  name: 'cockpit-glass',
  about: 'Flight instruments seen through a rising, uneven sheet of hot air.',
  params: { part: 0, phase: 0, heat: 0.04, frequency: 19, weight: 0.017, bank: 0.1, level: 0.6, bars: 8, pitch: 0, haze: 0.1 },
  glsl: `
float cockpitBox(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}
float cockpitLine(vec2 p, vec2 a, vec2 b) {
  vec2 v = b - a;
  return length(p - a - v * clamp(dot(p - a, v) / dot(v, v), 0.0, 1.0));
}
vec4 shape(vec2 uv) {
  float t = p_phase + PLAY * 6.2831853;
  float front = uv.y * p_frequency - 3.0*t + 1.8*sin(5.0*uv.x + t);
  float air = 0.52 + 0.48*cos(6.0*uv.x + 1.7*uv.y - t);
  // Keep closely spaced waves from folding adjacent gauge segments over each other.
  float bend = p_heat / (1.0 + 0.32*p_heat*p_frequency);
  vec2 p = uv + bend * air * vec2(0.72*sin(front) + 0.28*sin(1.6*front + 2.0*uv.x - 0.2*t),
      0.34*cos(front + 4.0*uv.x) + 0.28*sin(13.0*uv.x - 2.0*t));
  float w = max(p_weight * (EDGE < 0.2 ? 1.18 : 1.0), PIXEL*0.62);
  float d = 1.0;
  vec3 col = c0;
  vec2 q = vec2(abs(p.x), p.y);
  if (p_part < 0.5) {
    // Graduated bank arc, with longer marks every thirty degrees.
    float r = length(q);
    float a = atan(q.x, q.y + 0.00001);
    float tick = floor(a / 0.2617994 + 0.5);
    float major = 1.0 - mod(tick, 2.0);
    float len = 0.034 + 0.033*major;
    float arc = max(abs(r - 0.518) - w*0.94, a - 1.365);
    float mark = cockpitBox(vec2((a - tick*0.2617994)*r, r - 0.518 - 0.5*len), vec2(w*0.8, len*0.5));
    d = min(arc, max(mark, a - 1.38));
    float pointer = max(abs(a - abs(p_bank))*0.45 - (r - 0.412)*0.66, max(0.416-r, r-0.496));
    if (p.x*p_bank >= 0.0 && pointer < d) { d = pointer; col = c1; }
    else { col = mix(c0, c2, 0.54*major); }
  } else if (p_part < 1.5) {
    // Split horizon and two shorter pitch rungs above and below it.
    vec2 h = rot2(p_bank) * p;
    h = vec2(abs(h.x), h.y - p_pitch);
    float row = clamp(floor(h.y/0.145 + 0.5), -2.0, 2.0);
    float y = h.y - row*0.145;
    float edge = 0.45 - 0.109*abs(row);
    float inside = abs(row) < 0.5 ? 0.297 : 0.105;
    float rung = max(abs(y) - w*(1.3 - 0.22*abs(row)), max(inside-h.x, h.x-edge));
    float hook = cockpitBox(vec2(h.x-edge, y+sign(row)*0.021), vec2(w*0.72, 0.036));
    d = min(rung, hook);
    col = abs(row) < 0.5 ? c1 : (row > 0.0 ? c0 : c2);
  } else if (p_part < 2.5) {
    // The fixed aircraft reference has bent wings and a hollow aiming pip.
    float wing = min(cockpitLine(q, vec2(0.087,0.0), vec2(0.14,-0.075)),
                     cockpitLine(q, vec2(0.14,-0.075), vec2(0.19,0.0)));
    wing = min(wing, cockpitLine(q, vec2(0.19,0.0), vec2(0.303,0.0)));
    float pip = abs(length(q)-0.055) - w;
    d = min(pip, wing - w*1.25);
    col = pip < wing - w*1.25 ? c1 : c0;
  } else if (p_part < 3.5) {
    // Paired engine tapes with opposing inward readout bugs.
    float stepY = 0.82 / p_bars;
    float i = clamp(floor((p.y + 0.41)/stepY), 0.0, p_bars-1.0);
    float y = (i+0.5)*stepY - 0.41;
    float reading = p.x > 0.0 ? p_level : 1.14 - p_level*0.78;
    float value = (i+0.5)/p_bars;
    float filled = 1.0 - step(reading, value);
    float bar = cockpitBox(vec2(q.x-0.747, p.y-y), vec2(0.035+0.042*filled, stepY*0.315));
    float rail = cockpitBox(vec2(q.x-0.875,p.y), vec2(0.72*w,0.438));
    float cap = cockpitBox(vec2(q.x-0.812,abs(p.y)-0.44), vec2(0.075,0.8*w));
    float bug = max(abs(p.y-(reading-0.5)*0.82) - (0.655-q.x)*0.78, max(0.572-q.x,q.x-0.655));
    d = min(min(rail, cap), min(bug, bar));
    col = d == bug ? c2 : (d == bar ? mix(c1, c0, filled) : c1);
  } else if (p_part < 4.5) {
    float cell = clamp(floor(p.x/0.15 + 0.5),-2.0,2.0);
    vec2 lamp = vec2(p.x-cell*0.15,p.y+0.495);
    float lens = cockpitBox(lamp, vec2(0.057,0.039)) - 0.006;
    float shine = smoothstep(0.1,0.95,cos(t*2.0-cell*0.92));
    col = mix(c0, c1, shine);
    if (abs(lamp.y-0.019) < 0.009 && abs(lamp.x) < 0.042) col = c2;
    d = lens;
  } else {
    // Broken caustics mark the crests of the rising air, not another dial.
    float x = p.x - 0.46*sin(t + p.y*1.7);
    float crest = abs(sin(front*0.5))*2.0/p_frequency;
    float span = 1.0 - smoothstep(0.18,0.83,abs(x));
    float rim = 1.0 - smoothstep(0.26,0.69,abs(p.y));
    float strength = p_haze * air * span * rim * (1.0-smoothstep(0.73,0.95,abs(p.x)));
    d = crest - w*strength;
    col = mix(c0,c1,air);
    if (EDGE < 0.2) return vec4(col, fillw(d,0.03)*step(0.24,strength));
    return vec4(col, strength * (0.56*halo(crest,0.06) + 0.44*fillw(d,0.03)));
  }
  float body = fillw(d, 0.04);
  float bloom = EDGE > 0.2 ? 0.32*halo(max(d,0.0),0.058) : 0.0;
  return vec4(col, max(body,bloom));
}`,
});
