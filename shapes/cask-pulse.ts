import { defineShape } from '../core/define.ts';

export const cooperage = defineShape({
  name: 'cask-pulse-staves',
  about: 'Bowed staves with riveted hoops, a recessed lid and light leaking between boards.',
  params: { boards: 7, bow: 0.12, band: 0.075, seam: 0.018, pulse: 0.6, grain: 0, patina: 0.24 },
  glsl: `vec4 shape(vec2 uv) {
  float y = uv.y;
  float x = uv.x;
  float rim = 0.53;
  float wid = rim + p_bow * (1.0 - pow(clamp(abs(y) / 0.69, 0.0, 1.0), 2.0));
  float s = clamp(x / wid, -1.0, 1.0);
  float front = sqrt(max(0.0, 1.0 - s*s));
  float z = y + 0.164 * front;
  float body = max(abs(x)-wid, abs(z)-0.69);
  float lid = length(vec2(x, (y-0.69)*3.23)) - rim;
  float edge = min(body, lid*0.52);
  float u = 0.5 + asin(0.985*s) / 2.80;
  float plank = u * p_boards;
  float id = floor(plank);
  float f = fract(plank);
  float noise = hash21(vec2(id, p_grain));
  float knot = length(vec2((f-0.5)*1.5, (z-0.48*(noise-0.5))*2.7));
  float grain = sin(f*21.0 + sin(y*5.0 + noise*6.0)*1.2 + 12.0*noise + 3.0*exp(-knot*4.0));
  float whorl = (1.0-smoothstep(0.09,0.33,knot)) * (0.26+0.21*cos(31.0*knot));
  float shade = (0.23 + 0.42*front - s*0.15) * (0.73 + noise*0.43 + 0.09*grain - whorl);
  float crack = min(f,1.0-f) * 3.0*wid / p_boards;
  float lit = (0.3+0.7*p_pulse) * (0.72+0.28*cos(7.0*z+id));
  float slit = max(0.42*PIXEL, p_seam*(0.27 + 0.9*lit));
  float leak = 1.0-smoothstep(slit, slit+0.011, crack);
  float bloom = exp(-crack*24.0) * lit;
  vec3 oak = mix(c1*p_patina, c0, 0.9*shade) * (0.64 + 0.22*p_pulse);
  vec3 col = mix(oak, c0, bloom*0.75);
  col = mix(col, mix(c0, c2, lit)*(1.0+0.54*lit), leak*(0.38+0.62*p_pulse));
  // Raised iron, a bevel on its upper lip and one stud on each stave.
  float h = z - (z > 0.0 ? 0.415 : -0.44);
  float band = abs(h)-p_band;
  if (band < 0.0) {
    float shine = pow(max(0.0, 1.0-abs(s+0.43)), 7.0);
    col = mix(c1*p_patina, c2, (0.08+0.2*shine+0.07*front)*front);
    col *= 0.45+0.55*smoothstep(-p_band, -p_band+0.028, h);
    col += c0*(0.16+0.38*front)*smoothstep(p_band-0.027,p_band-0.008,h);
    float pin = length(vec2((f-0.5)*2.7*wid/p_boards, h));
    col = mix(col, c2*(0.45 + h*8.0), fillw(pin-min(0.025,p_band*0.4),0.028));
  }
  if (lid < 0.0) {
    float board = abs(fract((x+0.037)*5.0)-0.5);
    float cut = 1.0-smoothstep(0.018,0.066,board);
    col = mix(c1*0.35,c0,0.51-0.23*x+0.054*sin(88.0*x+sin(26.0*y)));
    col *= 0.89-0.41*cut;
    float join = abs(lid+0.088);
    col = mix(col, mix(c0,c2,p_pulse), (0.36+0.64*p_pulse)*(1.0-smoothstep(0.012,0.044,join)));
    if (lid > -0.052) col = mix(c1*0.4,c0,0.54-0.42*x);
  }
  return vec4(inked(col,edge*1.6), fillw(edge,0.18));
}`,
});

export const caskSpill = defineShape({
  name: 'cask-pulse-spill',
  about: 'A spreading wash with a honey centre and a soft outer penumbra.',
  params: { pulse: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = 1.0-smoothstep(0.08,0.98,r);
  vec3 tint = mix(c1,c0,smoothstep(0.06,0.75,r));
  tint = mix(tint,c2,0.28*smoothstep(0.56,0.98,r));
  if (EDGE < 0.2) {
    float stepLight = 0.18 + 0.22*step(r,0.62) + 0.29*step(r,0.38);
    return vec4(tint*(stepLight+0.24*p_pulse), fillw(r-0.79,0.22));
  }
  return vec4(tint, a*a*(0.36+0.60*p_pulse));
}`,
});

export const caskShafts = defineShape({
  name: 'cask-pulse-shafts',
  about: 'Tapered shafts of uneven length radiating from a hidden light.',
  params: { count: 11, phase: 0, pulse: 0.7 },
  glsl: `vec4 shape(vec2 uv) {
  float r = length(uv);
  float a = (atan(uv.y,uv.x+0.00001)+p_phase)*p_count/6.2831853;
  float ray = abs(fract(a)-0.5);
  float len = 0.68 + 0.25*sin((floor(a)+0.5)*18.849556/p_count);
  float taper = max(0.0, 1.0-r/len);
  float d = max(ray-0.32*taper, max(r-len,0.22-r));
  float cover = fillw(d,0.12);
  if (EDGE > 0.2) cover *= taper * (0.22+0.64*p_pulse);
  return vec4(mix(c0,c1,taper*0.87), cover);
}`,
});
