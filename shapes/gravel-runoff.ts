import { defineShape } from '../core/define.ts';

/** One shared reach, so foam noses follow their stones even as the bank bends. */
export const gravelRunoff = defineShape({
  name: 'gravel-runoff',
  about: 'A scalloped channel carrying streaks of sediment between wet stones and their upstream crests.',
  params: { phase: 0, bend: 0.17, stones: 1, count: 10, foam: 1, silt: 0.72, rate: 3, calm: 0, pass: 0, natural: 1 },
  glsl: `vec4 shape(vec2 uv) {
  float tau = 6.2831853;
  float key = 5.0 * p_phase;
  float x = uv.x;
  float y = uv.y - p_bend * sin(4.1*x + key) - 0.046*sin(9.0*x - key);
  float bank = 0.56 + 0.048*sin(x*10.0 + key) + 0.033*sin(x*17.0 - key);
  float run = abs(x) + 0.046*sin(13.0*y + key) + 0.022*sin(29.0*y);
  float edge = max(abs(y) - bank, (run - 0.89)*1.6);
  float tide = tau * p_rate * U;
  float sweep = 13.0*x - tide + key;
  float warp = y + 0.034*sin(7.0*x + 11.0*y) + 0.019*sin(sweep + 16.0*y);
  float band = sin(25.0*warp + 1.2*sin(4.0*x + key)) + 0.48*sin(45.0*warp - 8.0*x);
  float thread = sin(sweep + 9.0*y + 1.4*sin(22.0*warp));
  if (p_pass < 0.5) {
    float load = 0.53 + p_silt*(0.22*band + 0.17*thread) - 0.24*smoothstep(0.25,0.6,abs(y));
    if (EDGE < 0.2) load = floor(load*5.0 + 0.5)/5.0;
    vec3 mud = mix(c1,c0,0.68);
    vec3 deep = mix(c1, mud*0.47, p_natural);
    vec3 shoal = mix(c0, mud*0.9, p_natural);
    vec3 water = mix(deep,shoal,clamp(load,0.0,1.0));
    // Suspended grains collect in travelling seams between the faster lanes.
    float seam = smoothstep(0.25,0.96,0.62*thread - 0.65*band);
    vec3 sediment = mix(c2,mix(mud,c0,0.42),p_natural);
    water = mix(water,sediment,seam*(0.42+0.46*p_silt));
    water *= 1.0 - 0.23*smoothstep(-0.09,0.0,edge);
    return vec4(inked(water,edge*2.4),fillw(edge,0.12));
  }

  // Stagger the shingle rows; stone centres stay fixed as the silt moves past.
  float rowScale = floor(0.18*p_count+0.5)/0.56;
  float row = floor(y*rowScale + 0.5);
  vec2 grid = vec2(x*p_count*0.5 + hash21(vec2(row,key)), y*rowScale);
  vec2 cell = floor(grid+0.5);
  vec2 local = grid-cell;
  float a = hash21(cell+vec2(7.1,key));
  float b = hash21(cell+vec2(key,13.7));
  float h = hash21(cell+vec2(17.4,key+3.0));
  vec2 q = local - vec2(a-0.5,b-0.5)*0.35*(1.4-0.65*h);
  float radius = (0.15 + 0.22*h)*p_stones;
  float shore = abs(row)/rowScale;
  float wet = 1.0 - smoothstep(0.24,0.66,shore);
  float present = step(0.03+0.24*wet,a) * step(shore,0.69) * step(abs(cell.x - hash21(vec2(row,key))),p_count*0.445);
  vec2 peb = vec2(q.x+q.y*(b-0.5)*0.5,q.y*(0.86+0.31*a));
  float rock = length(peb) - radius*(0.94 + 0.08*sin(12.0*q.x+key)*cos(10.0*q.y));
  if (p_pass < 1.5) {
    float crown = smoothstep(-0.54,0.6,(peb.y - 0.43*peb.x)/radius);
    float face = EDGE < 0.2 ? floor(crown*3.0)/3.0 : crown;
    vec3 stone = mix(c1,c0,0.38 + 0.54*h);
    stone = mix(stone,vec3(dot(stone,vec3(0.33333))),0.79*p_natural);
    vec3 body = stone*(0.41 + 0.58*face + 0.32*b);
    body = mix(body,c2,0.26*smoothstep(0.76,0.95,crown));
    body *= 1.0 - 0.26*wet;
    float d = max(rock/rowScale,abs(uv.y)-0.96);
    return vec4(inked(body,5.0*d),present*fillw(d,0.055));
  }

  // A split bow on the leading side, then narrow flecks travelling with the current.
  float arc = length(vec2(q.x*0.92,q.y*1.2)) - radius - 0.066 - 0.019*sin(tide+tau*a);
  float nose = max(abs(arc)-0.041*p_foam,q.x-0.045);
  float froth = present*fillw(nose/rowScale,0.025);
  float lane = floor(warp*7.0 + 0.5);
  float slip = hash21(vec2(lane,key));
  float along = x*(2.1 + 0.85*slip) - U*p_rate + slip*8.0;
  float crosswise = warp*7.0 - lane + 0.12*sin(x*12.0+lane);
  vec2 dash = vec2((fract(along)-0.5)*0.4, crosswise/7.0);
  float glint = length(vec2(dash.x*0.175,dash.y)) - (0.012 + 0.009*slip)*sqrt(p_foam);
  float fleck = fillw(glint,0.023)*(1.0-0.72*p_calm);
  float cover = max(froth,fleck) * fillw(edge+0.018,0.04);
  vec3 cream = mix(c1,c0,0.54+0.28*froth);
  return vec4(cream,cover);
}`,
});
