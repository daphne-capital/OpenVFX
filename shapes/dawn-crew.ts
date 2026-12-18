import { defineShape } from '../core/index.ts';

export const shiftLight = defineShape({
  name: 'shift-light',
  about: 'A rising sun broken by narrow strips of cloud above the work site.',
  params: { rise: 0, radius: 0.24, side: 0.35 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(-p_side, 0.265 + 0.36 * p_rise);
    float r = p_radius;
    float d = max(length(q) - r, 0.082 - uv.y);
    float bars = min(abs(q.y + 0.56*r) - 0.042*r, abs(q.y + 0.29*r) - 0.025*r);
    d = max(d, -bars);
    vec2 a = abs(q - vec2(0.8*r, -0.43*r));
    vec2 b = abs(q - vec2(-0.82*r, 0.13*r));
    float wisp = min(max(a.x-0.76*r,a.y-0.042*r), max(b.x-0.54*r,b.y-0.03*r));
    vec3 sun = mix(c0,c1,smoothstep(-0.8,0.9,q.y / r));
    return vec4(mix(sun,c2,fillw(wisp,0.04)), fillw(min(d,wisp),0.32));
  }`,
});

export const shiftGround = defineShape({
  name: 'shift-ground',
  about: 'An uneven patch of raking light with fine furrows or a bed of veined leaves.',
  params: { rise: 0, leaves: 0, side: 0.35, grain: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
    float depth = 0.1 - uv.y;
    float lateral = uv.x - depth*p_side*0.31;
    float edge = abs(lateral) - 0.835 + 0.054*depth*depth;
    float tooth = hash21(vec2(floor(depth*31.0),p_grain)) * 0.072;
    float d = max(edge + tooth, max(-depth,depth - 1.025 + 0.128*abs(lateral)));
    float light = clamp(0.9-depth*0.94+0.22*p_rise,0.0,1.0);
    float lane = fract((lateral + p_side) / (0.9 + depth) * 7.0);
    float streak = smoothstep(0.64,0.99,lane);
    vec3 ground = mix(c1,c0,light*0.92) * (0.72 + 0.16*streak);
    float reflection = abs(lateral + p_side*(0.94-depth*0.48));
    float beam = 1.0-smoothstep(0.08,0.32+depth*0.27,reflection);
    ground = mix(ground,c2,(0.16+0.55*beam)*(0.55+0.45*light)+0.13*streak);
    float line = abs(fract(depth*12.0)-0.5);
    float nick = step(0.73,fract(lateral*2.4+floor(depth*12.0)*0.61));
    ground = mix(ground,c2,0.45*nick*(1.0-smoothstep(0.025,0.068,line)));
    if (p_leaves > 0.0) {
      vec2 cell = vec2(uv.x*4.45, depth*6.1);
      cell.x += 0.5*mod(floor(cell.y),2.0);
      vec2 g = fract(cell)-0.5;
      float seed = hash21(floor(cell)+p_grain);
      float flip = step(0.5,seed)*2.0-1.0;
      g -= vec2(0.08,0.16)*(fract(seed*4.1)-0.5);
      g.y += flip*g.x*(0.19+0.53*fract(seed*7.4));
      float leaf = abs(g.y) + 1.55*g.x*g.x - (0.22+0.11*fract(seed*3.6));
      float vein = abs(g.y) - 0.023;
      vec3 blade = mix(c0,c2,0.24+0.32*step(0.0,g.y)+0.13*flip);
      blade = mix(blade,c2,fillw(vein*0.16,0.018));
      ground = mix(ground,blade,p_leaves*fillw(leaf*0.16,0.12));
    }
    return vec4(ground,fillw(d,0.18));
  }`,
});

export const shiftWorker = defineShape({
  name: 'shift-worker',
  about: 'One hard-hatted worker and hand tool, viewed upright or projected from the soles.',
  params: { x: 0, base: 0.04, height: 0.5, cast: 0, side: 0, pose: 1, tool: 0, shade: 0.7 },
  glsl: `float bar(vec2 pt, vec2 a, vec2 b, float r) {
    vec2 v = b-a;
    return length(pt-a-v*clamp(dot(pt-a,v)/dot(v,v),0.0,1.0))-r;
  }
  float boxAt(vec2 pt, vec2 center, vec2 halfSize) {
    vec2 z = abs(pt-center)-halfSize;
    return max(z.x,z.y);
  }
  vec4 shape(vec2 uv) {
    float y = uv.y-p_base;
    float h = (p_cast > 0.5 ? -y : y) / p_height;
    vec2 q = vec2((uv.x-p_x-p_side*h)*p_pose/0.52,h);
    vec2 leg = vec2(abs(q.x),q.y);
    float trousers = bar(leg,vec2(0.056,0.452),vec2(0.111,0.065),0.052);
    float boots = boxAt(leg,vec2(0.131,0.04),vec2(0.078,0.04));
    float coat = boxAt(q,vec2(0.0,0.597),vec2(0.139+0.07*(q.y-0.6),0.17))-0.014;
    float arm = bar(q,vec2(-0.126,0.716),vec2(-0.205,0.51),0.042);
    arm = min(arm,bar(q,vec2(0.12,0.71),vec2(0.214,0.553),0.044));
    arm = min(arm,bar(q,vec2(0.214,0.553),vec2(0.254,0.593),0.039));
    float face = length(q-vec2(0.012,0.844))-0.102;
    float hat = max(length(q-vec2(0.0,0.891))-0.119,0.885-q.y);
    hat = min(hat,boxAt(q,vec2(0.03,0.89),vec2(0.163,0.023)));
    float gear = bar(q,vec2(0.217,0.09),vec2(0.27,0.79),0.016);
    gear = min(gear,boxAt(q,vec2(0.212,0.098),vec2(0.063,0.075)));
    if (p_tool > 0.5) {
      gear = min(boxAt(q,vec2(0.269,0.444),vec2(0.108,0.075)),
                 abs(boxAt(q,vec2(0.269,0.536),vec2(0.052,0.04)))-0.014);
    }
    float body = min(min(trousers,boots),min(face,arm));
    float d = min(min(body,gear),min(coat,hat));
    float unit = min(0.52,p_height);
    float coverage = fillw(d*unit,0.08);
    if (p_cast > 0.5) {
      vec3 shade = mix(c0,c1,0.16+0.17*clamp(h,0.0,1.0));
      return vec4(shade*p_shade,coverage);
    }
    float band = min(abs(q.y-0.547)-0.023,abs(abs(q.x)-0.073)-0.02);
    vec3 vest = mix(c0,c2,fillw(band*unit,0.04));
    vec3 suit = mix(c1*0.66,c0*0.83,fillw(gear*unit,0.04));
    suit = mix(suit,c2,fillw(max(trousers,abs(q.y-0.158)-0.019)*unit,0.035));
    suit = mix(suit,vest,fillw(coat*unit,0.07));
    suit = mix(suit,c2,fillw(hat*unit,0.06));
    return vec4(inked(suit,d*2.1),coverage);
  }`,
});
