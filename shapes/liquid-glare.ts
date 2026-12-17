import { defineShape } from '../core/define.ts';

export const liquidGlare = defineShape({
  name: 'liquid-glare',
  about: 'A moving column of light broken by crossing wave trains on an oval pool.',
  params: { layer: 0, depth: 0.55, ripples: 7, chop: 0.72, width: 0.23, phase: 0, wave: 0, x: 0, specular: 0, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float cs = cos(p_angle);
  float sn = sin(p_angle);
  vec2 q = vec2(cs*uv.x + sn*uv.y, cs*uv.y - sn*uv.x) / vec2(1.0, p_depth);
  float a = p_phase + 6.0*q.x - p_wave;
  float b = 3.141593*p_ripples*q.y + 2.0*p_wave;
  float curl = sin(a + 3.0*q.y) + 0.42*cos(2.0*a + b - p_wave);
  float wave = sin(b + p_chop*curl);
  float side = cos(10.0*q.x - 0.65*b + 0.3*p_wave + p_phase);
  float rim = length(q) - 0.88 + p_chop*(0.024*wave + 0.018*side + 0.026*curl);
  float coverage = fillw(rim*p_depth, 0.18);
  float crossWave = sin(13.0*q.y + 8.0*q.x + p_wave + p_phase);
  float offset = q.x - p_x + 0.13*q.y + p_chop*(0.10*wave + 0.06*side + 0.07*crossWave);
  float band = abs(offset) / p_width;
  float shine = exp(-band*band);
  float slope = 0.5 + 0.5*wave;
  if(p_layer < 0.5) {
    float tone = clamp(0.44 + 0.35*q.y + 0.2*p_chop*wave + 0.17*side*p_chop, 0.0, 1.0);
    vec3 pool = mix(c0, c1, tone);
    pool = mix(pool, c2, 0.38*shine + 0.32*smoothstep(-0.13, 0.0, rim));
    return vec4(inked(pool, rim*p_depth), coverage);
  }
  if(p_layer < 1.5) {
    float cut = (0.97 - slope - 0.13*side - 0.06*curl)*0.1;
    float lip = abs(rim + 0.063) - 0.019 + q.y*0.027;
    float paint = fillw(min(cut, lip)*p_depth, 0.04);
    return vec4(mix(mix(c0,c1,0.3),c2,shine), coverage*paint);
  }
  float hot = band + 0.96*q.y*q.y + p_chop*(0.65 - 0.97*slope + 0.25*side + 0.31*crossWave);
  float light = fillw((hot - 0.76)*p_width, 0.14);
  float smoothWater = 1.0 - smoothstep(0.1,0.48,p_chop);
  if(EDGE > 0.2) light = mix(light, exp(-1.65*hot*hot), smoothWater);
  float bloom = EDGE*0.75*exp(-0.56*band*band - 1.3*q.y*q.y);
  vec3 peak = mix(c2, c2/max(0.001,min(c2.r,min(c2.g,c2.b))), p_specular);
  vec3 tint = mix(peak, mix(c0,c1,0.55), smoothstep(0.45,1.24,hot));
  return vec4(tint,coverage*max(light,bloom));
}`,
});
