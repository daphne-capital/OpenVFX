[All domains](../README.md) · [Source data](../domains/voxel.json) · [Contribution guide](../../CONTRIBUTING.md)

# Voxel and Block Worlds

Grid-aligned cubes place, shatter, stream in as chunks and carry light, water and lava, with imagined rules for how voxel matter might move.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Placing Blocks](#placing-blocks)
- [Breaking Blocks](#breaking-blocks)
- [Cube Particle Bursts](#cube-particle-bursts)
- [Chunk Loading](#chunk-loading)
- [Blocky Water and Lava](#blocky-water-and-lava)
- [Block-Light Propagation](#block-light-propagation)
- [Building Time-Lapses](#building-time-lapses)
- [Imagined Voxel Physics](#imagined-voxel-physics)

## Placing Blocks

Show a cube locking onto a grid, growing structures one cell at a time and reshaping space through what gets placed.

### Ghost Cube Preview

A translucent cube hovers over the aimed cell and tints green where it fits. When the pointer crosses a face, the ghost hops to the neighbouring cell and locks in with a brief flash.

*designed · object · reactive*<br>
Suggested methods — sprites, lighting, masking<br>
Controls — ghost opacity, snap speed, edge glow

### Stair Growth

A staircase of cubes extends one step at a time as each new cube drops in from above. Its cast shadow lengthens across the floor until the top step reaches the far wall.

*designed · scene · sustained*<br>
Suggested methods — growth, geometry, shadows<br>
Controls — step height, drop speed, run length

### Half Slab Seat

A half-height slab drops onto a shelf of full cubes and seats itself flush. The seam between them closes from both edges inward until the joint disappears.

*designed · object · transition*<br>
Suggested methods — geometry, depth, animation<br>
Controls — slab height, seat speed, seam width

### Mirror Pairs

Each cube placed above a reflecting floor appears again beneath the surface. The pairs pulse in sequence and form a symmetrical colonnade that repeats every few seconds.

*designed · scene · loop*<br>
Suggested methods — reflection, geometry, instancing<br>
Controls — mirror plane, row count, pulse period

### Undo Unstacking

Pressing undo lifts the newest cube away and drops it back into the empty grid. Each removed cube fades along a short trail until the earlier build state reappears.

*designed · object · reactive*<br>
Suggested methods — animation, time, motion<br>
Controls — undo speed, step count, fade tail

### Brush Line Fill

A drag across the grid fills a line of cubes behind the cursor, each cube popping in a moment after the last. Holding the modifier widens the stroke into a solid square.

*designed · screen · reactive*<br>
Suggested methods — instancing, sprites, fields<br>
Controls — brush radius, fill rate, stroke gap

### Cell That Chooses Its Neighbour

A loose cube is drawn toward whichever neighbouring cell holds the most light. When it touches the grid, it fuses in and pulls the next loose cube along the same path.

*imagined · object · reactive*<br>
Suggested methods — fields, geometry, motion<br>
Controls — pull strength, settle time, cell spacing

### Cluster Held by Light

A cube placed in open sky is held aloft by a faint shell of light around its edges. As more cubes arrive, the lit shells touch and the whole cluster hangs without any support beneath it.

*imagined · scene · loop*<br>
Suggested methods — lighting, depth, instancing<br>
Controls — shell width, hold strength, cluster spacing

## Breaking Blocks

Follow a block from first crack to empty cell, showing how each hit exposes the neighbouring faces and the space behind.

### Crack Ladder

Each hit on a block adds a ring of cracks spreading out from the struck point. After the final ring, the surface lets go and the cube vanishes in one clean cut.

*designed · object · reactive*<br>
Suggested methods — decals, growth, texture<br>
Controls — crack count, stage time, ring spacing

### Column Collapse

Removing the bottom cube of a column lets every cube above drop one grid step in turn. Each fall pauses briefly before the next cube follows down the shaft.

*designed · scene · once*<br>
Suggested methods — animation, geometry, motion<br>
Controls — drop delay, fall speed, column height

### Shell Peel

The outer layer of a large cube peels back one cell at a time, exposing a hollow grid of smaller cubes inside. The inner cubes stay lit until the last shell has gone.

*designed · object · transition*<br>
Suggested methods — masking, depth, geometry<br>
Controls — shell thickness, peel speed, inner cell size

### Tunnel Carve

A cursor removes a straight run of cells, leaving each exposed wall face in a slightly darker shade. Light from the entrance travels down the tunnel and stops at the last solid cube.

*designed · scene · reactive*<br>
Suggested methods — masking, depth, shadows<br>
Controls — tunnel length, dig speed, wall shade

### Refill From Below

A cell emptied of one material fills from the bottom with a new one. The surface line rises steadily until its upper edge meets the top face and the cube is whole again.

*designed · object · transition*<br>
Suggested methods — growth, color, masking<br>
Controls — fill rate, band height, fill delay

### Frozen Tray Release

A flexible tray of ice cubes twists and each cube loosens in turn. It slides out of its cell with a thin white crust of frost that spreads over its faces as it leaves.

*observed · object · once*<br>
Suggested methods — motion, geometry, texture<br>
Controls — twist angle, release delay, frost spread

### Broken Cell Heals Backward

A broken cube's cracks run in reverse and close into a seam, and each closed seam glows briefly like a fresh weld before it fades. The cube ends the sequence whole and ready to place.

*imagined · object · transition*<br>
Suggested methods — time, growth, decals<br>
Controls — heal speed, crack memory, ring count

### Layer by Layer Dig

A block is mined downward one horizontal layer at a time, and each layer is removed in a single sweep. The exposed floor of each layer shows the pattern of the next layer waiting beneath it.

*designed · object · sustained*<br>
Suggested methods — masking, depth, motion<br>
Controls — layer thickness, dig rate, floor count

## Cube Particle Bursts

Shower small cubes outward from a point of impact and show how each fragment keeps the grid, colour and spin of its parent.

### Sugar Cube Crumble

A sugar cube drops onto a table and breaks into smaller cubes. The fragments skitter in several directions, bounce once and stop at different distances from the impact.

*observed · object · once*<br>
Suggested methods — particles, motion, texture<br>
Controls — fragment count, bounce height, skitter spread

### Burst Ring

A block breaks into a flat ring of cubes that expands outward across the ground plane. Each cube leaves a short trail until the ring thins to a few drifting specks.

*designed · scene · once*<br>
Suggested methods — particles, geometry, trails<br>
Controls — ring radius, cube size, trail length

### Face Colour Split

A cube breaks into one fragment per face, and each fragment keeps the colour and texture of its parent face. The fragments scatter in opposite directions and turn over once before settling.

*designed · object · once*<br>
Suggested methods — particles, color, texture<br>
Controls — face split, tint shift, scatter radius

### Upward Drift

A shattered block sends its cubes into a slow upward drift where they circle the empty cell. When the cloud reaches the top, the cubes reassemble and sink back into the block's outline.

*imagined · object · transition*<br>
Suggested methods — particles, fields, motion<br>
Controls — drift height, orbit speed, settle delay

### Impact Dust Cloud

Tiny cube sprites burst from the impact point and blur into a fine haze. The haze drifts sideways, and each sprite fades out as it leaves the frame.

*designed · screen · reactive*<br>
Suggested methods — sprites, depth, compositing<br>
Controls — dust density, fade time, cube speed

### Fragments Turn to Light

Fragments of a broken block turn toward the nearest light source and shed their shadows as they fly. Those in shade fall first, while the bright fragments hang in the air longer.

*imagined · scene · reactive*<br>
Suggested methods — particles, shadows, lighting<br>
Controls — turn rate, hang time, shade bias

### Echo Burst

A second wave of smaller cubes falls from the same point a beat after the first burst. Each one is a half-size copy of the original cube, so the echoes shrink the further they drop.

*designed · object · once*<br>
Suggested methods — particles, time, instancing<br>
Controls — echo delay, size ratio, wave count

### Cube Halo

Fragments of a cube arrange themselves into a halo around one surviving cube and turn in a gentle loop. Each fragment pulses once before the halo collapses inward and begins again.

*imagined · object · loop*<br>
Suggested methods — particles, geometry, motion<br>
Controls — halo radius, spin rate, pulse count

## Chunk Loading

Show regions of a grid arriving, refining and leaving as the viewer moves through a voxel world.

### Border Fade-In

A chunk's edge is drawn first as a thin outline, then its cubes fill in from that edge inward. The seam between loaded and unloaded terrain stays visible for a moment before it blends away.

*designed · landscape · transition*<br>
Suggested methods — masking, depth, fields<br>
Controls — border width, fade speed, chunk size

### Columns Rise

Distant chunks appear as flat slabs and rise into full columns as the viewer approaches. Their tops lift in a rolling wave that runs from the nearest edge out to the horizon.

*designed · landscape · sustained*<br>
Suggested methods — displacement, animation, geometry<br>
Controls — rise height, column spacing, rise speed

### Ring of Arrival

A ring of chunks lights up outward around the camera as each one's data arrives. The ring pulses forward whenever the camera moves, then settles back into a steady halo.

*designed · landscape · loop*<br>
Suggested methods — fields, lighting, instancing<br>
Controls — ring radius, load speed, pulse width

### Frozen Outline Cache

An unloaded chunk freezes into a flat outline on the ground and keeps its last texture. When the viewer returns, the outline melts back into full cubes from its centre outward.

*designed · landscape · reactive*<br>
Suggested methods — decals, masking, texture<br>
Controls — outline weight, freeze delay, melt speed

### Level of Detail Seam

Coarse cubes from a distant chunk merge into a rough seam beside a finer neighbour. The seam smooths as the finer cubes arrive and the coarse blocks dissolve into their places.

*designed · landscape · transition*<br>
Suggested methods — geometry, displacement, masking<br>
Controls — coarse size, seam width, blend speed

### Corridor Streaming

A narrow corridor of chunks streams past the camera, each slab leaving a short trail as it slides out of view. The line of new chunks keeps pace with a steady walk.

*designed · scene · sustained*<br>
Suggested methods — motion, depth, trails<br>
Controls — corridor length, stream rate, trail fade

### Chunk That Remembers Weather

A chunk unloaded during rain keeps a faint memory of the storm. When the viewer comes back, the rain resumes where it left off and drifts over the cached cubes.

*imagined · landscape · loop*<br>
Suggested methods — time, data, color<br>
Controls — memory length, weather step, return delay

### Chunks Folded Into Each Other

Two neighbouring chunks fold through each other like pages and share cubes along the seam. Their overlap clears as the viewer steps back, and the folded pair lays flat again.

*imagined · planetary · transition*<br>
Suggested methods — geometry, depth, instancing<br>
Controls — fold angle, overlap count, fold speed

## Blocky Water and Lava

Show liquids spreading through a grid in steps, changing colour where they meet cooler or harder blocks.

### Stepped Spread

Water fills a flat grid one cell at a time, each step a shade darker than the cell it came from. The edge of the pool advances in square stairs rather than a smooth curve.

*designed · landscape · sustained*<br>
Suggested methods — fluids, color, displacement<br>
Controls — step height, flow speed, level count

### Blocky Waterfall

Water pours from a block ledge in a column of stacked cells, each cell tilting slightly as it leaves the lip. The column loops, its top refilling as the lower cells pass into the basin.

*designed · scene · loop*<br>
Suggested methods — fluids, animation, lighting<br>
Controls — fall height, column width, tile speed

### Lava Crust Tiles

A molten surface cools into square plates that tilt and split along their grid lines. Bright orange seams glow between the plates and dim slowly as the crust thickens.

*observed · landscape · sustained*<br>
Suggested methods — texture, lighting, decals<br>
Controls — plate size, glow depth, crack speed

### Water Meets Lava

Lava and water spread toward each other across a grid until they meet. Each contact cell turns into a dark glassy block, and the new edge stops the flow.

*designed · scene · transition*<br>
Suggested methods — fluids, color, feedback<br>
Controls — contact speed, obsidian tint, spread rate

### Corner Meniscus

Water fills a clear glass cube and climbs its inner corners in curved bands. Light bends through the bulge at each edge and wobbles the grid lines where the water lies closest to the glass.

*observed · object · sustained*<br>
Suggested methods — refraction, fluids, scattering<br>
Controls — corner radius, rise height, light bend

### Under-Grid Seep

Water seeps through a gap between cubes and spreads beneath the floor. It shows on the cube faces below as a pale wet band that slowly fades as the water drains away.

*designed · object · sustained*<br>
Suggested methods — fluids, decals, depth<br>
Controls — seep rate, gap width, band fade

### Water Through Walls

A wall of cubes lets water pass through its faces while keeping its shape. Each wall cube flashes with the passing current and leaves a darker stain once the flow has gone.

*imagined · scene · reactive*<br>
Suggested methods — fluids, volumes, fields<br>
Controls — wall permeability, flow speed, stain depth

### Lava That Picks a Corner

Lava in a cube flows toward whichever corner is hottest and pulses there. Each pulse pushes a thin glowing thread along the nearest edge before the thread sinks back into the mass.

*imagined · object · loop*<br>
Suggested methods — fluids, geometry, motion<br>
Controls — corner choice, pulse rate, cool delay

## Block-Light Propagation

Trace how light moves through empty cells, stops at solid cubes and steps down in brightness with distance from its source.

### Torch Stair Glow

A torch lights the cells around it, and each step outward loses one level of brightness. The glow ends in sharp square stairs instead of a smooth falloff.

*designed · scene · sustained*<br>
Suggested methods — lighting, fields, depth<br>
Controls — light reach, step drop, edge softness

### Light Under the Ledge

Light creeps around a solid cube one neighbouring cell at a time and fills the shaded cells in a stepped wave. The wave stops where the light level falls to zero.

*designed · scene · transition*<br>
Suggested methods — lighting, shadows, fields<br>
Controls — ledge depth, spread speed, fill delay

### Daylight Column Shaft

Daylight falls straight down through open cells and stops at the first solid cube, where the column ends in a sharp step of shadow. As the sun moves, the shaft tilts across the floor grid.

*observed · scene · loop*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — shaft width, sun angle, stop height

### Torch Flicker Refill

A flickering torch raises and lowers the light level in nearby cells with a short delay. Each cell follows the flame with a visible lag, so the pool of light appears to breathe.

*designed · scene · reactive*<br>
Suggested methods — lighting, time, fields<br>
Controls — flicker rate, refill delay, level count

### Window Glow Bleed

Light entering a glass cell passes into the room, dimmed by one step for each cell it crosses. The bright band fans out from the window until the far wall shows only a faint warm tint.

*designed · screen · transition*<br>
Suggested methods — lighting, compositing, color<br>
Controls — glass dimming, pane count, bleed speed

### Light Recalc Ring

Removing a block starts a ring of recalculated light that spreads outward through the grid. Cells inside the ring update first, while the outer cells keep their old brightness until the ring reaches them.

*designed · scene · reactive*<br>
Suggested methods — feedback, lighting, fields<br>
Controls — ring speed, removal size, fade width

### Shadows That Carry Warmth

Each shaded cell holds warmth from the last light it received and tints its neighbours faintly. Dark corners turn cool first, then the floor, as the stored heat drains away.

*imagined · scene · sustained*<br>
Suggested methods — lighting, fields, color<br>
Controls — warmth spread, shadow depth, fade rate

### Light That Walks the Seams

A thin light walks along the seams between cubes and turns each corner as it reaches it. Each lit seam dims behind the walker and leaves an outline of the path it traced.

*imagined · object · loop*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — seam speed, path length, step brightness

## Building Time-Lapses

Compress a construction into a readable sequence, showing layers, scaffolds and seasons as the structure grows.

### Foundation to Roof

A structure grows from its foundation to its roof across a compressed day. The sun crosses the sky as each layer appears in a single sweep, and every new layer casts a longer shadow.

*designed · object · sustained*<br>
Suggested methods — growth, time, shadows<br>
Controls — layer count, day length, sweep speed

### Scaffold Outline Fill

Thin scaffold lines mark where each cube will go before any cube appears. The outline then fills in cell by cell, starting from the corner where the builder first stood.

*designed · object · once*<br>
Suggested methods — decals, time, masking<br>
Controls — outline width, fill delay, scaffold count

### Layer Sweep Up

A horizontal sweep passes across the build from bottom to top, and each layer appears behind it. The sweep leaves a crisp edge that rises like a tide through the walls.

*designed · object · once*<br>
Suggested methods — masking, motion, time<br>
Controls — sweep speed, layer height, sweep edge

### Builder Trails

Small carriers walk paths across a site and set cubes down where each trail ends. Over time the trails fill in as rows of walls, then fade as the carriers walk away.

*designed · scene · sustained*<br>
Suggested methods — trails, instancing, time<br>
Controls — trail length, carry rate, trail count

### Season Sweep Build

A finished build is covered by snow and then by green grass in a fast run of seasons. Each season's colour creeps over the cube faces from the ground upward.

*designed · landscape · transition*<br>
Suggested methods — color, texture, time<br>
Controls — snow speed, grass spread, season count

### Sun Clock Shadows

A finished wall of cubes casts a shadow that sweeps across its neighbours as the sun crosses the sky. The shadow shortens at noon and stretches into long bars at dusk, then repeats each cycle.

*observed · landscape · loop*<br>
Suggested methods — shadows, lighting, time<br>
Controls — sun speed, wall height, shadow length

### Building That Grows Overnight

Over a single night, a small building grows outward from its doorway as new cubes push out of its walls. By morning the walls have doubled in height and first light falls on the new roof.

*imagined · scene · transition*<br>
Suggested methods — growth, time, instancing<br>
Controls — growth rate, night length, cube batch

### Time Folded Into a Cube

A block shows all of its build stages at once as nested shells, each one showing a different moment. The shells slide past one another in a loop, so the order can be read from the inside out.

*imagined · object · loop*<br>
Suggested methods — time, geometry, depth<br>
Controls — fold count, inner speed, layer gap

## Imagined Voxel Physics

Give cubes rules that no real material follows, then keep each rule legible with a clear starting state and a visible result.

### Inverted Gravity Cells

Cubes inside a marked zone reverse their fall and rise toward the ceiling in a steady column. When they touch the ceiling, they fuse into a new layer and stop moving.

*imagined · scene · transition*<br>
Suggested methods — motion, fields, geometry<br>
Controls — flip speed, gravity zone, settle delay

### Magnetic Cube Pull

Cubes with opposite polarity glow and drift toward each other across a short gap. They meet face to face and lock into a dense block that releases only when one is tapped.

*imagined · object · reactive*<br>
Suggested methods — fields, motion, lighting<br>
Controls — pull range, snap strength, polarity glow

### Elastic Column

A tall column of cubes compresses when pressed from the top and bounces back in stepped rebounds. Each cube stretches by only one grid step as the column springs back up.

*imagined · object · reactive*<br>
Suggested methods — displacement, geometry, motion<br>
Controls — squash ratio, spring rate, rebound count

### Heat Diffusion Stripes

A hot cube sends a wave of colour through its neighbours, one stripe per step. The stripes fade from red to blue and leave a cool ring wherever the heat has passed.

*imagined · landscape · sustained*<br>
Suggested methods — fields, color, feedback<br>
Controls — diffuse rate, stripe count, cool ring

### Cells Orbit a Core

A dense central cube holds a set of smaller cubes in tilted orbits. Each cube follows a path that crosses the grid planes and passes through the core's shadow once per turn.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — orbit tilt, ring count, core mass

### Stack Sag Under Load

A stack of cubes sags when a weight sits on top, each layer shifting by a fraction of a cell. The offset grows toward the base and returns to a straight column once the weight is lifted.

*observed · object · sustained*<br>
Suggested methods — displacement, geometry, shadows<br>
Controls — load weight, stack height, sag rate

### Phase Change Cubes

Cubes turn from solid stone to clear glass and then to mist over a sequence of timed phases. Each phase keeps the cube's outline while its surface changes colour and texture around it.

*imagined · object · transition*<br>
Suggested methods — color, texture, time<br>
Controls — melt rate, phase count, hold time

### Cube Sponge Tide

Cubes along a shore soak up water and swell by one grid step, then slowly release it as the tide goes out. The blocks keep their grid alignment even while their faces bulge.

*imagined · landscape · loop*<br>
Suggested methods — fluids, displacement, geometry<br>
Controls — tide height, sponge rate, return delay
