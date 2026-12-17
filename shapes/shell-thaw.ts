import { defineShape } from '../core/define.ts';

// Both coats follow the same silhouette. The fan opens from its hinge while
// the drum's elliptical hoops wrap behind the head at the sides.
export const thawSurface = defineShape({
  name: 'thaw-surface',
  about: 'Fluted shell or drum with a receding layer of scalloped frost.',
  params: { drum: 0, ribs: 9, frost: 0, line: 0, icicle: .4, phase: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y + .65);
    float r = length(q);
    float angle = atan(q.x, max(q.y, .001));
    float flute = angle * 3.22 * p_ribs;
    float rib = .5 + .5 * cos(flute);
    float arc = r - 1.42 + .44 * angle * angle + .074 * pow(1.0-rib, 3.0);
    float side = abs(q.x) * .71 - q.y * .70 - .09;
    float hinge = max(abs(q.x) - .33 + abs(q.y - .05)*.22, abs(q.y - .05) - .147);
    float d = min(max(arc, side), hinge);
    float light = .52 + .27 * cos(flute - .87) - .16 * uv.x;
    float band = smoothstep(.83, .98, cos((arc - .025 * rib) * 39.0));
    vec3 rgb = mix(c1, c0, clamp(light,0.0,1.0));
    rgb = mix(rgb, c2, .45 * band + .42 * smoothstep(.76,.93,light));
    rgb *= .58 + .39 * smoothstep(.08,.91,r);
    rgb = mix(rgb, c2, .78 * fill(abs(arc+.075)-.02));
    if (p_drum > .5) {
      float l = uv.x / .81;
      float bow = .22 * sqrt(max(.0,1.0-l*l));
      float head = (length(vec2(l,(uv.y-.46)/.22)) - 1.0)*.22;
      float wall = max(abs(uv.x)-.81,abs(uv.y+bow)-.46);
      d = min(head,wall);
      float z = uv.y+bow;
      float rail = abs(abs(z)-.42);
      float post = abs(fract(asin(clamp(l,-1.0,1.0))*p_ribs*.23+.5)-.5);
      rgb = mix(c1,c0,.23+.47*bow+.22*cos(6.0*l+1.3));
      rgb *= .88+.08*cos(48.0*l);
      rgb = mix(rgb,c2,fill(post-.04));
      rgb = mix(rgb,c0,fill(max(post-.11,abs(abs(z)-.27)-.083)));
      rgb = mix(rgb,c2,fill(rail-.054));
      rgb = mix(rgb,c0,fill(rail-.024));
      rgb = mix(rgb,mix(c0,c2,.54-.28*l),fill(head+.043));
    }
    if (p_frost > .5) {
      float x = uv.x + p_phase;
      float wave = cos(x*21.0 + .86*sin(x*15.0));
      float melt = .09*sin(12.0*x+p_line*3.0) + .036*sin(32.0*x);
      float point = smoothstep(.45,1.0,wave)*(.72+.28*cos(9.0*x));
      float edge = p_line + melt - uv.y - p_icicle * point;
      d = max(d-mix(.043,.018,step(.5,p_drum)),edge*.75);
      float plane = vnoise(uv*8.0+vec2(p_phase,0.0));
      float shard = smoothstep(.46,.54,fract(uv.x*3.0+1.8*uv.y+plane*1.6));
      rgb = mix(c1,c0,.56+.22*plane+.21*shard);
      rgb = mix(c2,rgb,smoothstep(.0,.14,-edge));
      rgb = mix(rgb,c0,.8*fill(abs(d+.024)-.012));
    }
    return vec4(inked(rgb, d*1.75),fill(d*2.8));
  }`,
});
