import { defineShape } from '../core/index.ts';

export const shakingBrassBell = defineShape({
  name: 'shaking-brass-bell',
  about: 'A cast bell seen from below, with a suspension eye, rolled lip and swinging clapper.',
  params: { swing: 0, strike: 0, flare: 0.22, grain: 0, gleam: 0, tone: 0.29 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 pivot = vec2(0.0, 0.6);
  vec2 v = uv * 1.36 - vec2(0.0, 0.49) - pivot;
  float cs = cos(p_swing);
  float sn = sin(p_swing);
  vec2 q = vec2(cs*v.x + sn*v.y, cs*v.y - sn*v.x) + pivot;
  float h = clamp((0.14-q.y)/0.54, 0.0, 1.0);
  float r = 0.406 + p_flare * h*h*h;
  float shoulder = length(vec2(q.x, max(0.0, q.y-0.14))) - r;
  float lip = 0.43 + p_flare;
  float x = q.x/lip;
  float lipY = q.y + 0.395;
  float mouth = length(vec2(q.x, lipY*4.4)) - lip;
  float shell = min(max(shoulder, -lipY), mouth*0.45);
  float eye = abs(length(q - vec2(0.0,0.638))-0.104)-0.046;
  float collar = length(vec2(max(abs(q.x)-0.114,0.0),q.y-0.513))-0.049;
  float d = min(min(eye,collar),shell);
  float n = clamp(q.x/r, -1.0, 1.0);
  float curve = q.y - 0.045*n*n;
  float shine = n + 0.38 - p_gleam - 0.075*sin(7.0*q.y);
  float spec = 1.0-smoothstep(0.045,0.23,abs(shine));
  float grain = sin(51.0*n + 3.5*sin(9.0*q.y + 4.0*n) + sin(17.0*q.y));
  float side = smoothstep(0.0,0.74,n) + 0.48*smoothstep(0.68,1.0,-n);
  vec3 shadow = mix(c0,c1,p_tone)*(0.54+0.32*p_tone);
  vec3 bright = mix(c0,c2,0.9);
  vec3 paint = mix(c0,shadow,side);
  paint = mix(paint,bright,spec*(1.0-0.76*p_grain));
  paint *= 1.0 + 0.14*p_grain*grain;
  float trim = min(abs(curve-0.256), abs(curve+0.258));
  float band = fillw(trim-0.034,0.13);
  paint = mix(paint,mix(shadow,bright,step(0.0, sin((curve+0.257)*12.23))),band);
  float border = abs(curve+0.166) + abs(fract(n*4.0+0.5)-0.5)*0.105;
  paint = mix(paint,shadow,fillw(border-0.042,0.1)*(1.0-p_grain));
  paint = mix(paint,mix(shadow,c0,0.35+0.65*step(0.0,q.y-0.51)),fillw(min(eye,collar),0.18));
  float rim = length(vec2(x,lipY*4.4/lip));
  vec3 edge = mix(shadow,bright,0.52-0.41*x);
  paint = mix(paint,edge,fillw((rim-1.0)*0.24,0.23));
  paint = mix(paint,shadow*(0.4+0.25*x),fillw((rim-0.79)*0.22,0.24));
  vec2 striker = q - vec2(0.0,-0.345);
  float stem = length(vec2(striker.x*cos(p_strike)+striker.y*sin(p_strike),
    max(0.0,abs(striker.y*cos(p_strike)-striker.x*sin(p_strike)+0.116)-0.088)))-0.028;
  vec2 b = striker - vec2(sin(p_strike),-cos(p_strike))*0.242;
  float ball = length(b)-0.119;
  paint = mix(paint,shadow,fillw(stem,0.08));
  vec3 bead = mix(shadow,c0,1.0-smoothstep(0.056,0.135,length(b+vec2(0.024,-0.02))));
  bead = mix(bead,bright,fillw(length(b+vec2(0.033,-0.033))-0.033,0.07));
  paint = mix(paint,bead,fillw(ball,0.18));
  d = min(d,min(ball,stem));
  return vec4(inked(paint,d),fillw(d,0.36));
}`,
});
