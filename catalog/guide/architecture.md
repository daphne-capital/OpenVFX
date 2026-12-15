[All domains](../README.md) · [Source data](../domains/architecture.json) · [Contribution guide](../../CONTRIBUTING.md)

# Architecture Visualization

Architectural drawings and renders turn buildings into readable views, from section cuts and sun studies to impossible structures drawn with the same care.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Section Cuts](#section-cuts)
- [Sun Studies](#sun-studies)
- [Exploded Axonometrics](#exploded-axonometrics)
- [Material Swaps](#material-swaps)
- [Walkthrough Fly-Ins](#walkthrough-fly-ins)
- [Model to Render](#model-to-render)
- [Imagined Buildings](#imagined-buildings)
- [Drawing Conventions](#drawing-conventions)

## Section Cuts

Slice a building open so its floors, shafts and wall layers read as one stacked drawing.

### Plane Drops Through the Tower

A pale cutting plane sinks through a slender tower and the upper storeys lift away as clean white slabs. Wall layers remain visible on the open face as thin bands.

*designed · object · transition*<br>
Suggested methods — geometry, masking<br>
Controls — cut height, plane tilt

### Shaft Lines Glow

Vertical lift shafts appear as thin lines running through every cut floor. Each line thickens as the camera pulls back, then settles back into the drawing paper.

*designed · scene · sustained*<br>
Suggested methods — trails, geometry<br>
Controls — shaft count, line weight

### Wall Layers Peel

A brick facade section splits into outer skin, insulation, studs and plaster. Each layer slides a short distance outward and locks into its own labelled gap.

*observed · object · once*<br>
Suggested methods — displacement, masking<br>
Controls — layer count, peel speed

### Hatch Fill Sweep

Solid cut walls fill with diagonal hatching as a stroke moves across the section. Open voids stay pale until the stroke reaches their edges, then the hatch stops.

*designed · object · transition*<br>
Suggested methods — texture, masking<br>
Controls — hatch angle, fill speed

### Stacked Floor Plates

Each floor is cut at a different height and the sections stack into a tower of transparent pages. The stack breathes apart and closes again every few seconds.

*designed · scene · loop*<br>
Suggested methods — geometry, depth<br>
Controls — plate spacing, loop speed

### Concert Hall Cut Down

A concert hall is sliced down its centre so the raked balconies and ceiling voids show in section. Stage light falls across the cut and throws long shadows into the upper tiers.

*designed · scene · sustained*<br>
Suggested methods — lighting, shadows<br>
Controls — hall depth, cut angle

### Hidden Load Path

Hovering over a roof traces its weight downward through beams and columns as a glowing path that reaches the footing. The path brightens as more load gathers along its length.

*inferred · object · reactive*<br>
Suggested methods — fields, color<br>
Controls — load count, path glow

### Section Plane Orbit

A section plane swings slowly around a courtyard house, changing which rooms show open and which remain solid. Each full turn returns the plane to the same frontal drawing.

*designed · scene · loop*<br>
Suggested methods — motion, camera<br>
Controls — orbit speed, cut angle

## Sun Studies

Follow sunlight across facades and show how shadows and glare change through a day and a year.

### Solar Path Arc

A thin sun path arcs across a glass facade while mullion shadows sweep down the wall. The arc sinks lower through the winter months and climbs back again in summer.

*observed · scene · loop*<br>
Suggested methods — shadows, lighting<br>
Controls — arc height, season offset

### Fin Shadow March

Vertical fins on a south wall cast stripes that march across the brick at the speed of the afternoon sun. Each stripe narrows as the light lowers toward the horizon.

*observed · object · sustained*<br>
Suggested methods — shadows, motion<br>
Controls — fin spacing, sweep rate

### Glare Hotspot Map

A reflective tower throws a bright patch onto the street opposite. Dragging the sun slider moves the patch across windows, pavement and parked cars.

*observed · scene · reactive*<br>
Suggested methods — reflection, color<br>
Controls — tilt angle, glare strength

### Hourly Shadow Ladder

Hourly shadow outlines stack on a blank facade like rungs of a ladder. Raising the sun height lengthens every rung in sequence from the bottom upward.

*designed · object · once*<br>
Suggested methods — shadows, geometry<br>
Controls — step count, sun height

### Facade Heat Map

Wall surfaces warm from pale blue to ochre where the sun strikes them and cool again in shade. A simple model estimates each surface temperature, so the colour is an illustration.

*inferred · scene · sustained*<br>
Suggested methods — color, lighting<br>
Controls — gradient span, heat scale

### Terrace Light Band

Sunlight enters each window of a long terrace in turn as the sun crosses the row. The lit windows form a diagonal band that recedes toward the horizon.

*observed · landscape · loop*<br>
Suggested methods — lighting, depth<br>
Controls — window count, band tilt

### Overhang Shade Line

A deep balcony slab casts a dark shelf across the upper floors. Dragging its depth moves the shadow line up or down the glass.

*designed · object · reactive*<br>
Suggested methods — shadows, fields<br>
Controls — overhang depth, shade edge

### Winter Gold Hour

At the end of a winter afternoon the low sun turns the whole facade gold against a steel-grey sky. Within a minute the palette drains to blue-grey as the sun sets.

*observed · scene · transition*<br>
Suggested methods — lighting, color<br>
Controls — sun angle, warm tint

## Exploded Axonometrics

Separate a building into layers and parts so each element can be seen, named and traced back.

### Floors Lift Apart

A stacked residential block separates into floor slabs that rise along thin guide rods. Labels slide in beside each slab as the gaps between floors open.

*designed · object · transition*<br>
Suggested methods — displacement, animation<br>
Controls — floor gap, lift speed

### Roof Pulls Free

The roof plane lifts clear of its walls and leaves dashed lines where each fixing used to sit. The dashed lines fade slowly once the roof reaches its final height.

*designed · object · once*<br>
Suggested methods — displacement, trails<br>
Controls — pull height, trail length

### Cube Pavilion Burst

A cube-shaped pavilion breaks from one corner into its separate panels that hang in an isometric arrangement. An axonometric grid appears underneath and the panels settle onto its lines.

*designed · object · transition*<br>
Suggested methods — geometry, depth<br>
Controls — corner angle, burst spread

### Leader Lines Drift

Thin leader lines connect each detached part to a caption on the sheet. Captions align themselves to a grid while the lines stay taut between them.

*designed · scene · sustained*<br>
Suggested methods — trails, typography<br>
Controls — line count, label size

### Frame Dependency Pull

Hovering over a column pulls it out of the frame, and the beams that depend on it turn amber. The amber shows which parts would be affected, as an illustrative model rather than a structural calculation.

*inferred · object · reactive*<br>
Suggested methods — geometry, color<br>
Controls — frame spacing, pull distance

### Service Ducts Unwind

Ventilation ducts uncoil from a ceiling plan and hang in midair as parallel ribbons. They loop back into the ceiling as the sequence repeats.

*designed · object · loop*<br>
Suggested methods — ribbons, displacement<br>
Controls — duct count, unwind speed

### Parts Sorted by Trade

Loose assemblies of windows, pipes and cladding drift into colour-coded piles. Each pile slides into a row beside its legend until the sheet is fully sorted.

*designed · scene · once*<br>
Suggested methods — instancing, color<br>
Controls — group count, sort speed

### Pavilion Without a Ground

A pavilion with no ground floor separates into hovering storeys, each a complete room with its own roof. The layers breathe up and down, then collapse back into one shell.

*imagined · object · loop*<br>
Suggested methods — geometry, depth<br>
Controls — layer offset, stack breath

## Material Swaps

Replace a building's surface in one move to compare finishes, colours and the way they age.

### Brick to Glass Swap

A brick pattern dissolves into a glassy skin from the bottom upward. Reflections of the street appear on each new pane as the swap reaches it.

*designed · object · transition*<br>
Suggested methods — texture, reflection<br>
Controls — swap speed, glass tint

### Timber Greys Over Time

Cladding boards fade from honey to silver grey over a simulated decade of rain and sun. The grain stays sharp on the sheltered boards and softens on the exposed ones.

*designed · object · sustained*<br>
Suggested methods — texture, color<br>
Controls — weather years, grain depth

### Concrete Finish Ladder

A row of concrete wall samples changes from board-marked finish to polished and bush-hammered faces. Each sample swaps in turn under the same light so the finishes can be compared.

*designed · scene · once*<br>
Suggested methods — texture, color<br>
Controls — finish count, roughness

### Stone Veneer Peel

A thin stone cladding lifts away in tiles to reveal the structural block underneath. Each tile curls slightly as it leaves the wall and drops out of view.

*designed · object · transition*<br>
Suggested methods — masking, displacement<br>
Controls — peel depth, veneer thickness

### Copper Patina Bloom

A bright copper roof turns green from the eaves inward as verdigris spreads in mottled patches. The colour change is slow at first and then gathers across the whole roof.

*observed · object · sustained*<br>
Suggested methods — color, noise<br>
Controls — patina spread, bloom speed

### Mirror Cladding Blend

A tower clad in mirrored panels dissolves into the sky above it as the viewer moves closer. Moving away brings its edges back into sharp outline.

*designed · scene · reactive*<br>
Suggested methods — reflection, refraction<br>
Controls — mirror tilt, sky blend

### Lens Material Reveal

A circular lens over the facade shows the next material beneath the current one. Moving the lens reveals a different finish in each position it passes over.

*designed · screen · reactive*<br>
Suggested methods — compositing, masking<br>
Controls — lens radius, opacity

### Paint Chip Cycle

A facade cycles through a palette of paint chips, each swatch settling into the wall with a soft edge. The cycle repeats so every colour can be compared against the same shadows.

*designed · object · loop*<br>
Suggested methods — color, texture<br>
Controls — chip count, cycle rate

## Walkthrough Fly-Ins

Move a camera through a building model so the approach, entry and rooms unfold as one continuous shot.

### Approach From the Pavement

The camera rises from pavement level and glides toward the entrance as the facade grows in scale. Street trees pass on either side and the entrance settles into the centre.

*designed · scene · once*<br>
Suggested methods — camera, motion<br>
Controls — approach length, camera height

### Glass Door Crossing

The camera passes through a glass door and the facade narrows into a thin frame around the hall beyond. The frame edges slide past the lens and vanish at the threshold.

*designed · body · once*<br>
Suggested methods — camera, masking<br>
Controls — door width, pass speed

### Garden Loop Walk

The camera circles a courtyard garden, passing through a gap in the wall and back out again. Each turn reveals a different window pattern on the surrounding walls.

*designed · scene · sustained*<br>
Suggested methods — camera, depth<br>
Controls — wall gap, orbit radius

### Rooftop Pull-Back

The camera retreats from a rooftop terrace until the whole block sits small against a pale horizon. Parapet lines shrink into fine marks as the distance grows.

*designed · landscape · transition*<br>
Suggested methods — camera, depth<br>
Controls — pull distance, horizon height

### Reverse Route Return

A walkthrough plays forward and then retraces its path backwards, so every doorway is seen twice. The two passes meet at the entrance and start again.

*designed · scene · loop*<br>
Suggested methods — camera, time<br>
Controls — route length, replay speed

### Clock-Compressed Tour

The camera drifts through the scheme while the sky above the building cycles from morning to night in seconds. Shadows swing around the courtyard as the day compresses.

*designed · scene · sustained*<br>
Suggested methods — camera, time<br>
Controls — frame stride, clock speed

### Impossible Slot Dive

The camera dives through a narrow slot between two wall planes and emerges into a hall wider than the outside of the building. The walls keep their line as the view grows around them.

*imagined · object · transition*<br>
Suggested methods — camera, geometry<br>
Controls — gap width, entry speed

### Path Drawn Ahead

A glowing route line appears ahead of the camera and the viewer steers along it. The line stretches further when the viewer slows and shortens when they speed up.

*designed · scene · reactive*<br>
Suggested methods — trails, camera<br>
Controls — path brightness, lookahead length

## Model to Render

Turn a massing model into a finished image through a sequence of stages that stay visible.

### Cardboard Massing Wakes

A grey cardboard massing model takes on colour and a soft light sweeps across its walls. The paper grain stays visible under the new paint.

*designed · object · transition*<br>
Suggested methods — color, lighting<br>
Controls — light sweep, card grain

### Wireframe Fills With Surfaces

Wire outlines fill from the nearest edge inward until a solid building stands in place. The fill follows the edges closest to the camera first.

*designed · scene · once*<br>
Suggested methods — geometry, texture<br>
Controls — fill speed, edge fade

### Sky Appears Behind

A flat grey backdrop turns into a graded sky, and clouds drift into frame behind the building. The clouds cast faint shadows over the roof as they pass.

*designed · landscape · transition*<br>
Suggested methods — compositing, color<br>
Controls — sky gradient, cloud count

### Shadow Baking Pass

Soft shadow pools appear beneath the massing and sharpen as the render takes more samples. Early shadows look blurred and wide, then resolve into clean edges.

*designed · scene · once*<br>
Suggested methods — shadows, lighting<br>
Controls — bake steps, shadow softness

### Entourage Figures Fade In

Small silhouettes of people and trees fade into the plaza as sprites. Each figure settles into a pose and stops moving once it is in place.

*designed · scene · transition*<br>
Suggested methods — sprites, animation<br>
Controls — figure count, fade time

### Noise Clears Into Image

A grainy preview resolves into a sharp image as the sample count climbs. Edges sharpen first and the flat walls clear last.

*designed · screen · transition*<br>
Suggested methods — noise, post<br>
Controls — noise level, sample count

### Pencil Sketch Under Wash

A pencil elevation lies beneath watercolour washes that spread over the sheet. The pencil lines show through the wash as it dries lighter.

*designed · object · transition*<br>
Suggested methods — masking, texture<br>
Controls — sketch visibility, wash spread

### Render Pass Stack

A final image is split into diffuse, reflection and shadow passes that recombine into one frame. Each pass slides apart and rejoins as the blend depth changes.

*inferred · screen · sustained*<br>
Suggested methods — compositing, depth<br>
Controls — layer count, blend depth

## Imagined Buildings

Draw structures no builder could raise, keeping each rule simple enough that the eye can follow it.

### Upside-Down Foundation Tower

A tower sits on its roof while its foundations rise into the sky and anchor it to nothing. The roof slowly rotates on a single point as the building turns.

*imagined · object · loop*<br>
Suggested methods — geometry, depth<br>
Controls — roof weight, pivot speed

### Balconies That Pour

Balconies spill water down the facade like a tiered fountain. Each pool refills from the one above before it spills over the edge below.

*imagined · object · loop*<br>
Suggested methods — fluids, motion<br>
Controls — tier count, flow rate

### Seasons in One Wall

Each window on a facade shows a different season, so spring sits above winter and summer sits above autumn. The seasons drift slowly up the wall, changing which windows bloom.

*imagined · scene · sustained*<br>
Suggested methods — color, texture<br>
Controls — season count, band height

### Tower With a Moving Hole

A tower has a hole through its middle wide enough to see the sun through. The hole slowly circles the building's centre, letting light pass through different floors.

*imagined · object · loop*<br>
Suggested methods — masking, lighting<br>
Controls — hole width, orbit speed

### Folding Plan Block

A ten-storey block folds flat like paper along invisible creases. Each floor slides into the one beneath until the whole block becomes a single thin panel.

*imagined · object · transition*<br>
Suggested methods — geometry, displacement<br>
Controls — fold count, slide speed

### Breathing Glass Tower

A glass tower inhales and exhales, its facade panels lifting like gills every few seconds to draw light inward. Panels close again slowly so the tower looks calm between breaths.

*imagined · object · loop*<br>
Suggested methods — displacement, lighting<br>
Controls — breath rate, panel count

### Storeys That Turn in Sequence

Each storey rotates a few degrees more than the one below, so the tower twists into a spiral of rooftop terraces. The turn builds up floor by floor from a fixed base.

*imagined · object · sustained*<br>
Suggested methods — geometry, motion<br>
Controls — turn angle, sequence delay

### Dome Rain Climbs Back

A rain-catching dome rises from the ground and pours its water upward into clouds that hang above the roof. The upward streams slow, bend and fall back as they reach the cloud base.

*imagined · scene · loop*<br>
Suggested methods — fluids, particles<br>
Controls — dome radius, lift rate

## Drawing Conventions

Show the marks architects use on sheets, such as hatches, dimensions and line weights, as moving graphics.

### Dimension Lines Measure Up

Dimension lines extend from a facade and snap into place with small arrowheads. Each number types itself in after its line settles.

*designed · object · once*<br>
Suggested methods — typography, geometry<br>
Controls — dimension count, tick size

### Line Weights Thicken

Hairline outlines thicken as the camera zooms in, and cut edges become heavier than the site boundary line. Each step up in weight lands with a small pause.

*designed · scene · transition*<br>
Suggested methods — geometry, depth<br>
Controls — weight levels, zoom scale

### North Arrow Turns

A north arrow turns slowly in the corner of the sheet. The sun-path diagram rotates with it so the orientation stays readable.

*designed · screen · loop*<br>
Suggested methods — motion, typography<br>
Controls — arrow speed, label size

### Scale Bar Recalibrates

A scale bar stretches and renumbers itself as the viewer zooms in or out. Its tick marks stay evenly spaced at a readable size.

*designed · screen · reactive*<br>
Suggested methods — typography, geometry<br>
Controls — bar length, scale ratio

### Hatch Patterns Scroll

Hatching in four patterns fills cut solids, and each material's hatch drifts slowly across its region. The drift looks like ink lines settling on paper.

*designed · object · sustained*<br>
Suggested methods — texture, masking<br>
Controls — hatch density, scroll speed

### Sheet Grid Assembles

Elevations, plans and sections slide onto one sheet and snap to a shared grid. Matching labels appear in each corner as the drawings lock into place.

*designed · screen · once*<br>
Suggested methods — geometry, compositing<br>
Controls — sheet count, grid cell

### Revision Cloud Ripple

A revision cloud spirals around a changed wall and the sheet's revision number ticks up. The cloud's outline bulges where the new edge meets the old one.

*designed · screen · reactive*<br>
Suggested methods — trails, typography<br>
Controls — cloud radius, revision count

### Plan Line Breathing

Plan outlines pulse between hairline and heavy weights, showing which edges sit closest to the viewer. The pulse keeps a steady rhythm so the sheet never looks busy.

*designed · screen · loop*<br>
Suggested methods — depth, motion<br>
Controls — line depth, breath rate
