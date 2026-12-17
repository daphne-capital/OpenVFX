import { defineShape } from '../core/index.ts';

export const lookingGlass = defineShape({
  name: 'anamorphic-looking-glass',
  about: 'Oval silvering with a fluted double bevel and two opposed pools of light.',
  params: { rim: 0.11, flutes: 24, turn: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv / vec2(0.75, 0.95);
  float r = length(q);
  float a = atan(q.y, q.x + 0.00001);
  float edge = 1.0 - p_rim;
  float t = (r - edge) / p_rim;
  float key = cos(2.0*a + 1.5 + p_turn);
  float facet = cos(a * p_flutes);
  float shine = smoothstep(-0.74, 0.91, 0.72*key + 0.53*facet);
  vec3 metal = mix(c1 * 0.48, c2, 0.18 + 0.82*shine);
  metal = mix(metal, c0, 0.78*stroke(t-0.24,0.24));
  metal *= 1.0 - 0.64*stroke(t-0.46,0.14);
  float window = q.x - 0.32*q.y + 0.18*q.y*q.y;
  float sky = smoothstep(-0.8,0.72,q.y-0.35*q.x);
  vec3 silver = mix(c1,c2,0.30 + 0.56*sky);
  vec3 glass = mix(silver,c0,0.17) * (0.36 + 0.33*sky);
  glass += c2 * (0.13*stroke(window+0.58,0.19) + 0.15*stroke(window-0.62,0.28));
  glass *= 1.0 - 0.5*smoothstep(edge-0.12,edge,r);
  vec3 col = mix(glass, metal, fillw(edge-r,0.08));
  float d = (r - 1.0)*0.8;
  return vec4(inked(col,d),fillw(d,0.15));
}`,
});

export const bentPortrait = defineShape({
  name: 'anamorphic-bent-portrait',
  about: 'A face traced through the inverse of a travelling cylindrical lens.',
  params: { bend: 0.4, offset: 0, crest: 0, width: 1, gaze: 0, lid: 1, edge: 0.89 },
  glsl: `float oval(vec2 p, vec2 r) {
  return (length(p/r)-1.0)*min(r.x,r.y);
}
vec4 shape(vec2 uv) {
  // The same compression field acts on the hair, eyes, nose and lips.
  float wave = 5.8*uv.y + p_crest;
  float x = uv.x - p_offset - p_bend*0.17*sin(wave);
  x *= (1.0 - 0.84*p_bend*cos(wave + 0.75) + 0.84*x*x)/p_width;
  float y = uv.y + p_bend*(0.085*sin(5.0*uv.x+p_crest) - 0.15*uv.y);
  vec2 p = vec2(x,y);
  vec2 h = vec2(abs(x),y);
  float jaw = 0.46 - 0.16*smoothstep(0.04,0.59,-y);
  float face = oval(p-vec2(0.0,0.015),vec2(jaw,0.62));
  float hair = oval(p-vec2(0.0,0.105),vec2(0.515,0.602));
  float neckline = max(abs(x)-0.15-0.24*max(-y-0.6,0.0), y+0.38);
  float bust = oval(p+vec2(0.0,0.95),vec2(0.60,0.26));
  float cut = (length(uv/vec2(0.75,0.95))-p_edge)*0.8;
  float d = max(cut,min(min(hair,face),min(neckline,bust)));
  vec3 shade = c1*0.24;
  vec3 col = mix(shade,c1,0.46*fillw(neckline,0.1));
  col = mix(col,c2*0.72,fillw(bust,0.14));
  col = mix(col,shade,fillw(hair,0.14));
  float fringe = 0.38 + 0.12*sin(x*8.0+0.75) - 1.75*x*x;
  float skin = max(face,y-fringe);
  float lightSide = smoothstep(-0.18,0.24,-x+0.12*y);
  vec3 skinTone = mix(c1,c0,0.36+0.64*lightSide);
  skinTone = mix(skinTone,c2,0.62*smoothstep(0.10,0.0+0.26,x-y*0.12));
  skinTone *= 0.74 + 0.26*smoothstep(0.0,0.085,-skin);
  col = mix(col,skinTone,fillw(skin,0.09));
  float lock = abs(h.x - 0.405 + 0.26*(y-0.08)*(y-0.08)) - 0.022;
  col = mix(col,c0,0.7*fillw(max(max(lock,0.035-y),hair+0.03),0.04));
  // Almond lids follow one another; only the iris wanders under them.
  vec2 e = h - vec2(0.19,0.055);
  e.y -= 0.18*e.x;
  float arch = 1.0 - pow(min(abs(e.x)/0.14,1.0),2.0);
  float brow = abs(e.y - 0.139 - arch*0.037) - 0.024;
  col = mix(col,shade,fillw(max(brow,abs(e.x)-0.15),0.05));
  float eye = max(abs(e.y) - 0.079*arch*p_lid,abs(e.x)-0.14);
  col = mix(col,shade,fillw(eye-0.019,0.04));
  vec2 iris = vec2(e.x-sign(x)*p_gaze,e.y);
  vec3 inside = mix(c2,shade,fillw(length(iris)-0.061,0.05));
  inside = mix(inside,c2,fillw(length(iris-vec2(-0.019,0.023))-0.018,0.02));
  col = mix(col,inside,fillw(eye,0.06));
  float nose = max(abs(x+0.025+0.18*(y+0.16))-0.02,abs(y+0.07)-0.115);
  col = mix(col,c2,0.84*fillw(nose,0.05));
  col = mix(col,shade,fillw(oval(h-vec2(0.046,-0.191),vec2(0.034,0.019)),0.04));
  float bow = y+0.338-0.90*x*x;
  float lip = oval(vec2(x,bow),vec2(0.155,0.055));
  col = mix(col,c1*0.65,fillw(lip,0.07));
  col = mix(col,shade,fillw(max(abs(bow)-0.015,h.x-0.16),0.03));
  col = mix(col,c2,0.75*fillw(oval(vec2(x,bow+0.033),vec2(0.068,0.013)),0.03));
  return vec4(inked(col,d),fillw(d,0.11));
}`,
});

export const mirrorGleam = defineShape({
  name: 'anamorphic-mirror-gleam',
  about: 'Two slanted window reflections sliding along the curved glass and a pinpoint on the bevel.',
  params: { travel: 0, band: 0.08, edge: 0.89 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 q = uv/vec2(0.75,0.95);
  float stripe = q.x - 0.32*q.y + 0.18*q.y*q.y - p_travel;
  float flare = smoothstep(0.33,0.78,length(q));
  float breadth = p_band * mix(EDGE>0.2 ? 0.36 : 0.0,EDGE>0.2 ? 1.0 : 0.54,flare);
  float pair = max(stroke(stripe,breadth),stroke(stripe-p_band*1.24,0.32*breadth));
  float veil = pair*fillw(length(q)-p_edge,0.08);
  if (EDGE <= 0.2) veil *= fillw(0.48-length(q),0.04);
  vec2 star = abs(uv-vec2(-0.48,0.64));
  float glint = fillw(sqrt(star.x)+sqrt(star.y)-0.39,0.09);
  return vec4(mix(c0,c1,glint),max(glint,veil*(EDGE>0.2 ? 0.4 : 1.0)));
}`,
});
