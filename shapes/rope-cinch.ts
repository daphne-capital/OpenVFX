import { defineShape } from '../core/index.ts';

// A sawn piling seen slightly from above. The top and the foot share the
// same projected ellipse; its end grain is offset from the centre of the cut.
export const cinchPost = defineShape({
  name: 'cinch-post',
  about: 'Round timber with a cut face, growth rings and long fluted grain.',
  params: { radius: 0.28, height: 0.76 },
  glsl: `vec4 shape(vec2 uv) {
    float r = p_radius;
    float h = p_height;
    vec2 q = vec2(uv.x, max(abs(uv.y)-h,0.0)*3.8);
    float d = length(q)-r;
    float x = uv.x/r;
    float grain = 6.0*x + 0.22*sin(6.0*uv.y+7.0*x+PLAY*5.0) + 0.12*sin(13.0*uv.y-4.0*x);
    float vein = smoothstep(0.82,1.0,cos(grain*3.14)) * smoothstep(-0.45,0.5,sin(9.0*x+4.0*uv.y));
    float key = smoothstep(-1.0,-0.55,x)*(1.0-smoothstep(-0.43,0.86,x));
    vec3 wood = c0*(0.46 + 0.47*key - 0.17*vein);
    wood = mix(wood,c1,0.38*key + 0.17*smoothstep(0.81,0.94,x));
    vec2 top = vec2(x,(uv.y-h)*3.8/r);
    float edge = length(top);
    float rings = length(top+vec2(0.16,-0.08)) + 0.026*sin(7.0*x+PLAY*6.0);
    float cut = smoothstep(0.65,0.96,cos(17.0*rings));
    vec3 endGrain = mix(c1,c2,0.39-0.28*cut+0.4*smoothstep(0.85,0.98,edge));
    wood = mix(wood,endGrain,fillw((edge-1.0)*r*0.3,0.03));
    return vec4(inked(wood,d*1.9),fillw(d,0.12));
  }`,
});

// Each half turn is a sheared half ellipse. Only the back passes run behind
// the timber. Carry the pitch through the two seams rather than stacking rings.
export const cinchLine = defineShape({
  name: 'cinch-line',
  about: 'Laid rope with diagonal strand valleys, a lit crown and bound ends.',
  params: { radius: 0.5, thick: 0.043, pitch: 0.16, turns: 3, face: 1, pull: 0, reach: 0.88, lay: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    float r = p_radius;
    float w = p_thick;
    float pitch = p_pitch;
    float n = p_turns;
    float b = 0.32*r;
    float dist = 4.0;
    float across = 0.0;
    float along = 0.0;
    float bind = 0.0;
    if (p_face < 1.5) {
      float side = 2.0*p_face-1.0;
      float count = n-1.0+p_face;
      for (int i=0; i<5; ++i) {
        if (float(i)<count) {
          float centre = (0.5*(count-1.0)-float(i))*pitch;
          vec2 pt = vec2(uv.x,-side*(uv.y-centre)-pitch*uv.x/(4.0*r));
          // Find the nearest point on the open half, including its round ends.
          vec2 a = vec2(r,b);
          vec2 dest = vec2(abs(pt.x),pt.y);
          float t = acos(clamp(dest.x/r,0.0,0.9999));
          for (int j=0; j<3; ++j) {
            vec2 at = a*vec2(cos(t),sin(t));
            vec2 tangent = a*vec2(-sin(t),cos(t));
            t = clamp(t+dot(dest-at,tangent)/max(0.001,dot(tangent,tangent)+dot(at-dest,-at)),0.0,1.5707963);
          }
          vec2 delta = dest-a*vec2(cos(t),sin(t));
          float gap = length(delta);
          if (gap<dist) {
            dist = gap;
            across = -side*dot(delta,normalize(vec2(b*cos(t),r*sin(t))))/w;
            along = sign(pt.x)*r*(1.5707963-t)*0.81 + float(i)*0.13;
          }
        }
      }
    } else {
      // The two working ends pull in opposite directions. Their loose bellies
      // flatten as the helix closes and more line emerges from the wrap.
      float hand = uv.x<0.0 ? -1.0 : 1.0;
      float start = r*0.98;
      float span = p_reach-start;
      float sag = min(0.105,0.31*span)*(1.0-p_pull);
      float lift = hand*min(0.12,0.36*span);
      float base = -hand*((n-1.0)*0.5+0.25)*pitch;
      vec2 pt = vec2(abs(uv.x)-start,uv.y-base);
      vec2 prev = vec2(0.0);
      for (int i=1; i<=6; ++i) {
        float s = float(i)/6.0;
        vec2 next = vec2(span*s,lift*s-sag*sin(s*3.14159));
        vec2 stepDir = next-prev;
        float f = clamp(dot(pt-prev,stepDir)/dot(stepDir,stepDir),0.0,1.0);
        vec2 delta = pt-prev-f*stepDir;
        float gap = length(delta);
        if (gap<dist) {
          dist = gap;
          across = dot(delta,normalize(vec2(-stepDir.y,stepDir.x)))/w;
          along = hand*(prev.x+f*stepDir.x);
        }
        prev = next;
      }
      float end = (span-abs(along))/w;
      bind = smoothstep(0.52,0.73,end)*(1.0-smoothstep(2.0,2.18,end));
    }
    float twist = 6.2831853*(along/p_lay - 0.32*across - 1.4*p_pull + PLAY);
    float ridge = 0.5+0.5*cos(twist);
    float d = dist-w*(0.92+0.08*ridge+0.08*bind);
    float light = smoothstep(-0.85,0.35,across);
    vec3 rope = mix(c1,c0,0.28+0.72*light);
    rope = mix(rope,c2,0.53*light*ridge);
    rope *= (0.68+0.32*smoothstep(0.02,0.37,ridge))*(1.0-0.31*smoothstep(0.59,0.99,dist/w));
    rope = mix(rope,mix(c1,c2,0.44*light),bind);
    rope *= 0.62+0.38*min(p_face,1.0);
    return vec4(inked(rope,3.5*d),fillw(d,w));
  }`,
});
