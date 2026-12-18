import { defineShape } from '../core/index.ts';

// The lateral displacement grows down the strand, leaving the root pinned.
export const mossTassel = defineShape({
  name: 'moss-tassel',
  about: 'A ragged hanging frond with staggered, drooping side shoots.',
  params: { bend: 0, curl: 0, phase: 0, girth: 1, reach: 1 },
  glsl: `vec4 shape(vec2 uv) {
    float t = (0.92 - uv.y) / 1.79;
    float h = clamp(t, 0.0, 1.0);
    float f = p_phase + h * 11.0;
    float center = h * (p_bend + 0.11 * sin(f) + p_curl * cos(5.0*h + p_phase));
    float x = uv.x - center;
    float w = p_girth * (1.0 - 0.79*h);
    float side = sign(x);
    float row = h * 8.0 + p_phase + side * 0.27;
    float n = floor(row);
    float v = fract(row);
    float lobe = (0.22 + 0.15 * sin(n * 4.3 + p_phase)) * w;
    float stem = abs(x) - 0.138 * w;
    float shoot = abs(abs(x) - (0.075*w + lobe * v)) - w * 0.118 * (1.0-v*v);
    shoot = max(shoot, max(-v, v-1.0)*0.29);
    float d = max(min(stem, shoot), max(-t,t-p_reach)*1.79);
    float rib = 1.0 - smoothstep(0.01,0.065,abs(x + 0.055*w));
    vec3 leaf = mix(c0,c1,clamp(0.16 + 0.57*h + 0.26*sin(row*2.4),0.0,1.0));
    leaf = mix(leaf,c2,0.46*rib + 0.42*step(stem,abs(x))*smoothstep(0.12,0.28,abs(x)));
    return vec4(inked(leaf,d),fillw(d,0.13)*smoothstep(0.0,0.09,p_reach));
  }`,
});

export const mossGnat = defineShape({
  name: 'moss-gnat',
  about: 'A small beetle in flight with a pair of beating wings and a bright tail band.',
  params: { beat: 1, phase: 0, spread: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 point = uv;
    float beat = p_beat;
    float nearest = 10.0;
    for (int i = 0; i < 3; ++i) {
      float angle = 2.0943951 * float(i) + p_phase;
      vec2 local = uv - vec2(cos(angle),sin(angle)) * p_spread * (0.52 + 0.10*sin(angle*2.0+p_phase));
      if (dot(local,local) < nearest) {
        nearest = dot(local,local);
        point = rot2(0.63*sin(angle*2.0)) * local * (2.45 + 0.38*cos(angle));
        beat = p_beat + 0.08*sin(angle);
      }
    }
    vec2 q = vec2(abs(point.x),point.y);
    vec2 a = q - vec2(0.35*beat,0.21);
    a.y -= 0.55*a.x;
    float wing = length(a*vec2(1.0/beat,1.48)) - 0.40;
    float body = length((q+vec2(0.0,0.16))*vec2(1.8,1.0)) - 0.52;
    float head = length(q-vec2(0.0,0.31)) - 0.225;
    float shell = min(body,head);
    float d = min(shell,wing);
    vec3 col = mix(c0,c2,1.0-smoothstep(0.065,0.11,abs(q.y+0.32)));
    col = mix(col,c1,smoothstep(-0.04,0.02,shell));
    return vec4(inked(col,d),fillw(d,0.22));
  }`,
});
