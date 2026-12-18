import { defineEffect, type Fx } from '../../core/index.ts';

type Setting = 'rows' | 'span' | 'pitch' | 'typeSize' | 'beam' | 'scanTime' | 'bracket';
const duration = 2.1;
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

const monitor = (calm: boolean) => function build(fx: Fx<Setting>) {
  const { rows, span, pitch, typeSize, beam, scanTime, bracket } = fx.p as Record<Setting, number>;
  const n = Math.round(rows);
  const h = n * pitch / 2;
  const weight = Math.sqrt(fx.intensity);
  const flat = fx.look.solid > 0;
  const cap = Math.min(pitch * 0.83, span * 0.31) * typeSize;
  const level = Math.floor(71 + fx.rand.next() * 28);
  const channel = Math.floor(10 + fx.rand.next() * 89);
  const left = ['SYS', 'NET', 'MEM', 'BUS', 'CRC'];
  const before = ['WAIT', 'OFF', '00%', '---', '...'];
  const after = [fx.label || 'LIVE', 'ON', `${level}%`, `A${channel}`, 'OK'];
  const appear = (u: number) => smooth(u / 0.11) * smooth((0.96 - u) / 0.18);
  const progress = (u: number) => (u - 0.12) / scanTime;
  const travel = (u: number) => h * (1 - 2 * Math.max(0, Math.min(1, progress(u))));
  const line = (u: number) => smooth(progress(u) * 9) * smooth((1 - progress(u)) * 9);
  const thickness = (u: number) => {
    const a = appear(u);
    return flat && a < 0.35 ? 0 : a * weight;
  };

  // Open corners leave the readout transparent over the game's own screen.
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      fx.ribbon({
        name: 'bezel', dur: duration, color: 'secondary', segments: 2, taper: () => 1, alpha: appear,
        width: u => (flat ? 0.18 : 0.105) * thickness(u),
        path: (s, u) => [side * (span - s * bracket * span * appear(u)), end * (h + 0.13)],
      });
      fx.ribbon({
        name: 'bezel', dur: duration, color: 'secondary', segments: 2, taper: () => 1, alpha: appear,
        width: u => (flat ? 0.18 : 0.105) * thickness(u),
        path: (s, u) => [side * (span - 0.05), end * (h + 0.13 - s * h * bracket * appear(u))],
      });
    }
  }

  // Sweep behind the labels so the fixed column remains legible during the swap.
  for (const hot of [false, true]) {
    fx.ribbon({
      name: 'scanner', dur: duration, alpha: line, segments: 12, taper: s => 0.84 + 0.16 * Math.sin(Math.PI * s),
      color: hot ? 'core' : ['accent', 'primary', 'accent'], glow: hot ? 0.52 : 0.14,
      width: u => beam * (hot ? 0.36 : 1) * weight * line(u),
      path: (s, u) => [(s * 2 - 1) * span * 0.96, calm ? -h : travel(u)],
    });
  }

  for (let i = 0; i < n; i++) {
    const y = h - (i + 0.5) * pitch;
    const crossing = 0.12 + (i + 0.5) * scanTime / n;
    const changed = (u: number) => u >= (calm ? 0.12 + scanTime * 0.5 : crossing);
    const tick = 0.26 + fx.rand.next() * 0.18;
    fx.text({
      name: 'labels', text: left[i]!, pos: [-span * 0.48, y], color: 'primary', dur: duration,
      size: u => cap * 0.94 * appear(u), alpha: u => flat ? (appear(u) > 0.22 ? 1 : 0) : appear(u),
    });
    for (const fresh of [false, true]) {
      const text = fresh ? after[i]! : before[i]!;
      const units = Array.from(text).reduce((sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 1.5 : 1), 0);
      const height = Math.min(cap, span * 1.04 / Math.max(1, units));
      const visible = (u: number) => {
        if (fresh !== changed(u)) return 0;
        const gap = calm ? 1 : smooth(Math.abs(u - crossing) * n / (scanTime * 0.34));
        return appear(u) * gap;
      };
      fx.text({
        name: 'values', text, color: fresh ? 'accent' : 'secondary', dur: duration,
        pos: [span * 0.46, y], size: u => height * visible(u),
        alpha: u => flat ? (visible(u) > 0.12 ? 1 : 0) : visible(u),
      });
    }
    fx.ribbon({
      name: 'indicators', dur: duration, color: 'accent', segments: 2, taper: () => 1, alpha: appear,
      width: u => span * 0.095 * thickness(u),
      path: (s, u) => [-span * 0.824, y + (s - 0.5) * pitch * (changed(u) ? 0.77 : tick)],
    });
    // A small stepped meter fills behind the scanner as each channel comes online.
    const reading = 0.56 + fx.rand.next() * 0.44;
    for (let bar = 0; bar < 3; bar++) {
      fx.ribbon({
        name: 'meter', dur: duration, color: bar === 2 ? 'accent' : 'primary', segments: 2, taper: () => 1, alpha: appear,
        width: u => span * 0.051 * thickness(u),
        path: (s, u) => {
          const fill = calm ? Number(changed(u)) : smooth((u - crossing) * 17);
          const rise = 0.13 + fill * reading * (0.15 + 0.13 * bar);
          return [(bar - 1) * span * 0.081, y + (s * rise - 0.19) * pitch];
        },
      });
    }
    fx.sound('pop', { at: duration * crossing, volume: 0.12, pitch: 1.05 + i * 0.13 });
  }

  fx.signal('updated', duration * (0.12 + scanTime));
};

export default defineEffect({
  id: 'ui.monitor-text-sweep', title: 'Monitor text sweep', category: 'ui',
  use: 'Play at the centre of a terminal to replace waiting readings row by row as a bright line scans down, with the new system status in text.',
  find: {
    en: ['sweeping line updating monitor text', 'terminal readout refresh', 'scan line rewriting status rows', 'diagnostic display update'],
    zh: ['扫描线逐行刷新显示器文字', '终端状态更新', '监控屏文字扫描', '诊断数据刷新'],
  },
  events: ['ui.ready', 'ui.confirm'], timing: 'once', duration, extent: 2.55, extentMax: 3.25,
  needs: ['text'], kind: 'sweep', objects: ['bezel'],
  params: {
    rows: { default: 4, min: 2, max: 5, about: 'Number of status rows to rewrite from the top down.' },
    span: { default: 2.35, min: 1.85, max: 3, about: 'Half width of the terminal and its scanning line.' },
    pitch: { default: 0.78, min: 0.58, max: 1.04, about: 'Vertical distance between adjacent readings.' },
    typeSize: { default: 0.94, min: 0.65, max: 1.16, about: 'Letter height relative to the available row space.' },
    beam: { default: 0.18, min: 0.09, max: 0.32, about: 'Thickness of the bright refresh line.' },
    scanTime: { default: 0.56, min: 0.34, max: 0.68, about: 'Fraction of the play used to scan the display.' },
    bracket: { default: 0.42, min: 0.16, max: 0.92, about: 'Fraction of each half edge enclosed by the frame corners.' },
  },
  variants: {
    greenTube: { about: 'Run a dense green diagnostic pass on a vintage terminal.', colors: ['#4aea91', '#249b78', '#acff73'], params: { rows: 5, pitch: 0.65, bracket: 0.9, scanTime: 0.66 } },
    quickCheck: { about: 'Confirm two large readings with a quick frameless sweep.', speed: 1.36, params: { rows: 2, pitch: 1, beam: 0.25, scanTime: 0.38 }, parts: { bezel: { off: true } } },
    amberPanel: { about: 'Use a broad amber scan on a wide three-line instrument panel.', colors: ['#ffbb52', '#de6027', '#ffeb8c'], params: { rows: 3, span: 2.92, beam: 0.3, bracket: 0.24, pitch: 0.96 } },
  },
  build: monitor(false), reduced: monitor(true),
});
