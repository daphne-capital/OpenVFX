import { defineShape } from '../core/index.ts';

// Project the three faces along a common depth vector. Each face gets its own
// board coordinates, so grain follows the timber around the projected edges.
export const chimeCrate = defineShape({
  name: 'chime-crate',
  about: 'A braced shipping box with bevelled boards, nail heads and wood grain.',
  params: { x: 0, y: 0, zoom: 1, tilt: 0, brace: 0.1, stain: 0.2, boards: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 v = uv - vec2(p_x, p_y);
    float co = cos(p_tilt), si = sin(p_tilt);
    vec2 q = vec2(co*v.x+si*v.y, co*v.y-si*v.x) / max(0.001,p_zoom);
    q += vec2(0.18, 0.14);
    q.y += 0.085*q.x;
    vec2 depth = vec2(0.36,0.28);
    vec2 edge = max(-q-vec2(0.65,0.59), q-vec2(1.01,0.87));
    float crossEdge = abs(dot(q,vec2(-0.28,0.36))) - 0.3944;
    float d = max(max(edge.x,edge.y),crossEdge/0.456);
    float z = max(0.0,max((q.x-0.65)/depth.x,(q.y-0.59)/depth.y));
    vec2 face = q-z*depth;
    bool lid = z>0.0 && face.y>face.x-0.06;
    bool side = z>0.0 && !lid;
    vec2 st = face / vec2(0.65,0.59);
    if (lid) st.y = z*2.0-1.0;
    if (side) st.x = z*2.0-1.0;
    vec2 margin = 1.0-abs(st);
    float seam = min(margin.x,margin.y);
    float rim = min(margin.x*0.9,margin.y);
    float rail = 1.0-smoothstep(0.174,0.19,rim);
    float diagonal = (st.y-st.x)*0.707;
    float brace = (lid || side) ? 0.0 : 1.0-smoothstep(p_brace-0.007,p_brace+0.007,abs(diagonal));
    vec2 grain = st;
    float board = floor((st.y+1.0)*2.0);
    grain.y = fract((st.y+1.0)*2.0)-0.5;
    float gap = 0.5-abs(grain.y);
    float shade = 0.73+0.09*mod(board+1.0,3.0);
    shade *= 0.42+0.58*smoothstep(0.012,0.049,gap);
    shade += 0.2*(1.0-smoothstep(0.01,0.045,abs(grain.y-0.425)));
    if (brace>0.0) {
      grain = vec2(st.x+st.y,diagonal*2.5);
      float bevel = 1.0-smoothstep(0.009,0.028,abs(diagonal-p_brace+0.024));
      shade = mix(shade,0.99+0.35*bevel,brace);
    } else if (!lid && !side && diagonal<0.0) {
      shade *= 0.57+0.43*smoothstep(p_brace,p_brace+0.07,-diagonal);
    }
    if (rail>0.0) {
      grain = margin.x<margin.y ? st.yx : st;
      shade = mix(shade,1.04+0.25*grain.y,rail);
    }
    shade *= 0.48+0.52*smoothstep(0.0,0.04,abs(rim-0.18));
    shade += 0.29*(1.0-smoothstep(0.0,0.03,abs(rim-0.125)));
    float phase = board*3.9+PLAY*6.28;
    float knot = length(vec2((grain.x-0.46*sin(phase))*1.7,grain.y+0.08));
    float curl = sin(grain.x*5.0+phase)*0.038+0.13*exp(-knot*knot*18.0);
    float fibre = sin((grain.y+curl)*32.0+phase);
    shade *= 1.0-0.16*smoothstep(0.74,1.0,fibre);
    if (rail+brace<0.1) shade *= 0.58+0.42*smoothstep(0.055,0.125,knot);
    vec3 timber = mix(c0,c1,p_stain*(side ? 0.94 : 0.36));
    if (lid || rail>0.5 || brace>0.5) timber = mix(c0,c2,p_stain*(lid ? 0.86 : 0.54));
    if (p_boards>0.5) {
      float panel = max(max(abs(st.x),abs(st.y))-0.81,p_brace-abs(diagonal));
      if (side || lid) panel = 1.0;
      return vec4(c0*shade*0.88,fillw(panel*p_zoom,0.05));
    }
    vec3 wood = timber*shade*(side ? 0.48 : (lid ? 1.07 : 0.76));
    wood *= 0.3+0.7*smoothstep(0.008,0.046,seam);
    if (!side && !lid) {
      vec2 nail = abs(st)-vec2(0.897,0.905);
      wood = mix(wood,c1*0.21,1.0-smoothstep(0.039,0.053,length(nail)));
      wood = mix(wood,c2,1.0-smoothstep(0.014,0.03,length(nail+vec2(0.011))));
    }
    return vec4(inked(wood,d*1.4),fillw(d*p_zoom,0.09));
  }`,
});

export const crateShade = defineShape({
  name: 'crate-shade',
  about: 'A contact shadow tapering into an oblique cast shadow.',
  params: { x: 0, y: 0, zoom: 1, cast: 0.4 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = (uv-vec2(p_x,p_y))/max(p_zoom,0.001);
    float t = (q.y+0.17)/0.39;
    float d = max(abs(q.x-p_cast*(t-0.21))-0.83+0.16*t,abs(q.y-0.025)-0.195);
    float shade = 0.92-0.58*clamp(t,0.0,1.0);
    return vec4(mix(c0,c1,0.43)*shade*0.55,fillw(d*p_zoom,0.17));
  }`,
});

export const crateGlint = defineShape({
  name: 'crate-glint',
  about: 'A pin of light with four concave points and a bright centre.',
  params: { x: 0, y: 0, radius: 0.15, angle: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 p = uv-vec2(p_x,p_y);
    float co = cos(p_angle), si = sin(p_angle);
    vec2 a = abs(vec2(co*p.x+si*p.y,co*p.y-si*p.x))*vec2(1.22,1.0);
    float r = max(p_radius,0.0001);
    float d = (sqrt(a.x)+sqrt(a.y)-sqrt(r))*sqrt(r)*0.64;
    float shine = 1.0-smoothstep(0.045,0.27,length(a)/r);
    return vec4(mix(c0,c1,shine),fillw(d,0.036));
  }`,
});
