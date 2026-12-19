import { defineShape } from '../core/define.ts';

// A panoramic camera plate. Everything moving in the picture uses the same source
// clock, including the water, so the decoder can repeat one frame exactly.
export const relayView = defineShape({
  name: 'relay-view',
  about: 'Harbour skyline, setting sun and reflected lights in a stalled transmission.',
  params: { frame: 0, damage: 0, grain: 12, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / 0.88;
  vec2 packet = floor((q + 1.0) * p_grain * vec2(0.84, 0.56));
  float lost = hash21(packet + p_seed);
  float band = hash21(vec2(packet.y, p_seed));
  float shift = step(0.81, lost) * (lost - 0.88) * 1.7 + step(0.83, band) * (band - 0.9);
  q.x += p_damage * shift;
  float sea = 1.0 - step(-0.19, q.y);
  float ripple = hash21(vec2(floor(q.y * 120.0), floor(p_frame * 40.0)));
  q.y = abs(q.y + 0.19) - 0.19;
  q.x += sea * (ripple - 0.5) * 0.084;
  q.x += p_frame;
  vec2 sun = (q - vec2(0.24,0.28)) * vec2(1.73,1.0);
  float d = length(sun);
  vec3 sky = mix(c0 * 0.82, c1, clamp(1.08 - q.y * 1.43, 0.0, 1.0));
  sky = mix(sky, c2, 0.45 * halo(max(0.0,d - 0.39),0.42));
  sky = mix(sky, c2, fillw(d - 0.4, 0.09));
  float farX = floor(q.x * 15.0);
  float farY = hash21(vec2(farX, p_seed)) * 0.37 - 0.08;
  sky = mix(sky, c0 * 0.86, 1.0-step(farY,q.y));
  float house = floor(q.x * 8.0);
  float roof = 0.43 * hash21(vec2(house, p_seed + 1.7)) - 0.13;
  float near = 1.0 - step(roof, q.y);
  vec2 lights = (q + 1.0) * vec2(40.0, 19.0);
  float windowLit = step(0.64, hash21(floor(lights) + p_seed)) * step(0.54, fract(lights.x)) * step(0.58, fract(lights.y));
  sky = mix(sky, mix(c0 * 0.15, c1, windowLit * 0.85), near);
  float x = abs(q.x + 0.39);
  float tower = max(x - (0.054 - q.y * 0.068), q.y - 0.54);
  tower = min(tower, max(x - 0.083, abs(q.y - 0.405) - 0.041));
  tower = min(tower, max(x - 0.006, q.y - 0.74));
  sky = mix(sky, c0 * 0.13, fillw(tower,0.024));
  sky = mix(sky, c2, fillw(max(x - 0.062,abs(q.y - 0.408) - 0.013),0.02));
  sky *= 1.0 - sea * (0.22 + 0.45 * ripple);
  sky = mix(sky, mix(c1,c2,band), step(0.9,lost) * p_damage * 0.54);
  sky *= 0.91 + 0.09 * cos(uv.y * 176.0);
  float border = max(abs(uv.x),abs(uv.y)) - 0.88;
  return vec4(inked(sky, border * 3.0), fillw(border,0.02));
}`,
});

export const relayMarks = defineShape({
  name: 'relay-marks', about: 'Viewfinder corners, a pause tally and a channel strength meter.',
  params: { lock: 1, seed: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 m = vec2(0.936,0.89) - abs(uv);
  float bracket = max(max(-m.x,-m.y),min(max(m.x-0.012,m.y-0.14), max(m.y-0.02,m.x-0.088)));
  vec2 t = uv - vec2(-0.763,0.68);
  float tag = max(abs(t.x)-0.103,abs(t.y)-0.116);
  float pause = max(abs(abs(t.x)-0.031)-0.015, abs(t.y)-0.064);
  float play = max(-t.x-0.029,abs(t.y)+t.x-0.046);
  vec3 icon = mix(c1 * 0.16, c2, fillw(mix(play,pause,p_lock),0.03));
  vec2 b = vec2((uv.x - 0.605) * 19.0,uv.y-0.59);
  float meter = max(max(-b.x,b.x-4.96),max(abs(fract(b.x)-0.5)-0.34,max(-b.y,b.y-0.048-0.034*floor(b.x))));
  vec3 bars = mix(c0,c2,step(floor(b.x),1.0 + floor(p_seed*2.0)));
  float a = max(fillw(bracket,0.018),max(fillw(tag,0.05),fillw(meter,0.03)));
  return vec4(tag < 0.0 ? icon : (meter < 0.0 ? bars : c2),a);
}`,
});

export const relayStrip = defineShape({
  name: 'relay-strip', about: 'A caption backing with displaced rows and strips of decoder noise.',
  params: { stepId: 0, tear: 0.1, noise: 0, seed: 0, bright: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float row = floor((uv.y+1.0) * 7.0);
  float h = hash21(vec2(row + p_seed, p_stepId));
  float x = uv.x + (h-0.5) * p_tear * 1.8;
  float d = max(abs(x)-0.85,abs(uv.y)-0.84);
  float edge = max(abs(x)-0.85,abs(uv.y+0.78)-0.06);
  vec3 base = mix(c0 * 0.14, (c1 + c2) * 1.12, p_bright);
  vec3 plate = mix(base,c1,fillw(edge,0.04));
  plate = mix(plate,c2,step(0.799,abs(x)));
  if (p_noise > 0.5) {
    float digit = hash21(vec2(floor(x*12.0) + p_stepId,row + p_seed));
    float bits = step(0.68,h) * step(0.56,digit);
    float line = abs(fract((uv.y+1.0)*7.0) - 0.5) - 0.26;
    return vec4(mix(c1,c2,step(0.79,digit)), bits * fillw(max(d,line),0.024));
  }
  return vec4(inked(plate,d*2.0),fillw(d,0.05));
}`,
});
