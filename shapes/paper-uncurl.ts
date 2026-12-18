import { defineShape } from '../core/define.ts';

// All passes share the same sheet coordinates. The pen strokes are fixed to the top
// edge, so further lines are revealed from behind the roll rather than stretched into view.
export const uncurl = defineShape({
  name: 'paper-uncurl',
  about: 'A deckled sheet, cursive pen strokes and a rolled lower edge seen slightly end-on.',
  params: { pass: 0, open: 0, radius: 0.16, fade: 0, lines: 5, nib: 1, span: 0.64 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x - 0.065 * uv.y;
  float y = uv.y - 0.075 * x;
  float r = p_radius;
  float t = x / p_span;
  float top = 0.26 + 0.52 * p_open + 0.022 * sin(4.0*t + PLAY*4.0);
  float foot = 0.02 - 0.8 * p_open + 0.024 * t*t - 0.055*t*(1.0-p_open);
  float h = top - y;
  float k = y - foot;
  float edge = abs(x) - p_span + 0.011*sin(y*11.0+PLAY*7.0)*t;
  float paper = max(edge, max(-h, -k));
  if (p_pass < 0.5) {
    float fibers = vnoise(vec2(x*37.0,y*84.0)+PLAY*6.0);
    float d = paper + 0.016*(fibers-0.5);
    float border = min(-edge, min(h,k));
    float shadow = (1.0-smoothstep(r, 1.95*r+0.001, k))*smoothstep(0.0,0.065,r);
    float tint = 0.14 + 0.39*pow(abs(t),3.0) + 0.08*fibers + 0.06*sin(7.0*x+3.0*y);
    vec3 page = mix(c1,c0,clamp(tint,0.0,1.0));
    page = mix(page,c2,0.56*shadow+0.34*(1.0-smoothstep(0.0,0.045,border)));
    return vec4(inked(page,d*2.0),fillw(d,0.12));
  }
  if (p_pass > 2.5) {
    float inset = -paper;
    float trim = abs(inset-0.068)-0.025;
    float fine = abs(inset-0.114)-0.006;
    float corners = abs(abs(x)-p_span+0.114) + abs(min(h,k)-0.114) - 0.055;
    float d = min(min(trim,fine),corners);
    vec3 enamel = mix(c0,c1,0.28+0.22*sin(9.0*y+4.0*x));
    return vec4(enamel,fillw(d,0.04));
  }
  if (p_pass < 1.5) {
    float line = (h-0.16)*p_lines/1.21;
    float row = floor(line);
    float a = hash21(vec2(row,PLAY*9.0));
    float s = 0.5 + 0.5*x/(p_span-0.15);
    float word = s*(3.2+1.6*a) + 0.09*sin(s*13.0+a*4.0);
    float phase = 6.28318*(word*2.65 + a + 0.16*sin(s*24.0+row));
    float base = fract(line)-0.54 + 0.05*sin(word*3.9+a*7.0);
    float pen = base - 0.105*sin(phase) - 0.055*sin(phase*1.97) - 0.06*cos(phase*0.56);
    float width = p_nib*(0.137 + 0.037*cos(phase+0.6));
    float gap = max(fract(word)-0.84, max(-s,s-(0.69+0.31*a)));
    float d = max((abs(pen)-width)*1.21/p_lines,gap*0.26);
    d = max(d,max(-line,line-p_lines)*1.21/p_lines);
    d = max(d,max(r-k+0.015,edge+0.09));
    float bleach = p_fade*1.72 - 1.05*h/1.5 - 0.14*s + 0.045*sin(18.0*s+row);
    float strength = 1.0-smoothstep(0.04,0.54,bleach);
    vec3 dye = mix(c0,c1,0.22+0.42*a)*0.36;
    return vec4(dye,fillw(d+0.018*(1.0-strength),0.036)*strength);
  }
  // A bright ridge runs along the cylinder; the exposed end shows the paper winding in.
  float z = k / max(0.001,r);
  float endX = (x+p_span) / max(0.001,0.49*r);
  float cap = length(vec2(endX,z));
  float drum = max(abs(k)-r, max(-x-p_span,x-p_span-0.22*r*sqrt(max(0.0,1.0-z*z))));
  float d = min(drum,(cap-1.0)*r*0.62);
  float crest = clamp(1.0-abs(z-0.24)*1.08,0.0,1.0);
  vec3 curl = mix(c1,c0,crest);
  curl = mix(curl,c2,0.8*pow(crest,3.0));
  float turn = atan(z,endX)/6.28318;
  float coil = abs(fract(1.84*cap-turn)-0.5);
  vec3 endPaper = mix(c1*0.42,c2,smoothstep(0.12,0.31,coil));
  curl = mix(curl,endPaper,1.0-smoothstep(0.90,1.0,cap));
  return vec4(inked(curl,d*2.4),fillw(d,0.09)*smoothstep(0.002,0.025,r));
}`,
});
