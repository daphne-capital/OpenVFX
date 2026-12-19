import { defineShape } from '../core/define.ts';

export const leadedSquare = defineShape({
  name: 'leaded-square',
  about: 'A clipped square of cathedral glass with a star, a ring of kites and a tiled border.',
  params: { lead: 0.019, points: 8, grain: 1, gleam: -2 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = abs(uv);
    float edge = max(max(v.x,v.y)-0.95,(v.x+v.y-1.69)*0.7071);
    float r = length(uv);
    float sector = 6.2831853/p_points;
    float a = atan(uv.y,uv.x+0.00001);
    float wedge = floor(a/sector+0.5);
    float b = abs(a-sector*wedge);
    vec2 q = r*vec2(cos(b),sin(b));
    float seam = min(abs(edge+0.055),abs(edge+0.186));
    float tint = mod(wedge,2.0);
    vec3 pane = mix(c0,c1,tint);
    if (edge > -0.186) {
      float strip = min(v.x,v.y);
      float tile = abs(mod(strip+0.125,0.25)-0.125);
      seam = min(seam,min(0.125-tile,abs(v.x-v.y)*0.7071));
      pane = mix(c2,c1,step(0.5,mod(floor(strip*4.0+0.5),2.0)));
      if (edge > -0.055) pane = c1*0.65;
    } else {
      float spoke = r*sin(0.5*sector-b);
      float star = (q.x+q.y*0.96/tan(0.5*sector)-0.665)*0.42;
      float hub = r-0.161;
      seam = min(seam,min(abs(hub),abs(r-0.704)));
      if (hub < 0.0) {
        pane = c2;
      } else if (star < 0.0) {
        pane = mix(c2,c0,tint)*(0.76+0.24*step(0.0,a-sector*wedge));
        seam = min(seam,min(abs(star),spoke));
      } else {
        seam = min(seam,min(star,q.y));
        pane = mix(c1,c0,step(0.704,r));
      }
    }
    float ripple = vnoise(uv*8.0+vec2(p_grain,3.0));
    float streak = abs(uv.x-0.38*uv.y-p_gleam);
    pane *= 0.68+0.29*ripple+0.12*uv.y;
    pane += c2*(0.19*fillw(streak-0.14,0.14)+0.37*fillw(streak-0.043,0.055));
    float detail = 1.0-smoothstep(0.12,0.23,PIXEL);
    float came = min(mix(abs(edge+0.186),seam,detail),-edge);
    pane = mix(pane,c1*0.085,fillw(came-max(min(0.215*PIXEL,0.027),p_lead),0.023));
    return vec4(inked(pane,edge*2.0),fillw(edge,0.18));
  }`,
});

export const screwClamp = defineShape({
  name: 'glass-screw-clamp',
  about: 'A padded jaw on a threaded shaft travelling through a ferrule, with a turning crossbar.',
  params: { feed: 0, span: 0.5, turn: 0 },
  glsl: `float clampBox(vec2 p, vec2 halfSize, float bevel) {
    vec2 d = abs(p)-halfSize+bevel;
    return length(max(d,vec2(0.0)))+min(max(d.x,d.y),0.0)-bevel;
  }
  vec4 shape(vec2 uv) {
    vec2 p = uv+vec2(0.29,0.0);
    float x = p.x-p_feed;
    float y = p.y;
    float shaft = max(0.125,min(0.18,0.6*PIXEL));
    float bar = clampBox(vec2(x-0.58,y),vec2(0.47,shaft),0.02);
    float thread = fract(9.0*x-y*1.9);
    vec3 col = mix(c1*0.4,c2,0.28+0.7*thread)*(0.74+1.7*y);
    float reach = 0.10+0.365*abs(cos(p_turn));
    float grip = max(0.077,min(0.134,0.55*PIXEL));
    float lever = clampBox(vec2(x-0.975,y),vec2(grip,reach),0.034);
    float knob = length(vec2(x-0.975,abs(y)-reach))-max(grip,0.098);
    float handle = min(lever,knob);
    if (handle < bar) col = mix(c0,c2,step(x,0.997));
    float d = min(bar,handle);
    float collar = clampBox(p-vec2(0.66,0.0),vec2(0.158,0.254),0.055);
    if (collar < d) {
      col = mix(c1*0.6,c0,smoothstep(-0.23,0.12,y));
      col = mix(col,c2,fillw(abs(y-0.135)-0.037,0.055));
      col *= 1.0-0.57*step(0.097,abs(p.x-0.66));
    }
    d = min(d,collar);
    float pad = clampBox(vec2(x-0.012,y),vec2(0.129,p_span),0.056);
    float shoe = clampBox(vec2(x-0.176,y),vec2(0.103,p_span*0.79),0.046);
    float jaw = min(pad,shoe);
    if (jaw < d) {
      col = mix(c1*0.42,c0,step(-0.053,x));
      if (shoe < pad) col = mix(c1,c0,0.52+0.46*y/p_span);
      col = mix(col,c2,fillw(abs(x-0.062)-0.028,0.05));
      col *= 1.0-0.56*step(p_span*0.75,abs(y));
    }
    d = min(d,jaw);
    float outline = PIXEL > 0.0 ? 0.0 : 0.026;
    col = mix(col,c1*0.12,fillw(-d-outline,0.06));
    return vec4(inked(col,d*2.4),fillw(d,0.115));
  }`,
});

export const seatGleam = defineShape({
  name: 'glass-seat-gleam',
  about: 'A sharp four-point glint where a pressure pad seats.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float d = (sqrt(q.x)+sqrt(q.y)-0.93)*0.55;
    return vec4(mix(c0,c1,smoothstep(0.0,0.56,length(q))),fillw(d,0.18));
  }`,
});
