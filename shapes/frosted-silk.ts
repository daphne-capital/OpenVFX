import { defineShape } from '../core/index.ts';

export const frostedSilk = defineShape({
  name: 'frosted-silk',
  about: 'A wind-bent orb web with scalloped silk, crystal fringes and suspended beads.',
  params: { rays: 12, rows: 6, slack: 0.075, sway: 0.14, weight: 0.012, layer: 0, dew: 0.32, gleam: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float t = tau * U;
  // The hub gives way first. At the tie points the displacement falls to zero.
  vec2 q = uv * vec2(1.0, 1.06);
  float breeze = sin(t + q.y * 1.45) + 0.21 * sin(2.0*t - q.y + PLAY*4.0);
  q -= (1.0 - smoothstep(0.08, 0.95, length(q))) *
    vec2(p_sway*breeze - 0.046, 0.065 + p_sway*0.29*sin(t + 1.2 + q.x*2.0));
  float r = length(q);
  float sector = tau / p_rays;
  float a = atan(q.y, q.x + 0.00001) + PLAY*0.48 + 0.14 + 0.095*sin(r*4.0 + PLAY);
  float f = a / sector;
  float cell = mod(floor(f), p_rays);
  float s = fract(f);
  float side = min(s, 1.0-s);
  float spoke = r*sin(side*sector);
  float spokeId = mod(floor(f+0.5), p_rays);
  float reach = 0.82 + 0.14*hash21(vec2(spokeId, PLAY));
  float w = p_weight;
  if (p_layer < 0.5) {
    float d = max(spoke - w*0.62, r-reach);
    float line = fillw(d, w);
    if (PIXEL > 0.0) line = stroke(spoke, w*1.25)*step(r, reach);
    vec3 tint = mix(c0, c1, 0.32 + 0.28*cos(a*2.0 + r*6.0));
    return vec4(mix(tint, c2, 0.5*(1.0-smoothstep(0.0, 0.1, r))), line);
  }
  // A smooth radial envelope shared by both ends of each span keeps the silk tied.
  float shell = 0.76 + 0.046*sin(3.0*a + PLAY*6.0) + 0.029*cos(5.0*a - PLAY*3.0);
  float bow = 1.0 - p_slack * (4.0*s*(1.0-s));
  float pitch = shell * bow / (p_rows+0.25);
  float row = clamp(floor(r/pitch + 0.5), 1.0, p_rows);
  float across = r - row*pitch;
  float strand = abs(across);
  vec2 id = vec2(cell + PLAY*12.0, row);
  float seed = hash21(id);
  float shine = pow(max(0.0, cos(a + r*4.0 - t)), 8.0) * p_gleam;
  if (p_layer < 1.5) {
    float width = w*(0.81 + 0.35*seed + 0.22*shine);
    float strandInk = PIXEL > 0.0 ? stroke(strand, width) : fillw(strand-width*0.5, width);
    vec3 silk = mix(c0, c1, 0.24 + 0.23*sin(a*3.0 - r*9.0));
    return vec4(mix(silk, c2, 0.12 + 0.5*shine), strandInk);
  }
  float span = sector*row*pitch;
  if (p_layer < 2.5) {
    float cuts = floor(sector*row*10.5/(p_rows+0.25))+1.0;
    float k = floor(s*cuts);
    float ice = hash21(id + vec2(9.2, k*0.73));
    float dx = (fract(s*cuts)-0.5)*span/cuts;
    float h = w*(0.68+0.92*ice)*smoothstep(0.08, 0.64, seed+0.39*ice);
    float tip = across - h*0.32;
    float shard = abs(dx - 0.2*tip)*1.48 + abs(tip) - h;
    float crossIce = abs(dx)*0.85 + abs(tip)*2.9 - h*0.8;
    vec3 frost = mix(c1, c0, 0.59+0.39*ice);
    return vec4(mix(frost, c2, 0.3*shine), fillw(min(shard,crossIce), w)*step(0.001,h));
  }
  float pos = 0.32 + 0.36*hash21(id + vec2(2.1, 3.4));
  float rad = min(0.26*span, w*(0.56+0.44*hash21(id+vec2(4.7, 2.6))));
  float da = (s-pos)*sector;
  float beadAngle = a-da;
  float rim = 0.76 + 0.046*sin(3.0*beadAngle + PLAY*6.0) + 0.029*cos(5.0*beadAngle - PLAY*3.0);
  float anchor = rim*(1.0 - p_slack*4.0*pos*(1.0-pos))*row/(p_rows+0.25);
  vec2 drop = vec2(r*sin(da), r*cos(da)-anchor) + vec2(cos(beadAngle), sin(beadAngle))*rad*0.26;
  float dist = length(drop);
  float hot = pow(max(0.0, cos(t*2.0 + cell*1.6 + row)), 6.0)*p_gleam;
  float lens = fillw(dist-rad, rad);
  float flare = EDGE > 0.2 ? halo(dist, rad*(1.8+hot))*0.57 : 0.0;
  vec3 bead = mix(c1, c0, smoothstep(-rad, rad, drop.y) * 0.67 + 0.3);
  float glint = fillw(length(drop - vec2(-0.26, 0.31)*rad)-rad*(0.29+hot*0.18), rad*0.3);
  float visible = step(seed, p_dew)*step(2.5, row);
  return vec4(mix(bead, c2, glint), max(lens, flare)*visible);
}`,
});
