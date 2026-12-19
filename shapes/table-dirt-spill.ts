import { defineShape } from '../core/define.ts';

export const plankTable = defineShape({
  name: 'spill-plank-table',
  about: 'Foreshortened boards with winding grain, oval knots, a bevel and two pegged legs.',
  params: { grain: 1, knot: 0.5, plank: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float span = 0.95 - 0.14 * max(y - 0.02, 0.0);
    float slab = max(x - span, max(y - 0.89, -0.19 - y));
    float leg = max(abs(x - 0.78) - (0.066 + 0.017*y), max(-0.94-y, y+0.12));
    float d = min(slab, leg);
    if (p_plank < 0.5) d = max(d,y-0.344);
    else if (p_plank < 1.5) d = max(d,max(0.344-y,y-0.634));
    else d = max(d,0.634-y);
    float depth = (y-0.02) / (1.19 - 0.20*y);
    vec2 board = vec2(uv.x/span, depth*3.46);
    float row = floor(board.y);
    float v = fract(board.y);
    float knotX = mod(row, 2.0) < 0.5 ? -p_knot : 0.79 - p_knot * 0.45;
    vec2 delta = vec2((board.x-knotX)*4.6, (v-0.49)*1.45);
    float r = length(delta);
    float drift = 0.09*sin(6.0*board.x + 4.0*row) + 0.16*vnoise(vec2(3.4*board.x, 1.7*board.y+PLAY));
    float fibre = (board.y + drift + delta.y * 0.45 * exp(-3.5*r*r)) * p_grain;
    float lines = sin(29.0*fibre + 2.0*sin(8.0*fibre));
    float vein = smoothstep(0.62, 0.98, lines) * (0.22 + 0.78*vnoise(vec2(5.0*board.x,fibre*11.0)));
    float knot = (1.0-smoothstep(0.25,0.39,r))*(0.48 + 0.48*cos(32.0*r));
    vec3 wood = mix(c0,c2,0.10 + 0.12*mod(row,2.0));
    vec3 paint = wood * (0.87 - 0.32*vein - 0.46*knot + 0.06*sin(68.0*fibre));
    paint = mix(paint, c1*0.32, 1.0-smoothstep(0.018,0.055,v));
    paint = mix(paint, c2, 0.42*smoothstep(0.94,0.99,v));
    if (y < 0.02) {
      float peg = length(vec2((x-0.78)*2.0,y+0.081));
      paint = mix(c0,c1,0.28) * (0.5 + 0.05*sin(94.0*y + 2.0*uv.x));
      paint += c2 * (0.64*smoothstep(-0.029,0.015,y) + 0.28*(1.0-smoothstep(0.028,0.045,peg)));
      if (y < -0.19) paint = mix(c1,c0,step(x,0.80)*0.6) * (0.38 + 0.23*smoothstep(0.19,0.48,-y) + 0.05*sin(x*212.0));
    }
    return vec4(inked(paint,d*2.1), fillw(d,0.075));
  }`,
});

export const looseSoil = defineShape({
  name: 'spill-loose-soil',
  about: 'A broken mound of earth with a shaded front bank and flecks of grit.',
  params: { rough: 1, lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * SIZE + vec2(PLAY*8.0, 3.0);
    float grit = vnoise(q*17.0);
    float lumps = vnoise(q*6.0);
    float x = uv.x + p_lean * (uv.y+0.55);
    float lip = -0.49 + 1.18*pow(max(0.0, 1.0-abs(x)*1.19),0.74);
    float slope = uv.y - lip - (0.34*lumps + 0.2*grit - 0.26)*p_rough;
    float base = length(vec2(uv.x*1.06, (uv.y+0.36)*1.83))-0.94;
    float d = max(slope, base + (grit-0.5)*0.12);
    float bank = smoothstep(-0.54,-0.42,uv.y+0.26*lumps-0.12);
    float fleck = smoothstep(0.72,0.85,grit);
    vec3 soil = mix(c1,c0,0.22 + 0.53*bank);
    soil *= (0.20 + 0.45*lumps + 0.13*grit - 0.13*uv.x);
    soil = mix(soil, c2*0.76, fleck*0.72 + 0.28*smoothstep(-0.17,0.0,slope));
    return vec4(inked(soil,d*1.6),fillw(d,0.12));
  }`,
});
