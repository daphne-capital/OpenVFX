import { defineShape } from '../core/define.ts';

export const inkStone = defineShape({
  name: 'ink-stone-face',
  about: 'A chipped slab with a pale top shelf, dark side cuts and angular split planes.',
  params: { seed: 1, relief: 1, natural: 1, flip: 1 },
  glsl: `vec4 shape(vec2 uv) {
    vec2 q = uv * vec2(1.0, p_flip);
    float x = q.x, y = q.y;
    vec2 st = q + vec2(p_seed, 0.3 * p_seed);
    float grain = vnoise(st * 44.0) - 0.5;
    float chip = (vnoise(st * 12.0) - 0.5) * 0.058 + grain * 0.021;
    float top = max(y + 0.075*x - 0.84, y - 0.23*x - 0.88);
    float side = max(x + 0.18*y - 0.83, -x - 0.12*y - 0.84);
    float base = max(-y - 0.09*x - 0.84, -y + 0.21*x - 0.87);
    float cut = max(max(0.73*x + y - 1.08, y - 0.67*x - 1.09),
                    max(-y - 0.83*x - 1.16, -y + 0.7*x - 1.22));
    float d = max(max(top, side), max(cut, base)) + chip * p_relief;
    float lip = 0.536 - 0.066*x + 0.04*abs(x+0.25) + chip;
    float plane = max(0.62 + 0.13*y, 0.51 - 0.28*y) - x;
    float bevel = x + 0.66 + 0.19*y - 0.14*abs(y+0.3);
    float value = 0.59 + y*0.11;
    value += 0.12*step(0.0, x + 0.35*y + 0.26);
    value -= 0.28*step(plane + chip, 0.0);
    value += 0.16*step(bevel + chip, 0.0);
    value -= 0.19*step(y, -0.51 + 0.2*x - 0.24*abs(x-0.12) + chip);
    value = mix(value, 0.94 - 0.11*x, step(lip, y));
    // Bedding lines kink at the cleft; leave broken flecks of light on their upper edges.
    float seam = y + 0.13*x - 0.19*abs(x+0.3) + chip;
    float crack = min(abs(seam + 0.27), abs(x + 0.47 - 0.22*y + 0.24*abs(y+0.1) + chip));
    float broken = smoothstep(0.35, 0.65, vnoise(st * 5.0));
    value += p_relief * (grain * 0.13 + chip*2.1 + (vnoise(st * 6.0)-0.5)*0.19
      - broken * (1.0-smoothstep(0.004,0.023,crack))*0.36 + 0.13*(1.0-smoothstep(0.0,0.025,abs(y-lip))));
    vec3 stone = mix(mix(c1, c0, smoothstep(0.16, 0.68, value)), c2, smoothstep(0.61, 0.96, value));
    float grey = (stone.r + stone.g + stone.b) / 3.0;
    stone = mix(stone, vec3(grey), 0.76*p_natural) * (0.41 + 0.72*value);
    return vec4(inked(stone, d*1.8), fillw(d,0.24));
  }`,
});

const lacquer = `vec3 lacquer(float highlight, float body) {
    vec3 pigment = mix(c1, c0, body);
    pigment *= mix(0.51, 0.074, p_natural);
    return mix(pigment, c2, clamp(highlight * p_shine, 0.0, 1.0));
  }`;

export const ledgeSpill = defineShape({
  name: 'ink-ledge-spill',
  about: 'A scalloped pool of wet pigment wrapping over a stone lip.',
  params: { seed: 1, spread: 0.57, shine: 0.72, flip: 1, natural: 1, load: 1 },
  glsl: `${lacquer}
  vec4 shape(vec2 uv) {
    vec2 q = vec2(uv.x, uv.y*p_flip - 0.559 + 0.055*uv.x);
    float x = q.x / (p_spread * p_load);
    float wave = 0.018 * sin(9.0*x + p_seed) + 0.007*sin(19.0*x - p_seed);
    float h = q.y - wave*0.32*p_load;
    float rad = (0.119 + wave) * p_load;
    float d = length(vec2(x*rad,h)) - rad;
    float line = abs(h - rad*(0.61-0.55*x*x));
    float shine = (1.0-smoothstep(0.004,0.019,line))*smoothstep(0.1,0.74,sin(x*13.0+1.7));
    shine += 0.24*(1.0-smoothstep(0.0,0.022,abs(d+0.016)))*step(0.0,h);
    return vec4(inked(lacquer(shine,0.5+h*3.0),d*5.0),fillw(d,0.067));
  }`,
});

export const stoneRuns = defineShape({
  name: 'ink-stone-runs',
  about: 'Staggered trickles that bend around the grain, narrow in the middle and swell at their tips.',
  params: { seed: 1, spread: 0.57, count: 6, thickness: 1, reach: 1.16, pace: 1,
    shine: 0.72, flip: 1, pull: 1, tilt: 0, natural: 1, progress: 0 },
  glsl: `${lacquer}
  vec4 shape(vec2 uv) {
    float z = 0.56 - uv.y*p_flip - 0.055*uv.x;
    float d = 2.0, shine = 0.0, tone = 0.0;
    float gap = p_spread * 1.84 / p_count;
    for (int i=0; i<8; i++) {
      float n = float(i);
      float unused = step(p_count, n);
      float a = hash21(vec2(n+0.13, p_seed));
      float b = hash21(vec2(p_seed+1.3,n+0.71));
      float x = gap * (n + 0.5 - p_count*0.5 + 0.34*(a-0.5));
      float wet = smoothstep(0.01,0.078,p_progress - 0.057*abs(x)/p_spread);
      float t = clamp((p_progress - 0.104 - 0.145*b)*p_pace/(0.4 + a*0.32),0.0,1.0);
      float lead = 1.0-step(0.45,abs(n-floor(p_count*0.5)));
      float run = mix(0.29+0.59*a,1.0,lead);
      float r = max(0.017, min(gap*0.24,0.036)*p_thickness*(0.68+0.57*a+0.25*lead));
      float advance = t*t*(3.0-2.0*t);
      float creep = smoothstep(0.16,0.91,p_progress);
      float len = min(p_reach*run,1.34-2.0*r)*p_pull*advance*(0.85+0.15*creep);
      float s = clamp(z, 0.0, len);
      float bend = sin(8.0*s + 16.0*a)*0.021 + sin(21.0*s+b*7.0)*0.009;
      float dx = uv.x - x - bend*smoothstep(0.0,0.22,s) - p_tilt*s*s;
      float w = r*(0.69 + 1.18*(1.0-smoothstep(0.0,0.23,s)) + 0.12*sin(26.0*s + a*12.0));
      float thread = length(vec2(dx,z-s)) - w;
      float bulb = r*(1.12 + 0.39*t);
      vec2 tip = vec2(dx, (z-len)*0.79);
      float bead = length(tip) - bulb;
      float join = max(0.0, 0.04-abs(thread-bead));
      float dist = min(thread,bead) - join*join*6.25 + 0.23*(1.0-wet) + 3.0*unused;
      if (dist < d) {
        d = dist;
        tone = smoothstep(-r,r,-dx);
        float glint = length(tip + vec2(0.36,0.34)*bulb);
        shine = 1.0-smoothstep(0.12*bulb,0.35*bulb,glint);
        shine += 0.39*(1.0-smoothstep(0.002,0.009,abs(dx+0.51*w)))*smoothstep(0.1,0.8,sin(18.0*s+9.0*a));
      }
    }
    return vec4(inked(lacquer(shine,tone),d*6.0),fillw(d,0.045));
  }`,
});
