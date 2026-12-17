// Additional probes for fit.mjs only. Reuse the gate's actual play, compositing, pixel delta and spill test.
import { BG, BG_RGB, differs, session } from './stage.ts';
import type { Variant } from './stage.ts';

interface Probe {
  id: string; stopAt: number; total: number; screen: boolean; screenOnly: boolean; off?: string[];
  seenCoverage: number; pictures: boolean; quality: number;
}

const round = (n: number): number => Number(n.toFixed(5));
const tile = 144;
const columns = 6;
const samples = 12;

function canvas(size: number, height = size): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no 2d context');
  return ctx;
}

function grid(p: Probe) {
  const rows = [
    ['dark', p.off ? 'dark / game' : 'dark', tile, {}], ['light', 'light', tile, { bg: 'light' }],
    ['side', 'side: gravity 1, squash .45', tile, { squash: 0.45, style: { gravity: 1 } }],
    ['top', 'top: gravity 0, squash 1', tile, { squash: 1, style: { gravity: 0 } }],
    ['tiny', 'tiny: 24 px at 1:1', 26, {}], ['huge', 'huge: 600 px, scaled to fit', 648, {}],
    ['slow', 'slow: 0.5x', tile, { style: { speed: 0.5 } }], ['fast', 'fast: 2x', tile, { style: { speed: 2 } }],
  ] as [string, string, number, Partial<Variant>][];
  if (p.screenOnly) rows.length = 2; // Only backdrops and optional look apply to a full-screen play.
  if (p.off) rows.push(['real', `real: off ${p.off.join(', ') || '(none)'}`, tile,
    { style: { parts: Object.fromEntries(p.off.map((name) => [name, { off: true }])) } }]);
  const sheet = p.pictures ? canvas(columns * tile, rows.length * (tile + 20)) : null;
  const metrics: Record<string, Record<string, number>> = {};
  for (const [row, [key, label, cell, options]] of rows.entries()) {
    const variant: Variant = { effect: p.id, bg: 'dark', ...options };
    const bg = variant.bg ?? 'dark';
    const speed = variant.style?.speed ?? 1;
    const area = cell * cell;
    const frames = Math.max(1, Math.ceil(60 * p.total / speed));
    const y0 = row * (tile + 20);
    if (sheet) {
      sheet.fillStyle = '#1d2230';
      sheet.fillRect(0, y0, tile * columns, 20);
      sheet.fillStyle = '#fff';
      sheet.font = '13px monospace';
      sheet.fillText(`${label}    ${(p.total / speed).toFixed(3)} s`, 5, y0 + 14);
      sheet.fillStyle = BG[bg];
      sheet.fillRect(0, y0 + 20, tile * columns, tile);
    }
    const pad = canvas(cell);
    const s = session(variant, cell, false, 1.08, true);
    const capture = (frame: number) => {
      s.seek(frame / 60, p.stopAt / speed);
      pad.fillStyle = BG[bg];
      pad.fillRect(0, 0, cell, cell);
      pad.drawImage(s.canvas, 0, 0);
      return pad.getImageData(0, 0, cell, cell).data;
    };
    let peak = 0, active = 0, seen = 0, contrast = 0, short = 0, rim = 0, edges = 0, blocks = 0;
    let change = 0, weight = 0;
    const clock = key === 'slow' || key === 'fast';
    try {
      for (let i = 0; i < samples; i++) {
        // Sample wall time, not just effect age. Also compare two *adjacent* display frames at both speeds.
        const f = Math.floor((i + 0.5) * frames / samples);
        const before = clock && f > 0 ? capture(f - 1) : null;
        const px = capture(f);
        if (sheet && i % 2 === 0) {
          const side = Math.min(cell, tile);
          const margin = (tile - side) / 2;
          sheet.drawImage(pad.canvas, i / 2 * tile + margin, y0 + 20 + margin, side, side);
        }
        let count = 0, left = cell, right = -1, top = cell, bottom = -1;
        for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
          const o = (y * cell + x) * 4;
          const d = differs(px, o, BG_RGB[bg]);
          if (before) {
            const prev = differs(before, o, BG_RGB[bg]);
            change += Math.abs(prev - d);
            weight += Math.max(prev, d);
          }
          if (d <= 24) continue;
          count++;
          contrast += d;
          left = Math.min(left, x); right = Math.max(right, x);
          top = Math.min(top, y); bottom = Math.max(bottom, y);
          if (key !== 'huge') continue;
          if (x < 2 || y < 2 || x >= cell - 2 || y >= cell - 2) { rim++; continue; }
          // Abrupt, flat-sided steps, rather than smooth ramps: a proxy, not a judgement of the art style.
          for (const step of [4, cell * 4]) {
            const near = differs(px, o - step, BG_RGB[bg]);
            if (Math.abs(d - near) < 12) continue;
            edges++;
            if (Math.abs(d - near) >= 64 && Math.abs(d - differs(px, o + step, BG_RGB[bg])) <= 2
              && Math.abs(near - differs(px, o - 2 * step, BG_RGB[bg])) <= 2) blocks++;
          }
        }
        if (count / area >= p.seenCoverage) active++;
        if (count > peak) {
          peak = count;
          short = Math.min(right - left + 1, bottom - top + 1);
        }
        seen += count;
      }
    } finally { s.close(); }
    const m: Record<string, number> = {
      peak: round(peak / area), active: round(active / samples), coverage: round(seen / (samples * area)),
      contrast: round(contrast / Math.max(1, seen)),
    };
    if (key === 'dark' || key === 'side' || key === 'top') m.short = short;
    if (key === 'side' || key === 'top' || key === 'huge') {
      // A post is supposed to reach the edge. The gate's wider crop excludes screen layers and finds off-canvas marks.
      const spill = window.__stage.spill(variant, tile, samples);
      m.spill = Math.max(spill.outside, spill.far, key === 'huge' && !p.screen ? round(rim / Math.max(1, seen)) : 0);
    }
    if (key === 'huge') m.steps = round(blocks / Math.max(1, edges));
    if (clock) {
      m.visibleFrames = Math.round(frames * active / samples);
      m.change = round(change / Math.max(1, weight));
    }
    metrics[key] = m;
  }
  return { metrics, jpg: sheet?.canvas.toDataURL('image/jpeg', p.quality) };
}

declare global { interface Window { __fit: typeof grid } }
window.__fit = grid;
