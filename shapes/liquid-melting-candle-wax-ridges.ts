import { defineShape } from '../core/define.ts';

export const waxPillar = defineShape({
  name: 'wax-ridge-pillar',
  about: 'A cylindrical candle with a sunken elliptical pool and a rolled foot.',
  params: { heat: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x / 0.84;
    float y = uv.y;
    float bow = sqrt(max(0.0, 1.0 - x*x));
    float side = abs(uv.x) - 0.84;
    float d = max(side, max(y - 0.7 - 0.155*bow, -0.76 - 0.135*bow - y));
    float lightSide = smoothstep(-1.05, -0.48, x) * (1.0-smoothstep(-0.42, 0.93, x));
    float rim = smoothstep(0.82, 1.0, abs(x));
    vec3 col = mix(c1, c0, 0.14 + 0.68*lightSide + 0.17*rim);
    col = mix(col, c2, (0.08 + 0.18*p_heat)*smoothstep(-0.6, 0.55, y));
    col = mix(col, c1, 0.4*(1.0-smoothstep(0.0, 0.085, y+0.76+0.135*bow)));
    float top = length(vec2(x, (y - 0.7)/0.155));
    vec3 well = mix(c2, c0, 0.45 + 0.32*x);
    float pool = length(vec2(x, (y - 0.695)/0.13));
    well = mix(well, mix(c1, c2, 0.24 + 0.45*p_heat), 1.0-smoothstep(0.58, 0.68, pool));
    well = mix(well, c2, 0.8*stroke((pool-0.61)*0.13, 0.018)*smoothstep(0.0, 0.3, -x));
    col = mix(col, well, fillw((top-1.0)*0.15, 0.22));
    return vec4(inked(col, d), fillw(d, 0.32));
  }`,
});

export const waxRunnels = defineShape({
  name: 'wax-ridge-runnels',
  about: 'A continuous front lip feeding uneven wax ribs with rounded, glossy tips.',
  params: { count: 6, reach: 1, thickness: 1, melt: 0, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float bow = sqrt(max(0.0, 1.0 - uv.x*uv.x/0.74));
    float front = 0.71 - 0.145*bow;
    float depth = front - uv.y;
    float d = max(abs(uv.x)-0.86, depth - 0.11 - 0.023*sin(12.0*uv.x+p_phase));
    float gloss = 0.0;
    float across = 0.0;
    float spacing = 1.65/p_count;
    for (int i = 0; i < 8; i++) {
      float n = float(i);
      if (n < p_count) {
        float a = n*2.47 + p_phase;
        float lane = (n+0.5)*spacing - 0.825 + 0.085*spacing*sin(a*1.4);
        float rate = smoothstep(0.02 + 0.23*(0.5+0.5*cos(a)), 0.83+0.16*sin(a), p_melt);
        float run = 0.12 + p_reach*(0.64+0.37*sin(a)+0.1*cos(4.7*n))* (0.15+0.85*rate);
        float laneBow = sqrt(max(0.0, 1.0 - lane*lane/0.74));
        float laneDepth = 0.71 - 0.145*laneBow - uv.y;
        float bend = 0.021*sin(7.0*laneDepth+a)*smoothstep(0.0, 0.45, laneDepth);
        float r = spacing*p_thickness*(0.31 + 0.046*cos(a));
        float dx = uv.x-lane-bend;
        float dy = laneDepth-min(run, 1.39-1.3*r);
        float neck = r*(0.78 + 0.4*exp(-dy*dy/(2.4*r*r)) + 0.55*(1.0-smoothstep(0.0, 0.27, depth)));
        float rib = length(vec2(dx, max(dy, 0.0)))-neck;
        float join = max(0.0, 1.0-abs(d-rib)/0.082);
        if (rib < d) across = dx/r;
        d = min(d, rib) - 0.0205*join*join;
        float bead = length(vec2(dx+0.32*r, dy-0.23*r)) - 0.24*r;
        gloss = max(gloss, fillw(bead, 0.055));
      }
    }
    d = max(d, -depth-0.014);
    float facet = 1.0-smoothstep(-0.52, 0.82, across);
    vec3 col = mix(c0, c2, 0.18 + 0.57*facet);
    col = mix(col, c1, 0.8*smoothstep(-0.042, 0.0, d));
    float ridge = (1.0-smoothstep(0.0, 0.22, abs(across+0.39))) * smoothstep(0.09, 0.21, depth);
    col = mix(col, c2, max(gloss, max(0.68*ridge, 1.0-smoothstep(0.0, 0.062, abs(depth-0.03)))));
    if (PIXEL > 0.0) {
      float edge = min(0.032, PIXEL*0.7);
      vec3 wax = mix(c0, c2, 0.24 + 0.54*step(across, -0.15));
      wax = mix(wax, c2, gloss);
      return vec4(mix(wax, c1*0.72, step(-0.3*edge, d)), fillw(d-0.7*edge, 0.095));
    }
    float shoulder = 0.019*smoothstep(0.03, 0.09, depth);
    col = mix(col, c1*0.52, smoothstep(-0.012, 0.012, d));
    return vec4(inked(col, (d-shoulder)*3.6), fillw(d-shoulder, 0.095));
  }`,
});

export const waxWick = defineShape({
  name: 'wax-ridge-wick',
  about: 'A curved wick under a small two-tone tongue of fire.',
  params: { bend: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float h = (uv.y+0.64)/1.5;
    float x = uv.x - p_bend*h*h + 0.095*sin(5.0*h);
    float flame = length(vec2(x*(0.97+1.9*h*h), uv.y-0.075)) - 0.74;
    float wick = max(abs(uv.x + 0.045)-0.055, abs(uv.y+0.66)-0.29);
    float d = min(wick, flame);
    float heart = length(vec2((x+0.055)*(1.5+1.6*h), uv.y+0.24))-0.42;
    vec3 col = mix(c0, c1, smoothstep(0.12, 0.91, h));
    col = mix(col, c2, fillw(heart, 0.5));
    col = mix(col, c1*0.36, fillw(wick, 0.11));
    return vec4(inked(col, d), fillw(d, 0.32));
  }`,
});
