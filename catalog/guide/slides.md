[All domains](../README.md) · [Source data](../domains/slides.json) · [Contribution guide](../../CONTRIBUTING.md)

# Slides and Presentations

Bullets assemble, charts draw themselves, slides morph into one another and a presenter's pointer leaves glowing traces across the stage.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Bullet Builds](#bullet-builds)
- [Chart Reveals](#chart-reveals)
- [Slide-to-Slide Morphs](#slide-to-slide-morphs)
- [Laser Pointer Dots](#laser-pointer-dots)
- [Title Slide Entrances](#title-slide-entrances)
- [Presenter Spotlight](#presenter-spotlight)
- [Quote Reveals](#quote-reveals)
- [Imagined Presentation Tools](#imagined-presentation-tools)

## Bullet Builds

Reveal list items one at a time so each point arrives with its own timing, emphasis and exit.

### Stacked Drop

Each bullet drops into a blank slide from above and lands with a soft bounce. The list fills from the top one line at a time until the last point rests in its slot.

*designed · object · once*<br>
Suggested methods — animation, motion, masking<br>
Controls — drop height, stagger delay, settle bounce

### Highlighter Pass

A translucent yellow bar sweeps across one bullet on each click. It fades to a soft glow behind the text while the next bullet waits below.

*designed · object · reactive*<br>
Suggested methods — animation, masking, color<br>
Controls — sweep speed, ink tint, hold time

### Indented Unfolding

Sub-points hinge open from their parent bullet like a folding fan. Each child swings out at its own angle while the parent line stays fixed and its branches spread gently downward.

*designed · object · sustained*<br>
Suggested methods — geometry, motion, depth<br>
Controls — indent depth, fold angle, unfold rate

### Checkbox Ticking

Empty squares beside a checklist fill one at a time. Each check mark draws itself in one stroke, and a thin line strikes through the finished item as its text turns gray.

*designed · object · once*<br>
Suggested methods — animation, geometry, lighting<br>
Controls — box size, tick speed, strike width

### Bullet Cascade Wrap

A finished list slides upward and the whole stack starts again from its first bullet. Faint ghosts of earlier lines fade behind each new pass, so the build repeats in slightly less space each time.

*designed · scene · loop*<br>
Suggested methods — motion, depth, feedback<br>
Controls — cascade length, wrap delay, return speed

### Points Hatch Into Place

Each bullet starts as a pale shell hovering in a blank field. Cracks run across its surface, the shell splits, and the sentence unfolds from the broken halves in midair.

*imagined · object · transition*<br>
Suggested methods — fracture, particles, motion<br>
Controls — hatch time, shell thickness, unfold speed

### Blank Slot Ripple

Pressing next sends a soft ripple down the empty bullet column. The gap where the next point will land widens, and the new line rises into it as the ripple passes out of frame.

*designed · scene · reactive*<br>
Suggested methods — fields, motion, lighting<br>
Controls — ripple width, pause length, lift height

### Gravity-Free Bullets

Bullets drift off the slide like dust in zero gravity and orbit a central dot. When the presenter reaches the next point, they fall back into their columns, each landing at its assigned height.

*imagined · scene · transition*<br>
Suggested methods — motion, fields, particles<br>
Controls — float height, pull time, gather radius

## Chart Reveals

Build a chart's marks in a meaningful order so the reader sees each value arrive and compare.

### Bars Rising in Turn

Vertical bars grow from a shared baseline, left to right, and each waits until the previous bar reaches full height. A faint gridline sits behind the tallest bar and holds still until the last bar settles.

*designed · object · once*<br>
Suggested methods — motion, geometry, animation<br>
Controls — bar count, rise delay, overshoot

### Pie Sweep Open

An empty circle appears, then slices sweep clockwise from twelve o'clock into their share of the disc. Each slice pauses, slides outward a little, and settles back into the ring.

*designed · object · once*<br>
Suggested methods — geometry, motion, masking<br>
Controls — sweep speed, slice gap, start angle

### Line Drawn Ahead

A line chart draws itself left to right, leaving a thin trail behind a bright tip. At each data point the tip swells into a dot, and the area under the curve fills in gently once the line finishes.

*designed · scene · once*<br>
Suggested methods — trails, motion, masking<br>
Controls — draw speed, point density, tip glow

### Stacked Liquid Fill

Each stacked segment fills from the bottom like a liquid column with a wave riding its surface. The lowest layer settles first, and the top layer keeps shimmering until every segment is full and still.

*designed · object · sustained*<br>
Suggested methods — fluids, volumes, lighting<br>
Controls — fill level, wave height, layer count

### Axis Last

Axes and labels stay hidden until the data finishes drawing, then slide in along their edges. Tick marks extend from the origin in a short burst, and each number fades in beside its tick.

*designed · scene · once*<br>
Suggested methods — masking, motion, geometry<br>
Controls — tick count, slide distance, label delay

### Scatter Dots Settle

Scattered dots fall from a loose cloud above the plot and settle onto their coordinates. Each dot lands with a tiny ring that ripples outward and fades before the next dot arrives.

*designed · scene · once*<br>
Suggested methods — particles, motion, depth<br>
Controls — drop spread, settle time, point size

### Gauge Needle Hunt

A dial needle swings past its target and swings back, hunting for the final value. The arc behind it fills with a colored band that grows and shrinks each time the needle crosses the mark.

*designed · object · reactive*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — needle overshoot, arc length, settle speed

### Chart Grows From Roots

Each bar sprouts from a thin root in the baseline and swells into a solid column. When its value is reached, the column branches sideways into a leaf, and the leaves cluster into a shape that follows the trend.

*imagined · scene · transition*<br>
Suggested methods — growth, volumes, geometry<br>
Controls — bar stem, bloom width, root depth

## Slide-to-Slide Morphs

Carry shared shapes and text from one slide into the next so the audience follows what changed and why.

### Shared Shape Glide

A blue circle on one slide glides across the gap and stretches into a larger rounded square on the next. Its outline keeps the same color throughout, and the curve tightens into corners halfway through the move.

*designed · scene · transition*<br>
Suggested methods — motion, geometry, depth<br>
Controls — travel time, path curve, scale change

### Word Carried Across

A headline word slides from the bottom of one slide to a new place at the top of the next. Its neighbors fade out in place while the moving word keeps its size and sharpens as it lands.

*designed · object · transition*<br>
Suggested methods — motion, masking, depth<br>
Controls — carry distance, neighbor fade, sharpen time

### Photo Tile Regroup

A grid of photos on one slide pulls apart and regroups into a single portrait on the next. Each tile keeps its own image as it travels, and the tiles stack into depth before settling flat.

*designed · scene · transition*<br>
Suggested methods — motion, masking, depth<br>
Controls — tile count, gap size, regroup time

### Bar Becomes Table Cell

A bar in a bar chart contracts into a single cell of a table on the next slide. Its color fades toward the table's neutral tone, and the bar's top edge flattens into the cell border.

*designed · object · transition*<br>
Suggested methods — geometry, color, motion<br>
Controls — cell count, color shift, morph speed

### Diagram Node Relinking

Boxes on a flow diagram slide to new places on the next slide. Connector lines stretch and reroute as the nodes move, leaving the old paths briefly visible as faint ghost arcs.

*designed · scene · transition*<br>
Suggested methods — geometry, motion, ribbons<br>
Controls — node count, edge thickness, relink delay

### Paragraph Reflow

Sentences on one slide break into single words and regroup into a new paragraph layout on the next. Each word keeps its place in the sentence order so the reader can follow which line became which.

*designed · object · transition*<br>
Suggested methods — particles, motion, geometry<br>
Controls — word spacing, drift speed, reflow delay

### Slide Folds Into Crane

The first slide folds along a crease through its title until it becomes a paper crane. Unfolding the crane reveals the next slide printed on the opposite face, with every shared element already in place.

*imagined · scene · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold count, crease depth, unfold speed

### Mirror Slide Pair

Two slides face each other across a glass plane. Content on one reflects into the other as a shared image of matching shapes, and the reflection slowly separates until each slide stands alone.

*imagined · screen · transition*<br>
Suggested methods — reflection, refraction, depth<br>
Controls — glass tilt, reflect strength, separation rate

## Laser Pointer Dots

Show where the presenter is pointing with a dot that leaves a short, fading trace the audience can follow.

### Dot That Trails

A small red dot follows the presenter's pointer across the slide and leaves a thin trail that shrinks away within half a second. When the pointer stops, the dot pulses gently twice and then holds steady.

*designed · screen · reactive*<br>
Suggested methods — particles, trails, lighting<br>
Controls — dot radius, trail length, fade time

### Circle Around a Figure

The presenter draws a circle around a chart bar and the pointer trail closes into a glowing ring. The ring holds for a moment, then dims to a thin outline that stays until the slide changes.

*designed · screen · once*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — ring radius, loop count, ring fade

### Pointer Snaps to Target

As the dot nears a chart label it slides the last few pixels and locks onto the label's center. A faint bracket draws around the label, and moving away releases the dot with a short elastic tug.

*designed · screen · reactive*<br>
Suggested methods — motion, fields, geometry<br>
Controls — snap radius, snap speed, release pull

### Dot Smears Under Motion

Fast pointer movement stretches the dot into a short comet with a bright head. When the presenter slows down, the comet folds back into a round dot within a fraction of a second.

*designed · screen · reactive*<br>
Suggested methods — distortion, motion, trails<br>
Controls — smear length, stretch cap, recover time

### Hand Tremor Dot

A real laser dot wobbles with the presenter's hand tremor, tracing a small loose loop around the target. The loop tightens when the presenter braces an elbow against the lectern and widens again when they lift the hand.

*observed · screen · sustained*<br>
Suggested methods — motion, trails, noise<br>
Controls — wobble radius, brace damping, loop speed

### Marker Afterglow

The pointer's recent path lingers as a faint afterglow, bright at the newest end and nearly gone at the oldest. Going back over the same bullet stacks the glow until that line seems lit from within.

*designed · scene · sustained*<br>
Suggested methods — trails, lighting, feedback<br>
Controls — afterglow length, decay curve, stack strength

### Drone Swarm Pointer

The pointer dot splits into a few dozen small drones that hover in formation over the slide. Each drone tilts toward the target area, and the swarm converges into one bright dot when the presenter pauses on it.

*imagined · screen · transition*<br>
Suggested methods — particles, motion, fields<br>
Controls — drone count, hover spread, converge time

### Writing Light in Air

The laser dot writes a handwritten word in the air above the slide, one stroke at a time, in faint luminous ink. Each stroke stays in place until the presenter erases it by pointing back at its glow.

*imagined · screen · sustained*<br>
Suggested methods — trails, particles, feedback<br>
Controls — ink width, stroke speed, erase delay

## Title Slide Entrances

Bring a title card onto the stage with a deliberate arrival that frames the subject before the first sentence.

### Curtain Lift Title

Two dark panels part from the center of an empty stage and reveal a title card behind them. Their folded edges cast a long shadow across the card as the panels slide off the frame.

*designed · scene · once*<br>
Suggested methods — masking, motion, depth<br>
Controls — curtain speed, fold count, shadow depth

### Title Built From Grid

Square tiles scatter across the screen and fly inward to assemble the title background. Tiles lock into the grid one row at a time from the bottom until the image is complete and still.

*designed · screen · once*<br>
Suggested methods — particles, geometry, motion<br>
Controls — tile size, scatter spread, assemble time

### Title Lit by a Sweep

A narrow light beam sweeps across a dark card and reveals the title one band at a time. The sweep passes over the subtitle last, then the card settles into a still and evenly lit surface.

*designed · scene · once*<br>
Suggested methods — lighting, motion, masking<br>
Controls — beam width, sweep angle, lag time

### Title Frame Draws Itself

A thin rectangle traces itself around an empty frame, starting at one corner and running in one unbroken loop. When the loop closes, the frame fills with the title card's color from the inside out.

*designed · object · once*<br>
Suggested methods — geometry, motion, color<br>
Controls — stroke width, corner radius, draw time

### Badge Spin-In

A round badge spins in from a distance and turns face-on at the last moment. It gives a single glint as it settles, and the title beside it stays hidden until the badge comes to rest.

*designed · object · once*<br>
Suggested methods — motion, depth, lighting<br>
Controls — spin turns, landing tilt, glint count

### Parallax Stack of Titles

Four layers of a title card slide in from different depths, with the nearest layer moving fastest. They align into one flat card so the title reads sharp and still at the end.

*designed · scene · once*<br>
Suggested methods — depth, motion, masking<br>
Controls — layer count, parallax speed, settle distance

### Reveal From a Single Dot

A single point of light expands into a rectangle and the title card unfolds around it. The expanding edge pushes the title outward until its full width fits the frame.

*designed · screen · once*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — dot size, expand speed, text push

### Rings Tuned to Letters

Concentric rings spread outward from the stage floor, each carrying a pitch that matches one letter of the title. Where the rings cross the title card, the letters light up in turn and hold steady.

*imagined · scene · transition*<br>
Suggested methods — audio, fields, motion<br>
Controls — ring count, tone spread, fade time

## Presenter Spotlight

Frame the presenter with light, depth and motion so attention moves between the speaker and the slide.

### Stage Pool of Light

A soft warm pool of light follows the presenter across the stage. The slide behind them dims wherever the light does not reach, and the pool's edge softens as the presenter walks back.

*designed · scene · sustained*<br>
Suggested methods — lighting, depth, masking<br>
Controls — pool radius, edge softness, drift speed

### Presenter Cutout Edge

A thin bright rim traces the presenter's outline against a dark slide. The rim thickens at the shoulders and hands, then fades back to a faint edge when they stand still.

*designed · body · sustained*<br>
Suggested methods — masking, depth, lighting<br>
Controls — edge width, rim strength, cutout threshold

### Gesture Highlight Ribbon

When the presenter raises an arm, a pale ribbon of light sweeps out from the hand and follows the motion. The ribbon fades within a second and leaves the arm lit only by the stage.

*designed · body · reactive*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — ribbon length, trail fade, gesture gain

### Depth Shift on Speech

When the presenter begins to speak, the slide behind them softens slightly and the presenter comes into sharp focus. When they turn to the screen, focus snaps back with a brief pull.

*designed · scene · reactive*<br>
Suggested methods — depth, motion, camera<br>
Controls — focus shift, blur radius, speaker zoom

### Lower Third Slides In

A lower-third card slides up from the bottom edge and holds beside the presenter. Its accent bar draws across the top edge before the name appears, and the card slides away after a few seconds.

*designed · screen · once*<br>
Suggested methods — motion, geometry, masking<br>
Controls — card height, hold time, accent width

### Frame Pulse on Emphasis

A thin border around the screen pulses once when the presenter stresses a point. The pulse travels inward from the edges and leaves a faint outline that fades within a moment after the sentence ends.

*designed · screen · reactive*<br>
Suggested methods — lighting, motion, geometry<br>
Controls — border width, pulse count, fade time

### Breath Column Spotlight

The presenter's voice shows as a column of soft light rising from the mouth. When they point at the slide, the column bends toward it, and louder passages make it brighter and wider until the slide catches its color.

*imagined · body · reactive*<br>
Suggested methods — fields, volumes, audio<br>
Controls — column width, bend strength, loudness gain

### Audience Shadows Lean In

Rows of audience silhouettes along the bottom edge lean toward the presenter when a pause ends. Each silhouette tilts at its own speed, and the whole row turns toward the stage in a slow wave.

*imagined · scene · reactive*<br>
Suggested methods — shadows, motion, depth<br>
Controls — row count, lean angle, wave speed

## Quote Reveals

Give a quotation room by bringing in its marks, emphasis and source as separate, timed beats.

### Quote Marks Drop First

Two large quotation marks fall from above into a dark card and settle at its corners. Each mark rocks once before the quoted sentence begins to appear between them.

*designed · object · once*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — mark size, drop height, hold time

### Key Phrase Lifts Off

The key phrase rises a few pixels off the card on a soft shadow while the rest of the sentence sinks slightly. The lifted phrase casts a faint shadow that stretches when the presenter lingers on it.

*designed · object · once*<br>
Suggested methods — depth, lighting, motion<br>
Controls — lift height, shadow spread, sink depth

### Source Stamp

A thin rule draws across the card's bottom edge, then the attribution slides out from the rule's end. The rule holds for a moment, then shrinks to a short dash as the name settles beside it.

*designed · object · once*<br>
Suggested methods — geometry, motion, masking<br>
Controls — rule length, name delay, dash size

### Paper Fold Quote

The quote card starts folded in quarters and unfolds through a sequence of creases to reveal a larger page. Each crease flattens with a soft shadow that runs across the sentence before it fades away.

*designed · object · once*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold count, crease depth, unfold speed

### Pull Quote Breathing Hold

A large quotation sits in the center of the screen and gently rises and falls. A faint glow pulses behind it on a slow breath, holding attention while the presenter pauses before the next line.

*designed · screen · loop*<br>
Suggested methods — lighting, motion, depth<br>
Controls — breath period, glow depth, float height

### Underline That Writes

A hand-drawn underline runs beneath the final word of the quote, starting slowly and tapering at its end. Its tail keeps moving after the stroke finishes, then fades back into the background color.

*designed · object · once*<br>
Suggested methods — trails, motion, geometry<br>
Controls — stroke speed, taper length, fade delay

### Quote From Ink Pool

Scattered ink drops fall from the top edge and merge into a glossy pool on a clear card. The pool's surface reflects the quote's words, which form as the surface goes still.

*imagined · screen · once*<br>
Suggested methods — fluids, reflection, motion<br>
Controls — drop count, pool spread, surface tension

### Echo Chamber Words

Each word of the quote leaves an echo that fades into the margin. The echo carries the word's pitch as a shifting color, so a rising sentence turns from cool to warm as it ends.

*imagined · screen · sustained*<br>
Suggested methods — audio, color, trails<br>
Controls — echo delay, echo spread, tone shift

## Imagined Presentation Tools

Invent presenter aids that could only exist as light and motion, each with a clear rule an audience can read.

### Tape Measure Pointer

A thin measuring tape unrolls from the presenter's pointer and stretches across a chart. Tick marks appear along its length, and the reading at its far end snaps to the nearest data value.

*imagined · screen · reactive*<br>
Suggested methods — geometry, motion, trails<br>
Controls — tape length, snap tick, retract speed

### Floating Index Cards

Blank cards orbit the presenter like slow moons, each tilting to show its next line of notes. When a card passes in front of the slide, its words are composited onto the slide's surface for a moment.

*imagined · scene · loop*<br>
Suggested methods — motion, depth, compositing<br>
Controls — card count, orbit speed, tilt angle

### Magnetic Callout

Callout labels float near the slide and drift toward whichever chart element the presenter approaches. When a label reaches its target, it locks in place with a brief magnetic flash of light.

*imagined · screen · reactive*<br>
Suggested methods — fields, motion, lighting<br>
Controls — field range, pull strength, lock glow

### Time Ribbon Gauge

A translucent ribbon runs along the top of the slide and drains from left to right as the talk proceeds. As it thins its color shifts from green to amber until only a thin line remains.

*imagined · screen · sustained*<br>
Suggested methods — ribbons, color, time<br>
Controls — ribbon width, drain rate, warning tint

### Audience Question Sparks

Questions from the audience appear as sparks that rise from the bottom of the room and drift toward the stage. Sparks that gather in one cluster merge into a bright flare the presenter can see from the lectern.

*imagined · scene · reactive*<br>
Suggested methods — particles, fields, trails<br>
Controls — spark count, rise speed, merge radius

### Stacked Preview Deck

Future slides sit in a faint tilted stack behind the current one, each showing a thin edge of its layout. When the presenter moves forward, the stack lifts and the next slide rises from it fully formed.

*imagined · scene · transition*<br>
Suggested methods — depth, geometry, motion<br>
Controls — deck tilt, stack depth, rise time

### Light Lectern Mirror

A small upright sheet of light hovers over the lectern and mirrors every slide in miniature. It turns to face whoever is speaking, tilting toward them, and the miniature image shifts to match the angle of their gaze.

*imagined · object · loop*<br>
Suggested methods — reflection, camera, lighting<br>
Controls — mirror size, turn speed, lag time

### Ink That Remembers Its Place

Annotations drawn on a slide sink into its surface and return in the same spot whenever it is shown again. They glow faintly at first then settle into the slide as a fine texture of ink.

*imagined · screen · reactive*<br>
Suggested methods — decals, feedback, time<br>
Controls — stroke memory, sink depth, glow time
