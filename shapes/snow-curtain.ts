import { defineShape } from '../core/define.ts';

// Inverse map the gathered drapes to a continuous sheet of snow. A flake keeps
// its cell as the opening widens, but its arms stay round rather than stretching.
export const snowCurtain = defineShape({
  name: 'snow-curtain',
  about: 'A gathered snowy veil with rolling folds, fine powder and forked ice stars.',
  params: { gap: 0, bend: 0.2, phase: 0, fall: 0, drift: 0, grain: 12, radius: 0.3, depth: 0, show: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float side = sign(uv.x);
  float y = uv.y;
  float wave = sin(5.0*y + p_phase + side*0.6 + U*3.0);
  float bow = 1.0 - p_bend*(0.93*y*y - 0.09*wave);
  float edge = p_gap*bow;
  float wide = 0.885 - edge;
  float across = (abs(uv.x) - edge)/wide;
  float hem = abs(y) - 0.88;
  float outer = max(hem, abs(uv.x) - 0.885);
  float border = max(outer, edge - abs(uv.x));
  float fold = across*16.0 + 0.55*wave + side*p_phase;
  if (p_depth < 0.5) {
    float billow = vnoise(vec2(across*6.0 + side*p_phase, (y+p_fall)*3.0));
    float crest = 0.5 + 0.5*cos(fold + billow*2.0);
    float dust = vnoise(vec2(across*19.0 + side*p_phase, (y+p_fall)*8.0));
    float rag = (billow-0.5)*0.09 + (dust-0.5)*0.06;
    float d = border + rag + 0.25*(1.0-p_show);
    float body = 0.36*crest + 0.34*billow + 0.30*dust;
    vec3 tone = mix(c0, c1, smoothstep(0.32,0.78,body));
    tone = mix(tone, c2, smoothstep(0.62,0.91,body));
    float weight = EDGE > 0.2 ? (0.17 + 0.62*body)*p_show : fillw(0.36 - body + 0.68*(1.0-p_show),0.1);
    return vec4(inked(tone,d*3.5), fillw(d,0.13)*weight);
  }
  float n = p_grain;
  float along = (uv.x - side*edge)*SIZE.x/SIZE.y;
  vec2 q = vec2(along - p_drift + 0.025*wave, y+p_fall)*n + vec2(p_phase, 0.0);
  vec2 cell = floor(q);
  float a = hash21(cell + 2.5);
  float b = hash21(cell + 13.7);
  float c = hash21(cell + 5.4);
  vec2 local = fract(q) - 0.5 - (p_depth < 1.5 ? 0.48 : 0.20)*(vec2(a,b)-0.5);
  float r = p_radius*(0.62 + 0.38*c)*p_show;
  float inner = edge - abs(uv.x) - 0.12*(1.0-smoothstep(0.0,0.09,edge));
  float fringe = 1.0 - smoothstep(-0.09,0.035,max(outer,inner));
  r *= fringe;
  vec3 tint = mix(c0, c1, smoothstep(0.2,0.95,b));
  if (p_depth < 1.5) {
    float d = (length(local) - r*0.59)/n;
    return vec4(mix(tint,c2,a*a),fillw(d,0.02)*step(0.005,r));
  }
  // Fold into one twelfth of a crystal, then bevel both fork tips.
  float angle = atan(local.y,local.x + 0.00001) + a*6.28 + p_fall*(b-0.5)*2.0;
  float theta = abs(mod(angle + 0.523599,1.047198)-0.523599);
  vec2 arm = length(local)*vec2(cos(theta),sin(theta));
  vec2 fork = arm - vec2(0.45*r,0.0);
  float branch = length(fork - vec2(0.64,0.77)*clamp(dot(fork,vec2(0.64,0.77)),0.0,0.4*r));
  float stem = length(arm - vec2(min(arm.x,r),0.0));
  float d = (min(stem,branch) - max(0.135*r,0.54*PIXEL*n))/n;
  vec3 ice = mix(c2,tint,smoothstep(0.0,0.58*r+0.001,arm.x));
  return vec4(inked(ice,d*6.0),fillw(d,0.012)*step(0.012,r));
}`,
});
