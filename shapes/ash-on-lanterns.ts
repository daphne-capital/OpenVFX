import { defineShape } from '../core/define.ts';

/** The roof line is also the contact surface for the drifting cinders. */
export const sootLantern = defineShape({
  name: 'soot-lantern',
  about: 'A pierced metal hood, carrying ring and three tapered panes lit from low inside.',
  params: { heat: 0.5, pane: 0.38 },
  glsl: `vec4 shape(vec2 uv) {
  float x = abs(uv.x);
  float y = uv.y;
  float side = p_pane + 0.09*y;
  float body = max(x-side, abs(y+0.11)-0.49);
  float foot = max(x - p_pane - 0.055 + 0.15*(y+0.69), abs(y+0.66)-0.095);
  float hood = max(x-0.59, max(y-0.66+0.48*x, 0.30-y));
  float vent = max(x-0.16,abs(y-0.625)-0.087);
  float loopD = abs(length(vec2(x,y-0.805))-0.125)-0.034;
  float d = min(min(body,foot),min(min(hood,vent),loopD));
  float lip = max(x-0.59,abs(y-0.333)-0.032);
  float trim = min(lip,max(x-p_pane-0.035,abs(y+0.602)-0.027));
  vec3 iron = mix(c1,c0,0.19+0.14*uv.x)*0.56;
  vec3 metal = mix(iron,c1,0.34*fillw(hood,0.15));
  metal = mix(metal,c2,0.74*fillw(trim,0.04));
  float vents = max(abs(x-0.072)-0.027,abs(y-0.637)-0.038);
  metal = mix(metal,c0,fillw(vents,0.045));
  float paneD = max(x-side+0.061,abs(y+0.14)-0.404);
  float rib = abs(x-0.55*side)-0.022;
  float warmth = 1.0-smoothstep(0.0,0.65,length(vec2(x*1.5,y+0.29)));
  vec3 glass = mix(c1*0.34,c0,0.22+p_heat*warmth);
  glass = mix(glass,c2,0.36*smoothstep(0.48,0.66,x/side));
  float glint = max(abs(uv.x+side*0.72)-0.016,abs(y-0.06)-0.12);
  glass = mix(glass,c0,0.67*fillw(glint,0.04));
  vec3 col = mix(metal,glass,fillw(max(paneD,-rib),0.09));
  return vec4(inked(col,d*1.8),fillw(d,0.18));
}`,
});

export const lowWick = defineShape({
  name: 'low-wick',
  about: 'A bent, tapered wick flame with a bead of light near its foot.',
  params: { lean: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float h = clamp(0.5+uv.y*0.5,0.0,1.0);
  vec2 q = vec2(uv.x-p_lean*h*h,uv.y+0.04);
  float d = length(vec2(q.x/(1.03-0.87*h),q.y))-0.83;
  float heart = length(vec2(q.x*2.5,q.y+0.34))-0.34;
  return vec4(inked(mix(c0,c1,fillw(heart,0.4)),d),fillw(d,0.42));
}`,
});
