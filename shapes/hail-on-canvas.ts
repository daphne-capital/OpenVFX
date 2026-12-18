import { defineShape } from '../core/define.ts';

// x and y locate a strike on the weave. Its signed pressure reverses briefly as the cloth springs back.
export const hailCanvas = defineShape({
  name: 'hail-canvas',
  about: 'Stitched cloth stretched between four eyelets, with three overlapping pressure pockets.',
  params: { ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, cx: 0, cy: 0, cz: 0, radius: 0.34, folds: 4 },
  glsl: `vec3 pocket(vec2 d, float pressure) {
    vec2 v = d * vec2(1.0, 0.78) / p_radius;
    float r = length(v);
    vec2 n = v / max(r, 0.001);
    float slope = dot(n, vec2(0.52, -0.85));
    float cup = exp(-5.0*r*r);
    float ridge = exp(-26.0*(r-0.69)*(r-0.69));
    float fan = sin(5.0*atan(n.y, n.x+0.0001)+1.4*r);
    float crease = fan*fan*exp(-2.6*r*r)*smoothstep(0.12,0.46,r);
    float shade = -0.61*cup + slope*(1.9*r*cup-0.42*ridge) + (crease-0.09*ridge)*0.8;
    return vec3(v*(0.52*cup+0.12*ridge+0.26*crease)*p_radius, shade)*pressure;
  }
  vec4 shape(vec2 uv) {
    vec3 dent = pocket(uv-vec2(p_ax,p_ay),p_az) + pocket(uv-vec2(p_bx,p_by),p_bz) + pocket(uv-vec2(p_cx,p_cy),p_cz);
    float tension = smoothstep(0.55,0.92,max(abs(uv.x),abs(uv.y)));
    vec2 q = uv + dent.xy*(1.0-0.84*tension);
    vec2 hem = abs(q) + vec2(0.043,0.078)*(1.0-q.yx*q.yx) - vec2(0.934,0.912);
    float edge = max(hem.x,hem.y);
    float tuck = sin(q.x*3.14159*p_folds+0.52*sin(4.0*q.y)+0.35*q.y);
    float diagonal = sin(13.0*(abs(q.x)-abs(q.y))+0.7*tuck);
    float silk = 0.49+0.13*tuck+0.05*sin(2.0*tuck)+0.11*diagonal*pow(abs(q.x*q.y),2.0)-0.07*q.x;
    vec2 weave = cos(q*vec2(144.0,112.0));
    silk += 0.025*(weave.x+weave.y) + dent.z;
    vec3 col = mix(c1*0.9,c0,smoothstep(0.29,0.72,silk));
    col *= 0.52+0.48*smoothstep(-0.35,0.29,silk);
    // The contrasting weft catches the light on every raised fold and follows the displaced threads.
    float weft = 0.45 + 0.12*weave.y;
    col = mix(col,c2,weft*smoothstep(0.46,0.71,silk));
    float along = hem.x>hem.y ? q.y*12.0 : q.x*16.0;
    float sew = stroke(edge+0.061,0.012)*smoothstep(0.26,0.4,abs(fract(along)-0.5));
    col = mix(col,mix(c1,c2,0.32),fillw(-edge-0.088,0.09));
    col = mix(col,c2,max(sew,stroke(edge+0.097,0.014)));
    float eye = length(abs(q)-vec2(0.846,0.817));
    col = mix(col,c2,fillw(eye-0.052,0.08));
    float d = max(edge,0.023-eye);
    return vec4(inked(col,d),fillw(d,0.12));
  }`,
});

export const icePellet = defineShape({
  name: 'hail-ice-pellet',
  about: 'An irregular ice bead with a frosted shell, a shadow facet and a bright chipped face.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float a = atan(uv.y,uv.x+0.0001);
    float d = length(uv)-0.81+0.034*cos(a*7.0)+0.04*sin(a*5.0);
    float plane = dot(uv,vec2(-0.52,0.86));
    vec3 col = mix(c1*0.5,c0,0.1+0.9*smoothstep(-0.53,-0.25,plane));
    float facet = max(abs(uv.x+0.08)-0.5,abs(uv.y-0.06+0.42*uv.x)-0.34);
    col = mix(col,c2,0.84*fillw(facet,0.18));
    col = mix(col,1.5*c0+0.45*c2,fillw(length(uv-vec2(-0.28,0.32))-0.24,0.2));
    return vec4(inked(col,d),fillw(d,0.36));
  }`,
});
