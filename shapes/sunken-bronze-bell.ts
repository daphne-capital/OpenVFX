import { defineShape } from '../core/index.ts';

// The eye stays pinned while the clapper lags behind the casting.
export const sunkenBronzeBell = defineShape({
  name: 'sunken-bronze-bell',
  about: 'Flared hollow bell with a suspension eye, turned mouldings and a loose striker.',
  params: { swing: 0, lag: 0, flare: 1, glint: 0 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv - vec2(0.0, 0.55);
    float cs = cos(p_swing), sn = sin(p_swing);
    vec2 b = vec2(cs*q.x + sn*q.y, cs*q.y - sn*q.x) + vec2(0.0, 0.55);
    float x = abs(b.x);
    float skirt = clamp((0.19-b.y)/0.59, 0.0, 1.0);
    float span = 0.355 + 0.09*skirt*skirt + 0.177*p_flare*pow(skirt, 6.0);
    float dome = length(vec2(b.x, max(b.y-0.12, 0.0))) - 0.355;
    float wall = min(dome, max(x-span, b.y-0.12));
    float bow = b.y + 0.41 - 0.17*b.x*b.x;
    float body = max(wall, -bow);
    float lip = length(vec2(max(x-(0.406+0.177*p_flare),0.0), bow)) - 0.072;
    float eye = abs(length(b-vec2(0.0,0.55))-0.106)-0.042;
    float cap = length(vec2(max(0.0,x-0.123),b.y-0.45))-0.039;
    float shell = min(min(body, lip), min(eye,cap));
    float neck = length(vec2(b.x-p_lag*clamp(-bow*5.0,0.0,1.0),max(abs(bow+0.084)-0.11,0.0)))-0.035;
    vec2 bead = b-vec2(p_lag,-0.594);
    float hammer = min(neck,length(bead)-0.11);
    float d = min(shell,hammer);
    float side = b.x / span;
    float shine = exp(-38.0*pow(abs(side+0.38+p_swing*0.47),2.0));
    float gleam = smoothstep(0.67,0.94,side);
    float lathe = b.y-0.14*b.x*b.x;
    float groove = min(abs(lathe-0.194),abs(lathe+0.264));
    float gold = clamp(0.75-0.42*side-0.39*abs(side)+0.34*shine,0.0,1.0);
    vec3 metal = mix(c0*0.22,c0,gold);
    metal = mix(metal,c1,gleam*0.84);
    metal = mix(metal,c2,0.51*shine + 0.24*p_glint);
    metal *= 1.0-0.57*fillw(groove-0.018,0.04);
    float trim = min(abs(lathe-0.231),abs(lathe+0.224));
    metal = mix(metal,c0+0.19*c2,fillw(trim-0.014,0.04));
    vec2 seal = vec2(b.x, (b.y+0.036)*0.78);
    float jewel = abs(seal.x)+abs(seal.y);
    metal = mix(metal,c0*0.28,fillw(jewel-0.145,0.15));
    metal = mix(metal,c1,fillw(jewel-0.105,0.12));
    metal = mix(metal,c2,fillw(jewel-0.05,0.06));
    if (lip < 0.0) {
      metal = mix(c0*0.24,c0,smoothstep(-0.05,0.035,bow));
      metal = mix(metal,c2,0.54*fillw(abs(bow-0.034)-0.014,0.03));
    }
    if (hammer < shell) metal = mix(c0*0.31,c0,fillw(length(bead+vec2(0.033,-0.032))-0.073,0.08));
    return vec4(inked(metal,d),fillw(d,0.24));
  }`,
});
