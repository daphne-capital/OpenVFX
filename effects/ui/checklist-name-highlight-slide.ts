import { defineEffect } from '../../core/index.ts';

type Builder = Parameters<Parameters<typeof defineEffect>[0]['build']>[0];

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function selectRow(fx: Builder, calm: boolean) {
  const { span, height, box, slide, weight, lettering, tabs } = fx.p as Record<
    'span' | 'height' | 'box' | 'slide' | 'weight' | 'lettering' | 'tabs', number
  >;
  const k = Math.sqrt(fx.intensity);
  const dur = 1.5;
  const h = height * k;
  const w = span * k;
  const r = h * box;
  const x = -w + h * 1.12;
  const arrive = (u: number) => calm ? 1 : smooth(u / slide);
  const leave = (u: number) => smooth((u - 0.76) / 0.19);
  const open = (u: number) => smooth(u / 0.13) * (1 - leave(u));
  const alpha = (u: number) => 1 - smooth((u - 0.84) / 0.11);
  const edge = (u: number) => x + (w - x) * arrive(u);
  const back = (u: number) => -w + (calm ? 0 : 2 * w * leave(u));
  const mark = (u: number) => smooth((u - 0.025) / 0.12) * (1 - smooth((u - 0.65) / 0.11));
  const lock = calm ? 0.12 : slide;
  // Each play is ticked by a slightly different hand: the seed moves the tail of the tick and the spacing of the tabs.
  const flick = fx.rand.range(-0.09, 0.09);

  // The expanding plate remains anchored to the checkbox until it slides away.
  fx.ribbon({ alpha, taper: () => 1,
    name: 'highlight', dur, color: ['secondary', 'primary', 'accent'], glow: 0,
    path: (s, u) => [back(u) + (edge(u) - back(u)) * s, 0],
    width: u => 2 * h * open(u),
  });
  fx.ribbon({ alpha, taper: () => 1,
    name: 'underline', dur, color: ['primary', 'accent', 'accent'], glow: 0.1,
    path: (s, u) => [back(u) + (edge(u) - back(u)) * s, -h * open(u)],
    width: u => h * weight * open(u),
  });
  fx.ribbon({ alpha, taper: () => 1,
    name: 'cursor', dur, color: 'accent', glow: 0.12,
    path: (s, u) => [edge(u), (2 * s - 1) * h * open(u)],
    width: u => h * weight * 1.6 * open(u),
  });
  // Short diagonal index marks follow the leading edge and park beside the name.
  const count = Math.round(tabs);
  for (let i = 0; i < count; i++) {
    const lean = fx.rand.range(-0.05, 0.05);
    fx.ribbon({ alpha, taper: () => 1,
      name: 'tabs', dur, color: 'secondary', glow: 0,
      path: (s, u) => [edge(u) - h * (0.53 + i * 0.36 + lean - 0.26 * s), (s - 0.5) * h * 1.12],
      width: u => h * weight * 0.75 * smooth((arrive(u) - 0.55) / 0.4) * mark(u),
    });
  }
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let i = 0; i < 4; i++) {
    const a = corners[i]!, b = corners[(i + 1) % 4]!;
    fx.ribbon({ alpha, taper: () => 1,
      name: 'box', dur, color: 'accent', glow: 0,
      path: (s, u) => {
        const t = 1.12 * s - 0.06;
        return [x + r * mark(u) * (a[0] + (b[0] - a[0]) * t), r * mark(u) * (a[1] + (b[1] - a[1]) * t)];
      },
      width: u => h * weight * mark(u),
    });
  }
  const progress = (u: number) => calm ? mark(u) : smooth((u - lock + 0.035) / 0.16);
  const tick = [[-0.64, 0], [-0.13, -0.5], [1.3 + flick, 1.16 + flick * 0.6]] as const;
  for (const outline of [true, false]) for (let i = 0; i < 2; i++) {
    const a = tick[i]!, b = tick[i + 1]!;
    const drawn = (u: number) => Math.max(0, Math.min(1, i ? (progress(u) - 0.28) / 0.72 : progress(u) / 0.28));
    fx.ribbon({ alpha, taper: () => 1,
      name: 'check', dur, color: outline ? 'ink' : 'core', glow: outline ? 0 : 0.15,
      path: (s, u) => [x + r * mark(u) * (a[0] + (b[0] - a[0]) * s), r * mark(u) * (a[1] + (b[1] - a[1]) * s)],
      head: drawn,
      width: u => h * weight * (outline ? 2.45 : 1.55) * mark(u) * smooth(drawn(u) * 5),
    });
  }
  fx.text({
    name: 'name', dur, color: 'core',
    size: u => h * lettering * smooth((arrive(u) - 0.35) / 0.52) * mark(u),
  });
  fx.sound('click' as Parameters<typeof fx.sound>[0], { at: lock * dur });
}

export default defineEffect({
  id: 'ui.checklist-name-highlight-slide',
  title: 'Checklist name highlight slide',
  category: 'ui',
  use: 'Play at the centre of a checklist row with the selected name as text to slide a highlight under it and tick the box.',
  find: {
    en: ['checklist name highlight slide', 'roster selection bar', 'check off a name', 'task list row swipe', 'checkbox confirmation'],
    zh: ['清单姓名高亮滑动', '名单选中条', '勾选姓名', '任务列表高亮', '复选框打勾'],
  },
  events: ['ui.select'],
  timing: 'once', duration: 1.5, extent: 2.55, extentMax: 3.25,
  kind: 'hud', objects: ['name', 'box'], needs: ['text'],
  params: {
    span: { default: 2.32, min: 2.05, max: 3, about: 'Half the length of the selected row.' },
    height: { default: 0.45, min: 0.32, max: 0.54, about: 'Half the height of the highlight.' },
    box: { default: 0.62, min: 0.46, max: 0.74, about: 'Size of the checkbox relative to the row.' },
    slide: { default: 0.36, min: 0.21, max: 0.48, about: 'Fraction of the play before the cursor reaches the end.' },
    weight: { default: 0.17, min: 0.12, max: 0.23, about: 'Stroke weight of the check, frame and cursor.' },
    lettering: { default: 1.2, min: 0.85, max: 1.45, about: 'Height of the name relative to the band.' },
    tabs: { default: 3, min: 1, max: 4, about: 'Number of slanted tabs trailing the cursor.' },
  },
  variants: {
    quickPick: { about: 'A short brisk selection for a compact menu.', speed: 1.4, params: { span: 2.05, height: 0.34, slide: 0.24, tabs: 1 } },
    rollCall: { about: 'A long blue roll call strip with a deliberate sweep.', colors: ['#3465ce', '#192853', '#63ebed'], speed: 0.85, params: { span: 3, slide: 0.47, tabs: 4 } },
    complete: { about: 'A bold green check for completing a task.', colors: ['#138462', '#084536', '#b0f771'], params: { box: 0.73, height: 0.53, weight: 0.22 }, parts: { tabs: { off: true } } },
  },
  build(fx) { selectRow(fx, false); },
  reduced(fx) { selectRow(fx, true); },
});
