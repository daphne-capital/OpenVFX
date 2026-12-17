import { defineShape } from '../core/index.ts';

// A jagged crown with a second tier of leaves catching the light from above.
export const hedgeCrown = defineShape({
  name: 'hedge-crown',
  about: 'Two banks of shadowed foliage with paired leaves along the clipped edge.',
  params: { height: 0.5, grain: 12, key: 0, fold: 1, dyed: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x;
    float y = (uv.y + 0.39) / max(p_fold, 0.001) - 0.39;
    float side = abs(x) - 0.85*smoothstep(0.0,0.64,p_fold);
    float seed = p_key * 10.0;
    float crown = 0.042 * sin(10.0*x + seed) + 0.031 * sin(21.0*x - seed)
                + 0.055 * vnoise(vec2(x * 14.0,seed)) - 0.9 * max(abs(x)-0.74, 0.0);
    float top = -0.39 + p_height + crown;
    float scallop = vnoise(vec2(x * 43.0, seed + 2.0));
    float base = -0.42 + 0.026 * sin(18.0*x) + 0.03 * scallop;
    float edge = max(max(side + 0.026*sin(y*38.0), base-y), y-top + 0.064*scallop);
    float leaf = 1.0;
    float gleam = 0.0;
    for (int j=0; j<3; j++) {
      float row = float(j);
      float grid = x * p_grain + 0.36*row;
      float key = floor(grid);
      float h = hash21(vec2(key + seed, row + 0.2));
      float dx = fract(grid) - 0.5;
      float root = (key + 0.5 - 0.36*row) / p_grain;
      float tuft = -0.39 + p_height + 0.042*sin(10.0*root + seed) + 0.031*sin(21.0*root - seed)
                 - 0.9*max(abs(root)-0.74,0.0);
      float dy = (y-tuft + row*p_height*0.285 + 0.056*h) * p_grain;
      vec2 q = vec2(abs(dx)-0.205, dy-0.085);
      float a = 0.72*q.x + 0.69*q.y;
      float b = 0.72*q.y - 0.69*q.x;
      float d = (length(vec2(a, 1.48*b)) + 0.22*abs(b) - (0.29+0.075*h))/p_grain;
      leaf = min(leaf, d);
      gleam = max(gleam, fillw(d, 0.02) * (0.62 + 0.38*h) * (1.0-0.22*row));
    }
    float d = min(edge, max(leaf, side-0.016));
    float rise = smoothstep(base, top+0.06, y);
    vec3 shade = mix(c0, c1, rise*0.78) * (0.13 + 0.19*rise);
    vec3 tip = mix(c1, c2, 0.38 + 0.28 * sin(14.0*x + seed));
    vec3 col = mix(shade, tip*0.65, gleam);
    float tier = rise + 0.12*sin(17.0*x + seed) + 0.14*gleam;
    vec3 leaves = mix(c0, c1, smoothstep(0.22,0.42,tier));
    leaves = mix(leaves, c2, smoothstep(0.58,0.8,tier));
    col = mix(col, leaves*(0.86+0.14*gleam), p_dyed);
    return vec4(inked(col, d), fillw(d, 0.055));
  }`,
});

// Each insect has a home cell. Include the neighbours so an arc or a halo
// can cross the cell boundary without being cut off.
export const hedgeFlight = defineShape({
  name: 'hedge-flight',
  about: 'A staggered flight of lantern beetles with paired wings and pulsing abdomens.',
  params: { cells: 6, key: 0, row: 0, level: 0, range: 0.1, radius: 0.03, phase: 0, cycles: 3, calm: 0, aura: 0, fold: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float grid = uv.x * p_cells / 1.55 + p_cells*0.5;
    float cover = 0.0;
    vec3 col = c0;
    for (int j=0; j<7; j++) {
      float i = floor(grid) + float(j) - 3.0;
      if (i >= 0.0 && i < p_cells) {
        vec2 key = vec2(i+3.0, p_key*18.0 + p_row*7.0);
        float h = hash21(key);
        float k = hash21(key.yx + 4.6);
        float phase = 6.2831853*h;
        float t = p_phase + phase;
        float beat = 0.5 + 0.5*cos(p_phase*(p_cycles+step(0.55,k)*(1.0-p_calm)) + phase + 0.62*sin(t));
        float blink = mix(smoothstep(0.18,0.98,beat), 0.53+0.45*beat, p_calm);
        float x = (i+0.5+0.46*(k-0.5)-p_cells*0.5) * 1.55/p_cells;
        float y = p_level + 0.21*(h-0.5) + 0.053*sin(x*10.0+p_key);
        vec2 flight = vec2(0.68*cos(t)+0.32*sin(2.0*t+3.0*k), 0.66*sin(2.0*t)+0.34*cos(3.0*t+k));
        vec2 pos = vec2(x,y) + p_range*flight;
        vec2 q = uv - clamp(pos, vec2(-0.86), vec2(0.86));
        float r = p_radius*(0.73 + 0.45*k)*p_fold;
        float size = max(0.0001, r*(0.27 + 0.73*blink));
        float d = length(q);
        float a;
        vec3 tint = mix(c0,c1,step(0.52,h));
        if (p_aura > 0.0) {
          a = halo(d, size*p_aura) * blink;
          if (EDGE < 0.2) a = fillw(d-size*1.64,0.03) * step(0.56,blink);
        } else {
          float body = d-size;
          vec2 wing = vec2(abs(q.x), q.y) - size*vec2(0.85,1.14);
          float wd = length(vec2(wing.x+wing.y, 2.4*(wing.y-wing.x))) - size*1.02;
          a = fillw(min(body,wd),0.018);
          tint = mix(tint, c2, fillw(d-size*0.61,0.012) * (0.45+0.55*blink));
          tint = mix(tint, c1, fillw(wd,0.014)*0.7);
        }
        if (a>cover) { cover = a; col = tint; }
      }
    }
    return vec4(col, cover);
  }`,
});
