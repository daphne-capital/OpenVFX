// Canvas counterpart of core/glsl-field.ts. The same index always names the same particle,
// even if a quality change or a different renderer takes a shorter prefix of the stream.
import { clamp01, lerp } from '../../core/curve.ts';
import { Frame, Place } from '../../core/frame.ts';
import type { FieldItem } from '../../core/frame.ts';

export const CANVAS_FIELD_LIMIT = 1024;

function random(seed: number, lane: number): number {
  let h = seed + Math.imul(lane, 2654435761);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 8) / 16777216;
}

/** Fill a renderer-owned scratch frame with ordinary marks, never modifying the player's frame. */
export function fieldMarks(item: FieldItem, frame: Frame): void {
  frame.begin();
  const v = item.data;
  const p = new Place();
  p.ox = v[56]!; p.oy = v[57]!; p.oz = v[58]!; p.s = v[59]!;
  p.bxx = v[60]!; p.bxy = v[61]!; p.bxz = v[62]!;
  p.byx = v[64]!; p.byy = v[65]!; p.byz = v[66]!;
  p.bnx = v[68]!; p.bny = v[69]!; p.bnz = v[70]!;
  p.fxx = v[72]!; p.fxy = v[73]!; p.fxz = v[74]!;
  p.fyx = v[76]!; p.fyy = v[77]!; p.fyz = v[78]!;
  const period = v[2]!, turns = v[6]!, shape = v[12]!, drag = v[23]!;
  const count = Math.min(CANVAS_FIELD_LIMIT, item.count);
  for (let i = 0; i < count; i++) {
    let seed = (v[4]! | (v[5]! << 16)) ^ Math.imul(i, 747796405);
    const rand = (lane: number) => random(seed, lane);
    const phase = Math.fround(v[3]! * rand(0));
    let cycle = 0;
    if (period > 0) {
      cycle = Math.floor((v[1]! - phase) / period);
      if (cycle < 0 && (!turns || v[81])) continue;
    } else if (phase > v[1]!) continue;
    const age = v[0]! - (phase + cycle * period);
    if (turns) cycle = ((cycle % turns) + turns) % turns;
    seed ^= Math.imul(cycle, 2891336453);
    const range = (at: number, lane: number) => lerp(v[at]!, v[at + 1]!, rand(lane));
    const life = Math.min(period || Infinity, range(16, 1));
    if (age < 0 || age >= life) continue;
    const u = age / life;
    const cell = Math.min(15, Math.floor(u * 16));
    const sample = (channel: number) => {
      const j = 92 + cell * 8 + channel;
      return lerp(v[j]!, v[j + 8]!, u * 16 - cell);
    };
    const a = rand(2), b = rand(3);
    let x0 = v[8]!, y0 = v[9]!, bearing = rand(4) * 2 * Math.PI;
    if (shape >= 1 && shape <= 3) {
      bearing = lerp(v[13]!, v[14]!, a);
      const radius = v[10]! * (shape === 1 ? Math.sqrt(b) : 1);
      x0 += radius * Math.cos(bearing); y0 += radius * Math.sin(bearing);
    } else if (shape === 4) {
      x0 += (a - 0.5) * v[10]!; y0 += (b - 0.5) * v[11]!;
    } else if (shape === 5) {
      x0 += a * v[10]!; y0 += a * v[11]!;
    }
    const theta = v[20]! + bearing * v[22]! + (rand(5) - 0.5) * v[21]!;
    const speed = range(18, 6), vx = speed * Math.cos(theta), vy = speed * Math.sin(theta);
    const lift = v[22] ? bearing : theta;
    const ax = v[24]! + v[15]! * Math.cos(lift), ay = v[25]! + v[15]! * Math.sin(lift);
    const damp = drag * age > 0.001;
    const decay = damp ? Math.exp(-drag * age) : 1;
    const d = damp ? (1 - decay) / drag : age, g = damp ? (age - d) / drag : age * age / 2;
    const dx = vx * d + ax * g, dy = vy * d + ay * g;
    let sx = vx * decay + ax * d, sy = vy * decay + ay * d;
    let driftX = 0, driftY = 0;
    if (v[28]) {
      for (let j = 0; j < 3; j++) {
        const q = (j + 0.5) / 3;
        const x = (x0 + dx * q + driftX) * v[29]!, y = (y0 + dy * q + driftY) * v[29]!;
        const t = (phase + cycle * period + q * age) * v[30]!;
        const l = 0.52 * Math.cos(x + 0.7 * y + t), m = 0.33 * Math.cos(1.6 * y - 0.4 * x - 1.3 * t);
        const n = 0.12 * Math.cos(2.3 * x - 1.8 * y + 0.6 * t);
        const fx = v[28] * (0.7 * l + 1.6 * m - 1.8 * n), fy = v[28] * (-l + 0.4 * m - 2.3 * n);
        driftX += fx * age / 3; driftY += fy * age / 3;
        if (j === 2) { sx += fx; sy += fy; }
      }
    }
    let x = x0 + dx + driftX, y = y0 + dy + driftY;
    const orbit = range(32, 7);
    if (orbit) {
      const c = Math.cos(orbit * age), s = Math.sin(orbit * age);
      [x, y] = [c * x - s * y, s * x + c * y];
      [sx, sy] = [c * sx - s * sy - orbit * y, s * sx + c * sy + orbit * x];
    }
    x = lerp(x, v[34]!, sample(5)); y = lerp(y, v[35]!, sample(5));
    if (v[31] && y0 >= v[27]! && y < v[27]!) { y = v[27]!; sy = 0; }
    let radius = range(36, 8);
    radius *= sample(4) * v[53]! * (1 + (v[51]! - 1) * clamp01((0.8 - radius) * 2));
    const fade = sample(3) * v[52]!;
    let alpha = fade * v[48]!;
    if (v[50]! > 0 && fade > 0.003 && fade < 1) {
      const weight = fade ** v[50]!;
      radius *= Math.sqrt(weight); alpha /= weight;
    }
    const rot = v[7] ? v[55]! : v[54] === 1 ? Math.atan2(sy, sx) : v[54] === 2 ? Math.atan2(y, x) : range(40, 10) + age * range(42, 11);
    frame.mark(p, x, y, v[26]! * (rand(12) - 0.5), radius, range(38, 9), rot, v[44]!,
      sample(0), sample(1), sample(2), alpha, v[45]!, v[46]!, v[49]!, v[47]!, rand(13), u);
  }
}
