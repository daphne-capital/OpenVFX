import { defineShape } from '../core/define.ts';

export const hoofMoss = defineShape({
  name: 'hoof-moss',
  about: 'A ragged cushion of moss with rounded clusters and bright tips on the raised nap.',
  params: { grain: 7, phase: 0, grow: 1, recede: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv * p_grain + p_phase;
  float clump = vnoise(q * 0.54);
  float nap = mix(vnoise(q * 1.65), 0.5, min(PIXEL*4.0, 0.7));
  float speck = mix(vnoise(q * 4.2), 0.5, min(PIXEL*8.0, 1.0));
  float d = length(uv * vec2(1.06, 1.0)) - 0.75 * p_grow
          + (0.5-clump)*0.27 + (0.5-nap)*0.16 + (0.5-speck)*0.07;
  d = max(d, p_recede * 1.15 - 0.14 - (0.62*clump + 0.38*nap));
  float light = smoothstep(0.22, 0.75, clump * 0.66 + 0.34*nap + uv.y*0.12);
  float fringe = smoothstep(0.49, 0.68, length(uv) + 0.16*(0.5-clump));
  vec3 moss = mix(c1 * 0.78, c0 * 0.94, (0.58 + 0.42 * light) * (1.0 - fringe));
  moss = mix(moss, c2, smoothstep(0.51, 0.78, nap * 0.62 + speck * 0.38) * (0.32 + 0.52 * light));
  return vec4(inked(moss, d*2.6), fillw(d, 0.25));
}`,
});

export const hoofWall = defineShape({
  name: 'hoof-wall',
  about: 'A deep continuous hoof wall, open at the heels, with a tapered frog and a lip of crushed fibres.',
  params: { depth: 0.25, press: 1, wear: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = vec2(abs(uv.x), uv.y - 0.04);
  // The toe is a single arch. Straight quarters curl inward just before the two heel ends.
  float h = min(q.y, 0.0);
  float wall = length(vec2(q.x + h*h*0.44, max(0.0,q.y)*0.91)) - 0.58;
  float band = abs(wall) - p_depth * 0.5;
  float heel = -q.y - 0.55;
  float rim = length(max(vec2(band, heel) + 0.075, vec2(0.0)))
            + min(max(band, heel) + 0.075, 0.0) - 0.075;
  float frog = max(q.x + 0.32*q.y - 0.067, -0.39-q.y);
  float grain = vnoise(uv*12.0 + p_phase);
  float rough = vnoise(uv*27.0 + p_phase) - 0.5;
  float d = min(rim, frog) + rough * 0.034 + 0.12*(1.0-p_press);
  d = max(d, p_wear * 0.86 - 0.15 - grain*0.62 - rough*0.24);
  float edge = smoothstep(-0.057, 0.012, d);
  float lip = smoothstep(-0.3, 0.5, (wall*q.y + q.x*uv.x)*3.5 - heel);
  vec3 pit = c1 * (0.34 + 0.31 * grain + 0.12 * rough);
  vec3 fibre = mix(c0, c2, lip);
  vec3 col = mix(pit, fibre, edge);
  return vec4(inked(col, (d-0.044)*2.0), fillw(d-0.044, 0.18));
}`,
});
