[All domains](../README.md) · [Source data](../domains/dashboards.json) · [Contribution guide](../../CONTRIBUTING.md)

# Business Charts and Dashboards

Animated bars, lines, counters, gauges and alerts that bring business figures to life, plus imagined instruments that read data as sound, weather, light and water.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Bars and Trend Lines](#bars-and-trend-lines)
- [Counters and Totals](#counters-and-totals)
- [Gauge Sweeps](#gauge-sweeps)
- [Alert States](#alert-states)
- [Live Tickers](#live-tickers)
- [Funnel Flows](#funnel-flows)
- [Report Reveals](#report-reveals)
- [Imagined Instruments](#imagined-instruments)

## Bars and Trend Lines

Animated columns and drawn lines that grow from a baseline, reorder themselves and mark the moment a series turns.

### Columns Rising from the Baseline

Six columns rise one after another from a shared baseline, each stopping at its own height. The tallest column pauses for a beat before the row settles into a steady line of color.

*designed · screen · once*<br>
Suggested methods — animation, geometry, color<br>
Controls — bar count, grow time, stagger delay

### Bars That Reorder

A ranking of regional sales is re-sorted by a new filter, and each bar glides sideways to its new slot. A bar that overtakes its neighbor briefly stretches wider before snapping back to its normal width.

*designed · screen · reactive*<br>
Suggested methods — motion, geometry<br>
Controls — sort key, glide speed, bar gap

### Stacked Bars Breathing

A stacked column of revenue segments swells and shrinks in a slow loop as each slice takes its share. The thinnest slice flickers in its own color before the whole column settles back to rest.

*designed · screen · loop*<br>
Suggested methods — geometry, color<br>
Controls — segment count, breath period, fill mix

### Line Drawn Forward

A trend line draws itself from left to right, leaving a bright tail that fades behind the tip. At each month marker a small dot pops onto the path and the trail briefly thickens.

*designed · screen · once*<br>
Suggested methods — trails, geometry, motion<br>
Controls — stroke speed, point count, tail glow

### Glass Board Pen Trend

A presenter's fingertip draws a rising line across a glass board and the stroke glows briefly before settling into a chart. Each lifted finger leaves a marker dot where the line stopped.

*designed · body · reactive*<br>
Suggested methods — trails, depth<br>
Controls — stroke width, hand speed, fade rate

### Area Fill Rising

A filled area chart rises from the floor like water filling a tank, leaving a sharp surface line that wobbles slightly as new values arrive. The fill darkens near the top where the series peaks.

*designed · screen · sustained*<br>
Suggested methods — masking, color<br>
Controls — fill rise, edge softness, peak tint

### Waterfall Steps

A waterfall chart starts with one large bar, then each cost step drops in as a floating block joined by a thin connector. The final total rises last and its color flips when the net figure turns negative.

*designed · screen · once*<br>
Suggested methods — geometry, animation, color<br>
Controls — step count, connector width, drop delay

### Sparkline Rows Blink

A column of small sparklines in a table each traces its last thirty days in a repeating loop. When one series dips below its threshold, only that line blinks while its neighbors keep their steady pace.

*designed · screen · loop*<br>
Suggested methods — sprites, animation, color<br>
Controls — row count, pulse width, sample rate

## Counters and Totals

Numbers that roll, flip, count and settle onto a figure, showing how a headline value moves between updates.

### Odometer Revenue

A revenue total rolls upward through its digits like an odometer, each column locking into place with a small bounce. The rightmost digit spins fastest and locks first while the leading digits are still turning over.

*designed · screen · once*<br>
Suggested methods — typography, motion<br>
Controls — digit count, roll speed, settle delay

### Split-Flap Order Board

A split-flap board in a railway hall flips a column of digits downward in a rattle of cards. Each card clicks into place a fraction later than the one before, leaving the total set in a neat stack.

*observed · scene · once*<br>
Suggested methods — typography, depth, motion<br>
Controls — card count, flip angle, flap delay

### Delta Arrow Pulse

A small green arrow appears beside a conversion rate and nudges its figure up by a fraction of a point. After two pulses the arrow fades out, leaving the headline number a little brighter than it was before.

*designed · screen · once*<br>
Suggested methods — sprites, color, typography<br>
Controls — arrow size, pulse count, fade time

### Countdown Budget Trails

A remaining budget figure counts down in steady ticks, and each old digit leaves a faint trail that drifts upward and fades. When the balance crosses a warning line the trails turn amber and linger for longer than before.

*designed · screen · sustained*<br>
Suggested methods — typography, trails<br>
Controls — tick rate, trail length, warn tint

### Zero-to-Target Climb

A signup count starts at zero and climbs on a slowing ease until it lands on the target figure. On the final step the digits hold still for a moment, then a thin underline draws itself beneath them.

*designed · screen · transition*<br>
Suggested methods — typography, time<br>
Controls — target value, ease curve, hold frames

### Million Milestone Burst

When a customer count crosses one million, the number pauses and a small burst of light scatters from the last digit. The glowing specks drift down across the card and fade before the counter resumes its climb.

*designed · screen · once*<br>
Suggested methods — particles, typography, lighting<br>
Controls — milestone step, burst count, glow decay

### Tiles Adding Up

Each new sale drops a tile onto a running pile and the total label beside it updates the moment the tile lands. A tile that lands off-center tilts slightly before the stack settles under the new weight.

*designed · screen · reactive*<br>
Suggested methods — instancing, motion<br>
Controls — tile size, drop height, sum label

### Ink Total Bleed

An ink total prints onto blotter paper, its digits spreading outward as the ink soaks in. Each new order adds a darker ring around the figure, and the blotter stays faintly stained where older totals used to be.

*designed · screen · sustained*<br>
Suggested methods — fluids, typography<br>
Controls — ink spread, soak rate, ring darkness

## Gauge Sweeps

Dials, half-rings and needles that sweep toward a target, hold their reading and show what happens when the feed stops.

### Quota Dial Sweep

A quota dial sweeps up from empty to a nearly full arc, its needle swinging past the target and settling back. The arc changes from gray to green at the exact moment the needle crosses the target mark.

*designed · screen · once*<br>
Suggested methods — geometry, animation, color<br>
Controls — sweep angle, needle speed, overshoot angle

### Half-Ring Pointer Drag

A half-ring gauge fills as a pointer drags across the quarter, leaving a lit arc behind it. Releasing the pointer lets the arc ease back to the last confirmed value and dims the ring.

*designed · screen · reactive*<br>
Suggested methods — geometry, color, masking<br>
Controls — ring width, hover fill, target tick

### Three Needles One Dial

Three needles sit on one dial, each tracking a different metric and trailing a faint ghost of its last reading. The needles sway in small offsets while the figures are calm and fan apart when the numbers diverge.

*designed · screen · sustained*<br>
Suggested methods — geometry, motion, trails<br>
Controls — needle count, sway amplitude, lag factor

### Thermometer Goal Fill

A vertical thermometer gauge fills with bright liquid until it reaches the goal line on its tube. The liquid's top edge wobbles once as it settles, and the glass rim lights up for an instant.

*designed · screen · transition*<br>
Suggested methods — fluids, geometry, lighting<br>
Controls — fill height, meniscus wobble, rim glow

### Goal Ring Closes

A goal ring circles a badge and closes with a small snap once the target is reached. A short spark runs around the joint where the arc starts and ends, then the full ring holds steady.

*designed · screen · once*<br>
Suggested methods — geometry, motion, color<br>
Controls — close angle, ring thickness, hold time

### Dead Feed Hatching

When the data feed drops out, the gauge needle stops at its last value and a fine diagonal hatch creeps across the dial. Once the feed returns the hatch dissolves and the needle picks up where it stalled.

*designed · screen · reactive*<br>
Suggested methods — masking, noise<br>
Controls — stall time, hatch density, drift limit

### Workshop Pressure Dip

A brass pressure gauge on a workshop wall jerks a little when steam is released, and the needle dips below its resting mark before returning. A faint tremor runs through the glass and fades as the needle steadies.

*observed · object · reactive*<br>
Suggested methods — motion, depth<br>
Controls — jerk size, dip depth, tremor decay

### Needle Smear on Jump

When a reading jumps far past its last value the needle smears into a short blur before snapping to the new mark. The blur fades in a fraction of a second, leaving a faint afterglow along the arc.

*designed · screen · reactive*<br>
Suggested methods — motion, trails, lighting<br>
Controls — jump size, smear length, fade time

## Alert States

Status tiles and panels that shift from calm to urgent, pulse at a steady rate and settle once someone acknowledges them.

### Green Drift to Amber

A service status tile fades from calm green through amber over several seconds as its response times slip. Its glow widens slowly so the change registers in the edge of vision before anyone reads the number.

*designed · screen · transition*<br>
Suggested methods — color, lighting<br>
Controls — ramp length, hue steps, glow spread

### Red Edge Pulse

A critical alert panel is outlined by a red border that brightens and dims at a steady pulse. Each pulse thickens the edge a fraction more, so the frame feels closer to the viewer as the outage continues.

*designed · screen · loop*<br>
Suggested methods — lighting, depth<br>
Controls — pulse rate, border width, fade depth

### Siren Beam Sweep

A red beam sweeps across a monitoring wall and lights each tile it passes for a moment. Where the beam crosses two faulted tiles, both flash together before the sweep carries on across the rest of the wall.

*designed · screen · loop*<br>
Suggested methods — lighting, trails, sprites<br>
Controls — sweep speed, beam width, flash count

### Acknowledged Alert Settles

After someone acknowledges an alert, its red fill drains into a gray outline and the title slides into a small pinned badge. The badge stays in its corner until the underlying fault is marked resolved.

*designed · screen · transition*<br>
Suggested methods — color, animation, masking<br>
Controls — acknowledge delay, fade time, badge size

### Outage Chain Tripping

Dependent services in a diagram turn red one after another as an upstream fault spreads. Each new failure sends a short pulse along the connector from the broken node to every node it feeds.

*designed · screen · reactive*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — cascade speed, node count, pulse length

### Threshold Breach Jolt

A figure on the board jolts sideways when it breaches its threshold and shakes three times before it stills. A thin red underline appears beneath the number and stays after the shake has finished.

*designed · screen · once*<br>
Suggested methods — displacement, motion, lighting<br>
Controls — jolt size, jolt count, settle time

### Quiet Board Dim

When the last open alert closes, every tile on the board dims together and a soft blue tint spreads from one corner. The panel edges stay slightly brighter where the alerts used to sit.

*designed · screen · transition*<br>
Suggested methods — lighting, color, shadows<br>
Controls — dim level, fade time, calm tint

### Open Alert Badge

A badge in the header counts open alerts, and each new one bumps the number up with a quick shake of its corner. When the count reaches a critical level the badge flashes until someone opens the queue.

*designed · screen · reactive*<br>
Suggested methods — typography, motion, color<br>
Controls — bump size, critical level, flash rate

## Live Tickers

Scrolling tapes, tick flashes and feeds that never stop, with pauses, backlogs and reversals drawn as readable motion.

### Price Tape Loop

A price strip scrolls endlessly from right to left, and each new quote arrives at the edge with a brief flash of color. Older quotes slide off the left, already dimmed, so fresh figures always catch the eye.

*designed · screen · loop*<br>
Suggested methods — typography, motion<br>
Controls — tape speed, tick width, flash length

### Tick Flip Direction

A stock figure flips when a new trade arrives, flashing green if the price rose and red if it fell. The arrow beside it points the same way and fades before the next trade changes it again.

*designed · screen · reactive*<br>
Suggested methods — typography, color, motion<br>
Controls — tick direction, flash tint, hold time

### Tape Under Wet Glass

A ticker tape is seen reflected in a glass tabletop, its letters bending each time a ripple crosses the surface. The reflection runs against the tape, so each line of figures slides two ways at once.

*designed · screen · loop*<br>
Suggested methods — reflection, distortion, motion<br>
Controls — ripple rate, reflection depth, tape speed

### Order Rows Slide In

New orders slide into the top row of a list and push older entries downward one line at a time. The row at the bottom lingers half-faded for a moment before it drops out of the frame.

*designed · screen · sustained*<br>
Suggested methods — geometry, motion<br>
Controls — row height, slide time, pinned count

### Visitor Dots Drift

Each visitor appears as a small dot that drifts over a grid of product tiles and fades when the session ends. Returning visitors reappear on the same tile, so a steady cluster of light marks the loyal regulars.

*designed · screen · loop*<br>
Suggested methods — particles, motion<br>
Controls — arrival rate, dot life, drift speed

### Log Lines Climb

A server log scrolls upward at a steady rate, its lines brightening when they arrive and dimming as they climb off the top. A line marked as a warning keeps its color longer than its neighbors do.

*designed · screen · loop*<br>
Suggested methods — typography, motion<br>
Controls — line rate, scroll speed, fade depth

### Ticker Stall Catch-Up

When the feed stalls the tape stops mid-word and its queued figures pile up beyond the edge. Once the connection returns the backlog rushes through in fast forward until the tape catches up with the present.

*designed · screen · transition*<br>
Suggested methods — motion, time, typography<br>
Controls — stall length, catch up speed, queued count

### Column Reverses Order

A ticker column reverses direction when its sort order flips, with every row sliding back up at once. The rows meet in the middle, overlap for a beat and then separate into their new order.

*designed · screen · reactive*<br>
Suggested methods — motion, geometry<br>
Controls — reverse speed, row count, gap size

## Funnel Flows

Stages that narrow, leak and pour through a funnel, showing how many people or deals move from one step to the next.

### Funnel Narrowing on Scroll

A five-stage sales funnel narrows as a viewer scrolls down its page, each band tightening to match its drop-off. The band where most people leave thins fastest and shifts from blue to a warm color.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion, color<br>
Controls — stage count, taper angle, hover depth

### Leak Drops Through Funnel

Small drops fall through a funnel and most of them drain out through a side leak near the middle. Only a thin stream reaches the bottom spout, which fills a tank that glows once it is full.

*designed · screen · loop*<br>
Suggested methods — particles, trails<br>
Controls — leak rate, drop size, stage gap

### Flow Ribbons Between Stages

Colored ribbons run from each stage into the next and split wherever some users branch off to another page. Each ribbon's width matches its count, and a thin side ribbon peels away at every exit.

*designed · screen · sustained*<br>
Suggested methods — ribbons, color, geometry<br>
Controls — flow width, branch count, curve tension

### Pinch Point Backlog

Rows of work tokens pour down a process and jam at a narrow step where the flow pinches. The backlog piles up above the pinch and glows red until that step clears and the stream surges through again.

*designed · screen · reactive*<br>
Suggested methods — fluids, lighting<br>
Controls — pinch depth, flow speed, backlog height

### Conversion Ring Outward

When a customer completes a purchase, a ring of light expands from the last stage and rises back through every step. Each ring crosses the bands in turn and leaves a small mark where it passes.

*designed · screen · once*<br>
Suggested methods — distortion, lighting<br>
Controls — ring count, ring spacing, fade time

### Stage Cards Slide Down

Stage cards slide down a stack one by one and pass through the funnel mouth, where their counts shrink. Each card leaves a faint outline behind it, and the stack compresses to its smallest form.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — card gap, drop delay, card count

### Pipeline Tubes Fill

Three glass tubes stand in a row, each filling from the one before it as deals move along the pipeline. A tube that stops filling dims to show exactly where the pipeline has stalled.

*designed · screen · sustained*<br>
Suggested methods — fluids, volumes, lighting<br>
Controls — tube count, fill rate, glass clarity

### Deal Tokens Change Column

Deal tokens stack in columns above each funnel stage, and a token jumps to the next column when its deal advances. The columns shorten as tokens leave and grow as new ones arrive.

*designed · screen · reactive*<br>
Suggested methods — instancing, motion<br>
Controls — token size, stack height, shuffle speed

## Report Reveals

Documents that unveil their figures in order, with pages turning, sections stacking and totals assembling line by line.

### Quarterly Page Turn

A quarterly report opens with a page turn that lifts its corner and reveals a bar chart beneath. The sheet hangs in the air for a moment, casting a soft shadow on the chart before it lies flat.

*designed · screen · once*<br>
Suggested methods — geometry, depth, motion<br>
Controls — page count, turn angle, shadow depth

### Sections Stack In

Sections of a monthly report slide up one at a time and stack neatly beneath each other. Each new section pushes the earlier ones a little higher, and its shadow lands on the section below.

*designed · screen · once*<br>
Suggested methods — motion, geometry, shadows<br>
Controls — section count, slide gap, stagger time

### Totals Assemble Line by Line

A column of expense lines fades in one row at a time, and a total builds beneath them as each figure is added. A ruled line draws under the column just before the final sum appears in bold.

*designed · screen · once*<br>
Suggested methods — typography, motion, time<br>
Controls — line count, sum speed, rule length

### Highlight Sweep Through Text

A soft highlight sweeps across a paragraph of narrative text, picking out the key figures as it passes. Each marked number brightens, then settles back into its place in the sentence.

*designed · screen · once*<br>
Suggested methods — lighting, masking<br>
Controls — sweep width, sweep speed, highlight tint

### Cover Page Parting

A dark report cover splits down the middle and the two halves slide apart to reveal the title page. A thin light seam runs down the gap and narrows to nothing as the halves come to rest.

*designed · screen · transition*<br>
Suggested methods — masking, depth, motion<br>
Controls — split angle, seam width, reveal speed

### Appendix Sheets Unfold

Folded appendix sheets open like a paper map, each panel swinging out to show a table of figures. The panels settle flat in turn and leave a grid of small tick marks on every sheet.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, texture<br>
Controls — sheet count, fold angle, drawer speed

### Table Lifts Into Bars

A table of values turns into a bar chart as each cell lifts off the grid and reshapes into a column. The numbers stay readable in the cells as their columns rise beside them.

*designed · screen · once*<br>
Suggested methods — data, animation<br>
Controls — cell count, lift height, column gap

### Annotation Pins Drop

Small annotation pins drop onto a line chart at notable points, each one bouncing once before it settles. Every few seconds a pin pulses briefly to remind the reader which point it refers to.

*designed · screen · loop*<br>
Suggested methods — sprites, motion, depth<br>
Controls — pin count, bounce height, pulse period

## Imagined Instruments

Data read through sound, weather, light and water, with each figure given a form no office panel could hold.

### Harp of Sales Strings

A brass harp with one string per product line plucks itself whenever a sale lands in that line. Each string hums at a pitch set by its revenue, and a loud plucked string shivers wider before it settles.

*imagined · object · loop*<br>
Suggested methods — audio, geometry, ribbons<br>
Controls — string count, pluck rate, string tension

### Lantern Sales Clock

A round lantern is split into twelve glass panels, each lit to the height of one month's sales. The lantern turns once a minute, and the brightest panel casts the longest shadow on the wall behind it.

*imagined · object · loop*<br>
Suggested methods — lighting, geometry, time<br>
Controls — panel count, turn period, lamp glow

### Harbor Cash Tide

A harbor wall carries a painted scale, and the water rises and falls against it as the company's cash balance changes. When the tide climbs past a red mark, the surface begins to glow faintly from below.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, reflection, depth<br>
Controls — sea level, wall height, ripple size

### Constellation of Accounts

Each customer account shows up as a star in a night sky, and the brightest stars belong to the largest accounts. Whenever a customer renews, that star pulses and drifts into a tighter orbit around the center.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — star count, orbit speed, brightness scale

### Vine of Monthly Growth

A vine climbs a garden trellis, adding one leaf for every month of growth and blooming where revenue peaks. A winter frost browns the older leaves while new shoots keep climbing past the frost line.

*imagined · landscape · transition*<br>
Suggested methods — growth, ribbons, color<br>
Controls — vine count, growth rate, bloom size

### Prism Revenue Split

A glass prism turns slowly on a desk and splits each revenue figure into a band of colored light across the wall. Larger totals bend the light through more facets until the wall is painted in bands of rainbow.

*imagined · object · loop*<br>
Suggested methods — refraction, instancing, color<br>
Controls — facet count, spin speed, spectrum width

### Weather Ledger in Clouds

Clouds over a valley take the shape of a quarterly ledger, each cloud bank thickening with its month's total. When a month's figure falls, its cloud thins and lets sunlight pass through the gap onto the valley floor.

*imagined · planetary · transition*<br>
Suggested methods — volumes, particles, lighting<br>
Controls — cloud thickness, rain density, sun gap

### Forecast Ghost Line

A chart runs its forecast ahead of the present as a faint ghost line leading the solid data by a few steps. When the real figure lands the ghost folds into the true line and a forecast reaches further.

*imagined · abstract · transition*<br>
Suggested methods — time, trails, depth<br>
Controls — ghost distance, fold speed, forecast length
