import { defineShape } from '../core/define.ts';

export const pennant = defineShape({
  name: 'flag-stitch-cloth',
  about: 'A forked fly, folded top hem and individual lengths of raised embroidery on one cloth surface.',
  params: { wave: 0.1, phase: 0, depth: 0.42, count: 12, gauge: 0.019, notch: 0.24, pass: 0, head: 0, shine: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float s = clamp((x + 0.76) / 1.58, 0.0, 1.0);
  float phi = 7.7*s - p_phase;
  float lift = p_wave * s * (sin(phi) + 0.22*sin(2.0*phi + 0.6));
  float y = uv.y - lift;
  float h = p_depth * (1.0 - 0.13*s);
  float top = h - y;
  float fly = 0.82 - p_notch * max(0.0, 1.0 - abs(y)/h);
  float edge = max(max(-0.76-x, x-fly), abs(y)-h);
  float seam = top - 0.095;
  if (p_pass < 0.5) {
    float pole = max(abs(x+0.79)-0.035, abs(uv.y+0.065)-0.76);
    float finial = abs(x+0.79) + abs(uv.y-0.715)*0.72 - 0.079;
    float shaft = min(pole,finial);
    float d = min(edge, shaft);
    float ridge = 0.5 + 0.5*cos(phi + 0.55*y + 0.7*sin(phi));
    vec3 dye = mix(c1,c0,0.12+0.82*ridge);
    dye *= 0.68 + 0.24*ridge;
    float trim = min(abs(y+h-0.064), abs(x-fly+0.062));
    dye = mix(dye, c2, fillw(trim-0.019,0.04)*0.86);
    dye = mix(dye, mix(c1,c0,0.25*ridge)*0.57, fillw(top-0.166,0.08));
    dye = mix(dye, c2, fillw(abs(top-0.163)-0.012,0.025)*0.8);
    vec3 metal = mix(c1,c2,0.3+0.7*fillw(abs(x+0.8)-0.012,0.02));
    if (finial < pole) metal = mix(c2,c0,step(-0.79,x));
    return vec4(inked(shaft < edge ? metal : dye, d*2.5), fillw(d,0.13));
  }
  // Measure in stitch pitches. Rounding the ends leaves a puncture between neighbouring threads.
  float stepX = 1.36 / p_count;
  float q = (x+0.7) / stepX;
  float local = (fract(q)-0.5)*stepX;
  float g = max(min(p_gauge,0.24*stepX),0.48*PIXEL);
  float run = max(0.0,abs(local)-0.20*stepX);
  float across = seam + 0.17*local;
  float thread = length(vec2(run*g/(0.17*stepX),across))-g;
  float ends = max(-0.7-x,x-0.66);
  float mask = fillw(max(thread,ends),0.027);
  if (p_pass < 1.5) {
    float groove = length(vec2(run,across-0.009))-g*1.24;
    vec3 yarn = mix(c0,c2,0.74*fillw(abs(across+g*0.32)-0.32*g,0.01));
    return vec4(mix(c1*0.47,yarn,mask),max(mask,fillw(max(groove,ends),0.03)));
  }
  float lag = p_head - floor(q);
  float heat = smoothstep(-0.68,0.0,lag)*(1.0-smoothstep(0.0,2.8,lag))*p_shine;
  return vec4(mix(c0,c1,heat),mask*heat);
}`,
});

export const needleStar = defineShape({
  name: 'flag-stitch-star',
  about: 'A sharp four-point reflection with short diagonal facets and a pool of reflected light.',
  params: { spread: 0.18, luster: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 v = abs(uv);
  float r = length(uv);
  float ray = max(max(v.x*1.18,v.y)-0.93, (v.x*1.18+0.075)*(v.y+0.075)-p_spread*0.44);
  float facets = max(abs(v.x-v.y)*0.71+0.14*r-0.057,r-0.38);
  float d = min(ray*1.9,facets);
  float a = max(fillw(d,0.09), EDGE*0.64*halo(r,0.87));
  vec3 hue = mix(c0,c1,fillw(d+0.025,0.045));
  float reflection = max(fillw(r-0.19,0.1),fillw(d+0.054,0.055));
  return vec4(mix(hue,c2*p_luster,reflection),a);
}`,
});
