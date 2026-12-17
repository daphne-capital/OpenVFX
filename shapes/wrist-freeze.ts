import { defineShape } from '../core/index.ts';

// Local y follows the forearm. The thumb crosses the four curled fingers.
export const bracedHand = defineShape({
  name: 'braced-hand',
  about: 'A clenched hand and tapered forearm, with the wrist at the origin.',
  params: { span: 1 },
  glsl: `float knuckleBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}
vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x / p_span, uv.y);
  float arm = knuckleBox(p + vec2(0.0, 0.336), vec2(0.165 - 0.09*p.y, 0.475), 0.065);
  float palm = knuckleBox(p - vec2(0.008, 0.306), vec2(0.26, 0.26), 0.126);
  float body = min(arm, palm);
  float shade = smoothstep(-0.16, 0.2, p.x + 0.055*p.y);
  vec3 paint = mix(c1, c0, 0.15 + 0.55*shade);
  paint = mix(paint, c2, 0.5 * fillw(abs(p.x - 0.123 + p.y*0.09) - 0.018, 0.04));
  for (int i=0; i<4; ++i) {
    float n = float(i);
    float h = 0.153 - 0.011*n;
    vec2 q = p - vec2(-0.205 + 0.142*n, 0.547 - 0.013*n*n);
    float finger = knuckleBox(q, vec2(0.076, h), 0.057);
    vec3 face = mix(c0, c1, 0.24 + 0.5*smoothstep(-h, 0.02, -q.y));
    face = mix(face, c2, 0.65*fillw(knuckleBox(q - vec2(0.008,h-0.048), vec2(0.044,0.017),0.015),0.03));
    paint = mix(paint, mix(c1, face, fillw(finger + 0.014, 0.03)), fillw(finger, 0.1));
    body = min(body, finger);
  }
  vec2 t = p - vec2(-0.153, 0.34);
  t = vec2(0.8*t.x + 0.6*t.y, -0.6*t.x + 0.8*t.y);
  float thumb = knuckleBox(t, vec2(0.215,0.096),0.081);
  vec3 thumbFace = mix(c1, c0, 0.22+0.37*smoothstep(-0.07,0.09,t.y));
  thumbFace = mix(thumbFace, c2, 0.5*fillw(knuckleBox(t-vec2(0.115,0.01),vec2(0.056,0.046),0.021),0.036));
  paint = mix(paint, mix(c1,thumbFace,fillw(thumb+0.019,0.05)),fillw(thumb,0.1));
  body = min(body, thumb);
  return vec4(inked(paint,body),fillw(body,0.22));
}`,
});

export const frostClasp = defineShape({
  name: 'frost-clasp',
  about: 'A curved luminous cuff with a cold front travelling out from its clasp.',
  params: { freeze: 0, width: 0.12, sheen: 0, aura: 0 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(uv.x, uv.y + 0.1 - 0.45*uv.x*uv.x);
  float x = abs(p.x);
  float band = max(x-0.59, abs(p.y)-p_width);
  float gem = x*0.76 + abs(p.y)*0.68 - p_width*1.21;
  float d = min(band,gem);
  float edge = x + 0.17*abs(p.y) + 0.027*sin(44.0*p.y + 13.0*x) - p_freeze;
  float frost = 1.0-smoothstep(-0.035,0.035,edge);
  vec3 base = mix(c0,c1,frost);
  if (p_aura > 0.5) {
    float edgeLight = abs(d-0.06)-0.014;
    return vec4(base,EDGE < 0.2 ? fillw(edgeLight,0.035) : halo(max(d,0.0),0.32));
  }
  float line = abs(abs(p.y) - p_width*0.74) - 0.012;
  float bevel = min(max(line,-gem),abs(gem+0.018)-0.014);
  float gleam = min(abs(edge)-0.023,abs(p.x-p_sheen+0.5*p.y)-0.035);
  vec3 col = mix(base, c2, 0.73*fillw(min(gleam,bevel),0.04));
  col = mix(col,c2,fillw(gem+p_width*0.55,0.07)*(p.x < 0.0 ? 0.65 : 0.94));
  return vec4(inked(col,d),fillw(d,0.14));
}`,
});

export const wristCrystal = defineShape({
  name: 'wrist-crystal',
  about: 'A pointed ice crystal with a split facet and a reflective tip.',
  params: { count: 5, root: 0.32, length: 0.3, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
  vec2 p = vec2(abs(uv.x)-p_root,uv.y);
  float d = 2.0;
  vec3 paint = c0;
  for (int i=0; i<7; ++i) {
    float n = float(i);
    if (n < p_count) {
      float a = (n/(p_count-1.0)-0.5)*2.36;
      vec2 dir = vec2(cos(a),sin(a));
      vec2 delta = p - vec2(-0.05,dir.y*0.058);
      float h = p_length*(0.82+0.17*cos(2.7*n+sign(uv.x)+PLAY*3.0));
      float y = dot(delta,dir)/max(0.001,h);
      float x = dot(delta,vec2(-dir.y,dir.x));
      float w = (0.026+0.077*p_length)*p_spread;
      float facet = abs(x) - w*min(1.0+y*2.0,(1.0-y)*1.52);
      float dist = max(facet, max(-y-0.18,y-1.0)*h);
      if (dist < d) {
        d = dist;
        paint = mix(c0,c1,smoothstep(-0.003,0.003,x));
        paint = mix(paint,c2,0.86*fillw((0.58-y)*h-0.94*x,0.02));
      }
    }
  }
  return vec4(inked(paint,3.0*d),fillw(d,0.026));
}`,
});
