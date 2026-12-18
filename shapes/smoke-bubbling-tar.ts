import { defineShape } from '../core/define.ts';

export const tarSlick = defineShape({
  name: 'tar-slick',
  about: 'A lobed slick with a rolling meniscus and broken oily reflections.',
  params: { dye: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float t = 6.2831853 * U;
  vec2 q = uv + vec2(0.04 * sin(uv.y * 8.0 + PLAY * 5.0), 0.035 * sin(uv.x * 12.0 + t));
  float a = atan(q.y, q.x + 0.0001);
  float r = length(q);
  float d = r - 0.82 + 0.045*sin(5.0*a + PLAY*5.0) + 0.035*cos(9.0*a + p_motion*sin(t));
  float glint = sin(3.0*a + t) + 0.55*cos(7.0*a - t);
  float rim = stroke(d + 0.065, 0.048) * smoothstep(-0.7, 0.35, glint);
  float tide = r + 0.055*sin(4.0*a - t) + 0.025*cos(9.0*a + t);
  float shine = stroke(tide - 0.59, 0.042) * smoothstep(-0.05, 0.78, -glint);
  vec3 oil = mix(c0, c1, 0.35 + 0.3*cos(12.0*tide - t)) * mix(0.065, 0.7, p_dye);
  oil = mix(oil, c1, 0.36 * smoothstep(-0.18, -0.02, d));
  oil = mix(oil, c2, 0.78*rim);
  oil = mix(oil, c0, 0.72*shine);
  return vec4(inked(oil, d), fillw(d, 0.32));
}`,
});

export const tarBlister = defineShape({
  name: 'tar-blister',
  about: 'A glossy dome inflates, opens at the crown and leaves a widening lip on the surface.',
  params: { phase: 0, swell: 0.68, dye: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float u = fract(U * 2.0 + p_phase + PLAY);
  float grow = 1.0 - pow(1.0 - clamp(u/p_swell, 0.0, 1.0), 2.4);
  float burst = smoothstep(p_swell, p_swell + 0.105, u);
  float ebb = smoothstep(p_swell + 0.08, 1.0, u);
  float s = mix(0.6 + 0.09*sin(6.2831853*(U+p_phase)), grow*(1.0-burst), p_motion);
  vec2 q = vec2(uv.x, uv.y - 0.18*s) / max(0.001, s);
  q.y *= 1.16;
  float d = max(length(q) - 0.69, -q.y - 0.21 + 0.27*q.x*q.x);
  float rim = stroke(length(q) - 0.57, 0.09) * smoothstep(-0.3, 0.52, q.x + q.y);
  vec2 h = (q - vec2(-0.26, 0.37)) * vec2(1.0, 1.9);
  h.y += 0.85*h.x;
  float shine = fillw(length(h) - 0.18, 0.24) + fillw(length(q - vec2(0.025, 0.51)) - 0.057, 0.12);
  vec3 shell = mix(c1, c0, smoothstep(0.0, 0.7, q.y)) * mix(0.07, 0.65, p_dye);
  shell = mix(shell, c0, 0.48 * smoothstep(0.32, 0.69, length(q)));
  shell = mix(shell, c2, clamp(shine + 0.72*rim, 0.0, 1.0));
  float dome = fillw(d, 0.47) * smoothstep(0.01, 0.06, s);
  float wave = length(vec2(uv.x, 4.0*uv.y)) - (0.64*s + (0.54 + 0.35*ebb)*burst*p_motion);
  float lip = stroke(wave, 0.077 + 0.026*burst) * (1.0 - ebb*p_motion) * smoothstep(0.01, 0.12, s+burst);
  return vec4(mix(c1*0.75, inked(shell, d), dome), max(dome, lip));
}`,
});

export const tarFume = defineShape({
  name: 'tar-fume',
  about: 'A folding plume with dark rolling folds, a lit edge and a frayed tip.',
  params: { phase: 0, bend: 0.4, breadth: 0.18, dye: 0, motion: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float y = (uv.y + 1.0) * 0.5;
  float t = U * 6.2831853;
  float ph = p_phase + 6.2831853*PLAY;
  float v = 8.7*y + ph - t;
  float twist = mix(8.7*y + ph, v, p_motion);
  float wave = sin(twist) + 0.23*sin(2.0*twist + 0.7);
  float x = uv.x - p_bend * (0.16 + 0.84*y) * wave;
  float fold = cos(twist + 0.7);
  float width = p_breadth * (0.3 + 0.7*smoothstep(0.0, 0.5, y)) * (1.0+0.45*fold);
  float taper = smoothstep(0.0, 0.08, y) * (1.0-smoothstep(0.66, 0.99, y));
  float eddy = sin(35.0*y - 3.0*t + ph + 2.0*sin(x*9.0 + t));
  float d = abs(x) - width*taper*(1.0 + 0.16*eddy*y);
  float edge = smoothstep(-0.65, 0.9, x/max(width,0.001));
  vec3 body = mix(c1, c0, edge) * mix(0.32 + 0.16*fold, 0.82, p_dye);
  float seam = stroke(x - width*taper*0.63, width*0.32) * (0.68 + 0.22*fold);
  float face = smoothstep(-0.22, 0.68, fold) * smoothstep(0.12, 0.86, edge);
  vec3 smoke = mix(body, c2, max(seam, face * 0.76));
  smoke = mix(smoke, c0, 0.26 * stroke(x + width*taper*0.7, width*0.24));
  float alpha = fillw(d, 0.34) * smoothstep(0.01, 0.14, taper);
  if (EDGE > 0.2) alpha *= (0.9 - 0.55*y + 0.08*eddy) * taper;
  return vec4(smoke, alpha);
}`,
});
