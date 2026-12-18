import { defineShape } from '../core/index.ts';

// The same bent polar coordinates drive the slipstream, sand and loose grains.
// Sampling the grain field in the rotating plane keeps the grains stuck to the arm.
export const siltSpiral = defineShape({
  name: 'silt-spiral',
  about: 'A tilted spiral of sediment with a scalloped lip and a fringe of loose grains.',
  params: { phase: 0, arms: 2, curl: 1, breadth: 1, pitch: 0.7, grit: 1, layer: 0, open: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, (uv.y - 0.14 * uv.x) / p_pitch);
    float r = length(q);
    float a = atan(q.y, q.x + 0.00001) - p_phase;
    vec2 world = vec2(cos(a), sin(a)) * r;
    float rad = r + 0.034 * sin(3.0*a + 5.0*r) * r;
    float turn = a + p_curl * (1.0 - rad) * 6.2831853 + 0.14 * sin(8.0*rad + PLAY*6.28);
    float wave = turn * p_arms;
    float slope = 6.2831853 * p_curl * rad;
    float crossArm = atan(sin(wave), cos(wave)) * rad / (p_arms * sqrt(1.0 + slope*slope));
    float t = clamp((rad - 0.075) / 0.79, 0.0, 1.0);
    float leaf = pow(max(0.0, sin(t * 3.14159265)), 0.72) * (0.58 + 0.84*t);
    float w = min(0.097 * p_breadth * leaf, 1.74 * rad / (p_arms * sqrt(1.0 + slope*slope))) * p_open;
    float ripples = sin(turn*3.0 + r*27.0) * 0.09 + 0.08*sin(a*5.0 + r*16.0);
    float d = crossArm + w * ripples;
    vec2 cell = world * 30.0 + PLAY * 13.0;
    vec2 key = floor(cell);
    float grain = hash21(key);
    float fleck = length(fract(cell) - 0.5 - 0.38*(vec2(grain, hash21(key+3.2))-0.5));
    float edge = max(0.0, vnoise(world * 27.0) - 0.28);
    float mask = step(0.076, rad) * step(rad, 0.864) * step(0.002, w);
    if (p_layer < 0.5) {
      float wake = abs(d + w * 1.11) - 0.46*w;
      float stream = abs(d - w * 1.5) - 0.13*w;
      float dist = min(wake, stream);
      return vec4(mix(c0,c1,smoothstep(0.1,0.85,t)), fillw(dist,0.045)*mask);
    }
    if (p_layer < 1.5) {
      float dist = abs(d) - w * (1.0 - p_grit * 0.53 * edge);
      float u = d / max(0.001,w);
      float fold = smoothstep(-0.8,0.0,u) - 0.8*smoothstep(0.32,0.98,u);
      float vein = 1.0-smoothstep(0.04,0.17,abs(u-0.32-0.14*sin(19.0*r)));
      vec3 body = mix(c1,c0,0.26+0.74*fold);
      body = mix(body,c2,0.68*vein + 0.26*grain*p_grit);
      float holes = 1.0 - p_grit * step(0.82,grain) * step(0.56,abs(u));
      return vec4(body,fillw(dist,0.06)*holes*mask);
    }
    float offset = abs(d) / max(w,0.001);
    float keep = step(0.64,offset) * step(offset,1.4+2.15*grain) * step(0.47,grain);
    float dotSize = max(0.24+0.19*grain,PIXEL*15.0) * p_open;
    return vec4(mix(c0,c1,step(0.79,grain)),fillw((fleck-dotSize)/30.0,0.017)*keep*mask);
  }`,
});
