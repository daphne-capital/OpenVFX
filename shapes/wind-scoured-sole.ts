import { defineShape } from '../core/index.ts';

// The inside of the arch and the largest toe face the other foot.
export const windScouredSole = defineShape({
  name: 'wind-scoured-sole',
  about: 'A heel, arched sole and five toe marks broken up by a passing front of grit.',
  params: { side: 1, front: -1, grain: 0.1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x * p_side, uv.y);
    float arch = smoothstep(-0.53, -0.12, q.y) * (1.0 - smoothstep(-0.12, 0.3, q.y));
    float heel = length((q - vec2(-0.025,-0.54)) * vec2(1.0,0.81)) - 0.25;
    float sole = length((q - vec2(0.0,0.235)) * vec2(1.0,1.02)) - 0.366;
    float bridge = length(vec2((q.x - 0.124*arch + 0.018) * (1.0+0.34*arch), (q.y+0.16)*0.43)) - 0.227;
    float d = min(heel, min(sole, bridge));
    float toe = length((q - vec2(-0.244,0.743))*vec2(1.0,0.81)) - 0.127;
    toe = min(toe, length((q - vec2(0.009,0.766))*vec2(1.0,0.83)) - 0.094);
    toe = min(toe, length((q - vec2(0.201,0.691))*vec2(1.0,0.85)) - 0.082);
    toe = min(toe, length((q - vec2(0.337,0.562))*vec2(1.0,0.9)) - 0.071);
    toe = min(toe, length(q - vec2(0.416,0.415)) - 0.061);
    d = min(d, toe);
    float sand = vnoise(uv*32.0 + SEED*16.0);
    float ridge = vnoise(uv*8.0 + SEED*7.0);
    d += (sand-0.5)*p_grain*0.043;
    float cut = p_front - uv.x + (ridge-0.5)*0.32 + (sand-0.5)*0.23;
    vec3 bed = mix(c0,c1,smoothstep(0.23,0.78,sand*0.4 + ridge*0.6 - 0.6*uv.x));
    vec3 rim = mix(bed,c2,1.0-smoothstep(0.015,0.08,-max(d,cut)));
    float edge = max(d,cut);
    return vec4(inked(rim,edge),fillw(edge,0.15));
  }`,
});
