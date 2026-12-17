import { defineShape } from '../core/define.ts';

const inputs = { pass: 0, phase: 0, curl: 0.16, tracks: 6, wet: 1, circle: 0 };

// Each layer samples the same stationary brush marks. Signed distance is positive
// ahead of the wipe, even on the return pass when paint is being lifted away.
const edge = `vec4 shape(vec2 uv) {
  vec2 q = uv * vec2(ASPECT, 1.0);
  float reach = length(vec2(ASPECT, 1.0));
  float r = length(q);
  float k = PLAY * 5.0;
  float track = (uv.y + 0.1 * sin(2.3*q.x+k+uv.y*3.0) + 0.09*q.x) * p_tracks * 0.5;
  float wobble = sin(uv.y * 3.4 + k) * 0.58 + 0.22 * sin(uv.y * 8.0 - k);
  float brush = 1.6 * (vnoise(vec2(uv.y * p_tracks * 1.8, k)) - 0.5)
              + 0.35 * (vnoise(vec2(uv.y * 61.0, k)) - 0.5);
  float bend = p_curl * (wobble + mix(brush, brush * 0.13, p_phase));
  float pad = 0.22 + 1.1*p_curl;
  float sweep = q.x - (2.0*p_pass - 1.0)*(ASPECT + pad) - bend;
  float wheel = r - mix(-0.08, reach + 0.12, p_pass);
  float d = mix(sweep, wheel, p_circle);
  float activePass = smoothstep(0.0, 0.09, p_pass) * (1.0 - smoothstep(0.89, 1.0, p_pass));
`;

export const paintFilm = defineShape({
  name: 'wet-paint-film', about: 'Overlapping brushed pigments with a shared moving cut.', params: { ...inputs, exposure: 1 },
  glsl: edge + `
  float grain = vnoise(vec2(q.x*1.2, track*18.0 + k));
  float streak = vnoise(vec2(q.x*0.8 + k, track*3.0));
  float swath = 0.42*sin(track*3.9 + 2.1*streak + 0.55*grain + k) + 1.95*(streak-0.43) + 0.45*(grain-0.5);
  vec3 body = mix(c1, c0, smoothstep(-0.57, 0.19, swath));
  body = mix(body, c2, smoothstep(0.37, 0.74, swath) * (0.74 + 0.26*grain));
  body = mix(body, c1, 0.24 * smoothstep(0.45, 0.85, grain));
  float stripe = fract((r / reach) * p_tracks * 0.72);
  vec3 rings = mix(c0, c1, smoothstep(0.06, 0.24, stripe));
  rings = mix(rings, c2, smoothstep(0.29, 0.49, stripe));
  rings = mix(rings, c0, smoothstep(0.89, 1.0, stripe));
  vec3 paint = mix(body, rings, p_circle);
  float cut = mix(d, -d, p_phase);
  float a = fillw(cut, 0.12);
  if (p_pass <= 0.0) a = p_phase;
  if (p_pass >= 1.0) a = 1.0 - p_phase;
  return vec4(inked(paint * p_exposure, cut * 3.0), a);
}`,
});

export const wipeLip = defineShape({
  name: 'wet-paint-lip', about: 'A bank of displaced paint edged with a narrow wet reflection.', params: inputs,
  glsl: edge + `
  float width = p_wet * mix(0.083, 0.18, p_circle) * (1.0 + 0.4*p_phase);
  float bank = mix(-d, d, p_phase) / max(0.001,width);
  float lump = (vnoise(vec2(uv.y * 8.0, k)) - 0.5) * (1.0-p_circle);
  float dist = max(-bank - 0.1, bank - 1.0 - lump) * width;
  vec3 ridge = mix(c0, c1, smoothstep(0.05,0.52,bank));
  ridge = mix(ridge, c2, smoothstep(0.59,0.8,bank));
  ridge = mix(ridge, c2, (1.0-p_circle)*fillw((abs(bank-0.19)-0.065)*width,0.02));
  float stripe = fract((r / reach) * p_tracks * 0.72);
  float ringMask = smoothstep(0.52,0.58,stripe)*(1.0-smoothstep(0.95,1.0,stripe));
  vec3 band = mix(c0,c1,smoothstep(0.58,0.76,stripe));
  band = mix(band,c2,smoothstep(0.76,0.93,stripe));
  float behind = fillw(mix(d,-d,p_phase),0.06);
  float lip = fillw(dist,0.08)*activePass;
  float spectrum = ringMask*behind*smoothstep(0.64,1.0,p_circle);
  return vec4(mix(band,ridge,lip),max(lip,spectrum));
}`,
});

export const wetBeads = defineShape({
  name: 'wet-paint-beads', about: 'Lenticular water drops and their pin lights shrink behind the cloth.', params: { ...inputs, beads: 10 },
  glsl: edge + `
  vec2 cell = q * vec2(p_beads*0.52, p_beads*0.55);
  cell.x += 0.46*sin(cell.y*1.8+k);
  vec2 id = floor(cell);
  float pick = hash21(id + k);
  vec2 local = fract(cell) - 0.5 - 0.48*(vec2(hash21(id+4.5+k), hash21(id+11.7+k))-0.5);
  float trail = 1.0 - smoothstep(0.29,1.32,-d);
  float radius = (0.055 + 0.15*pick) * min(1.25,sqrt(p_wet)) * trail;
  float lens = length(local) - radius;
  float shine = length(local - radius*vec2(-0.29,0.36)) - radius*0.41;
  vec3 tint = mix(c1, c0, smoothstep(-radius-0.001,0.0,-local.y));
  tint = mix(tint, c2, fillw(shine/p_beads,0.008));
  float mask = smoothstep(0.11,0.28,-d) * trail * activePass;
  return vec4(tint, fillw(lens/p_beads,0.02)*mask*p_phase);
}`,
});

export const wipeFold = defineShape({
  name: 'wet-paint-fold', about: 'Soft folded cleaning cloth with a stitched hem and fine woven ribs.', params: inputs,
  glsl: edge + `
  float w = (0.23 + 0.07 * min(p_wet,2.0)) * (1.0 - 0.68*p_circle);
  float side = -d/w;
  float fold = 0.1*sin(7.0*uv.y+k) + 0.04*sin(19.0*uv.y-k);
  float dist = max(-side,side-1.0-fold)*w;
  float seam = abs(side - 0.78 - fold);
  float weave = sin(145.0*(uv.y + d*0.48))*sin(131.0*(uv.y-d*0.72));
  vec3 cloth = mix(c0, c1, 0.13 + 0.08*weave + 0.5*smoothstep(0.68,0.98,side-fold));
  cloth = mix(cloth, c1, 0.46 * fillw((abs(side-0.27-0.45*fold)-0.035)*w,0.02));
  cloth = mix(cloth, c2, 0.83*fillw((seam-0.043)*w,0.015)*step(0.32,fract(uv.y*15.0)));
  cloth = mix(cloth, c1, 0.62*(1.0-smoothstep(0.0,0.16,side)));
  return vec4(inked(cloth, dist*3.0), fillw(dist,0.1)*p_phase*activePass);
}`,
});
