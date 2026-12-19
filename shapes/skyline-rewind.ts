import { defineShape } from '../core/define.ts';

// Each plot keeps its address. The parapet buckles up into a ridge while
// the floors telescope down and the two outer bays become arched windows.
export const rewindStreet = defineShape({
  name: 'rewind-street',
  about: 'A block of office towers folding into a street of steep gables and chimney pots.',
  params: { plots: 7, salt: 1, far: 0, phase: 0, height: 1, pitch: 1, panes: 1, delay: 0.3 },
  glsl: `vec4 shape(vec2 uv) {
    float w = 1.84 / p_plots;
    float lot = (uv.x + 0.92) / w;
    float id = clamp(floor(lot), 0.0, p_plots - 1.0);
    float x = lot - id - 0.5;
    float y = uv.y + 0.63 - 0.115 * p_far;
    float k = id / (p_plots - 1.0);
    float a = hash21(vec2(id, p_salt));
    float b = hash21(vec2(p_salt + 3.1, id));
    float m = smoothstep(k*p_delay, 1.0 - (1.0-k)*p_delay, p_phase);
    float centre = 1.0 - abs(k*2.0 - 1.0);
    float tower = step(0.98, centre) * p_far;
    float high = (0.34 + 0.35*a + 0.13*centre + p_far*(0.12 + 0.17*b)) * p_height;
    float low = 0.25 + 0.16*b + 0.07*centre + p_far*0.10 + tower*0.072;
    float sill = mix(high, low, m);
    float rise = m * p_pitch * (0.16 + 0.095*a + 0.057*tower);
    float side = abs(x);
    float roof = sill + rise*(1.0 - 2.0*side);
    float edge = (side - 0.465)*w;
    float d = max(max(edge, y - roof), -y);
    float cap = max((side - 0.49)*w, abs(y-roof) - 0.017 - 0.011*m);
    float pent = max((abs(x-0.06) - 0.29)*w, abs(y-sill) - 0.066*(1.0-m));
    float stack = abs(x - mix(-0.29,0.29,step(0.5,b)));
    float top = sill + rise*0.72 + m*0.057;
    float chimney = max((stack - 0.094*m)*w, max(y-top, sill-y));
    float pot = max((stack-0.128*m)*w, abs(y-top) - 0.017*m);
    float mast = max((abs(x+0.13) - 0.035)*w, max(sill-y, y-sill-(1.0-m)*(0.08 + 0.10*b)));
    d = min(d, min(cap, min(pent, mast)));
    d = min(d, min(chimney, pot));

    float shade = 0.37 + 0.17*b + 0.17*p_far + 0.13*y;
    vec3 wall = c0 * shade;
    wall = mix(wall, c1*0.63, (0.13 + 0.29*m)*step(x,-0.23));
    float lintel = roof-y;
    vec3 tile = mix(c1,c2,0.28+0.62*m) * (0.93-0.39*step(0.0,x));
    float band = fillw(lintel - (0.026 + 0.053*m), 0.04);
    wall = mix(wall, tile, band);
    wall = mix(wall, c1, fillw(cap,0.025));
    wall = mix(wall, c0*0.53, fillw(min(chimney,pot),0.04));
    wall = mix(wall, c2, fillw(pot,0.02));

    float storey = mix(0.093,0.147,m);
    float row = floor((y-0.025)/storey);
    float py = (y-0.025)/storey - row - 0.5;
    float px = (abs(x) - 0.194)*w;
    float pane = 0.112*w*p_panes;
    float arch = length(vec2(px, max(0.0,py-0.13)*storey)) - pane;
    float glass = max(abs(px)-pane, (abs(py)-0.235-0.082*m)*storey);
    glass = max(glass, mix(-0.1,arch,m));
    glass = max(glass, max(0.03-y, y-sill+0.052));
    float on = step(0.29, hash21(vec2(row+7.0*id,p_salt+step(0.0,x))));
    vec3 lit = mix(c1, c2, m) * mix(0.32,1.0,on);
    wall = mix(wall, lit, fillw(glass,0.035));
    float attic = length(vec2(x*w,y-sill-rise*0.24)) - 0.026*m;
    wall = mix(wall,c2,fillw(attic,0.028)*m);
    float trim = fillw(abs(y-0.026)-0.008,0.018);
    wall = mix(wall,c1,trim);
    return vec4(inked(wall, d*3.2),fillw(d,0.065));
  }`,
});

export const rewindDial = defineShape({
  name: 'rewind-dial',
  about: 'An open clock rim with long quarter marks and two hands winding backwards.',
  params: { turn: 0, weight: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = length(uv);
    float angle = atan(uv.y,uv.x+0.00001);
    float tick = floor(angle*1.909859 + 0.5);
    float major = 1.0-step(0.5,mod(tick,3.0));
    float h = angle - tick*0.52359878;
    float marks = max(abs(sin(h))*r-0.022*p_weight, abs(r-0.746+0.036*major)-0.065-0.036*major);
    float rim = abs(r-0.89)-0.026*p_weight;
    vec2 a = vec2(cos(p_turn),sin(p_turn));
    vec2 b = vec2(cos(2.67+p_turn/12.0),sin(2.67+p_turn/12.0));
    float big = length(uv-a*clamp(dot(uv,a),-0.12,0.625))-0.027*p_weight;
    float small = length(uv-b*clamp(dot(uv,b),0.0,0.403))-0.042*p_weight;
    float hands = min(min(big,small), r-0.082);
    float d = min(rim,min(marks,hands));
    vec3 col = mix(c0,c1,fillw(marks,0.04));
    col = mix(col,c2,fillw(hands,0.06));
    return vec4(col,fillw(d,0.07));
  }`,
});
