import { defineShape } from '../core/define.ts';

// All five toe pads share one patch of surface, including their reflected highlights.
export const wetToes = defineShape({
  name: 'wet-toes',
  about: 'Five tapering toe impressions made in succession as weight rolls forward.',
  params: { dryAt: 1.22, pressure: 1 },
  glsl: `vec4 toePrint(vec2 point, vec2 centre, vec2 radii, float index) {
  float stamp = 1.0 - pow(1.0-clamp((T-0.014*index)*7.0,0.0,1.0),3.0);
  float wet = 1.0 - smoothstep(p_dryAt,2.06,T+0.086+0.029*index);
  float weight = stamp*wet*p_pressure;
  vec2 delta = point-centre;
  float angle = centre.x*0.73;
  vec2 axis = vec2(cos(angle),sin(angle));
  vec2 q = vec2(dot(delta,vec2(axis.x,-axis.y)),dot(delta,axis.yx))/radii;
  float d = length(q) - 0.94*weight;
  vec3 col = mix(c0,c1,smoothstep(0.0,0.93*weight+0.001,length(q)));
  vec2 glint = q-vec2(-0.32,0.35)*weight;
  vec2 reflection = vec2(dot(glint,vec2(0.84,-0.54)),dot(glint,vec2(0.54,0.84)));
  float shine = length(reflection*vec2(2.5,5.2)) - weight;
  col = mix(col,c2,fillw(shine,0.34)*smoothstep(0.0,0.45,weight));
  return vec4(inked(col,d),fillw(d,0.45)*smoothstep(0.0,0.15,weight));
}
vec4 shape(vec2 uv) {
  vec2 p = uv*vec2(0.63,0.37) + vec2(0.0,0.69);
  vec4 t = toePrint(p,vec2(-0.342,0.759),vec2(0.134,0.171),0.0);
  vec4 b = toePrint(p,vec2(-0.074,0.76),vec2(0.095,0.127),1.0);
  if (b.a > t.a) t = b;
  b = toePrint(p,vec2(0.133,0.716),vec2(0.081,0.11),2.0);
  if (b.a > t.a) t = b;
  b = toePrint(p,vec2(0.306,0.628),vec2(0.069,0.094),3.0);
  if (b.a > t.a) t = b;
  b = toePrint(p,vec2(0.435,0.502),vec2(0.06,0.078),4.0);
  if (b.a > t.a) t = b;
  return t;
}`,
});

// Distances in sole coordinates. The ball bears most of the pressure, the arch barely touches.
export const wetSole = defineShape({
  name: 'wet-sole',
  about: 'A barefoot pressure print with a shallow outside arch, pooled rim and glints on the wet edges.',
  params: { arch: 1, dry: 0, press: 1, ripple: 0, rim: 1 },
  glsl: `float pad(vec2 q, vec2 r) {
  return (length(q / r) - 1.0) * min(r.x, r.y);
}
float joinPads(float a, float b) {
  float h = max(0.095 - abs(a-b), 0.0);
  return min(a,b) - h*h / 0.38;
}
vec4 shape(vec2 uv) {
  vec2 q = uv;
  q.y += 0.026 * sin(6.0*q.x + 0.8) + 0.09*q.x;
  float ball = pad(q - vec2(-0.035,0.246), vec2(0.449,0.286));
  float heel = pad(uv - vec2(0.034,-0.566), vec2(0.277,0.293));
  vec2 a = uv - vec2(0.214,-0.136);
  a.x -= 0.12*a.y - 0.42*a.y*a.y;
  float arch = pad(a, vec2(0.142*p_arch,0.46));
  float d = joinPads(joinPads(ball, arch), heel);
  float grain = vnoise(uv*16.0 + PLAY*13.0);
  float fleck = vnoise(uv*43.0 + PLAY*7.0);
  d += (grain-0.5)*0.032 + (fleck-0.5)*0.018;
  d += (1.0-p_press)*0.31 + p_dry*(0.26 + 0.135*grain + 0.095*fleck);
  float depth = smoothstep(-0.16,-0.022,d + 0.034*(grain-0.5));
  float pool = smoothstep(0.18,0.83,0.46 - uv.y*0.42 + 0.13*grain);
  vec3 body = mix(c0,c2,0.08 + 0.76*pool);
  vec3 col = mix(body,c1,depth*0.87);
  float line = abs(d+0.032*p_rim) - 0.013*p_rim;
  float gleam = smoothstep(0.24,0.66,grain - uv.x*0.53 + 0.12*sin(9.0*uv.y + p_ripple));
  col = mix(col,c0*0.38+c2*0.62,fillw(line,0.08)*gleam);
  return vec4(inked(col,d*3.4),fillw(d,0.14));
}`,
});
