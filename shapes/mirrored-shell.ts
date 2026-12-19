import { defineShape } from '../core/define.ts';

// The same polar drawing is sampled directly in the sky and through the facets of a wave below it.
export const mirroredShell = defineShape({
  name: 'mirrored-shell',
  about: 'A chrysanthemum of tapering spark trails with a second view through moving bands of water.',
  params: { phase: 0, count: 20, span: 0.7, width: 0.025, live: 1, mirror: 0, chop: 0.1, rows: 10, tide: 0, curl: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv;
  float facet = 1.0;
  float gleam = 0.0;
  if (p_mirror > 0.5) {
    q.y = -q.y;
    float wave = q.y * p_rows + 0.16*sin(5.0*q.x + p_tide) + 0.07*sin(13.0*q.x - p_tide);
    float row = floor(wave);
    float cell = fract(wave) - 0.5;
    float a = row * 2.41 + p_tide + 1.7*q.x;
    float b = row * 4.62 - 1.3*p_tide - 2.3*q.x;
    q.x += p_chop * (sin(a) + 0.42*sin(b) + cell * cos(a));
    q.y += p_chop * (0.43*cos(b) - 0.55*cell);
    facet = 1.0 - smoothstep(0.23, 0.39, abs(cell + 0.06*sin(b)));
    gleam = (1.0-smoothstep(0.02, 0.16, abs(cell+0.12))) * (0.5+0.5*cos(b));
  }
  // Bend the ends away from the radial pattern without rotating the ignition point.
  q.y += p_curl * dot(q,q);
  float r = length(q);
  float sector = (atan(q.y, q.x + 0.00001) + p_phase) * p_count / 6.2831853;
  float i = floor(sector + 0.5);
  float seed = hash21(vec2(mod(i,p_count), p_phase));
  float f = fract(seed * 17.31);
  float sideways = abs(sector - i + 0.31*(f - 0.5)) * 6.2831853 / p_count * r;
  float reach = p_span * (0.57 + 0.43*seed);
  float along = r / max(0.001, reach);
  float trail = smoothstep(0.09, 0.86, U) * (0.71 + 0.27*f);
  float heat = 1.0 - smoothstep(0.49 + 0.28*f, 0.94, U);
  float w = p_width * (0.65 + 0.52*f) * (1.0 + p_mirror*0.48);
  w *= heat * p_live;
  float taper = smoothstep(trail, 1.0, along);
  float thread = max(sideways - w*(0.22+0.63*taper), max(trail*reach-r, r-reach));
  float head = length(vec2(sideways,(r-reach)*0.78)) - 1.35*w;
  float spark = abs(fract(along*6.0+seed)-0.5);
  float gaps = smoothstep(0.46,0.69,U)*smoothstep(0.28,0.39,spark);
  float d = min(head,thread + gaps*0.09);
  float body = fillw(d, 0.045);
  float bloom = 0.43*EDGE*halo(max(0.0,d), 1.85*w+0.001);
  vec3 rgb = mix(c0,c1,step(0.54,f));
  rgb = mix(rgb,c2,0.78*smoothstep(0.86,1.0,along) + 0.18*gleam);
  float aOut = max(body,bloom)*facet*step(0.001,w);
  return vec4(inked(rgb, d * 3.7), aOut);
}`,
});
