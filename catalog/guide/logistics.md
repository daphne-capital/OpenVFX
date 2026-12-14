[All domains](../README.md) · [Source data](../domains/logistics.json) · [Contribution guide](../../CONTRIBUTING.md)

# Warehouses and Logistics

Parcels slide along belts, scanners flash their approval, and robots and forklifts thread the aisles of a vast, quiet storage hall.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Conveyor Sorting](#conveyor-sorting)
- [Barcode Reads](#barcode-reads)
- [Shelf Picking](#shelf-picking)
- [Forklift Moves](#forklift-moves)
- [Dock Door Cycles](#dock-door-cycles)
- [Routing Maps](#routing-maps)
- [Imagined Networks](#imagined-networks)
- [Empty Aisles](#empty-aisles)

## Conveyor Sorting

Show parcels riding belts, diverting at gates and merging at junctions without losing their order or their labels.

### Diverter Flip

A pneumatic diverter snaps across a rolling belt and shunts one box sideways. Its shadow swings with the arm, and the parcel slides off onto a side chute.

*observed · object · once*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — gate angle, flip speed, shadow length

### Merge Zipper

Two incoming belts meet at a junction and interleave their parcels like the teeth of a zipper. A gap in one lane lets a waiting box slip into the line.

*observed · scene · reactive*<br>
Suggested methods — motion, fields, trails<br>
Controls — lane count, merge gap, spacing speed

### Spiral Lift Chute

A spiral chute carries cartons upward in a continuous loop. Rollers glow faintly at each turn as the boxes climb, then drop back to the start.

*designed · object · loop*<br>
Suggested methods — geometry, motion, lighting<br>
Controls — spiral pitch, lift rate, roller glow

### Weight Scale Ripple

A parcel lands on a weigh belt and the surface ripples outward in rings. Heavier loads push the rings wider and shift the belt color from green toward amber.

*inferred · object · reactive*<br>
Suggested methods — displacement, depth, color<br>
Controls — scale sensitivity, ripple spread, tint strength

### Sort Wave Across the Hall

Parcels ride several levels of conveyors across a wide hall. A lit wave of boxes rolls the length of the building, then loops back through the floor below.

*observed · landscape · loop*<br>
Suggested methods — instancing, motion, lighting<br>
Controls — hall length, wave rate, parcel density

### Lane Sorted Color

A screen-sized grid of lanes sorts colored tiles into columns. Each tile slides into its matching column and the label on it resolves from blur to sharp text.

*designed · screen · sustained*<br>
Suggested methods — color, typography, masking<br>
Controls — lane hue, label scale, sort speed

### Jam at the Curve

A curved belt jams and the boxes behind it bunch into a crumpled line. When a worker clears the blockage, the line straightens and the wave of motion runs back along the belt.

*observed · scene · transition*<br>
Suggested methods — displacement, motion, trails<br>
Controls — curve tightness, jam spread, release speed

### Tilt Tray Dump

A sorting tray tips and tumbles a row of cartons into a bin. The last carton skids on its corner and settles against the rim.

*observed · object · once*<br>
Suggested methods — motion, shadows, particles<br>
Controls — tray tilt, drop height, pile spread

## Barcode Reads

Show scanner beams, code reads and the brief flashes that confirm each item passed a checkpoint.

### Laser Line Sweep

A red scanner line sweeps across a cardboard label. Thin black bars cut dark notches into the beam, and the bars flicker in sequence as the line passes.

*observed · object · sustained*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — sweep rate, beam width, bar contrast

### Successful Read Ring

A label flashes green when the code is read. A soft ring of light expands from the spot and dissolves into the surface of the carton.

*observed · object · once*<br>
Suggested methods — particles, lighting, depth<br>
Controls — ring radius, ring count, fade speed

### Missed Read Stutter

A glossy label reflects the scanner light so badly that the code fails. The label flickers amber in brief stutters until the box is tilted into the clear.

*observed · object · reactive*<br>
Suggested methods — distortion, noise, color<br>
Controls — stutter rate, glare width, retry delay

### Scan Tunnel Frames

A tunnel of red beams crosses a moving carton from above and below. Each pass draws a ladder of light across its sides until every face has been read.

*observed · scene · loop*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — beam count, frame spacing, pass rate

### Code Wall Sequence

A screen full of barcode stripes slides into a readable field of numbers. Each stripe shrinks into its digit as the mask sweeps down, leaving a clean line of text.

*designed · screen · transition*<br>
Suggested methods — typography, masking, color<br>
Controls — cell size, reveal speed, code contrast

### Label Rain of Reads

Thousands of tiny barcode stripes drift through a dusty hall like falling snow. Whenever one passes a glowing scanner it hardens into a bright stripe and drops to the floor in a neat pile.

*imagined · scene · loop*<br>
Suggested methods — particles, fields, lighting<br>
Controls — read density, drift speed, stripe glow

### Ink Under the Lens

Under a microscope the printed bars of a label break into dots of ink on paper fibers. A scanner averages the darkness of each stripe, so the tiny gaps melt into one solid bar.

*inferred · micro · sustained*<br>
Suggested methods — texture, noise, fields<br>
Controls — ink density, fiber noise, contrast level

### Gate Frame Pulse

A worker walks through a scanning gate and the frame glows once. A pale rectangle of light sweeps from head to feet, then fades as the next box arrives.

*observed · scene · reactive*<br>
Suggested methods — lighting, refraction, fields<br>
Controls — gate width, pulse length, flash depth

## Shelf Picking

Show robotic pickers gliding along aisles, lifting bins from racks and carrying them back to packing stations.

### Picker Glide

A robot picker slides down a narrow aisle between tall racks. Its light bar throws a moving band of white across the shelves on both sides.

*observed · scene · sustained*<br>
Suggested methods — motion, shadows, depth<br>
Controls — aisle width, glide speed, shelf depth

### Gripper Fingers Close

A gripper with four soft fingers opens around a plastic bin. The fingers close in stages and the bin lifts clear of its shelf with a slight tilt.

*observed · object · once*<br>
Suggested methods — motion, lighting, meshes<br>
Controls — finger spread, grip force, bin tilt

### Bin Swap Tray

A full bin on the lowest shelf slides into a tray while an empty bin takes its place. The two trays pass each other in midair before settling on the rails.

*observed · object · transition*<br>
Suggested methods — motion, masking, depth<br>
Controls — swap speed, tray gap, tilt angle

### Tall Rack Climb

A picker rises up a steel mast beside a tall rack, pausing at each level to reach for one bin. Its light flickers on every level before it descends again.

*observed · scene · loop*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — climb height, mast speed, level glow

### Shelf Lamp Trail

Each shelf lamp on a picking route brightens as a robot approaches and dims behind it. A bright trail of lamps follows the route through the warehouse aisles.

*designed · scene · reactive*<br>
Suggested methods — lighting, trails, color<br>
Controls — lamp spacing, trail life, hue shift

### Pick Order Thread

A screen lists items as small glowing nodes. A thread links them in pick order, and each node fades out as the picker reaches the matching bin.

*designed · screen · sustained*<br>
Suggested methods — trails, typography, motion<br>
Controls — node spacing, thread glow, fade delay

### Robot Herd at Shift

Dozens of picker robots march through a warehouse the size of a valley, each drawing a faint line across the floor. The lines weave into a grid that repeats every shift.

*imagined · landscape · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — herd size, march pace, aisle spacing

### Shelf That Remembers

A bare shelf faintly shows the bins it held yesterday. When a picker reaches for a bin, its ghost detaches and floats back to the slot where it once stood.

*imagined · object · once*<br>
Suggested methods — reflection, fields, feedback<br>
Controls — memory length, ghost count, return speed

## Forklift Moves

Show forks lifting pallets, turning through narrow aisles and balancing stacks with careful tilts and warnings.

### Fork Slide Under

A forklift slides its forks under a wooden pallet with a slight twist. The load shifts a fraction, then rises, leaving a dark gap of shadow beneath the boards.

*observed · object · once*<br>
Suggested methods — motion, shadows, depth<br>
Controls — fork gap, slide speed, pallet lift

### Mast Tilt Balance

A mast tilts back to level a tall pallet. The stacked cartons lean forward together, and the headlight swings slowly across the aisle as the load settles.

*observed · object · sustained*<br>
Suggested methods — motion, geometry, lighting<br>
Controls — mast tilt, load weight, sway damping

### Tight Turn Clearance

A forklift swings through a narrow corner between two racks. Its wheel tracks stay printed on the concrete and fade slowly after the vehicle clears the bend.

*observed · scene · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — turn radius, clearance gap, track fade

### Beeping Lane Sweep

A reversing forklift flashes an amber light and sweeps a band of warning color across the floor. The band pulses on every beep and fades as the vehicle moves on.

*observed · scene · loop*<br>
Suggested methods — audio, lighting, color<br>
Controls — beep rate, lamp hue, sweep width

### Wrap Film Shimmer

Stretch film on a pallet catches the overhead light in shifting sheen. Each pull of the forks wrinkles the film into bright creases that slide over the stacked boxes.

*observed · object · reactive*<br>
Suggested methods — refraction, texture, noise<br>
Controls — wrap tension, sheen shift, crinkle scale

### Load Tip Warning

A tall stack leans a little too far and a ring of amber light blooms at its base. The cartons level slowly as the mast corrects, and the warning ring fades to nothing.

*designed · object · reactive*<br>
Suggested methods — fields, color, animation<br>
Controls — tip angle, warning glow, settle time

### Pallet Jack Drag

A hand pallet jack rolls a stacked load across smooth concrete. Its wheels leave a pair of dark tracks, and the wrapped load rocks slightly with each push.

*observed · object · loop*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — handle pull, wheel spacing, drag shadow

### Pallet Tower Lift

A forklift lifts a pallet up a tower that reaches into the clouds, and the warehouse roof peels back as the load rises. At the top the pallet settles onto a shelf beneath an open sky.

*imagined · landscape · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — tower height, lift speed, roof peel

## Dock Door Cycles

Show loading dock doors rising, trailers backing in and rubber seals closing around a warm pool of light.

### Dock Door Roll

A dock door rolls up in ribbed sections and a bright wedge of daylight spills across the concrete. Slat shadows climb the wall as the opening widens.

*observed · object · once*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — door speed, slat count, light spill

### Trailer Backup Lamps

A trailer backs toward a dock with its warning lamps blinking in pairs. Light from the open door lays a red trail across the apron as the truck nears the bumpers.

*observed · scene · sustained*<br>
Suggested methods — lighting, motion, color<br>
Controls — reverse speed, lamp spacing, warning hue

### Dock Seal Squeeze

A rubber dock seal inflates around the edge of a trailer and closes the gap in soft folds. Light from inside the warehouse dims to a thin line and then goes out.

*observed · object · transition*<br>
Suggested methods — masking, depth, displacement<br>
Controls — seal width, inflate speed, fold count

### Bumper Contact Dust

A trailer bumper meets a dock bumper with a soft thud. A faint ring of dust rises from the rubber and the two surfaces settle into an even seam.

*observed · object · once*<br>
Suggested methods — particles, lighting, motion<br>
Controls — impact softness, dust count, settle time

### Dock Leveler Ramp

A dock leveler rises to meet a trailer floor and its lip slides out on a steel hinge. The shadow of the lip stretches across the trailer until the two plates align.

*observed · object · reactive*<br>
Suggested methods — motion, geometry, shadows<br>
Controls — plate angle, lip length, hinge delay

### Door Status Board

A status board shows a row of squares that turn from red to green in turn. A thin bar sweeps across the board each time a door opens or closes.

*designed · screen · loop*<br>
Suggested methods — lighting, typography, motion<br>
Controls — board cols, pulse rate, sweep width

### Night Dock Lantern

A single lamp hangs above an open dock at night. Moths circle through its pool of light while the closed doors fade into the dark beyond the glow.

*observed · scene · sustained*<br>
Suggested methods — lighting, refraction, particles<br>
Controls — lamp glow, moth count, dark spread

### Doorway Between Shifts

A dock door opens onto the same hall at a different hour. Morning light fills the aisle, then evening light slides in and the stacked boxes change places as the view pulls back.

*imagined · scene · transition*<br>
Suggested methods — time, masking, depth<br>
Controls — hour shift, slide speed, box count

## Routing Maps

Draw parcel routes across maps, branching at hubs and lighting each line as the packages travel along it.

### Route Line Draw

A route line draws itself across a city map from a warehouse to a neighborhood. Small stop markers light up in turn as the line passes each junction.

*designed · screen · once*<br>
Suggested methods — trails, typography, color<br>
Controls — line width, draw speed, stop count

### Hub Spoke Pulse

A hub at the center of a map sends pulses outward along its spokes. Each pulse dims the hub briefly and brightens the far end of its spoke as it arrives.

*designed · screen · loop*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — spoke count, pulse rate, hub dim

### Parcel Dot Traffic

Thousands of small dots flow along the roads of a regional map, each dot a single parcel. Dots gather at busy hubs into brighter clusters and thin out in quieter towns.

*designed · landscape · sustained*<br>
Suggested methods — instancing, motion, color<br>
Controls — dot count, lane spacing, dot speed

### Detour Reroute

A blocked stretch on the map turns red and the nearest route bends around it. The old line fades out while the new path draws itself in a brighter color.

*designed · screen · reactive*<br>
Suggested methods — trails, distortion, feedback<br>
Controls — block radius, reroute speed, trail glow

### Cross Dock Layers

A cutaway of a cross-dock shows parcels moving up and down through stacked floors. Each floor slides away to reveal the next until the routes of every level align on one flat map.

*inferred · scene · transition*<br>
Suggested methods — geometry, depth, masking<br>
Controls — floor count, layer gap, slide speed

### Map Fog Lift

A fog covers the far side of a logistics map. As the sorting center's coverage grows, the fog pulls back in rings and reveals streets with lit routes.

*designed · screen · transition*<br>
Suggested methods — masking, fields, lighting<br>
Controls — fog density, ring spacing, reveal speed

### Triangle Routing Mesh

A logistics mesh spreads over a whole continent as a web of glowing triangles. Each triangle flexes when a parcel crosses it, rippling through the web out to the coastline and back.

*imagined · landscape · loop*<br>
Suggested methods — geometry, trails, depth<br>
Controls — mesh density, flex strength, ripple speed

### Route Ribbon Weave

Colored ribbons of routes weave through the air above a warehouse. Each ribbon tightens where parcels bunch up and loosens into thin strands where traffic runs clear.

*imagined · scene · sustained*<br>
Suggested methods — ribbons, motion, lighting<br>
Controls — ribbon count, weave tightness, ribbon glow

## Imagined Networks

Invent logistics systems that grow, breathe and sort across scales no warehouse could ever reach.

### Warehouse Tree Roots

A warehouse grows roots through the ground, each carrying parcels to a canopy of sorting halls above. Glowing sap climbs the roots in pulses, and the canopy brightens with every arrival.

*imagined · landscape · sustained*<br>
Suggested methods — growth, trails, lighting<br>
Controls — root spread, pulse rate, canopy glow

### Ceiling Ribbon Sea

Conveyor belts float beneath the ceiling as a slow sea of ribbons, and the boxes ride its swells. At each shift change the sea rises, and at night it falls back, spilling a few boxes.

*imagined · scene · loop*<br>
Suggested methods — fluids, ribbons, lighting<br>
Controls — wave height, swell period, spill count

### Gravity Lift Lanes

Parcels lift off the belt and travel through invisible lanes of air toward their destination shelf. Each lane tilts into place as the crate approaches and locks into a level line.

*imagined · scene · transition*<br>
Suggested methods — motion, fields, depth<br>
Controls — lane tilt, lift height, lock speed

### Network Heartbeat

Every warehouse in a planet-wide network flashes at the same moment once an hour. The glow sweeps the globe from east to west and dims into the night side.

*imagined · planetary · loop*<br>
Suggested methods — fields, lighting, time<br>
Controls — beat period, sweep speed, dim depth

### Parcel Memory Lattice

A lattice of memory nodes holds each parcel's history as a glowing thread. When a box is scanned its thread brightens, and every earlier scan replays inside the lattice.

*imagined · abstract · sustained*<br>
Suggested methods — data, feedback, geometry<br>
Controls — node density, thread glow, replay speed

### Self-Sorting Floor

A warehouse floor breaks into tiles that walk each parcel to its aisle. Where one tile steps aside, a neighbor tile rises to carry the next box forward.

*imagined · scene · reactive*<br>
Suggested methods — instancing, motion, depth<br>
Controls — tile size, step rate, lift height

### Shelf Tide

At the close of business a silver tide of shelving rises and sweeps every loose bin toward the walls. The tide ebbs slowly, leaving the floor bare and gleaming under the moon.

*imagined · landscape · once*<br>
Suggested methods — displacement, fluids, lighting<br>
Controls — tide height, crest speed, ebb delay

### Packet Swarm Between Stars

Glowing parcels pour along invisible lanes between warehouse stations that orbit a dim star. Each lane flares as a swarm passes, and the stations light up one after another.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, trails, lighting<br>
Controls — swarm count, lane length, station glow

## Empty Aisles

Watch a closed warehouse wake, count its stock and fall quiet as the lights, dust and shifts change.

### Aisle Lights Click On

Ceiling lamps switch on one bay at a time, each flickering to full brightness. Long shadows of the racks snap into place along the empty aisle.

*observed · scene · once*<br>
Suggested methods — lighting, time, shadows<br>
Controls — bay count, click delay, glow warmth

### Stock Count Sweep

A handheld counter traces a glowing path down each aisle as it tallies stock. Every bin it passes flashes once, and a pale count drifts up from the shelf.

*observed · scene · sustained*<br>
Suggested methods — lighting, trails, motion<br>
Controls — sweep rate, count glow, aisle width

### Dust on Pallets

A pallet sits untouched for weeks and a fine film of dust gathers on its wrapping. A shaft of late light reveals each new layer as it settles across the stacked boxes.

*observed · object · sustained*<br>
Suggested methods — particles, decals, lighting<br>
Controls — dust density, settle rate, beam angle

### Cold Floor Reflections

After closing, the concrete floor reflects the lamps and racks in soft, wobbling stripes. Each time the air handler cycles, the reflections ripple outward and settle back into rows.

*observed · scene · loop*<br>
Suggested methods — reflection, lighting, depth<br>
Controls — ripple width, air cycle, reflection fade

### Yard at Dawn

Stacked pallets in an outdoor yard turn from gray to gold as dawn spreads over the fields. The shadows of the stacks shorten and slide toward the gate.

*observed · landscape · transition*<br>
Suggested methods — color, lighting, depth<br>
Controls — sky warmth, fence length, stack fade

### Motion Sensor Ghosts

Each sensor on a floor plan flickers when someone walks past. A ghost trail lingers for a moment and fades from the diagram as the aisle goes still.

*designed · screen · reactive*<br>
Suggested methods — lighting, trails, feedback<br>
Controls — sensor delay, ghost count, fade speed

### Shift Handoff Wipe

A dashboard wipes from the night shift to the day shift with a bar of color sweeping down. The shift label slides in as the old numbers fall away behind the bar.

*designed · screen · transition*<br>
Suggested methods — masking, typography, color<br>
Controls — wipe width, label slide, fade speed

### Unlit Inventory Stars

Every bin in a dark warehouse becomes a star in a vast night sky. The stars twinkle in patterns as the bins are counted, and each constellation traces a route through the racks.

*imagined · cosmic · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — bin count, twinkle rate, star spread
