[All domains](../README.md) · [Source data](../domains/terrain.json) · [Contribution guide](../../CONTRIBUTING.md)

# Terrain and Geology

Follow the ground as it takes an imprint, sheds a surface, or folds a continent into the distance.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Soil and Clay](#soil-and-clay)
- [Sand and Dust](#sand-and-dust)
- [Caves and Mineral Chambers](#caves-and-mineral-chambers)
- [Faults and Folds](#faults-and-folds)
- [Lava and Volcanic Landforms](#lava-and-volcanic-landforms)
- [Snowfields and Land Ice](#snowfields-and-land-ice)
- [Weathering and Erosion](#weathering-and-erosion)
- [Impossible Landscapes](#impossible-landscapes)

## Soil and Clay

Show how loose earth, soft clay and brittle crusts yield to touch or change as they dry.

### Heel in Soft Clay

A heel presses a crescent of clay up behind it. As the foot rolls forward, the toes pull five short ridges out of the print.

*observed · body · reactive*<br>
Suggested methods — displacement, decals, animation<br>
Controls — heel depth, toe drag, rim height

### Crust over Loam

A dull patch of ground dimples under a fingertip, then gives way in flat chips. Dark crumbs tumble into the hollow between them.

*observed · object · once*<br>
Suggested methods — fracture, meshes, particles<br>
Controls — crust thickness, break radius, crumb size

### Curling Mud Tiles

Fine seams join into a network across a drying mudflat. The corners lift first, casting thin pointed shadows that spread along the edges.

*observed · scene · transition*<br>
Suggested methods — fracture, displacement, time<br>
Controls — tile span, drying rate, curl height

### Pebble in the Furrow

A dragged pebble pushes two banks of earth aside. Loose soil spills back behind it, nearly closing the groove wherever the pebble slows.

*observed · object · reactive*<br>
Suggested methods — displacement, particles, motion<br>
Controls — groove width, stone radius, bank slump

### Burrow Bump

A moving hump lifts the topsoil in short stops and starts. It comes to rest beneath a mound that grows by little spurts of loose dirt.

*observed · scene · once*<br>
Suggested methods — displacement, particles, shadows<br>
Controls — tunnel depth, hump speed, exit scatter

### Between Soil Grains

Under a descending load, crumbs rotate into gaps in a cutaway of soil. A chain of connected pores pinches off into small isolated pockets.

*inferred · micro · transition*<br>
Suggested methods — meshes, fields, animation<br>
Controls — load depth, grain roughness, pore size

### Contour Brush

A brush stroke builds a bank of soil in level steps. Rings appear as each new terrace rises, then merge where adjacent strokes overlap.

*designed · scene · reactive*<br>
Suggested methods — fields, displacement, masking<br>
Controls — brush radius, terrace step, edge softness

### An Acre of Echoes

One footprint appears again a pace ahead, then in larger copies across the field. The last print sinks deep enough to leave a valley with five rounded bays.

*imagined · landscape · reactive*<br>
Suggested methods — decals, displacement, time<br>
Controls — echo spacing, print scale, delay per row

## Sand and Dust

Give individual grains, dunes and patches of settled dust distinct ways to flow, slide and collect.

### Angle of Rest

Sand piles into a cone beneath a thin falling stream. Narrow slides take turns running down its sides, briefly flattening the tip.

*observed · object · sustained*<br>
Suggested methods — particles, displacement, fields<br>
Controls — feed rate, slide angle, grain size

### Handful of Beach

Sand drains between opening fingers in separate strands. The last damp clump balances on a knuckle before splitting in two.

*observed · body · once*<br>
Suggested methods — particles, meshes, animation<br>
Controls — finger gap, grain clumping, release time

### Dust under the Mat

The corner of a woven mat snaps up. Dust rolls out in a low puff, revealing clean bands where the weave touched the ground.

*observed · scene · once*<br>
Suggested methods — particles, volumes, decals<br>
Controls — lift speed, dust load, fringe width

### Leeward Slip

A small notch opens along a dune crest. Sand slides down the steep face in a widening fan and leaves a soft scallop at the top.

*observed · landscape · once*<br>
Suggested methods — displacement, particles, shadows<br>
Controls — crest length, slip width, runout distance

### Ripple Migration

A train of sand ripples advances past a fixed stone. Each ridge forks around it, leaving a short stretch of flat sand in its wake.

*inferred · scene · loop*<br>
Suggested methods — procedural, displacement, time<br>
Controls — ripple spacing, drift rate, crest asymmetry

### Shaken Gravel

Each jolt drops fine grit between larger stones in a shallow tray. A striped pebble buried at the bottom slowly works its way to the surface.

*observed · object · reactive*<br>
Suggested methods — instancing, motion, particles<br>
Controls — shake amplitude, grain ratio, settling time

### Singing Sand Table

A musical note gathers sand into thin stationary lines on a vibrating slab. Changing pitch breaks the pattern into hopping grains that settle along new curves.

*designed · scene · reactive*<br>
Suggested methods — audio, fields, particles<br>
Controls — pitch range, node width, hop height

### The Last Grain Up

A dimple grows in a dune as grains spiral upward into an upside-down cone. One grain crosses the narrow gap between the tips and the two piles trade places.

*imagined · scene · loop*<br>
Suggested methods — particles, fields, time<br>
Controls — funnel height, orbit count, return delay

## Caves and Mineral Chambers

Reveal hidden spaces through changing light, exposed cross sections and slow mineral growth.

### Raking the Cave Wall

A low beam travels along a cave wall. Tiny pits stretch into long shadows, then switch sides as the light passes each ridge.

*observed · body · reactive*<br>
Suggested methods — lighting, shadows, displacement<br>
Controls — beam width, relief depth, light angle

### Two Spires Meet

A mineral spike descends from a cave roof as a blunt tower rises below. Pale bands wrap around their meeting point until a single column spans the chamber.

*inferred · scene · transition*<br>
Suggested methods — growth, geometry, time<br>
Controls — ceiling rate, floor rate, layer thickness

### Gypsum Flowers

Thin mineral blades push out of a crack in a cave wall. Each curls back as it lengthens, opening space for another blade in the center.

*inferred · object · sustained*<br>
Suggested methods — growth, ribbons, instancing<br>
Controls — petal width, tip curl, sprout spacing

### Inside the Nodule

A plain stone parts along an uneven seam. A line of glints runs around the widening gap and reveals two bowls lined with crystals.

*observed · object · once*<br>
Suggested methods — fracture, meshes, reflection<br>
Controls — split width, crystal length, facet roughness

### The Hill Goes Hollow

In a cutaway hill, hairline joints widen into winding passages. Two passages meet beneath a ridge, leaving a slender rock bridge across the new chamber.

*inferred · landscape · transition*<br>
Suggested methods — sdf, noise, masking<br>
Controls — joint spacing, passage width, cut depth

### Stone Drapery

A light moves behind thin curtains of calcite. Overlapping folds stay dark while translucent bands turn luminous in sequence along the scalloped hem.

*observed · scene · sustained*<br>
Suggested methods — lighting, scattering, geometry<br>
Controls — fold spacing, band width, light travel

### Cavern Sounding

A pulse expands from a tap on the cave floor. Bright outlines linger on ledges it touches, tracing a shaft climbing out of sight overhead.

*designed · scene · reactive*<br>
Suggested methods — fields, depth, compositing<br>
Controls — pulse speed, outline width, trace life

### The Wandering Geode

A crystal chamber travels sideways through solid rock. Facets grow from the wall ahead, pass along the ceiling, and knit into plain stone behind.

*imagined · scene · loop*<br>
Suggested methods — sdf, growth, displacement<br>
Controls — cavity radius, travel speed, facet length

## Faults and Folds

Trace the movement of rock layers as crust stretches, buckles, slips or rebounds.

### Offset Ridge

A break races across a bare plateau, shifting one side past the other. A straight ridge ends abruptly and resumes farther along the break.

*inferred · landscape · once*<br>
Suggested methods — displacement, fracture, particles<br>
Controls — slip distance, rupture speed, break width

### Pleats in Limestone

Alternating beds of limestone and shale bow into long folds. The central fold tightens until its upper limb hangs over the valley beside it.

*inferred · landscape · transition*<br>
Suggested methods — meshes, displacement, time<br>
Controls — fold spacing, compression, bed thickness

### Sinking Staircase

A stretched plateau splits into long blocks. They tilt and drop toward the center in succession, leaving facing staircases along a flat valley floor.

*inferred · landscape · once*<br>
Suggested methods — fracture, geometry, animation<br>
Controls — block width, drop height, tilt angle

### Stacked Sheets

A strip of bedrock slides up a buried ramp and over the beds ahead. A second strip follows beneath it, repeating the same striped sequence higher on the slope.

*inferred · landscape · sustained*<br>
Suggested methods — meshes, animation, masking<br>
Controls — ramp angle, slip rate, sheet count

### Ground in Passing

Opposing rock faces slide past in close section. Protruding grains catch, splinter and roll between the faces until a fine crushed seam separates them.

*inferred · micro · sustained*<br>
Suggested methods — fracture, particles, motion<br>
Controls — grain hardness, slip speed, gap width

### Rebound after Ice

A thick ice sheet shrinks away from a shallow basin. The bedrock remains bowed for a beat, then slowly rises while a raised outer rim settles.

*inferred · landscape · transition*<br>
Suggested methods — displacement, time, shadows<br>
Controls — ice retreat, basin width, rebound lag

### Strain Ruler

Paired rows of ticks appear across a fault as the ground bends. The marks turn bright where they drift apart and fade as the strain eases.

*designed · scene · reactive*<br>
Suggested methods — decals, fields, color<br>
Controls — tick spacing, stretch threshold, fade time

### The Turning Plate

A continent lifts along a fault like a hinged lid. A second mountain range hangs from its underside and casts an expanding shadow across the exposed basin.

*imagined · planetary · once*<br>
Suggested methods — geometry, animation, shadows<br>
Controls — plate span, hinge angle, turn duration

## Lava and Volcanic Landforms

Show how moving lava acquires a skin and how cooling or subsidence changes the shape of volcanic ground.

### Ropes of Basalt

A dark skin gathers on a moving sheet of lava. The center overtakes the edges, bunching the skin into curved ropes that stiffen in place.

*observed · object · sustained*<br>
Suggested methods — fluids, displacement, texture<br>
Controls — skin thickness, flow speed, fold spacing

### Clinker Front

Sharp black blocks roll down the face of a creeping lava flow. Bright gaps open behind them before the advancing mass buries the fallen blocks.

*observed · scene · sustained*<br>
Suggested methods — meshes, particles, lighting<br>
Controls — block size, front speed, gap brightness

### Lake of Rafts

Broad plates drift across a lava lake with narrow glowing seams between them. A plate tips under its neighbor, exposing a bright patch that gradually darkens.

*observed · landscape · loop*<br>
Suggested methods — fracture, fields, lighting<br>
Controls — raft size, drift speed, overturn rate

### A Window in the Tube

Through a hole in a dark lava field, a bright current slides beneath the crust. Each passing swell lights the jagged underside of the opening.

*observed · scene · sustained*<br>
Suggested methods — fluids, lighting, shadows<br>
Controls — opening width, channel depth, surge interval

### Basalt Colonnade

Polygonal cracks spread across a cooling lava bed. A side view follows the seams downward as they divide the thick slab into tightly packed columns.

*inferred · landscape · transition*<br>
Suggested methods — fracture, procedural, time<br>
Controls — column width, cooling depth, joint irregularity

### Dome in Slow Motion

A stony dome swells inside a crater. Its brittle surface opens into broad scales, shedding small fans of rubble that collect around the base.

*inferred · landscape · sustained*<br>
Suggested methods — displacement, fracture, particles<br>
Controls — uplift rate, dome width, shell strength

### The Crater Drops

An almost closed ring of cracks crosses a volcanic summit. The center sinks in uneven steps, leaving tilted terraces around the wall of a broad caldera.

*inferred · landscape · once*<br>
Suggested methods — fracture, animation, shadows<br>
Controls — ring radius, drop depth, block tilt

### Between the Beds

In a cliff cutaway, a bright seam climbs through horizontal beds, then spreads sideways between two layers. Its edges darken inward until a black shelf remains.

*inferred · scene · transition*<br>
Suggested methods — geometry, masking, lighting<br>
Controls — feeder width, spread rate, cooling lag

## Snowfields and Land Ice

Shape snow underfoot and show how frost, drifting snow and glacial movement leave marks on land.

### Print in Powder

A boot sinks through powder, leaving a steep blue hollow. As it lifts, crystals spill off the sole and soften the sharp tread marks below.

*observed · body · reactive*<br>
Suggested methods — displacement, particles, decals<br>
Controls — sink depth, powder depth, edge collapse

### Snow Roller

A loose flap of snow peels from a slope and rolls downhill, collecting layers. It tips onto one end and reveals a hollow core.

*observed · scene · once*<br>
Suggested methods — geometry, growth, trails<br>
Controls — roll speed, strip width, core radius

### Needle Ice

Fine ice needles rise together beneath damp soil, lifting small caps of earth. The tallest clusters bend outward and drop their caps into the gaps.

*inferred · object · transition*<br>
Suggested methods — growth, instancing, displacement<br>
Controls — needle length, cluster spacing, soil lift

### Sun Cups

Shallow dents multiply across a bright snow patch. Their centers sink faster than their edges until a web of sharp white rims separates deep rounded cups.

*inferred · scene · transition*<br>
Suggested methods — fields, displacement, lighting<br>
Controls — cup spacing, hollow depth, rim width

### Cornice Lip

Thin shelves of snow build outward beyond a rocky ridge. The leading edge curls under its own weight and draws a dark line across the shaded slope.

*inferred · landscape · sustained*<br>
Suggested methods — growth, displacement, shadows<br>
Controls — overhang length, crest radius, layer depth

### Glacier over a Step

A glacier stretches over a buried ledge. Crosswise cracks widen into blue slots above the drop and squeeze shut as the ice reaches flatter ground.

*inferred · landscape · sustained*<br>
Suggested methods — displacement, fracture, motion<br>
Controls — bed step, ice speed, crack spacing

### Moraine Junction

Two glaciers meet at the foot of a rocky spur. Strips of debris along their touching edges join into one dark stripe curving down the combined glacier.

*inferred · landscape · transition*<br>
Suggested methods — trails, fields, time<br>
Controls — tributary speed, debris width, bend radius

### Snow Remembers Summer

Each footfall opens a clean-edged window through deep snow onto sunlit summer ground. The windows join into a path, then fill from the oldest print forward.

*imagined · scene · reactive*<br>
Suggested methods — masking, displacement, decals<br>
Controls — reveal radius, summer depth, refill delay

## Weathering and Erosion

Carve distinctive landforms by removing grains, peeling rock layers and shifting loose debris over time.

### Capstone Pedestal

A soft ridge recedes around a hard slab. A narrow pillar emerges beneath the slab, preserving a small patch of the original hilltop high above the plain.

*inferred · landscape · transition*<br>
Suggested methods — displacement, masking, time<br>
Controls — cap width, wear rate, neck width

### Honeycomb Sandstone

Pinpricks deepen in a sandstone face. Their interiors widen behind small openings until neighboring cavities meet and leave a honeycomb of thin stone walls.

*inferred · object · sustained*<br>
Suggested methods — sdf, noise, growth<br>
Controls — pit spacing, cavity depth, wall thickness

### Granite Peels

A curved seam opens near the crown of a granite dome. A broad sheet pulls away along the curve and slides down, exposing a smoother surface beneath.

*inferred · scene · once*<br>
Suggested methods — fracture, meshes, shadows<br>
Controls — sheet thickness, split length, peel angle

### A Stone on Scree

One skipping stone dislodges small clusters of scree at each bounce. The clusters slide together into a narrow tongue that stops just short of the stone.

*observed · scene · once*<br>
Suggested methods — particles, motion, trails<br>
Controls — bounce height, slope angle, loose depth

### Glacial Polish

Dark grit embedded in moving ice scores parallel lines across bedrock. As the ice recedes, a traveling reflection reveals smooth polished bands between the grooves.

*inferred · object · transition*<br>
Suggested methods — displacement, texture, reflection<br>
Controls — grit spacing, groove depth, polish width

### Retreating Divide

Seen from above, branching gullies eat backward into a bare ridge. Two tips reach the crest first and cut low saddles into its outline.

*inferred · landscape · sustained*<br>
Suggested methods — fields, displacement, procedural<br>
Controls — gully spacing, retreat rate, branch angle

### Window in the Fin

Hollows deepen on opposite faces of a sandstone fin. A pinhole of daylight connects them, then opens into a broad arch framing the plain beyond.

*inferred · landscape · transition*<br>
Suggested methods — sdf, displacement, lighting<br>
Controls — fin thickness, opening height, arch span

### Field of Keels

Shallow parallel grooves deepen across a desert plain. The surviving ridges taper to long points downwind, casting shadows like a fleet of overturned boats.

*inferred · landscape · transition*<br>
Suggested methods — fields, displacement, shadows<br>
Controls — abrasion angle, groove spacing, tail length

## Impossible Landscapes

Break the usual rules of distance, solid ground and scale while keeping a traveler oriented.

### The Overhead Trail

A path climbs around a cliff and curves overhead. Looking up reveals the soles of the walker's own boots completing each step a moment early.

*imagined · body · loop*<br>
Suggested methods — camera, geometry, depth<br>
Controls — trail pitch, loop length, seam distance

### The Folded Horizon

The far edge of a plain rolls toward the viewer like a carpet. Distant hills ride over the curl and settle within walking distance.

*imagined · landscape · transition*<br>
Suggested methods — geometry, displacement, camera<br>
Controls — fold radius, horizon height, unroll speed

### A Valley in Each Stone

The camera descends toward a pebble on a valley floor. Its surface resolves into the same valley, complete with another pebble beneath the descending viewpoint.

*imagined · micro · loop*<br>
Suggested methods — camera, geometry, procedural<br>
Controls — zoom rate, repeat scale, stone spacing

### Trading Heights

A tapped summit sinks as its shadow swells into a mountain of equal size. The new peak stops growing just as the old one becomes a crater.

*imagined · landscape · reactive*<br>
Suggested methods — fields, displacement, shadows<br>
Controls — exchange radius, wave speed, height gain

### The Moving Pass

A notch in a mountain wall follows a traveler moving along its base. On each side, matching layers of rock part ahead and close gently behind.

*imagined · landscape · reactive*<br>
Suggested methods — sdf, geometry, motion<br>
Controls — pass width, lead distance, closing delay

### Suspended Strata

A canyon wall separates into floating shelves from the top down. Stripes of daylight sweep across the floor as the shelves trade places and settle in reverse geological order.

*imagined · scene · once*<br>
Suggested methods — meshes, animation, shadows<br>
Controls — layer gap, lift delay, drift distance

### The Long Way Across

As a walker steps over a crack, it widens into a canyon in both directions. Only the stretch between their boots stays narrow until the trailing foot lifts.

*imagined · scene · reactive*<br>
Suggested methods — camera, distortion, geometry<br>
Controls — stride length, stretch ratio, anchor width

### Borrowed Ground

Flat stones lift from the path behind a walker, sail past on either side, and fit together ahead. An empty trench follows exactly three steps behind.

*imagined · scene · reactive*<br>
Suggested methods — meshes, fields, animation<br>
Controls — tile size, flight arc, landing lead
