import { defineShape } from '../core/define.ts';

export const doorstepWater = defineShape({
  name: 'doorstep-water',
  about: 'An irregular pool with a wavy image of a bright doorway or sunlit clouds.',
  params: { pass: 0, breeze: 0.065, waves: 6, opening: 0.32, drift: 0, clouds: 0, shine: 0.46, cycles: 3 },
  glsl: `float billows(vec2 q) {
  float d = length(q) - 0.26;
  d = min(d, length(q - vec2(-0.26, 0.06)) - 0.16);
  d = min(d, length(q - vec2(0.26, 0.015)) - 0.19);
  d = min(d, length(q - vec2(0.45, 0.09)) - 0.105);
  return max(d, q.y - 0.165);
}
vec4 shape(vec2 uv) {
  float t = U * 6.2831853;
  float seed = PLAY * 6.2831853;
  float x = uv.x, y = uv.y;
  float a = atan(y, x + 0.0001);
  float shore = length(uv) - 0.79 - 0.055*sin(5.0*a + seed) - 0.038*cos(8.0*a)
              - 0.027*sin(13.0*a - seed) - 0.016*sin(21.0*a + seed);
  float phase = y * p_waves * 3.14159 + 1.4*x + sin(4.0*x - t + seed) + t*p_cycles;
  float gust = 0.72 + 0.28*sin(4.5*x + seed - t);
  float swell = sin(phase) + 0.42*sin(phase*2.0 + 5.0*x + t);
  float bend = p_breeze * gust * swell;
  float wet = fillw(shore + 0.042, 0.14);
  if (p_pass < 0.5) {
    vec3 water = mix(c0, c1, smoothstep(-0.84, 0.82, y + bend*2.0 + 0.19*cos(phase)));
    water = mix(water, c2, 0.62 * fillw(abs(shore+0.038)-0.016, 0.06));
    return vec4(inked(water, shore), fillw(shore, 0.22));
  }
  if (p_pass < 1.5) {
    vec2 q = vec2(x - p_drift + bend*0.78, y + bend * 0.46);
    float side = abs(q.x) - p_opening*(1.0 - 0.18*q.y);
    float door = max(side, abs(q.y - 0.07) - 0.595);
    float trim = max(abs(door - 0.068)-0.021, q.y-0.66);
    float pane = max(max(q.y + 0.012, -0.445-q.y), abs(q.x)-p_opening*0.83);
    float bars = min(abs(q.x)-0.035, abs(q.y+0.22)-0.043);
    vec3 light = mix(c0, c2, smoothstep(-0.54, 0.75, q.y)*0.66);
    light = mix(light, mix(c2, c0, fillw(bars, 0.08)), fillw(pane, 0.12));
    float knob = length((q - vec2(-p_opening*0.69,0.135))*vec2(1.0,0.68))-0.045;
    light = mix(light, c1, fillw(min(knob,max(abs(q.y-0.56)-0.024, side)), 0.07));
    float frame = fillw(min(door,trim), 0.1);
    light = mix(light, c1, fillw(trim, 0.06));
    vec2 h = q - vec2(0.1*sin(t+seed), -0.09) + vec2(0.82*bend, 0.55*bend);
    h.y += 0.025*sin(phase + 2.0*x) * gust;
    h.x *= 0.35 / p_opening;
    float cloud = min(billows(h), billows((h - vec2(-0.29,0.44))*1.65)*0.61);
    vec3 sky = mix(c2, c0, smoothstep(-0.22, 0.09, h.y + 0.07*cos(phase)));
    float cloudMask = fillw(cloud, 0.16);
    float coverage = mix(frame, cloudMask, p_clouds);
    vec3 reflected = mix(light, sky, p_clouds*cloudMask/max(coverage, 0.001));
    return vec4(reflected, wet*coverage);
  }
  float breaks = cos(10.0*x + sin(y*24.0) - t*2.0 + seed);
  float highlights = 1.0-cos(phase) + 0.35*(1.0-breaks);
  float ridge = fillw(highlights - 0.56*p_shine, 0.2);
  return vec4(mix(c1,c0,0.57 + 0.43*breaks), ridge*wet);
}`,
});
