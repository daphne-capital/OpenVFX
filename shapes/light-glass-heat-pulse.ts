import { defineShape } from '../core/define.ts';

export const heatPane = defineShape({
  name: 'heat-pane',
  about: 'Cut glass with a bevel catching light on opposite corners and a thin return along its lower edge.',
  params: { height: 0.54, bevel: 0.025 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x - 0.13 * uv.y, uv.y);
    vec2 b = abs(q) - vec2(0.84, p_height);
    float d = max(max(b.x,b.y), (b.x+b.y+0.085)*0.707);
    float rim = stroke(d, p_bevel);
    float lip = stroke(d + 0.052, p_bevel * 0.55) * smoothstep(0.18,0.52,q.x - q.y);
    float shine = smoothstep(0.15,0.78,abs(q.x+q.y));
    vec3 glass = mix(c0,c1,shine);
    return vec4(mix(glass,c2,lip),max(rim,lip));
  }`,
});

export const heatReflection = defineShape({
  name: 'heat-reflection',
  about: 'Parallel sky reflections kink locally as a ripple of heated air crosses them.',
  params: { height: 0.54, bend: 0.035, angle: 0.48, beam: 0.12, offset: 0, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y / p_height;
    float t = U * 6.2831853;
    float heat = exp(-4.0*y*y);
    float wave = sin(15.0*y - 2.0*t + 3.0*uv.x) + 0.42*sin(26.0*y - 3.0*t);
    float x = uv.x - p_angle*uv.y + p_offset + p_bend*heat*wave*p_drift;
    float a = abs(x+0.355) - p_beam*0.5;
    float b = abs(x+0.235) - p_beam*0.15;
    float c = abs(x-0.455) - p_beam*0.29;
    float edge = max(abs(y)-0.89, abs(uv.x-0.13*uv.y)-0.755);
    float mask = fillw(max(edge,min(a,min(b,c))),0.13);
    vec3 tone = mix(c0,c1,smoothstep(-0.65,0.65,y));
    tone = mix(tone,c2,1.0-smoothstep(0.0,p_beam*0.55,abs(x+0.235)));
    return vec4(tone,mask);
  }`,
});

export const heatMirage = defineShape({
  name: 'heat-mirage',
  about: 'A trembling pool of reflected light with thin detached caustics above and below the hot line.',
  params: { reach: 0.68, depth: 0.21, bend: 0.035, power: 0.8, drift: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = U * 6.2831853;
    float x = uv.x / p_reach;
    float wave = sin(x*8.0-t) + 0.45*sin(x*15.0+2.0*t);
    float y = (uv.y - 0.06*uv.x - p_bend*p_drift*wave) / p_depth;
    float r = length(vec2(x, y));
    float body = 1.0 - smoothstep(0.0,1.0,r);
    float caustic = abs(abs(y+0.12*sin(5.0*x+t)*p_drift)-0.91) + 0.36*abs(x);
    float fringe = fillw(caustic - 0.19,0.18);
    float a = EDGE > 0.2 ? max(body*0.94,fringe*0.6) : max(fillw(r-0.73,0.2),fringe);
    vec3 tone = mix(c0,c1,smoothstep(0.12,0.76,body));
    tone = mix(tone,c2,fringe);
    return vec4(tone,a*p_power);
  }`,
});

export const heatGlint = defineShape({
  name: 'heat-glint',
  about: 'A blade of glare with a compact white centre and a steep cross reflection.',
  params: { width: 0.055, tilt: 0.48 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x,uv.y-0.06*uv.x);
    float w = max(p_width,1.2*PIXEL);
    float ray = abs(q.y) - max(0.52*PIXEL,w*(0.12+0.88*pow(max(0.0,1.0-abs(q.x)*1.08),2.0)));
    float crossRay = abs(q.x-p_tilt*q.y) - max(0.55*PIXEL,w*1.25*pow(max(0.0,1.0-abs(q.y)*2.06),1.5));
    float d = min(max(ray,abs(q.x)-0.92),max(crossRay,abs(q.y)-0.47));
    d = min(d,length(q)-p_width*1.55);
    vec3 hot = mix(c0,c1,smoothstep(0.04,0.55,length(q)));
    return vec4(hot,fillw(d,0.1));
  }`,
});
