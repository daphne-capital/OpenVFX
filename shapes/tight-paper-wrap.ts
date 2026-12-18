import { defineShape } from '../core/index.ts';

// Each course follows the same elliptical rim on the far and near sides.
// The free edge doubles back on itself until that course is drawn taut.
export const paperTurn = defineShape({
  name: 'paper-turn',
  about: 'A winding strip of paper with a curved back, a pressed seam and a turning lip.',
  params: { radius: 0.58, level: 0, half: 0.15, pitch: 0.07, bow: 0.13, progress: 1, slack: 0.16, back: 0, last: 0 },
  glsl: `vec4 shape(vec2 uv) {
  float t = p_progress;
  float loose = 1.0 - smoothstep(0.44, 1.0, t);
  float openR = p_radius + p_slack * loose;
  // Keep the feed attached on the right; only the free end can stand out.
  float fixedR = p_radius - 0.003;
  float r = p_back > 0.5 ? 0.5 * (openR + fixedR) : openR;
  float centerX = p_back > 0.5 ? 0.5 * (fixedR - openR) : 0.0;
  float x = (uv.x - centerX) / r;
  float arc = sqrt(max(0.0, 1.0 - x*x));
  float y = uv.y - p_level - p_pitch * x;
  float h = p_half;
  float side = abs(uv.x - centerX) - r;
  if (p_back > 0.5) {
    float feed = smoothstep(-0.95, 0.98, x) * (p_level < -0.01 ? 0.0 : 1.0);
    float farY = y - p_bow * arc + 2.0 * p_pitch * feed;
    float stopX = centerX + r * (1.05 - 2.12 * smoothstep(0.0, 0.31, t));
    float d = max(max(side, abs(farY) - h), stopX - uv.x);
    vec3 inside = mix(c0, c1, 0.12 + 0.4 * arc) * (0.58 + 0.22 * arc);
    inside = mix(inside, c2, 0.68 * stroke(farY - h + 0.016, 0.019));
    return vec4(inked(inside, d), fillw(d, 0.22));
  }
  float sweep = smoothstep(0.23, 0.96, t);
  float travel = r * mix(-1.12, 1.12, sweep);
  float curl = sin(3.14159 * sweep);
  float nearY = y + p_bow * arc;
  float lip = travel - uv.x - 0.18 * nearY * curl;
  float lift = curl * p_slack * 0.62 * (1.0 - smoothstep(0.0, 0.29, max(0.0, lip)));
  float v = nearY - lift;
  float d = max(max(side, abs(v) - h), -lip);
  float lightSide = smoothstep(-1.0, -0.45, x) * (1.0 - smoothstep(0.26, 1.0, x));
  vec3 paper = mix(c1, c0, 0.28 + 0.72 * lightSide);
  float ridge = 1.0 - smoothstep(0.0, 0.16, abs(x + 0.46));
  paper = mix(paper, c2, 0.22 * ridge + 0.08 * arc);
  float fibre = vnoise(vec2(uv.x * 24.0, v * 135.0 + PLAY * 8.0));
  paper *= 0.93 + 0.10 * fibre;
  float pressed = 1.0 - smoothstep(0.0, 0.062, v + h);
  paper = mix(paper, c1, 0.85 * pressed);
  paper = mix(paper, c2, 0.78 * stroke(v + h - 0.037, 0.014));
  float turn = curl * (0.07 + 0.7 * p_slack) * clamp(0.65 + 0.52 * v / h, 0.0, 1.2);
  float fold = turn - lip;
  paper = mix(paper, c1, curl * 0.74 * (1.0 - smoothstep(0.0, 0.05, abs(fold))));
  paper = mix(paper, mix(c2, c0, 0.42), smoothstep(0.0, 0.012, fold));
  paper = mix(paper, c2, 0.8 * stroke(lip - 0.014, 0.018) * curl);
  if (p_last > 0.5) {
    float corner = x - 0.46 + 0.35 * v / h;
    float tuck = smoothstep(0.7, 1.0, t);
    paper = mix(paper, c1 * 0.48, tuck * 0.9 * stroke(corner, 0.083));
    paper = mix(paper, mix(c0, c2, 0.72), tuck * smoothstep(0.01, 0.04, corner));
    paper = mix(paper, c2, 0.82 * stroke(v - h + 0.021, 0.018));
  }
  return vec4(inked(paper, d), fillw(d, 0.21));
}`,
});
