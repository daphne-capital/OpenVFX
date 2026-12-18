import { defineShape } from '../core/define.ts';

// The lamp is projected into each cap's local coordinates. Colour changes travel across
// the surface, rather than brightening the whole mushroom when its centre is near.
export const wispMushroom = defineShape({
  name: 'wisp-mushroom',
  about: 'Spotted bell cap, fluted underside and curved stipe lit by a nearby wisp.',
  params: { lampX: 0, lampY: 1, reach: 1, lean: 0, breadth: 1, spots: 1, tint: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp((uv.y + 0.82) / 0.94, 0.0, 1.0);
  float sx = uv.x - p_lean * h * (2.0 - h) + 0.045 * sin(h * 4.0);
  float stem = max(abs(sx) - 0.103 - 0.109 * (1.0-h)*(1.0-h), max(-0.83-uv.y, uv.y-0.18));
  stem = max(stem, length(vec2(uv.x, min(uv.y+0.72, 0.0)*1.55))-0.211);
  vec2 q = vec2((uv.x-p_lean)/p_breadth, uv.y-0.07);
  q.y += q.x * p_lean * 0.85;
  float dome = length(vec2(q.x, max(q.y,0.0)*0.91)) - 0.695;
  float brim = length(vec2(q.x,q.y*3.85)) - 0.695;
  float cap = min(max(dome,-q.y),brim*0.43);
  float d = min(stem,cap);
  float beam = 1.0 - smoothstep(0.06, p_reach, length(uv-vec2(p_lampX,p_lampY)));
  float lit = clamp(beam * p_tint,0.0,1.0);
  float ridge = 0.5 + 0.5*cos(24.0*atan(q.x,0.32-q.y));
  vec3 stalk = mix(c1,c0,0.25+0.56*smoothstep(-0.12,0.12,sx));
  stalk *= 0.92 - 0.38*h*h;
  vec3 gills = mix(c1,c0,0.12+0.38*ridge);
  float roll = smoothstep(-0.69,0.69,q.y-q.x*0.47);
  vec3 skin = mix(c1,c0,0.12+0.62*roll);
  skin = mix(skin,c2,0.93*lit);
  float freckle = length((q-vec2(-0.23,0.46))*vec2(1.0,1.22))-0.115*p_spots;
  freckle = min(freckle,length((q-vec2(0.23,0.29))*vec2(1.0,1.24))-0.137*p_spots);
  freckle = min(freckle,length(q-vec2(-0.46,0.19))-0.074*p_spots);
  freckle = min(freckle,length((q-vec2(0.15,0.61))*vec2(0.93,1.42))-0.068*p_spots);
  freckle = min(freckle,length(q-vec2(0.49,0.14))-0.06*p_spots);
  skin = mix(skin,mix(c2,c0,lit)*1.17,fillw(freckle,0.12));
  float lip = q.y - 0.07 + 0.17*q.x*q.x;
  vec3 under = mix(gills,c2,lit*0.82);
  vec3 hat = mix(under,skin,fillw(-lip,0.16));
  hat = mix(hat,mix(c0,c2,lit),fillw(abs(lip)-0.024,0.07));
  vec3 rgb = mix(mix(stalk,c2,lit*0.78),hat,fillw(cap,0.4));
  return vec4(inked(rgb,d*1.6),fillw(d,0.34));
}`,
});

export const wispStar = defineShape({
  name: 'mushroom-wisp-star',
  about: 'A soft lantern heart with four tapering rays and a hot central seed.',
  params: { flare: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 local = uv * 1.65;
  vec2 a = abs(local)*vec2(1.16,1.0);
  float d = length(a) - 0.30;
  float rays = (a.x+a.y+7.0*a.x*a.y) - 0.87*p_flare;
  d = min(d,rays*0.28);
  vec3 rgb = mix(c1,c0,smoothstep(0.12,0.48,length(local)));
  return vec4(inked(rgb,d*2.0),max(fillw(d,0.29),EDGE*0.66*halo(max(d,0.0),0.13)));
}`,
});
