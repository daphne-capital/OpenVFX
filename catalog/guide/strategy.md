[All domains](../README.md) · [Source data](../domains/strategy.json) · [Contribution guide](../../CONTRIBUTING.md)

# Strategy Maps and Fog of War

Reveal unexplored ground, mark selected units and territory edges, preview placements, and show resource flows and tech unlocks as readable map overlays.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Fog of War Reveal](#fog-of-war-reveal)
- [Selection Rings](#selection-rings)
- [Territory Borders](#territory-borders)
- [Build Placement Ghosts](#build-placement-ghosts)
- [Minimap Pings](#minimap-pings)
- [Resource Flows](#resource-flows)
- [Tech Tree Unlocks](#tech-tree-unlocks)
- [Imagined Strategic Overlays](#imagined-strategic-overlays)

## Fog of War Reveal

Clear unexplored ground as units advance, let explored shrouds fade back and show what memory still holds.

### Scout Sweep

A scout's circle of light peels the dark away from a grassy valley. Behind it the terrain stays dim but remembered, and the edge of the reveal softens into gray.

*designed · screen · sustained*<br>
Suggested methods — masking, fields, feedback<br>
Controls — sweep radius, edge softness, memory fade

### Mist Burns Off

Morning mist lifts from a river valley as the sun climbs over the ridge. Ridges appear first along their sunlit faces, and the hidden village slowly takes shape below the fading white.

*observed · landscape · transition*<br>
Suggested methods — fluids, masking, lighting<br>
Controls — burn rate, valley depth, sun angle

### Shroud Memory

A unit leaves a sector and the revealed map dims to a cool blue shroud. Faint outlines of old buildings stay visible, each one drifting back toward gray as time passes.

*designed · screen · reactive*<br>
Suggested methods — fields, color, trails<br>
Controls — memory length, shroud tint, return speed

### Sensor Ping Reveal

A sonar ping rolls out from a watchtower as a bright ring over the dark map. Each ring uncovers a patch of ground for a moment, then the patch falls back into shadow.

*designed · screen · once*<br>
Suggested methods — sprites, trails, lighting<br>
Controls — ping radius, ring count, fade time

### Ground That Forgets

Plains dissolve into a pale grid as the land forgets the last army that crossed it. Each forgotten hillside slowly ripples and flattens until only the road keeps its old shape.

*imagined · landscape · transition*<br>
Suggested methods — time, masking, displacement<br>
Controls — forget rate, ripple spread, ground age

### Foot Patrol Lamp

A lone soldier walks through a valley and carries a lamp that clears the fog only in front of the boots. Behind the soldier the trail of cleared ground closes slowly like a tide.

*designed · body · loop*<br>
Suggested methods — lighting, masking, trails<br>
Controls — lamp radius, stride length, trail fade

### Vision Cone Spill

A unit turns and its vision cone swings across the fog in a hard-edged wedge. Where the cone crosses an old shroud, the dark boundary bends sharply and the revealed ground stays lit.

*designed · screen · reactive*<br>
Suggested methods — fields, masking, geometry<br>
Controls — cone angle, spill width, edge hardness

### Fog Tidal Return

Every evening a gray tide rises from the lowlands and buries the revealed roads. Each morning it recedes in a single slow breath, leaving a shoreline of tree crowns standing in dew.

*imagined · landscape · loop*<br>
Suggested methods — fluids, time, depth<br>
Controls — tide period, surge height, pool depth

## Selection Rings

Mark chosen units with rings that pulse, stack and track motion without hiding the units they select.

### Ring Blooms Open

A single click opens a thin ring beneath a soldier's boots. The ring grows from a point to full size in a quick flare, then settles into a steady outline.

*designed · object · once*<br>
Suggested methods — sprites, animation, color<br>
Controls — ring radius, bloom time, stroke width

### Stacked Halo Group

Dragging a box across a squad fills each unit with a ring that stacks in depth. Rings from distant troops slide forward toward the camera as the selection grows larger.

*designed · scene · reactive*<br>
Suggested methods — instancing, depth, color<br>
Controls — halo spacing, group tilt, ring count

### Ring Under Shadow

A tree canopy passes over a selected tank and the ring beneath it dims to a soft outline. The ring keeps its color under the shade but loses its bright inner halo.

*designed · scene · sustained*<br>
Suggested methods — shadows, masking, lighting<br>
Controls — ring brightness, occlusion depth, contact shadow

### Group Pulse Beat

A selected squad's rings pulse together on a slow beat, flaring at the same instant. A stray unit lags a half beat behind, and its ring stutters until it rejoins the rhythm.

*designed · screen · loop*<br>
Suggested methods — animation, color, time<br>
Controls — pulse period, beat lag, lag tint

### Ring That Hears Orders

A spoken command makes a unit's selection ring ripple like a stone dropped in still water. The waves carry the order outward and the ring tightens into the shape of the chosen action.

*imagined · object · reactive*<br>
Suggested methods — audio, animation, sprites<br>
Controls — voice gain, ripple speed, ring wobble

### Ring Grows Wings

A selection ring sheds its outline and unfolds into a pair of pale ribbons that flutter outward. The ribbons carry the unit's outline up into the air, then fold back into a ring above its head.

*imagined · object · transition*<br>
Suggested methods — ribbons, animation, motion<br>
Controls — wing span, feather count, lift speed

### Tethered Ring Chain

Linked selection rings hang between a squad like beads on an invisible string. A tug on the lead unit draws the chain taut, and each link thickens for a moment as it passes.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, instancing, depth<br>
Controls — tether slack, link count, chain speed

### Ring Shatters on Loss

When a selected unit falls, its ring cracks into segments that drift apart. The pieces fade one by one, and the empty spot where the unit stood keeps a faint dotted outline.

*designed · object · once*<br>
Suggested methods — fracture, particles, color<br>
Controls — shatter count, fade time, ghost dots

## Territory Borders

Draw claimed land with edges that shift as control changes, blend where rival claims meet and mark contested frontiers.

### Border Line Draws In

A new border creeps across a green map from a fortress outward. The thin line bends around each hill and forks where two rivers meet, then glows steadily along the new frontier.

*designed · landscape · once*<br>
Suggested methods — sprites, geometry, animation<br>
Controls — draw speed, line width, corner count

### Contested Edge Blend

Where two empires' borders overlap, their colors fade into a striped seam that flickers. The seam narrows as one side pushes forward and finally settles into a single solid tint.

*designed · landscape · reactive*<br>
Suggested methods — color, fields, compositing<br>
Controls — blend width, claim ratio, flicker rate

### Watershed Border Map

A border settles along a watershed as rain runs down both slopes. Each drop traces a faint blue route toward the rivers, and the border glows where the ridge line divides the flow.

*inferred · landscape · sustained*<br>
Suggested methods — fluids, color, depth<br>
Controls — flow rate, ridge height, catchment size

### Border Post Bloom

A border post lights up as the flag is raised and a ring of pale light spreads across the map. Each neighboring post answers with a smaller flare, and the claimed patch lights up tile by tile.

*designed · landscape · once*<br>
Suggested methods — sprites, lighting, animation<br>
Controls — post count, bloom radius, flare time

### Dashed Frontier Patrol

A dashed border line marches slowly around a region, each dash moving forward one step at a time. Where a patrol passes, a dash bursts brighter and then drops back into the steady march.

*designed · screen · loop*<br>
Suggested methods — motion, color, animation<br>
Controls — dash length, march speed, gap width

### Border Woven in Thread

Claimed land is stitched together by threads that run from one fort to the next. When the last thread closes, the threads knot into a border and the open ground between them turns the claimant's color.

*imagined · landscape · transition*<br>
Suggested methods — ribbons, meshes, motion<br>
Controls — weave density, thread count, knot speed

### Borders That Drift Overnight

Across a planet-sized map, borders wander a little each night and return by dawn. The wandering lines leave pale tracks across the continents, and each track fades as the sun rises above the seam.

*imagined · planetary · loop*<br>
Suggested methods — time, fields, color<br>
Controls — drift rate, night length, boundary tint

### Hinge of Two Realms

Two territories are drawn as pages that fold along a shared border. As the page turns, each map keeps its own colors on its side and the crease vanishes into a single sheet.

*imagined · screen · transition*<br>
Suggested methods — compositing, masking, depth<br>
Controls — hinge width, fold angle, overlap depth

## Build Placement Ghosts

Preview structures before they are placed, showing footprints, validity and reach as translucent forms that settle into place.

### Ghost Footprint Snap

A translucent barracks follows the cursor and snaps onto a grid square with a short click of light. The outline sharpens, the ghost fills in with solid color and the faint footprint disappears.

*designed · object · once*<br>
Suggested methods — sprites, masking, animation<br>
Controls — snap speed, outline width, fade time

### Placement Validity Halo

A ghost building drifts over the valley and its halo turns green wherever the ground is clear. Over a steep slope the halo shifts to red and the ghost's edges crack into a warning pattern.

*designed · scene · reactive*<br>
Suggested methods — color, sprites, lighting<br>
Controls — halo radius, tint strength, check delay

### Reach Cone Preview

A ghost watchtower projects a fan of reach over the hills, and the fan bends where ridges block its line. Behind each ridge the fan ends in a crisp shadow, so the player sees what the tower can cover.

*designed · landscape · sustained*<br>
Suggested methods — geometry, fields, depth<br>
Controls — cone range, cone spread, terrain cut

### Stacked Ghost Lineup

Several ghost walls line up along a road in translucent copies, each one slightly offset. The copies brighten where they share a grid cell and dim when they cover empty ground.

*designed · scene · sustained*<br>
Suggested methods — instancing, sprites, depth<br>
Controls — row spacing, ghost alpha, lineup tilt

### Blueprint Line Draw

A blueprint outline is drawn in thin white strokes over the terrain, one wall at a time. Corners light up first, then the straight runs fill in until the ghost plan covers the whole footprint.

*designed · screen · transition*<br>
Suggested methods — typography, sprites, motion<br>
Controls — line speed, corner count, ink width

### Ghost That Remembers Foundations

A ghost house lingers over the ground where an older house once stood and copies the old stones onto the grass. Moving the cursor away wipes the imprint, and the stones sink back beneath the soil.

*imagined · object · reactive*<br>
Suggested methods — time, feedback, decals<br>
Controls — memory depth, ghost age, imprint strength

### Ghost Plan Breathes

A translucent keep swells and shrinks like a lung, lifting its walls a little higher with each breath. At each peak the ghost throws a long shadow across the grid.

*imagined · object · loop*<br>
Suggested methods — volumes, growth, shadows<br>
Controls — breath period, wall height, shadow stretch

### Plans That Fold Into Place

A flat sheet of ghost walls folds upward from the ground until it becomes a full fortress. Each crease locks with a faint click of light, and the finished walls cast their first real shadows.

*imagined · landscape · transition*<br>
Suggested methods — geometry, displacement, motion<br>
Controls — fold count, lift height, settle time

## Minimap Pings

Send brief alerts to a map overview with shapes that show location, urgency and direction without hiding the main view.

### Ping Ring Radiate

A red pulse bursts from a point on the minimap and sends three rings across the map. Each ring thins as it grows and vanishes at the edge, leaving a dot that holds its place for a moment.

*designed · screen · once*<br>
Suggested methods — sprites, animation, color<br>
Controls — ring count, radiate speed, ping fade

### Attack Ping Arrow

An attack alert on the minimap begins as a point and stretches into an arrow aimed at the threatened base. The arrow slides in from the rim, sticks to its target and shrinks into a steady marker.

*designed · screen · transition*<br>
Suggested methods — sprites, motion, trails<br>
Controls — arrow length, travel speed, settle time

### Ping Through Shroud

A ping sent into unexplored ground punches a small pale hole in the minimap's dark shroud. The hole stays open only while the ping lasts, then the shroud seals over it from the edges inward.

*designed · screen · reactive*<br>
Suggested methods — masking, fields, lighting<br>
Controls — shroud cut, pulse width, reveal time

### Urgent Pulse Cadence

A ping that marks a fire in the base beats faster the longer it goes unanswered. Its color slides from amber to red while the rhythm tightens, then the beats slow again once a unit responds.

*designed · screen · loop*<br>
Suggested methods — animation, color, time<br>
Controls — cadence rate, urgency shift, pulse count

### Rally Ping Trail

A rally point sends a line of small beacons that hop across the map from the camp to a chosen hill. Each beacon lands with a brief glow, and the line of glows settles into a dotted route.

*designed · screen · transition*<br>
Suggested methods — trails, motion, sprites<br>
Controls — trail length, hop count, arrival speed

### Ping Echo Layers

A ping on a stacked minimap spreads through a series of transparent overlays, each layer repeating the signal a little later than the one above. The echoes fade in order, the deepest layer glowing last before the cycle restarts.

*imagined · abstract · loop*<br>
Suggested methods — time, depth, sprites<br>
Controls — echo delay, layer depth, echo count

### Ping That Sings Its Way

Each ping on the minimap plays a short note and trails a ribbon of colored light in the same pitch. Higher notes arc steeply over the terrain while low notes skim the rim before landing on the target.

*imagined · screen · reactive*<br>
Suggested methods — audio, ribbons, motion<br>
Controls — note pitch, ribbon count, flight speed

### Radar Sweep Blip

A rotating radar arm passes over a coastline and each return leaves a bright blip that fades behind it. The blips sit where the arm last touched a boat, glowing softly until the next sweep.

*observed · landscape · loop*<br>
Suggested methods — sprites, lighting, fields<br>
Controls — sweep speed, blip fade, arm length

## Resource Flows

Show income moving between sources, roads and storage as streams whose width and speed reveal supply, demand and bottlenecks.

### Gold Stream Along Road

Gold particles move along a road from a mine to the capital in a steady stream. The stream widens where the road is wide and narrows through a mountain pass, with the flow pooling briefly at the gate.

*designed · landscape · sustained*<br>
Suggested methods — particles, motion, color<br>
Controls — stream width, flow speed, road curve

### Bottleneck Backup Glow

When a granary gate jams, supply lines behind it thicken and their color deepens to amber. Each blocked stream bulges like a dammed river until the gate opens and the bulges drain in a single rush.

*designed · scene · reactive*<br>
Suggested methods — fields, color, feedback<br>
Controls — choke width, backlog glow, drain rate

### Storage Tank Fill Pulse

A storage tank fills from a pipe in a slow wave that rises and falls with each delivery. Its surface shimmers when the inflow is steady and goes flat when the tank is full.

*designed · object · loop*<br>
Suggested methods — fluids, color, lighting<br>
Controls — fill level, pulse period, inflow rate

### Trade Route Caravans

Small caravan icons travel the trade routes in a looping line, each one leaving a faint trail of cargo light. When a route is cut, its caravans turn back and pile up at the nearest city gate.

*designed · landscape · loop*<br>
Suggested methods — instancing, motion, trails<br>
Controls — caravan count, route spacing, cargo glow

### River Surplus Spill

A reservoir overtops its dam at the lowest point and a glassy sheet of water slides down the spillway. The overflow widens into the river below and bends the reeds it touches.

*observed · landscape · sustained*<br>
Suggested methods — fluids, depth, refraction<br>
Controls — spill height, crest width, surface tint

### Resources Flow Uphill

Supplies climb a hill against gravity when the city below is starving, flowing up a ribbon of silver light. As the hunger eases the ribbon sinks back, and the flow slides down into the valley again.

*imagined · landscape · reactive*<br>
Suggested methods — ribbons, motion, time<br>
Controls — climb angle, ribbon width, sink rate

### Coin Tide Between Cities

Between distant cities, a tide of coins rolls across the planet in a loop that follows the wind. Each coin glints as it passes a port, and the whole current swells when a storm bends it toward the poles.

*imagined · planetary · loop*<br>
Suggested methods — particles, fields, depth<br>
Controls — tide period, coin size, current spread

### Veins Pulse Through Bedrock

Glowing ore veins run through the bedrock beneath a mining town and pulse with the rate of extraction. Each heavy shipment sends a bright wave up the veins, which branch into roots that reach the surface.

*imagined · landscape · loop*<br>
Suggested methods — lighting, growth, depth<br>
Controls — vein count, pulse rate, root depth

## Tech Tree Unlocks

Reveal research branches, unlocked abilities and prerequisite links as nodes that light up in a logical order.

### Node Lights in Sequence

A researched node flares in gold and sends a chain of light along each prerequisite line. Each linked node flickers on in turn until the whole branch glows, ending with a single bright pulse at the top.

*designed · screen · once*<br>
Suggested methods — lighting, sprites, motion<br>
Controls — node count, chain speed, glow radius

### Locked Branch Frost

Locked branches of the tech tree are covered in a pale frost that hides their names. As each prerequisite completes, the frost melts from its edges and the branch's labels slowly come into view.

*designed · screen · sustained*<br>
Suggested methods — masking, texture, color<br>
Controls — frost density, melt speed, label fade

### Unlock Flash Burst

A completed tech node bursts open in a small flash and throws sparks that land around the nearby nodes. The sparks melt into faint lines that connect the new unlock to the buildings it enables.

*designed · object · once*<br>
Suggested methods — particles, lighting, sprites<br>
Controls — spark count, flash size, line fade

### Prerequisite Thread Weave

Thin threads stretch between the nodes of a research tree, each one pulled tight as its prerequisite completes. The slack threads stiffen into straight lines and the tree settles into a clean diagram.

*designed · scene · transition*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — thread width, weave count, slack amount

### Research Progress Ring

A circular progress ring fills around a research node as points are invested. Its inner edge brightens at each milestone, and the ring pauses briefly at the halfway mark before filling the last arc.

*designed · screen · sustained*<br>
Suggested methods — geometry, color, animation<br>
Controls — ring thickness, fill speed, pause point

### Research Tree Blooms

A bare tree of technologies sprouts a new branch while the map sleeps. Each node opens as a small flower that closes again at sunrise, leaving a seed of light behind.

*imagined · landscape · once*<br>
Suggested methods — growth, color, instancing<br>
Controls — bloom count, branch length, petal tint

### Ideas Pour Through Roots

Completing a discovery pours a glowing liquid down the trunk of the tree and into its roots. The liquid returns up as a fresh branch, and each finished branch gives a brief echo to the nodes above.

*imagined · scene · reactive*<br>
Suggested methods — fluids, trails, feedback<br>
Controls — root flow, trail width, return delay

### Unlock Crystal Lattice

A tech node grows into a clear crystal lattice that splits the light from its gate into bands of color. Each facet lights up as a new building becomes available, until the crystal seals with one pale flash.

*imagined · micro · transition*<br>
Suggested methods — geometry, refraction, lighting<br>
Controls — lattice size, facet count, refraction index

## Imagined Strategic Overlays

Imagined overlays that reshape the map itself, such as tides of influence, shifting weather of control and visible lines of foresight.

### Influence Tide Map

Influence spreads across a continent like a slow tide, rising over the coast and ebbing back inland on a daily cycle. Where two tides meet, the water-colored sheen folds into a braided pattern that dissolves into the next wave.

*imagined · planetary · loop*<br>
Suggested methods — fluids, fields, color<br>
Controls — tide period, wave height, tint depth

### Control Weather Front

A front of control moves across the map like weather, its storm-gray edge pushing one territory into another. Where it passes, borders soften into a band of light haze that thins as the front slows.

*designed · landscape · sustained*<br>
Suggested methods — fields, noise, color<br>
Controls — front speed, storm width, edge softness

### Foresight Thread Overlay

Hovering over a unit shows faint threads that run ahead along its likely path, one thread for each possible choice. Each thread brightens when the player points toward it and dims as the threads reach their far ends.

*imagined · screen · reactive*<br>
Suggested methods — ribbons, time, feedback<br>
Controls — thread count, lookahead time, fade rate

### Map Ink Bleeds Upward

Ink drops on a flat map seep upward into the air and form a hovering layer of strategy above the ground. The layer thins into a second map that floats a hand's width over the first and slowly fades.

*imagined · screen · transition*<br>
Suggested methods — feedback, distortion, decals<br>
Controls — ink rise, bleed spread, settle depth

### Frontline Heartbeat

A frontline swells outward like a chest and contracts again on a slow heartbeat. Each contraction pulls the border a little deeper into the lowlands, and the glowing seam thickens at the moment of greatest pull.

*imagined · landscape · loop*<br>
Suggested methods — displacement, lighting, time<br>
Controls — heartbeat rate, swell height, contraction depth

### Commander Lens Overlay

A commander's magnifier sits over a tactical map and shows hidden layers of supply, terrain and sight in stacked panes. Moving the lens reveals each pane in turn, and the panes fold back flat when the lens is released.

*designed · screen · reactive*<br>
Suggested methods — compositing, depth, masking<br>
Controls — lens radius, layer count, reveal speed

### Allegiance Rivers Turn

Loyal cities send out thin rivers of colored light that flow toward their chosen lord along the roads. When a city switches sides, its river reverses and carries its old color into the new banner.

*imagined · landscape · transition*<br>
Suggested methods — ribbons, trails, color<br>
Controls — river width, turn rate, tint shift

### Future Front Cast

A planet-wide overlay shows where the front line will be in one hour, cast as a pale ghost of the real map. As the hour passes the ghost sinks into the true borders and shows which cities it missed.

*imagined · planetary · once*<br>
Suggested methods — time, depth, motion<br>
Controls — cast hour, ghost opacity, sink speed
