[All domains](../README.md) · [Source data](../domains/terminals.json) · [Contribution guide](../../CONTRIBUTING.md)

# Code, Terminals and Developer Tools

Cursor blinks, log streams, build bars, test flashes, diff marks, deploy launches and code reveals drawn as expressive moments for developer tools.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Cursor and Caret](#cursor-and-caret)
- [Scrolling Logs](#scrolling-logs)
- [Build Progress](#build-progress)
- [Test Verdicts](#test-verdicts)
- [Diff Highlights](#diff-highlights)
- [Deploy Launches](#deploy-launches)
- [Syntax Reveals](#syntax-reveals)
- [Imagined Editors and Tools](#imagined-editors-and-tools)

## Cursor and Caret

Show how a blinking insertion point, a typing wake and a paused caret signal attention, activity and waiting inside a text field.

### Blink Cadence

A thin insertion bar holds solid for a breath, fades along a soft curve and returns in the same spot. When the typist pauses, the bar stops mid-fade and hangs translucent above the baseline.

*observed · object · loop*<br>
Suggested methods — animation, lighting<br>
Controls — blink period, fade curve

### Typing Wake

Each keystroke releases a small spark that drifts upward from the caret and fades in a few frames. Fast typing leaves a short glowing wake that bends with the line as the text scrolls.

*observed · object · reactive*<br>
Suggested methods — particles, trails, lighting<br>
Controls — wake length, spark count

### Caret on Hold

While a build runs in the background, the caret stops blinking and eases into a slow amber pulse. Its color shifts back to crisp white on the first returning keystroke, then settles again after a moment.

*designed · object · reactive*<br>
Suggested methods — animation, color, feedback<br>
Controls — pulse depth, wait tint

### Multi-Caret Ripple

Several carets sprout across a grid of text and each sends a faint ripple outward. Where two ripples meet they merge into a single bright line that slides between the cells.

*designed · screen · reactive*<br>
Suggested methods — displacement, trails<br>
Controls — ripple speed, caret count

### Caret Reads Ahead

A caret runs several words ahead of the typist and leaves translucent copies of coming text. Each copy hardens into real letters only when the fingers reach it, and older copies fade downward like sediment.

*imagined · object · sustained*<br>
Suggested methods — typography, depth, trails<br>
Controls — lookahead distance, ghost opacity

### Cursor Afterimage

When a long document scrolls away, each collaborator's caret leaves a dim outline at the spot where it last blinked. The outlines slowly fade as the new lines settle into the frame.

*designed · screen · transition*<br>
Suggested methods — masking, trails<br>
Controls — outline fade, scroll speed

### Caret Shutter

Opening an empty file, the caret begins as a thin horizontal dash that stretches into a full bar in one clean snap. A faint shutter line sweeps across the blank pane as it opens.

*designed · object · once*<br>
Suggested methods — masking, animation, lighting<br>
Controls — slit width, snap time

### Caret Seen in Reverse

A caret blinks inside a pane of glass and its reflection blinks a half-beat later from somewhere deeper in the text. Each new echo sits further back until the stack of carets reaches the far edge.

*imagined · object · loop*<br>
Suggested methods — reflection, shadows, depth<br>
Controls — reverse depth, echo count

## Scrolling Logs

Show log lines as flowing streams, collapsing stacks, timestamps and severity bands that move through a view and settle into order.

### Log Waterfall

Timestamped lines pour down a dark console in a steady cascade, each one sliding into place as the next arrives. When the flow thickens, the lines blur into a gray sheet that tears apart at the top.

*designed · scene · sustained*<br>
Suggested methods — trails, motion<br>
Controls — line rate, fall speed

### Stack Trace Unfold

A red error line sits alone until the reader clicks it, then the stack beneath opens like a folding fan. Each frame slides out one step at a time and the deepest call lands last at the bottom.

*designed · object · reactive*<br>
Suggested methods — motion, masking, depth<br>
Controls — frame count, unfold speed

### Severity Strata

Lines of a long log sort themselves into horizontal bands by severity, with quiet debug text sinking to the floor and warnings rising like warm haze above it. The bands slowly shift as new lines arrive.

*designed · scene · sustained*<br>
Suggested methods — color, depth, fields<br>
Controls — band height, tint strength

### Pinned Tail

A view stays glued to the newest line while older text pours upward past it. Scrolling up with the wheel breaks the lock, and the bottom edge pulses once to show new lines are waiting below.

*designed · screen · reactive*<br>
Suggested methods — motion, lighting<br>
Controls — pulse count, pin offset

### Terminal Flood

A command floods a small window with output faster than the eye can read. Lines compress into streaks, the scrollbar shrinks to a sliver, and the stream slows to a readable trickle as soon as the command pauses.

*observed · object · sustained*<br>
Suggested methods — trails, motion, distortion<br>
Controls — flood rate, streak length

### Log Scrubber Replay

Dragging a marker along a timeline rewinds the log, so lines rise back up out of the bottom and reassemble in their original order. Releasing the marker lets the stream resume from that exact timestamp.

*designed · screen · reactive*<br>
Suggested methods — time, motion<br>
Controls — scrub speed, rise height

### Ring Buffer Spill

Log lines travel around a circular buffer like beads on a slow ring. When the ring fills, the oldest bead drops into a deep well, and its words spread as a faint ripple across the water below.

*imagined · scene · loop*<br>
Suggested methods — geometry, motion, depth<br>
Controls — ring radius, drop rate

### Canyon of Lines

Each log line carves a thin ledge into a tall canyon wall, and the ledges stack into terraces that mark how long the program has run. Warm light climbs the wall as the terraces lengthen upward.

*imagined · landscape · sustained*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — ledge height, terrace count

## Build Progress

Turn compilation, dependency fills and step checklists into progress forms that show how much work remains and where it is stuck.

### Stutter Bar

A progress bar fills in uneven jumps as the compiler finishes files of different sizes. During long pauses a bright edge shimmers in place, then leaps forward when the next file completes.

*designed · object · sustained*<br>
Suggested methods — motion, lighting<br>
Controls — jump size, edge shimmer

### Dependency Tide

A tangle of module nodes lights from the bottom up as each dependency finishes. A cool tide spreads along the edges, and any node waiting on a failed import stays dark in a dim gray.

*designed · scene · sustained*<br>
Suggested methods — fluids, lighting<br>
Controls — tide rate, edge glow

### Spinning Arc Shed

A small ring of arcs turns steadily, and each time a task finishes one arc sheds a bright speck that falls into a tray. The remaining arcs close up to keep the ring whole.

*designed · object · loop*<br>
Suggested methods — particles, motion, lighting<br>
Controls — arc count, shed rate

### Checklist Stamp

Each completed build step receives a quick stamp that presses a check mark into the list. The stamp leaves a faint ring of light around the line and the next step brightens in its place.

*designed · screen · once*<br>
Suggested methods — typography, lighting<br>
Controls — stamp size, ring fade

### Cache Hit Sweep

When every file comes from cache, a single bright sweep crosses the progress bar in one stroke and the whole bar fills at once. The sweep leaves no tail, as if the work had never been needed.

*designed · object · once*<br>
Suggested methods — motion, lighting<br>
Controls — sweep speed, fill tint

### Build Job Lanes

Several build jobs run side by side as horizontal lanes, each one glowing brighter as its work advances. A slow job leaves a dim trail behind the others, and a finished lane folds neatly into a short bright stripe.

*designed · scene · sustained*<br>
Suggested methods — instancing, motion, color<br>
Controls — lane count, lane speed

### Build Weather Front

Build progress is a slow weather front drifting across a flat plain. Each finished file falls as a drop of rain that soaks into the soil, and the front quickens whenever the compiler runs several jobs at once.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, particles, lighting<br>
Controls — front speed, rain density

### Modules Assemble Themselves

Loose blocks of code drift in from the edges and snap into a tower one module at a time. Each block locks with a click of light, and the finished tower turns slowly to show its base.

*imagined · object · transition*<br>
Suggested methods — meshes, geometry, motion<br>
Controls — piece count, snap distance

## Test Verdicts

Pass and fail moments drawn as brief flashes, sweeps and settling marks that tell a reader what changed and which checks remain open.

### Green Pass Flash

A test row flashes a clean green as it passes, and the glow spreads for a single breath along the row. Then the color drains back to neutral and a small check settles at the left edge.

*designed · screen · once*<br>
Suggested methods — lighting, color<br>
Controls — flash width, fade time

### Red Failure Ripple

A failing test row jolts sideways once and a red ripple rolls outward through the neighboring rows. The ripple fades quickly, but the failed row keeps a steady, dim outline until it is fixed.

*designed · screen · reactive*<br>
Suggested methods — displacement, lighting<br>
Controls — jolt distance, ripple reach

### Verdict Scan

A thin scanline runs down a column of test names and stamps each one green or red as it passes. Names still waiting sit in a dim gray until the scan reaches them and gives them their verdict.

*designed · screen · sustained*<br>
Suggested methods — motion, color<br>
Controls — scan speed, stamp size

### Flaky Shiver

A flaky test row flickers between green and red, sometimes holding one color for several beats before switching. The hue never settles, so a faint gray seam forms at the row edge like a stitch that will not close.

*designed · object · loop*<br>
Suggested methods — animation, color<br>
Controls — flicker rate, seam width

### Coverage Map Glow

Each covered line of code lights up as a warm tile on a long map, and the lit area grows as more tests pass. Untested gaps stay dark, marking the places where the next check should go.

*designed · screen · sustained*<br>
Suggested methods — masking, lighting<br>
Controls — cover glow, gap size

### Hall of Folding Runs

Each passing test opens a door in a long hall, and the hall folds back so that earlier runs appear as doorways in its walls. A failed door stays shut and its frame glows red until the next run.

*imagined · scene · loop*<br>
Suggested methods — geometry, reflection, depth<br>
Controls — door count, fold depth

### Retry Lift

A failed test lifts off its row and hangs in the air while the runner tries it again. When the second attempt succeeds, it drops back into place with a soft green bounce and the row closes behind it.

*designed · object · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — lift height, retry count

### Red Ink Bloom

A red ink drop lands on damp paper and spreads into a jagged bloom. When the ink dries, its edge darkens and a thin fringe marks where it stopped.

*observed · object · sustained*<br>
Suggested methods — fluids, texture<br>
Controls — spread rate, fringe width

## Diff Highlights

Show added, removed and changed lines as wipes, folds and marks that make a change legible at a glance without hiding the surrounding code.

### Addition Wipe

A new line wipes in from the left edge with a green tint, filling its row as a single bar. The tint fades to a thin side marker that stays beside the line while it remains unreviewed.

*designed · screen · once*<br>
Suggested methods — masking, color<br>
Controls — tint fade, marker width

### Removal Dissolve

A removed line is struck through by a red stroke that draws itself from left to right. The letters crumble into dim fragments that drift to the margin and leave an empty row behind.

*designed · screen · once*<br>
Suggested methods — particles, fracture<br>
Controls — strike speed, fragment count

### Changed Word Pulse

Only the changed word in a sentence brightens, while its old spelling slides out beneath the new one. The unchanged words hold still, so the eye lands on the altered letters first.

*designed · object · reactive*<br>
Suggested methods — typography, color, motion<br>
Controls — hue shift, slide depth

### Merge Seam Fold

Two colored blocks of code fold toward a central seam like opposing pages. Where they overlap, a striped band appears, and the seam stays visible until someone picks one side to keep.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, color<br>
Controls — fold angle, seam width

### Moved Block Carry

A block of lines is lifted from its place and carried across the file in a shallow arc. A faint outline stays behind where it was, and a matching outline appears at the destination once the block lands.

*designed · screen · transition*<br>
Suggested methods — motion, trails, shadows<br>
Controls — carry arc, outline fade

### Context Fade

Unchanged lines around a diff dim toward the background while the altered region stays crisp. As the reader's pointer moves closer, nearby context brightens in a soft halo.

*designed · screen · sustained*<br>
Suggested methods — depth, lighting, masking<br>
Controls — fade depth, focus radius

### Raised Diff

A code file becomes a sheet of paper whose changed lines rise as thin raised ridges that cast soft shadows. Tilting the page lets the shadows drift across the text and show which edits are deepest.

*imagined · object · sustained*<br>
Suggested methods — displacement, meshes, lighting<br>
Controls — ridge height, ridge spacing

### Two Files in One Room

The old and new versions of a file hang as two translucent panels in the same room, each line visible through the other. A reader's gesture pulls one panel forward and pushes the other back into a soft blur.

*imagined · scene · reactive*<br>
Suggested methods — volumes, depth, refraction<br>
Controls — overlap depth, panel spacing

## Deploy Launches

Give releases a rocket-like rise, a countdown and a safe return, showing how a change climbs, holds and lands in the world it serves.

### Rocket on the Pad

A small rocket sits on a launch pad until the release button is pressed. Its flame ignites in a short burst, and a bright trail climbs straight up while the pad lights fade in its wake.

*designed · object · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — plume length, climb speed

### Staged Countdown

A deployment panel counts down region by region, each number ticking as one zone goes live. Each finished zone lights a small green dot, and the next zone's number pulses until its turn comes.

*designed · screen · sustained*<br>
Suggested methods — typography, lighting<br>
Controls — tick rate, zone count

### Canary Feather

A single small light drifts ahead of a long line of lamps to test the wind before the others move. When it settles without drifting off, the line begins to light up in ordered groups.

*designed · scene · sustained*<br>
Suggested methods — particles, lighting<br>
Controls — drift distance, group size

### Lights Roll Out

Across a map of small towns, lights switch on in rolling waves from one district to the next. A pause after each wave lets the first district hold steady before the glow reaches the edge of the map.

*designed · landscape · transition*<br>
Suggested methods — lighting, time<br>
Controls — wave count, pause length

### Rollback Descent

A release that misbehaves reverses its flame and sinks back down the trail it climbed. The rocket settles onto the pad, a dust ring spreads, and the lights of the pad return to their earlier calm.

*designed · object · transition*<br>
Suggested methods — motion, trails, particles<br>
Controls — descent speed, dust spread

### Release Path Chevrons

Chevrons flow along a horizontal pipeline from staging to production, and each stop lights up as the release passes through it. A stage that holds the release for review dims into a steady amber pause.

*designed · screen · sustained*<br>
Suggested methods — motion, lighting, color<br>
Controls — stage count, chevron speed

### Orbit of Capsules

A small deploy rocket circles a dark planet and drops glowing capsules toward its cities. Each capsule unfolds into a lattice of light that rests on the surface, and the orbit tightens as more cities come online.

*imagined · planetary · loop*<br>
Suggested methods — particles, lighting, depth<br>
Controls — orbit count, drop rate

### Exhaust Written in Sky

A rocket's exhaust forms cursive letters that spell the release note across the sky. Each letter hangs for a long breath, then drifts apart into dust that falls gently onto the launch field.

*imagined · landscape · once*<br>
Suggested methods — trails, typography, particles<br>
Controls — letter hang, dust count

## Syntax Reveals

Code appears in colored tokens, indentation structure and bracket light, showing how syntax can be revealed in order rather than printed all at once.

### Token Color Reveal

Code appears one token at a time, each word taking its syntax color as it arrives. Keywords light first, then names, then strings, and the pale punctuation fills in last.

*designed · screen · once*<br>
Suggested methods — typography, color, motion<br>
Controls — reveal rate, color stagger

### Bracket Pair Glow

Placing the cursor beside a bracket sends a thin glow to its matching partner, and the path between them dims. Nested pairs glow in alternating tints, so the depth of each block is readable at a glance.

*designed · object · reactive*<br>
Suggested methods — lighting, color, depth<br>
Controls — glow reach, tint steps

### Indent Stairs

Each indentation level rises as a glowing step, so nested blocks climb like a staircase drawn beside the code. Dedenting drops the light back down the stairs one step at a time, leaving each landing faintly lit.

*designed · object · sustained*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — step height, landing glow

### Color Settle After Edit

After an edit, the freshly typed tokens shimmer in a rough, wrong color for a moment. The highlighter catches up one line at a time, and each line settles into its true hues.

*designed · screen · reactive*<br>
Suggested methods — color, animation<br>
Controls — catch up rate, shimmer amount

### Suggestion Ghost

A faded suggestion appears after the caret as a ghost of likely code. Each matching letter typed turns a ghost character solid, while the unmatched rest fades into the background without a sound.

*designed · object · reactive*<br>
Suggested methods — typography, masking<br>
Controls — ghost opacity, accept flash

### Rename Echo

Renaming a variable sends a ripple outward through the file, and every use of the name flips color as the wave reaches it. The ripple stops at the first scope boundary it cannot cross.

*designed · screen · reactive*<br>
Suggested methods — color, trails<br>
Controls — echo speed, name hue

### Grammar Sediment

Tokens fall through the air as colored grains and settle into a column of layers, each layer sorted by grammar role. Keywords form a dense bright bed at the base while strings lie in loose pale strata above.

*imagined · object · sustained*<br>
Suggested methods — particles, fields, depth<br>
Controls — grain fall rate, layer count

### Stencil Spray Code

A cutout stencil passes over a blank sheet, and colored mist settles through its holes to form code. Each sprayed letter dries with a soft halo, and the stencil's bridges leave thin unpainted gaps.

*observed · object · once*<br>
Suggested methods — masking, particles, color<br>
Controls — spray width, drift speed

## Imagined Editors and Tools

Invented programming tools that show code as instruments, lenses, living tissue or spoken light, each with a clear control a reader can grasp.

### Strings of Functions

Each function is a taut string across a wooden frame, and editing a line tightens or slackens its tension. Running the program plucks each string in order, and a visible ripple travels along the frame.

*imagined · object · reactive*<br>
Suggested methods — ribbons, displacement, motion<br>
Controls — string tension, pluck speed

### Nested Lenses

Scopes appear as a stack of transparent lenses, and looking through each one reveals the variables living inside it. Tilting the stack bends the names in each lens so that shadowed names split apart.

*designed · object · sustained*<br>
Suggested methods — refraction, depth, typography<br>
Controls — lens count, tilt angle

### Living Editor Tissue

The editor is a pale membrane where each typed character seeds a small bud, and the buds knit into lines as they grow. Deleting text makes the membrane contract in soft folds that heal over the gap.

*imagined · screen · sustained*<br>
Suggested methods — meshes, displacement, growth<br>
Controls — bud rate, fold depth

### Spoken Light Build

Running a build turns the source into a spoken phrase of light that travels from file to file. Each clause hardens into a glowing shape, and a broken clause drops out of the phrase as a silent gap.

*imagined · scene · once*<br>
Suggested methods — lighting, trails, time<br>
Controls — phrase speed, gap width

### Tile Floor of Calls

The source sits on a floor of square tiles, and each function is a tile that glows when a walker steps on it. The path of calls lights up behind the walker, and a dead branch stays dark.

*imagined · scene · reactive*<br>
Suggested methods — lighting, trails<br>
Controls — call spread, tile glow

### Balance Scale Editor

A brass balance hangs above the editor, and each passing test adds a small weight to one pan. Adding code tilts the beam toward the heavier side, so the reader sees quality and churn leaning against each other.

*designed · object · sustained*<br>
Suggested methods — geometry, motion<br>
Controls — beam tilt, weight size

### Time-Folded Editor

Every saved version of a file is a translucent page stacked beneath the current one. Sliding a finger sideways lifts the top page and reveals older text through it, with the oldest pages blurring into a soft mist.

*imagined · screen · reactive*<br>
Suggested methods — depth, refraction, masking<br>
Controls — page spacing, mist density

### Keyboard Rings

A keyboard becomes a field of small lamps, one lamp per key, each lamp brightening when its key is pressed and sending a slow ring of light into the room. Close strikes make rings that overlap into interference patterns.

*imagined · object · reactive*<br>
Suggested methods — fields, lighting<br>
Controls — ring reach, lamp glow
