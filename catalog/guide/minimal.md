[All domains](../README.md) · [Source data](../domains/minimal.json) · [Contribution guide](../../CONTRIBUTING.md)

# Minimal and Flat Design Motion

Flat shapes, single lines, solid color fields and sparse dot or grid systems move with restraint, so every element earns its place in the frame.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Shape Morphs](#shape-morphs)
- [Line Draws](#line-draws)
- [Flat Color Wipes](#flat-color-wipes)
- [Dot Systems](#dot-systems)
- [Grid Systems](#grid-systems)
- [Negative Space Reveals](#negative-space-reveals)
- [Swiss Layouts in Motion](#swiss-layouts-in-motion)
- [Imagined Minimal Systems](#imagined-minimal-systems)

## Shape Morphs

Let one flat outline flow into another, keeping the motion smooth, economical and easy to follow from frame to frame.

### Pill Into Circle

A wide pill button is tapped and its rounded ends pull inward. The fill holds its color as the outline closes into a perfect circle, then the circle settles.

*designed · screen · once*<br>
Suggested methods — geometry, animation<br>
Controls — corner radius, hold time

### Triangle Hinge

A flat triangle bends at its lower corners and opens into a leaning rhombus. Its apex sweeps across the frame, then the shape snaps back into a closed triangle.

*designed · object · sustained*<br>
Suggested methods — geometry, motion<br>
Controls — hinge angle, corner count

### Rounded Square Count

A rounded square gains one corner on each beat, moving from four sides to five and then to six. Every count holds still for a beat before the outline folds back into the starting square.

*imagined · screen · loop*<br>
Suggested methods — geometry, animation, sdf<br>
Controls — corner count, blend rate

### Outline Handoff Row

A row of six flat shapes waits until a cursor enters the line. Each shape hands its outline to the neighbor on its right, which adopts the form and passes it on down the row.

*imagined · screen · reactive*<br>
Suggested methods — geometry, instancing<br>
Controls — relay gap, handoff speed

### Sagging Disc

A flat disc sags along its lower edge and stretches into a teardrop as it begins to fall. Its tip thins, pulls free and snaps back into a clean circle before it reaches the baseline.

*designed · object · once*<br>
Suggested methods — geometry, displacement<br>
Controls — sag depth, stretch time

### Ring to Bar

A thick ring slides flat along its horizontal axis and opens into a long bar. Its inner hole narrows until it closes, leaving one solid stroke at the exact center of the frame.

*designed · screen · transition*<br>
Suggested methods — geometry, motion<br>
Controls — ring width, bar length

### Two Ovals Kiss

Two flat ovals drift toward each other across a pale field. Their edges meet at one point, pinch into a figure eight and separate again with their original colors intact.

*designed · abstract · once*<br>
Suggested methods — geometry, color<br>
Controls — overlap depth, pinch speed

### Petal Square Bloom

A flat square unfolds into a ring of petals and folds itself back together. Each petal is a copy of the square, and the petal count alternates between three and eight with every cycle.

*imagined · abstract · loop*<br>
Suggested methods — geometry, animation, time<br>
Controls — petal count, wobble period

## Line Draws

Trace single strokes, retraced paths and fanning rules so that a thin line carries the whole idea of a shape.

### Continuous Contour

A single pen line traces the outline of a flat teacup without lifting. It turns each corner sharply, closes on its starting point and leaves a thin line that remains on screen.

*designed · object · once*<br>
Suggested methods — trails, geometry<br>
Controls — stroke speed, corner count

### Line Grows From a Dot

A small dot at the left edge of the screen stretches into a horizontal line. When the line reaches the right edge, a second dot appears at the far end and both come to rest.

*designed · screen · once*<br>
Suggested methods — trails, animation<br>
Controls — dot radius, draw speed

### Lines Sharing a Vertex

Straight lines fan out from a single corner point until they fill a half circle. As each line settles, its far end lifts off the frame boundary and holds in place.

*designed · screen · sustained*<br>
Suggested methods — geometry, motion<br>
Controls — vertex count, fan angle

### Thread Through Holes

A thin white thread runs through a row of evenly spaced holes on a flat grey panel. It pulls tight at each hole, then slackens into a short arc, and the arcs repeat along the whole edge.

*designed · screen · loop*<br>
Suggested methods — trails, geometry, time<br>
Controls — stitch gap, loop period

### Ink Line Retraces Itself

A line drawn across a white page starts to retrace its own path. Every point it passes spawns a faint echo that fades as the echo travels back toward the origin.

*imagined · object · reactive*<br>
Suggested methods — trails, feedback, geometry<br>
Controls — retrace delay, fade rate

### Scan Line Outline

A horizontal line sweeps down a gray panel and leaves a thin outline of a circle in its wake. The line stops at the bottom edge and the circle is complete.

*designed · screen · transition*<br>
Suggested methods — masking, motion<br>
Controls — scan speed, edge gap

### Dashed Border Walk

A dashed line runs around the border of a flat card, and each dash shortens as it reaches a corner. The dashes lengthen again on the next lap so the border seems to breathe.

*designed · screen · loop*<br>
Suggested methods — motion, geometry, animation<br>
Controls — dash length, gap length

### Lines Through Stacked Planes

Thin lines grow through a stack of flat planes one at a time. Each line stops at the edge of its plane and reappears on the plane beneath at a slightly shifted angle.

*imagined · abstract · sustained*<br>
Suggested methods — depth, trails, geometry<br>
Controls — layer count, line spacing

## Flat Color Wipes

Replace one solid field with another using clean edges, stepped blocks and fills that stop exactly where the outlines say.

### Half Field Wipe

A solid teal field slides in from the left and covers a mustard panel. The mustard panel disappears completely, leaving one clean teal rectangle at rest.

*designed · screen · transition*<br>
Suggested methods — masking, color<br>
Controls — wipe angle, wipe speed

### Diagonal Color Cut

A diagonal stripe of coral crosses the frame from corner to corner. Behind it the blue background turns coral, and the stripe exits at the opposite edge of the screen.

*designed · screen · transition*<br>
Suggested methods — masking, color, motion<br>
Controls — cut angle, band count

### Stepped Wipe on Tap

A color wipe advances one block each time a viewer taps the screen. It stops at each step and freezes into a staircase of solid color that can be pushed further or left alone.

*imagined · screen · reactive*<br>
Suggested methods — masking, color, time<br>
Controls — step count, hold time

### Flood Fill Outline

A flood of solid green starts from a dot inside a line drawing of a house. It fills each enclosed room and stops at every outline, leaving the open window area blank.

*designed · screen · once*<br>
Suggested methods — masking, color, geometry<br>
Controls — flood speed, outline gap

### Color Bands Cycle

Solid color bands slide upward across the frame one after another in a steady loop. Each band fully covers the one before it, and the stack returns to its first color at the top.

*designed · screen · loop*<br>
Suggested methods — color, motion, masking<br>
Controls — band width, cycle period

### Stacked Color Planes

Three flat color planes stand in a tight stack and slowly rise apart. Each plane leaves a crisp gap of background behind it, and the planes return to the stack in a different order.

*imagined · abstract · sustained*<br>
Suggested methods — depth, color, compositing<br>
Controls — plane gap, reorder time

### Tap Drains Color

A tap on a dark panel makes its color drain outward from the tapped point. The tapped point turns pale while the rest of the panel settles into one flat light tone.

*imagined · screen · reactive*<br>
Suggested methods — color, masking, time<br>
Controls — drain radius, settle tone

### Paint Dries Flat

Wet pigment spreads across a flat paper card and turns from glossy to matte. Its edge stays sharp as the surface dries, leaving one solid tone with no visible brushwork.

*observed · object · once*<br>
Suggested methods — color, texture, time<br>
Controls — dry time, edge sharpness

## Dot Systems

Use small repeated circles as a quiet language for rhythm, density, sorting and the slow spread of attention across a field.

### Dot Pulse Row

A row of seven dots swells in turn, starting at the left, and the swelling moves along the line like a slow wave. Each dot returns to its starting size before the next one begins.

*designed · screen · loop*<br>
Suggested methods — instancing, animation, time<br>
Controls — dot count, pulse period

### Dot Field Splits

A field of identical dots divides into two groups along a vertical line. The left group turns a different color while the right group drifts apart and settles into a new grid.

*designed · screen · once*<br>
Suggested methods — instancing, color, motion<br>
Controls — split line, drift speed

### Dots Sorting by Size

Scattered dots of different sizes gather into rows when a viewer taps. Each dot slides to a position ordered by radius, and the rows lock into a clean ladder of diminishing circles.

*imagined · abstract · reactive*<br>
Suggested methods — instancing, data, motion<br>
Controls — sort key, sort speed

### Halftone Gradient

Dots grow from fine specks at the edge of a printed photograph to full solid circles at the center. The change in size alone carries the tone, and the gradient appears as one smooth sweep.

*observed · object · sustained*<br>
Suggested methods — instancing, color<br>
Controls — dot pitch, angle offset

### Dot Ripple From a Tap

A tap drops a single larger dot into a flat field of small ones. The nearby dots shrink away in rings that travel outward and fade as they reach the edge of the frame.

*designed · screen · reactive*<br>
Suggested methods — instancing, displacement<br>
Controls — ripple gap, fade rate

### Dot Column Tally

Dots appear one by one above a baseline and stack into a column. When the stack reaches its total, the top dot turns a highlight color and the column holds still.

*designed · screen · once*<br>
Suggested methods — instancing, data<br>
Controls — dot spacing, highlight delay

### Pivot Dot Swap

A cluster of dots rotates around a fixed pivot dot in a flat plane. Each quarter turn, one dot in the cluster trades color with the pivot, and the trade travels around the ring.

*imagined · abstract · loop*<br>
Suggested methods — instancing, geometry, color<br>
Controls — cluster size, swap interval

### Dust to Points

A dense sheet of dots breaks into pure points, and each dot splits into a smaller dot that drifts toward a corner. The corners gather the points until the sheet is left empty.

*imagined · micro · transition*<br>
Suggested methods — instancing, motion, color<br>
Controls — split count, drift target

## Grid Systems

Arrange flat cells in rows, columns and offsets so that a sparse structure can open, shift, collapse and count itself.

### Grid Cells Open

A flat grid of gray squares opens a single cell at a time, starting from the top-left corner. Each opened cell shows a solid color, and the last cell settles into the bottom-right corner.

*designed · screen · once*<br>
Suggested methods — geometry, masking, animation<br>
Controls — open delay, cell count

### Grid Row Shift

Every second row of a flat grid slides half a cell to the right and then returns. The motion alternates from row to row, so the whole grid seems to ripple in a brick pattern.

*designed · screen · loop*<br>
Suggested methods — geometry, motion<br>
Controls — shift distance, row period

### Grid Collapse Into Line

A three by three grid of squares collapses row by row into a single horizontal line. Each row slides up onto the one above, and the line settles at the center of the screen.

*designed · screen · transition*<br>
Suggested methods — geometry, motion<br>
Controls — row gap, collapse speed

### Grid Thickens

A flat grid gains a new layer above the last each time the scene advances. Its lines thicken as they rise until the grid becomes a solid slab of color with only faint seams left.

*imagined · abstract · sustained*<br>
Suggested methods — geometry, depth<br>
Controls — layer gap, line weight

### Grid Zoom Out

A grid of tiles zooms out until it covers the frame, and every tile keeps its proportions. As the grid passes the edge of the frame, one tile at the center stays fully visible.

*designed · landscape · sustained*<br>
Suggested methods — geometry, camera, motion<br>
Controls — tile size, zoom speed

### Ruler Marks the Grid

A ruler slides across a sheet of graph paper and highlights each square it crosses in one color. The highlighted squares fade back to white behind the ruler as it moves on.

*observed · object · once*<br>
Suggested methods — masking, color, motion<br>
Controls — ruler speed, fade delay

### Grid Warp to Diagonal

A square grid shears into a diagonal lattice and then straightens back. Lines near the corners stay parallel while the center lines lean hardest, so the warp reads as one smooth bow.

*imagined · screen · loop*<br>
Suggested methods — geometry, displacement, motion<br>
Controls — shear amount, warp period

### Grid Scroll Sweep

A band of accent color passes across a grid of gray cells as the viewer scrolls. Cells lit by the band stay lit for a moment, then return to gray in the order they were crossed.

*designed · screen · reactive*<br>
Suggested methods — masking, color, time<br>
Controls — sweep width, return delay

## Negative Space Reveals

Let the empty part of the frame carry the image, so that a cut, a gap or a margin does the work of a drawn shape.

### Hidden Figure in White

A solid black field hides a white figure that shows only where the black is cut away. The black shape slides aside and the figure stands out in white against the paper.

*designed · object · once*<br>
Suggested methods — masking, color<br>
Controls — slide distance, edge softness

### Cutout Window Reveal

A rectangle of color sits behind a black panel with a circular hole in its center. The hole grows slowly, uncovering the color behind the panel until the whole rectangle shows through.

*designed · screen · sustained*<br>
Suggested methods — masking, depth<br>
Controls — hole radius, grow speed

### Gap Between Two Shapes

Two flat shapes sit side by side with a narrow gap between them. A tap pulls them apart, and the gap fills with a background color that forms a slim third shape.

*designed · screen · reactive*<br>
Suggested methods — masking, geometry<br>
Controls — gap width, pull distance

### Erosion of Solid Color

A field of solid color slowly erodes from its edges until an unfilled outline remains at the center. That outline is a shape that did not exist before, and it refills and erodes again on the next cycle.

*imagined · abstract · loop*<br>
Suggested methods — masking, geometry, time<br>
Controls — erode rate, refill delay

### Vase and Arches Flip

A pale vase shape and a pair of dark arches share one edge in the frame. The foreground and background swap colors on each beat while the shared edge stays perfectly still.

*imagined · screen · loop*<br>
Suggested methods — masking, color, motion<br>
Controls — flip period, edge hold

### Vertical Slit Reveal

A narrow vertical slit moves from left to right across a dark card and reveals a striped color band underneath. Each slit position shows a new band, and the slit closes at the right edge.

*designed · screen · once*<br>
Suggested methods — masking, compositing<br>
Controls — slit width, band count

### Stencil Lift

A sheet of paper has a stencil cut through it and a solid color sits underneath. The stencil lifts away in one clean sheet, and the color shows through the exact shape of the cut.

*observed · object · once*<br>
Suggested methods — masking, texture<br>
Controls — peel speed, stencil width

### Blank Space Breathing

A white page holds a single black block that expands into the margin and then retracts. Each expansion leaves a crisp pale outline in the space the block has just vacated.

*designed · abstract · sustained*<br>
Suggested methods — masking, time, motion<br>
Controls — expand depth, retract speed

## Swiss Layouts in Motion

Animate rigorous grids, asymmetric columns and single accents with the discipline of printed layouts and the timing of moving images.

### Asymmetric Column Slide

Three flat columns slide into a left-heavy arrangement as the page loads. The widest column takes the left third and the narrow ones lock onto a shared horizontal line.

*designed · screen · transition*<br>
Suggested methods — motion, geometry<br>
Controls — column offset, settle time

### Ruled Grid Assembly

Thin horizontal rules appear one at a time down a blank page and divide it into equal bands. Each rule draws from the left margin, and when the last one lands a solid block drops into the top band.

*designed · screen · once*<br>
Suggested methods — geometry, motion, time<br>
Controls — rule count, draw delay

### Red Accent Snap

A single red block sits in an empty grid and snaps to a new cell when a viewer taps. The block moves in one fast step, and the cell it leaves becomes plain white.

*designed · screen · reactive*<br>
Suggested methods — color, motion<br>
Controls — snap speed, vacated tone

### Modular Panels Reflow

Four equal panels reflow into a new order when the viewport changes shape. Each panel slides to the next free cell, and a tall panel grows to fill the spare space at the end of the row.

*imagined · screen · reactive*<br>
Suggested methods — geometry, instancing, motion<br>
Controls — reflow speed, panel count

### Half Unit Shift

A block of flat panels sits on a hidden baseline and then shifts by half a unit. Every panel moves with the same easing, so the offset reads as one deliberate step.

*designed · screen · once*<br>
Suggested methods — motion, geometry<br>
Controls — shift unit, ease curve

### Whitespace Expansion

Margins around a central block widen slowly while the block itself stays the same size. The white space grows until only a narrow band of color remains at the center of the page.

*designed · screen · sustained*<br>
Suggested methods — geometry, time<br>
Controls — margin width, block size

### Panorama Reflow

A wide flat panorama of stacked bars scrolls sideways while the camera holds still. The bars rearrange into a new order at each edge, so the layout restacks itself on every loop.

*imagined · landscape · loop*<br>
Suggested methods — motion, geometry, camera<br>
Controls — scroll speed, restack period

### Module Stack Counter

A column of modules rises one unit at a time and resets when the top module reaches the frame edge. Each unit adds one row, and the stack holds still for a full beat before it rises again.

*designed · screen · loop*<br>
Suggested methods — instancing, motion, time<br>
Controls — unit height, reset delay

## Imagined Minimal Systems

Invent quiet mechanisms made only of flat parts, each one legible at a glance and changing in a way no printed page could show.

### Silent Pulse Engine

A flat hexagon expands and shrinks once per cycle and lights a single neighbor on each beat. The lit neighbor passes its glow to the next hexagon until the ring returns to its starting shape.

*imagined · abstract · loop*<br>
Suggested methods — geometry, time, animation<br>
Controls — pulse period, ring size

### Lattice Breathing Machine

A lattice of thin lines contracts and expands in a slow breath, and each node grows a dot when the lattice reaches its widest. The dots fade out as the lattice exhales.

*imagined · abstract · sustained*<br>
Suggested methods — geometry, instancing, motion<br>
Controls — breath depth, node spacing

### Clock Tile Field

Every tile in a ring of twelve holds one of two tones. At each beat the tones rotate one step around the ring, and the light tile sweeps around like a hand.

*imagined · screen · loop*<br>
Suggested methods — color, time, geometry<br>
Controls — tile count, hand speed

### Hinged Plane Machine

A flat plane hinges along a line that moves toward the viewer on each tap. The plane folds in halves, the fold travels across its surface, and the halves close flat again.

*imagined · object · reactive*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold line, fold speed

### Ghost Outline Engine

A solid outline leaves behind a faint ghost each time it moves, and the ghosts never fade. They stack into a clear record of motion until the screen reaches its maximum count.

*imagined · scene · sustained*<br>
Suggested methods — trails, geometry, color<br>
Controls — ghost opacity, stack limit

### Counter Rotating Squares

Concentric squares rotate in opposite directions, and their corners line up only once per cycle. At alignment the rings flash a single color and return to their separate tempos.

*imagined · abstract · loop*<br>
Suggested methods — geometry, animation, motion<br>
Controls — spin ratio, flash tone

### Slab Mirror Drift

A flat slab of color splits along a midline and mirrors its own halves into a symmetric pattern. The mirror line drifts sideways, so the symmetric shape slowly reshapes into a new arrangement.

*imagined · screen · sustained*<br>
Suggested methods — reflection, geometry, color<br>
Controls — mirror drift, split height

### Shadow Tessellation

Flat tiles cast only soft dark shadows on a white floor and leave no body of color behind. The shadows interlock into a continuous mosaic and then peel apart into separate pieces.

*imagined · abstract · loop*<br>
Suggested methods — geometry, shadows, color<br>
Controls — shadow softness, peel period
