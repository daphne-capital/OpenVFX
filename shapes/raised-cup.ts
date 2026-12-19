import { defineShape } from '../core/define.ts';

export const raisedCup = defineShape({
  name: 'raised-cup',
  about: 'Tapered glazed cup with a loop handle, rolled lip and a narrow foot.',
  params: { taper: 0.17 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv + vec2(0.13, 0.0);
    float x = p.x;
    float a = abs(x);
    float y = p.y;
    float h = clamp((0.58-y)/1.28, 0.0, 1.0);
    float w = 0.606 - p_taper*h*h;
    float bottom = y+0.69-0.15*x*x;
    vec2 q = vec2(a-w, max(y-0.60,-bottom)) + 0.115;
    float body = min(max(q.x,q.y),0.0)+length(max(q,0.0))-0.115;
    vec2 grip = vec2((x-0.587)*1.48,(y-0.025)*0.87);
    grip.x -= 0.165*grip.y;
    float handle = abs(length(grip)-0.315)-0.085;
    float foot = length(vec2(max(a-(0.54-p_taper),0.0),y+0.705-0.18*x*x))-0.055;
    float lip = length(vec2(x,(y-0.60)*2.95))-0.635;
    float d = min(min(body,handle),min(foot,lip));
    float side = x/w;
    float shine = smoothstep(-0.95,-0.5,side)*(1.0-smoothstep(-0.32,0.86,side));
    vec3 paint = mix(c1,c0,0.15+0.83*shine);
    float band = y+0.193*(1.0-side*side);
    paint = mix(paint,c2,fillw(abs(band-0.40)-0.048,0.12));
    paint = mix(paint,c2,fillw(abs(band+0.38)-0.019,0.05));
    float gleam = length(vec2((side+0.65)*4.0,(y+0.06)*1.2))-0.32;
    paint = mix(paint,c2,0.77*fillw(gleam,0.12));
    if (handle<body && body>0.0) paint=mix(c1,c0,smoothstep(-0.3,0.28,grip.y));
    if (foot<body) paint=mix(c1,c0,0.7*shine);
    if (lip<0.0) {
      paint=mix(c2,c1,fillw(lip+0.064,0.1));
    }
    return vec4(inked(paint,d*1.45),fillw(d,0.21));
  }`,
});
