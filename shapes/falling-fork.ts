import { defineShape } from '../core/define.ts';

export const dinnerFork = defineShape({
  name: 'dinner-fork',
  about: 'Four tapered tines, polished shoulders and a flared handle with a hanging eye.',
  params: { shine: 0 },
  glsl: `vec4 shape(vec2 uv) {
    float x = abs(uv.x);
    float y = uv.y;
    float neck = smoothstep(-0.27, -0.05, y);
    float w = mix(0.84, 0.18, neck) + 0.23 * smoothstep(0.03, 0.76, y);
    float stem = length(vec2(x, 3.0 * (y - clamp(y, -0.30, 0.76)))) - w;
    float tine = abs(abs(x - 0.44) - 0.22);
    float tips = max(tine - mix(0.075,0.156,smoothstep(-0.92,-0.64,y)), abs(y + 0.61) * 3.0 - 0.924);
    float eye = length(vec2(x, 3.0 * (y - 0.75))) - 0.135;
    float d = max(min(stem,tips), -eye);
    float glint = 1.0 - smoothstep(0.01,0.103,abs(y - 0.13 * uv.x - p_shine));
    float bevel = smoothstep(-0.18,-0.02,d);
    vec3 steel = mix(c0,c1,0.16 + 0.68 * smoothstep(-0.24,0.19,uv.x));
    steel = mix(steel,c2,max(glint,bevel * 0.76));
    return vec4(inked(steel,d),fillw(d,0.23));
  }`,
});
