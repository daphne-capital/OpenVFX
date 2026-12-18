import { defineShape } from '../core/index.ts';

// All four passes share the same curved cut edge and the same grain coordinates.
export const saddleSheen = defineShape({
  name: 'saddle-sheen',
  about: 'A bowed strip of pebbled hide with saddle stitching and a raking reflection.',
  params: { pass: 0, dyed: 0, height: 0.48, stitches: 15, grain: 25, center: 0, width: 0.36, slope: 0.36, warmth: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y -= 0.065 - 0.12 * q.x * q.x;
  vec2 b = abs(q) - vec2(0.79, p_height - 0.1);
  float d = length(max(b, vec2(0.0))) + min(max(b.x,b.y),0.0) - 0.1;
  float skin = fillw(d, 0.12);
  vec2 g = q * vec2(0.85,1.25) * p_grain + PLAY * 17.0;
  float tooth = vnoise(g + 1.7 * vnoise(g * 0.37));
  float pore = vnoise(2.35 * g);
  float ridge = smoothstep(0.32,0.63,tooth) - smoothstep(0.63,0.84,tooth);
  float polish = 0.55 * ridge + 0.45 * pore;
  float v = q.y / p_height;
  float run = q.x - p_slope * q.y + 0.065 * v * v - p_center;
  float beam = max(0.0,1.0 - abs(run) / p_width);
  float rim = smoothstep(-0.081,-0.045,d) - smoothstep(-0.045,-0.012,d);
  if (p_pass < 0.5) {
    float body = 0.18 + 0.14 * polish + 0.09 * v + 0.10 * (1.0-v*v);
    body *= 0.46 + 0.54 * smoothstep(0.0,0.06,-d);
    body += 0.22 * rim * (0.6 + 0.4 * v);
    body *= 1.0 - 0.53 * stroke(d+0.108,0.036);
    vec3 raw = mix(c2 * c2 * c2,c2,0.13+0.17*polish) * body;
    vec3 dye = mix(c0,c1,0.2 + 0.52 * tooth) * min(1.0,1.94 * body);
    return vec4(inked(mix(raw,dye,p_dyed),d),skin);
  }
  if (p_pass < 1.5) {
    float seam = abs(q.y) - p_height + 0.108;
    float along = (fract((q.x + 0.74) * p_stitches / 1.48) - 0.5) * 1.48 / p_stitches;
    vec2 thread = vec2(max(0.0,abs(along) - 0.405 / p_stitches),seam - along * 0.21);
    float stitch = max(length(thread) - max(0.016,PIXEL * 0.53),abs(q.x)-0.74);
    return vec4(mix(c0,c1,0.16+0.27*beam) * (0.91+0.09*beam),fillw(stitch,0.02));
  }
  vec3 tint = mix(c0,c1,p_warmth);
  if (p_pass < 2.5) {
    float light = beam * (0.55 + 0.45 * beam) * (0.72+0.28*polish);
    float mask = EDGE < 0.2 ? fillw(abs(run)-p_width*0.64,0.1) : light;
    vec3 lit = mix(tint,c2,0.22*beam) * (0.48+0.49*polish+0.25*rim);
    return vec4(lit,skin * mask);
  }
  float catchLight = abs(run + 0.045) - p_width * (0.035+0.11*polish+0.1*rim);
  float shine = fillw(max(catchLight,abs(v-0.12)-0.81),0.048);
  float lip = fillw(max(abs(d+0.042)-0.012,abs(run)-p_width*0.68),0.02);
  return vec4(mix(tint,c2,0.22+0.36*polish),skin * max(shine,lip));
}`,
});
