import { clamp01, defineEffect, ease } from '../../core/index.ts';
import { padBoard, padChecks, padClip, padTasks } from '../../shapes/clipboard-checklist.ts';

const duration = 1.9;

export default defineEffect({
  id: 'ui.clipboard-checklist',
  title: 'Green checkmarks filling a clipboard',
  category: 'ui',
  use: 'Play over the task panel when a group of objectives is signed off, one row at a time.',
  find: {
    en: ['green checkmarks filling clipboard', 'check off a to-do list', 'complete all tasks', 'quest checklist', 'tick boxes in sequence'],
    zh: ['剪贴板逐项打绿勾', '任务清单', '待办事项全部完成', '依次勾选复选框'],
  },
  events: ['ui.confirm', 'ui.ready'],
  timing: 'once', duration, extent: 1.75, extentMax: 2.15,
  kind: 'hud', objects: ['board', 'clip', 'tasks'],
  params: {
    rows: { default: 4, min: 3, max: 5, about: 'Number of tasks to check off from top to bottom.' },
    radius: { default: 1.6, min: 1.16, max: 1.95, about: 'Overall half-size of the clipboard and its writing.' },
    breadth: { default: 1, min: 0.82, max: 1.22, about: 'Width of the page and the writing across it.' },
    span: { default: 1, min: 0.7, max: 1.38, about: 'Width of the spring clip relative to the page.' },
    length: { default: 0.94, min: 0.57, max: 1.02, about: 'How far the task descriptions run across the sheet.' },
    weight: { default: 0.27, min: 0.18, max: 0.36, about: 'Thickness of each handwritten tick.' },
    fillTime: { default: 1.02, min: 0.56, max: 1.24, about: 'Seconds spent marking the full list before holding the result.' },
  },
  variants: {
    quickNote: { about: 'A small, brisk three-item list for routine errands.', scale: 0.8, params: { rows: 3, fillTime: 0.59, length: 0.65 } },
    inspection: { about: 'A wide five-point inspection sheet with a heavy brass clip.', colors: ['#1cbe6b', '#244670', '#eca62d', '#fff4d6'], params: { rows: 5, breadth: 1.19, span: 1.33, fillTime: 1.23 } },
    proof: { about: 'Bold coral pen marks on a narrow blue proof sheet.', colors: ['#ff5c47', '#202951', '#718be0', '#d8efff'], params: { breadth: 0.86, weight: 0.35, span: 0.76 } },
  },
  build(fx) {
    const { rows, radius, breadth, span, length, weight, fillTime } = fx.p as Record<'rows' | 'radius' | 'breadth' | 'span' | 'length' | 'weight' | 'fillTime', number>;
    const count = Math.round(rows);
    const seed = fx.rand.angle();
    const start = 0.19;
    const size = (u: number) => {
      const close = clamp01((0.93 - u) / 0.17);
      return radius * Math.sqrt(fx.intensity) * ease.outCubic(clamp01(u / 0.12)) * close * close * (3 - 2 * close);
    };
    const rot = fx.look.theme.pixel > 0 ? 0 : 0.035 * Math.sin(seed);
    const face = { dur: duration, size, rot, glow: 0 };
    fx.shape(padBoard, { ...face, name: 'board', color: 'secondary', color2: 'accent', color3: 'core', p: { breadth, tint: fx.recoloured('board') ? 0.42 : 0 } });
    fx.shape(padClip, { ...face, name: 'clip', color: 'secondary', color2: 'primary', color3: 'core', p: { span: span * breadth } });
    fx.shape(padTasks, { ...face, name: 'tasks', color: 'secondary', color2: 'accent', color3: 'core', p: { rows: count, breadth, seed, length } });
    fx.shape(padChecks, { ...face, name: 'checks', color: 'good', color2: 'secondary', color3: 'core',
      p: { rows: count, breadth, weight, seed, progress: u => count * clamp01((u * duration - start) / fillTime) } });
    for (let i = 0; i < count; i++) {
      fx.sound('pop', { at: start + (i + 0.94) * fillTime / count, pitch: 0.9 + i * 0.13, volume: 0.21 });
    }
    fx.sound('sparkle', { at: start + fillTime, pitch: 1.26, volume: 0.24 });
  },
});
