import { defineShape } from '../core/define.ts';

/** The shoulders stay on the line; cloth farther from the pegs responds later. */
export const pinnedDress = defineShape({
  name: 'pinned-dress',
  about: 'A pegged sundress with a scooped neck, sash and a rolling, striped hem.',
  params: { lean: 0, wave: 0, flare: 0.54, ripple: 0.04, cut: 0, slope: 0 },
  glsl: `vec4 shape(vec2 point) {
  // Leave a gutter beyond the tipped pegs and the furthest windward fold.
  vec2 uv = point * vec2(1.27,1.18);
  float h = 0.82 - uv.y + p_slope * uv.x * smoothstep(0.21,0.72,uv.y);
  float t = clamp(h / 1.56, 0.0, 1.0);
  float skirt = smoothstep(0.49, 1.6, h);
  float bend = p_lean * t * (0.55 + 0.45*t) + p_wave * t * (1.0-t);
  float x = uv.x - bend;
  float a = abs(x);
  float waist = 0.53 + 0.075*p_cut;
  float drop = max(0.0, (h-waist)/(1.56-waist));
  float bust = 0.245 + 0.04*sin(9.0*h) - 0.025*smoothstep(0.25,waist,h);
  float halfW = mix(bust, 0.186 + (p_flare-0.186)*pow(drop,1.16), smoothstep(waist-0.08,waist+0.04,h));
  float seam = x / max(halfW,0.1);
  float fold = cos(10.0*seam + 2.5*p_wave*skirt + p_cut);
  float hem = 1.55 - 0.085*p_cut - 0.44*p_lean*p_lean - 0.21*p_lean*seam
    + p_ripple*(0.54*fold + 0.75*sin(4.5*seam+5.0*p_wave));
  float neck = length(vec2(x, (h+0.015)*0.88)) - 0.152;
  float cloth = max(max(a-halfW, -neck),max(-h,h-hem));
  // Cap sleeves on the shorter dresses, sleeveless shoulders on the long ones.
  vec2 sleeve = vec2(a-0.289,h-0.158);
  sleeve = vec2(0.86*sleeve.x+0.51*sleeve.y, -0.51*sleeve.x+0.86*sleeve.y);
  float cap = max(abs(sleeve.x)-0.125,abs(sleeve.y)-0.096) - 0.022;
  cloth = min(cloth, max(cap,0.4-p_cut));
  float pleat = smoothstep(-0.65,0.95,fold);
  vec3 dye = mix(c0, c1, 0.12 + 0.48*skirt*(1.0-pleat) + 0.1*seam);
  float border = min(abs(hem-h-0.105)-0.033, abs(h-waist)-0.05);
  float trim = min(border, min(neck-0.038,abs(hem-h-0.192)-0.012));
  dye = mix(dye,c2,fillw(trim,0.07));
  float button = length(vec2(x,abs(h-0.344)-0.054))-0.022;
  dye = mix(dye,c2,fillw(button,0.045));
  vec2 peg = vec2(abs(uv.x)-0.201, h+0.019);
  float clipD = max(abs(peg.x+peg.y*0.13)-0.03, abs(peg.y)-0.079)-0.009;
  float d = min(clipD,cloth);
  vec3 paint = mix(inked(dye,cloth*1.65),inked(c2,clipD*3.0),fillw(clipD,0.08));
  return vec4(paint,fillw(d,0.18));
}`,
});
