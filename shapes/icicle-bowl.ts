import { defineShape } from '../core/define.ts';

export const pendantIce = defineShape({
  name: 'pendant-ice',
  about: 'Tapered frozen pendant with a fractured shoulder and a travelling reflection.',
  params: { tilt: 0, glint: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float t = (uv.y + 0.94) / 1.88;
    float x = uv.x - p_tilt*t;
    float side = 0.04 + 0.62*t + 0.15*smoothstep(0.5,0.82,t);
    float d = max(abs(x)-side, max(-0.94-uv.y, uv.y-0.91+abs(x+0.17)*0.34));
    float facet = x / max(0.04,side);
    vec3 col = mix(c1,c0,0.25+0.55*t);
    col = mix(col,c1,step(0.19+0.18*t,facet)*0.84);
    col = mix(col,c2,0.84*step(-0.81,facet)*step(facet,-0.28+0.3*t));
    float cut = abs(t-0.77+0.18*x);
    col = mix(col,c2,0.78*fillw(cut-0.027,0.05));
    col = mix(col,c2,0.6*halo(abs(t-p_glint-0.12*x),0.12));
    return vec4(inked(col,d),fillw(d,0.32));
  }`,
});

export const catchingGlass = defineShape({
  name: 'catching-glass',
  about: 'Hollow glass bowl with a rolled lip, curved reflections and a foot that catches light from above.',
  params: { light: 0, source: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = uv.x * 1.07;
    float y = uv.y * 1.04;
    float a = abs(x);
    float side = length(vec2(x/0.9,(y-0.51)/1.27));
    float lip = length(vec2(x/0.9,(y-0.49)/0.31));
    float wall = max(side-1.0,y-0.49);
    float base = length(vec2(x/0.39,(y+0.765)/0.105))-1.0;
    float rim = abs(lip-1.0)*mix(0.31,0.77,smoothstep(0.7,0.92,a))-0.035;
    float pool = length(vec2(x/0.808,(y-0.32)/0.26))-1.0;
    float edge = min(min(wall, (lip-1.0)*0.31),base*0.1);
    float signal = p_light*halo(abs(x-p_source),0.77);
    float shine = fillw(abs(side-0.84)-0.045,0.12)*step(y,0.12)*step(-0.53,y);
    float foot = fillw(base*0.1,0.14);
    float reflection = max(shine*step(0.33,a),foot);
    float border = max(fillw(rim,0.07),fillw(abs(side-0.973)-0.033,0.09)*step(y,0.49));
    float floorLight = halo(abs(y+0.59+0.25*x*x),0.16);
    float caustic = 0.5+0.5*cos(24.0*x+4.0*y);
    vec3 glass = mix(c1,c0,0.12+0.35*a+0.21*floorLight);
    glass = mix(glass,c0,signal*(0.56+0.4*caustic));
    glass = mix(glass,c2,signal*(0.34+0.64*floorLight));
    vec3 surface = mix(c1,c0,0.13+0.79*signal);
    surface = mix(surface,c2,signal*0.86+0.12*step(0.23,y));
    float wet = fillw(pool*0.26,0.12);
    vec3 col = mix(glass,surface,wet);
    col = mix(col,mix(c0,c2,0.45+0.53*signal),reflection);
    col = mix(col,mix(c0,c2,0.5+0.45*sin(6.0*x+1.1)),border);
    float body = fillw(edge,0.14);
    float pane = fillw(0.65-side,0.08)*fillw(side-0.918,0.08)*step(y,0.12);
    float contour = fillw(abs(side-0.76)-0.052,0.06)*step(y,0.07);
    float coverage = EDGE > 0.2 ? 0.28+0.49*signal+0.19*floorLight : max(1.0-pane,contour*step(0.12,signal));
    col = mix(col,c2,contour*signal);
    float alpha = max(border,body*max(coverage,max(reflection,wet)));
    return vec4(inked(col,min(edge,rim)*2.8),alpha);
  }`,
});

export const meltPearl = defineShape({
  name: 'melt-pearl',
  about: 'A suspended drop with a narrow neck and a bright, curved lower lens.',
  params: {},
  glsl: `vec4 shape(vec2 uv) {
    float y = uv.y;
    float d = length(vec2(uv.x,(y+0.31)*1.25))-0.72;
    float neck = max(abs(uv.x)-0.54+0.56*y, max(y-0.92,-y-0.04));
    d = min(d,neck);
    vec3 col = mix(c0,c1,smoothstep(-0.75,0.57,uv.x+0.55*y));
    float gleam = length((uv-vec2(-0.23,-0.14))*vec2(1.2,1.0));
    col = mix(col,c2,max(fillw(gleam-0.2,0.2),0.9*smoothstep(0.49,0.8,-y)));
    return vec4(inked(col,d),fill(d));
  }`,
});
