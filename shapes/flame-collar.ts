import { defineShape } from '../core/index.ts';

// Work in a periodic strip around the circle. Advection bends the tips more
// than the roots, while the two sides of the angular seam use the same cell.
export const flameCollar = defineShape({
  name: 'flame-collar',
  about: 'A curled crown of flame with a scalloped inner edge and flecks breaking off its tips.',
  params: { count: 18, height: 0.22, width: 0.09, curl: 0.7, phase: 0, flecks: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float a = atan(uv.y, uv.x + 0.00001) + PLAY * 6.283185;
    float t = p_phase;
    float wave = sin(5.0*a - t) + 0.55*sin(11.0*a + 1.4*t);
    float base = 0.56 + 0.012*wave;
    float h = (r - base) / p_height;
    float bend = p_curl * clamp(h, 0.0, 1.4) * (0.45 + 0.28*sin(7.0*h - t + 3.0*a) + 0.19*wave);
    float x = p_count*a/6.283185 + 0.08*sin(8.0*a + t);
    x -= p_flecks > 0.5 ? 0.35*p_curl : bend;
    float cell = floor(x);
    float q = fract(x) - 0.5;
    float id = mod(cell, p_count);
    float seed = hash21(vec2(id, 9.0 + PLAY));
    float beat = 0.5 + 0.5*sin(t*(0.8 + 0.55*seed) + 31.0*seed);
    float tip = 0.24 + 0.43*seed + 0.33*beat;
    float tongue = max(0.0, 1.0 - 2.0*abs(q));
    float fork = max(0.0, 1.0 - 7.5*abs(q - 0.31));
    float crest = tongue*tongue*(1.75 - 0.75*tongue) + fork*fork*(0.13 + 0.34*beat);
    float shoulder = p_width*(0.44 + 0.12*wave);
    float top = base + shoulder + p_height*crest*tip;
    float inner = base - p_width*(0.62 + 0.12*sin(9.0*a - t));
    float d = max(inner-r, (r-top)*0.65);
    if (p_flecks > 0.5) {
      float cycle = fract(t*0.105 + seed*7.0);
      float scale = (0.021 + 0.023*seed)*sin(3.14159*cycle);
      float y = r - 0.56 - p_width*0.44 - p_height*(tip + 0.10 + 0.22*cycle);
      vec2 v = vec2(q*4.7/p_count, y*0.73);
      float sd = length(v) - scale;
      return vec4(mix(c0,c1,seed), fillw(sd,0.06));
    }
    float heat = clamp((r-inner)/max(0.02,top-inner),0.0,1.0);
    vec3 fire = mix(c2,c0,smoothstep(0.08,0.37,heat));
    fire = mix(fire,c1,smoothstep(0.37,0.74,heat));
    return vec4(inked(fire,d*3.4),fillw(d,0.13));
  }`,
});
