import { defineShape } from '../core/define.ts';

// The same oblique projection for a cut sheet, its shadow, and the ruled top leaf.
export const swayingLeaf = defineShape({
  name: 'swaying-leaf',
  about: 'A bowed sheet of stationery seen from above, with a clipped corner and a curled underside.',
  params: { shift: 0, level: 0, tilt: 0, breadth: 1, bow: 0, fold: 0.38, face: 0, shade: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(2.18, 1.64) - vec2(p_shift, p_level);
    q.x /= p_breadth;
    q.y -= p_tilt * q.x + p_bow * (q.x*q.x - 0.42);
    // Inverse of the two page axes (0.86,-0.20) and (0.46,0.36).
    vec2 st = vec2(0.36*q.x - 0.46*q.y, 0.20*q.x + 0.86*q.y) / 0.4016;
    float lip = st.x + st.y - (2.0 - p_fold);
    float d = max(max((abs(st.x)-1.0)*0.44, (abs(st.y)-1.0)*0.24), lip*0.35);
    if (p_shade > 0.5) {
      float seam = max((st.x-1.0)*0.44,(-st.y-1.0)*0.24);
      float shadowEdge = p_shade > 1.5 ? max(d,-seam-0.024-(p_shade-2.0)*0.55) : d;
      return vec4(mix(c0,c1,0.12),fillw(shadowEdge,0.065));
    }
    float wash = smoothstep(-1.0,1.0,st.y + 0.23*st.x);
    vec3 paper = mix(c0,c1,0.12 + 0.32*wash);
    float edge = fillw(d+0.022,0.035);
    paper = mix(c2,paper,edge);
    if (p_face > 0.5) {
      vec2 t = vec2(st.x, -st.y);
      float header = max(abs(t.x+0.30)-0.44, abs(t.y+0.60)-0.083);
      float rule = 2.0;
      for (int i=0; i<4; i++) {
        float row = float(i);
        float len = i == 3 ? 0.39 : (i == 1 ? 0.58 : 0.70);
        rule = min(rule,max(abs(t.x+0.74-len)-len,abs(t.y+0.26-row*0.235)-0.052));
      }
      paper = mix(paper,c2,fillw(rule*0.52,0.024));
      paper = mix(paper,c1,fillw(header*0.50,0.03));
      float flap = min(st.x,st.y) - (1.0-p_fold);
      paper = mix(paper,c2,fillw(-flap*0.30-0.015,0.04));
      paper = mix(paper,c1,fillw(-flap*0.30,0.04));
    }
    return vec4(inked(paper,d*3.0),fillw(d,0.09));
  }`,
});
