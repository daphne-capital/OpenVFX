import { defineShape } from '../core/define.ts';

export const barrierReflection = defineShape({
  name: 'folding-barrier-water',
  about: 'Scissor links projected onto a moving surface, with a shared wave field for the silhouette and its broken highlights.',
  params: { pass: 0, aperture: 1, phase: 0, flow: 0, bays: 4, height: 0.26, thickness: 0.03, fold: 0, slant: 0.24, chop: 0.036, rows: 15 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - 0.095 * x;
  float crossWave = sin(10.0*x + 7.0*y + p_phase) + 0.48*sin(19.0*x - 12.0*y - p_phase);
  float wave = y * p_rows * 3.141593 + p_flow + p_phase + 0.58*crossWave;
  float crest = sin(wave);
  float chop = 0.7*crest + 0.3*sin(2.0*wave + 5.0*x);
  float shore = length(vec2(x, 1.48*y)) - 0.92 + 0.021*crossWave + 0.028*chop;
  shore += 1.1*(1.0 - p_aperture);
  if (p_pass < 0.5) {
    float depth = 0.47 - 0.39*y + 0.14*crossWave + 0.16*chop;
    vec3 pool = mix(c1, c0, smoothstep(0.04, 0.75, depth));
    pool = mix(pool, c2, 0.60*smoothstep(0.55, 1.18, crest + 0.32*crossWave));
    return vec4(inked(pool, shore*2.0), fillw(shore, 0.23));
  }
  if (p_pass < 1.5) {
    // Each rigid link trades horizontal reach for projected height as the gate closes.
    float pitch = 1.36 / p_bays;
    float bay = pitch * (1.0 - p_fold);
    float h = sqrt(p_height*p_height + 0.25*(pitch*pitch - bay*bay));
    float v = y + p_chop*0.22*sin(wave + 3.0*x);
    float t = x + 0.68 - p_slant*v + p_chop*(0.42*chop + 0.16*crossWave);
    float span = p_bays*bay;
    float side = abs(t - span*0.5) - span*0.5;
    float cell = t - bay * (clamp(floor(t/bay), 0.0, p_bays-1.0) + 0.5);
    vec2 arm = vec2(0.5*bay, h);
    vec2 local = abs(vec2(cell, v));
    float weight = min(p_thickness, 0.18*bay);
    float bar = length(local - arm * clamp(dot(local, arm)/dot(arm, arm), 0.0, 1.0)) - weight;
    float pivot = length(local) - 1.65*weight;
    float hinge = length(local - arm) - 1.34*weight;
    float postWidth = min(1.45*p_thickness, 0.36*bay);
    float post = max(abs(side) - postWidth, abs(v) - h - 0.065);
    float cap = max(abs(side) - 1.46*postWidth, abs(abs(v) - h - 0.052) - 0.018);
    float d = max(shore + 0.006, min(min(bar, pivot), min(hinge, min(post, cap))));
    vec3 shade = mix(c0, c1, 0.10 + 0.13*crest) * (0.32 + 0.12*chop);
    shade = mix(shade, c2, 0.32*fillw(length(local) - 0.56*weight, 0.015));
    return vec4(inked(shade, d*4.0), fillw(d, 0.06));
  }
  float beam = sin(13.0*x + 6.0*y + p_phase) + 0.52*cos(23.0*x - 15.0*y + p_phase);
  float d = max(shore + 0.04, max((0.86 - crest)*0.048, (0.27 - beam)*0.045));
  vec3 shine = mix(c0, c1, smoothstep(0.32, 1.4, beam));
  return vec4(shine, fillw(d, 0.022));
}`,
});
