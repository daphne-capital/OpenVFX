import { defineShape } from '../core/define.ts';

export const swapSquare = defineShape({
  name: 'swap-square',
  about: 'A bevelled playing square with a recessed seat and four corner studs.',
  params: { seat: 0.58 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = abs(uv);
    float edge = max(max(q.x,q.y)-0.91,(q.x+q.y-1.64)*0.7071);
    float r = length(uv);
    vec3 tile = mix(c0,c1,0.24+0.12*uv.y);
    tile = mix(tile,c1,0.48*stroke(edge+0.105,0.035));
    tile = mix(tile,c0*0.43,fill(r-p_seat));
    tile = mix(tile,c2,0.65*stroke(r-p_seat,0.04));
    tile = mix(tile,c2,fillw(length(q-vec2(0.68))-0.052,0.08));
    return vec4(inked(tile,edge),fill(edge));
  }`,
});

export const swapCounter = defineShape({
  name: 'swap-counter',
  about: 'A thick game counter with a raised lip and a rotating diamond or cross inlay.',
  params: { badge: 0, angle: 0, stamp: 0.36, tilt: 0.75 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 top = vec2(uv.x,(uv.y-0.09)/p_tilt);
    float r = length(top);
    float d = length(vec2(uv.x,(uv.y-clamp(uv.y,-0.09,0.09))/p_tilt))-0.86;
    vec3 side = mix(c1,c0,0.32+0.18*uv.x);
    vec3 face = mix(c0,c2,0.11+0.12*top.y);
    face = mix(face,c1,0.78*stroke(r-0.64,0.068));
    face = mix(face,c2,stroke(r-0.765,0.046)*smoothstep(-0.2,0.6,top.y-top.x));
    float ca = cos(p_angle), sa = sin(p_angle);
    vec2 p = abs(vec2(ca*top.x-sa*top.y, sa*top.x+ca*top.y));
    float gem = (p.x+p.y-p_stamp*1.2)*0.7071;
    float crossMark = max(min(p.x,p.y)-p_stamp*0.34,max(p.x,p.y)-p_stamp);
    float symbol = mix(gem,crossMark,p_badge);
    face = mix(face,c1*0.52,fillw(symbol-0.074,0.28));
    face = mix(face,c2,fillw(symbol,0.28));
    vec3 paint = mix(side,face,fillw(r-0.85,0.45));
    return vec4(inked(paint,d),fill(d));
  }`,
});
