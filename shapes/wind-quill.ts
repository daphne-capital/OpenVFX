import { defineShape } from '../core/define.ts';

/** A swept flight feather. The slits run outwards from the shaft along individual barbs. */
export const windQuill = defineShape({
  name: 'wind-quill',
  about: 'Bent flight feather with parted barbs, an exposed quill and a rolling edge sheen.',
  params: { bend: 0.16, roll: 1, shine: 0.5, dyed: 0, split: 0.5 },
  glsl: `vec4 shape(vec2 uv) {
  float x = uv.x;
  float y = uv.y - p_bend * (x*x - 0.42);
  float t = clamp((x+0.49)/1.4, 0.0, 1.0);
  float side = step(0.0,y);
  float w = p_roll * mix(0.265,0.37,side);
  float across = abs(y)/w;
  float barb = t - across * (0.11 + 0.07*t);
  float nick = min(abs(barb - mix(0.23,0.34,side)), abs(barb - mix(0.57,0.68,side)));
  float cut = (1.0-smoothstep(0.0,0.024,nick)) * p_split;
  float profile = sqrt(max(0.0,4.0*t*(1.0-t))) * (1.18-0.52*t);
  float vane = max(abs(y) - w*profile*(1.0-cut), max(-0.49-x,x-0.91));
  float shaft = max(abs(y)-mix(0.042,0.006,t),max(-0.96-x,x-0.84));
  float d = min(vane,shaft);
  float grain = 0.5+0.5*cos(90.0*barb);
  vec3 base = mix(c1,c0,side);
  vec3 body = base * mix(0.21+0.16*side+0.08*grain,0.88+0.12*grain,p_dyed);
  float rim = smoothstep(0.38,0.92,across/max(0.12,profile));
  vec3 sheen = mix(c2,base,0.3) * mix(0.86,1.0,p_dyed);
  body = mix(body,sheen,rim*(0.45+0.55*p_shine));
  float line = 1.0-smoothstep(0.0,max(0.018,0.5*PIXEL),shaft);
  body = mix(inked(body,d),mix(c2,c0,0.25),line*0.88);
  return vec4(body,fillw(d,0.32));
}`,
});
