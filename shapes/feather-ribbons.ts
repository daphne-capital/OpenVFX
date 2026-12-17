import { defineShape } from '../core/define.ts';

export const splitQuill = defineShape({
  name: 'split-quill',
  about: 'A curved feather with two vanes, notches along the barbs and a tapered shaft.',
  params: { bend: 0, breadth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = (uv.y + 0.95) / 1.9;
  float x = uv.x - p_bend * t * (1.0 - t) * 4.0;
  float side = step(0.0, x);
  float b = clamp((t - 0.14) / 0.86, 0.0, 1.0);
  float vane = pow(max(0.0, sin(3.141593*b)), 0.65) * (1.13 - 0.5*b);
  float w = p_breadth * vane * (0.74 + side*0.12);
  float along = t - abs(x) * (0.19 + b*0.05);
  float barbs = (along + side*0.084) * 4.7;
  float cut = abs(fract(barbs) - 0.5);
  float edge = abs(x) - w * (1.0 - 0.57 * max(0.0, 1.0 - cut*6.0));
  float d = max(edge, max(0.14 - t, t - 1.0)*2.0);
  float shaft = max(abs(x) - max(PIXEL * 0.52, 0.073 - 0.06*t), abs(uv.y)-0.95);
  float outline = min(d, shaft);
  float ridge = smoothstep(0.85, 1.0, sin(37.7*barbs));
  vec3 vaneColor = mix(c1, c0, 0.09 + 0.49*side + 0.22*ridge + 0.18*b);
  vec3 color = mix(vaneColor, c2, fillw(shaft, 0.12));
  return vec4(inked(color, outline*1.85), fillw(outline, 0.16));
}`,
});

export const fireSilk = defineShape({
  name: 'fire-silk',
  about: 'Forked fire flowing from a fixed base to a curling, pointed tip.',
  params: { phase: 0, curl: 1, width: 1, lean: 0, pulse: 1, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * 1.24;
  float y = (q.y+0.90)*0.56 / max(0.001,p_reach);
  float t = clamp(y, 0.0, 1.0);
  float wave = 8.7*t - p_phase;
  float x = q.x - p_lean*t - p_curl*t*(0.34*sin(wave) + 0.075*sin(2.0*wave + t));
  float broad = p_width*sqrt(max(0.0, sin(t*3.141593))) * (1.0-t);
  float w = broad*(0.44+0.12*sin(wave*2.0+1.1));
  float end = 0.91+0.07*sin(p_phase)*p_pulse;
  float band = max(abs(x)-w, max(-y, y-end)*1.8);
  float fork = x + 0.19*t + 0.14*sin(5.6*t);
  float tongue = max(abs(fork)-broad*0.18, max(0.12-y,y-0.6-0.08*sin(p_phase))*1.8);
  float d = min(band, tongue);
  float seam = abs(x + 0.34*w*cos(wave)) - w*(0.66-0.37*t);
  vec3 color = mix(c0, c1, smoothstep(0.12,0.86,t));
  color = mix(color,c2,fillw(seam,0.11)*(1.0-t*t));
  float bloom = EDGE*0.48*halo(max(0.0,d),0.16);
  return vec4(inked(color,d*2.4), max(fillw(d,0.2),bloom)*step(0.01,p_reach));
}`,
});
