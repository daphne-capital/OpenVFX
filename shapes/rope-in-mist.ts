import { defineShape } from '../core/define.ts';

/** The strand ridges wrap around the cylinder rather than crossing its face in straight lines. */
export const laidRope = defineShape({
  name: 'laid-rope',
  about: 'A slack twisted line with whipped ends and a few loose fibres beyond each binding.',
  params: { sag: 0.4, radius: 0.08, turns: 18, cover: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x / 0.91;
  float y = uv.y - p_sag * (x*x - 0.53) - 0.12*x;
  float ax = abs(x);
  float r = p_radius;
  float z = y / r;
  float angle = asin(clamp(z, -1.0, 1.0));
  float phase = 3.141593*p_turns*(x + 0.07*x*x*x) + 2.75*angle + PLAY*5.0;
  float ridge = 0.5 + 0.5*cos(phase);
  float binding = abs(ax - 0.82) - 0.061;
  float wrap = 0.5 + 0.5*cos(155.0*ax + 0.4*angle);
  float d = abs(y) - r*(0.87 + 0.13*ridge);
  float end = max(0.0, ax - 0.87);
  float strands = min(abs(y - r*0.62 - 0.38*end), abs(y + r*0.61 + 0.55*end));
  strands = min(strands, abs(y - 0.17*end));
  d = mix(d, strands - r*0.24, smoothstep(0.87, 0.94, ax));
  d = max(d, (ax - 0.98 + 0.022*sin(6.0*z))*2.0);
  d = min(d, max(binding*2.0, abs(y) - r*(1.18 + 0.1*wrap)));
  float sun = smoothstep(-0.95, 0.45, z) * (1.0 - smoothstep(0.64, 1.1, z));
  vec3 strand = mix(c1, c0, smoothstep(0.06, 0.64, ridge)*(0.52 + 0.48*sun));
  strand = mix(strand, c2, sun*smoothstep(0.62, 0.99, ridge)*0.83);
  vec3 cord = mix(c1, c2, (0.32 + 0.66*sun)*wrap);
  vec3 col = mix(strand, cord, 1.0 - smoothstep(-0.01, 0.0, binding));
  float edge = x + 0.035*sin(11.0*uv.y) - (1.24 - 2.56*p_cover);
  float veil = 1.0 - smoothstep(-0.24, 0.18, edge);
  if (EDGE < 0.2) veil = 1.0 - step(0.0, edge);
  return vec4(inked(col, d*2.8), fillw(d, r)*veil);
}`,
});

/** A wind-sheared bank. The fold inside it advects at a different rate from the soft outer fringe. */
export const seaMist = defineShape({
  name: 'rope-sea-mist',
  about: 'A low bank of fog with rolling crests, a trailing lip and drifting internal folds.',
  params: { progress: 0.5, curl: 1, drift: 1, depth: 1, dissolve: 0 },
  glsl: `vec4 shape(vec2 uv) {
  // Keep a margin even around the widest rolling crest and the trailing wisps.
  uv *= vec2(1.1, 1.16);
  vec2 q = uv * vec2(3.6, 2.1) + vec2(SEED*6.0 + p_drift, PLAY*4.0);
  float eddy = vnoise(q*0.89 + vec2(0.0, 0.26*p_drift));
  q.y += p_curl*(eddy - 0.5)*1.65;
  float roll = vnoise(q*1.96 + vec2(1.7, -0.37*p_drift));
  float tuft = vnoise(q*4.3 + vec2(0.32*p_drift, 3.2));
  float start = 0.98 - 1.97*p_progress;
  float center = (start + 0.95)*0.5;
  float width = max(0.01, (0.95 - start)*0.5);
  float arrive = smoothstep(0.0, 0.2, p_progress);
  float y = uv.y + 0.09*sin(uv.x*4.3 + SEED*7.0) + 0.1*(eddy - 0.5);
  float h = 0.53 + p_curl*(0.4*(eddy - 0.5) + 0.31*(roll - 0.5) + 0.09*(tuft - 0.5));
  float d = length(vec2((uv.x-center)/width, y/max(0.012,h*arrive))) - 0.86;
  d += 0.14*(roll - 0.5) + 0.08*(tuft - 0.5);
  d += p_dissolve*(1.72 - 0.44*roll - 0.16*tuft);
  float crest = clamp(0.4 + 0.62*y + 0.52*(roll - 0.5) + 0.21*(tuft - 0.5), 0.0, 1.0);
  float fold = smoothstep(0.34, 0.77, eddy + 0.38*y + 0.13*roll);
  vec3 col = mix(c1, c0, 0.21 + 0.75*fold);
  col = mix(col, c2, 0.83*smoothstep(0.39, 0.86, crest));
  float a = (1.0 - smoothstep(-0.66, 0.22, d)) * p_depth * (0.71 + 0.28*roll);
  if (EDGE < 0.2) {
    col = mix(c1, c0, 0.29 + 0.46*step(0.37, fold));
    col = mix(col, c2, 0.18 + 0.38*step(0.57, crest));
    a = fillw(d + 0.055, 0.3);
  }
  return vec4(col, a * smoothstep(0.015, 0.05, p_progress));
}`,
});
