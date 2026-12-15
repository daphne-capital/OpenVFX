[All domains](../README.md) · [Source data](../domains/industrial-robots.json) · [Contribution guide](../../CONTRIBUTING.md)

# Robots at Work

Mechanical arms, delivery carts and cleaning bots move through factories, hospitals and homes, leaving paths of light, sparks and choreography.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Welding Cells](#welding-cells)
- [Warehouse Swarms](#warehouse-swarms)
- [Pavement Couriers](#pavement-couriers)
- [Robot Vacuums](#robot-vacuums)
- [Operating Theatre](#operating-theatre)
- [Robot Dogs](#robot-dogs)
- [Assembly Choreography](#assembly-choreography)
- [Cobots and Dark Factories](#cobots-and-dark-factories)

## Welding Cells

Robot welders throw arcs, sparks and molten beads across steel, showing heat, motion and the choreography of a fixed cell.

### Arc Ballet

A six-jointed welding arm sweeps a bright seam along a steel panel. Each pass leaves a bead that cools from white to dull orange behind the torch.

*observed · object · loop*<br>
Suggested methods — particles, lighting, trails<br>
Controls — arm reach, arc spacing, spark count

### Spark Burst

When the torch touches the joint, a fan of sparks blasts sideways and arcs toward the floor. The sparks fade from white to red before the new bead covers them.

*observed · object · reactive*<br>
Suggested methods — particles, trails, lighting<br>
Controls — fan width, fall speed, fade time

### Seam Laser

A thin red laser line runs just ahead of the torch and measures the gap. Where the gap widens, the line bends and the torch path shifts slightly to follow it.

*observed · object · sustained*<br>
Suggested methods — lighting, geometry, depth<br>
Controls — line length, gap width, offset step

### Molten Pool Mirror

Inside the bright weld pool, a mirror surface ripples as the arc moves. Its trailing edge freezes into a dark ridge that catches a thin highlight.

*observed · micro · sustained*<br>
Suggested methods — reflection, fluids, lighting<br>
Controls — pool size, ripple rate, edge freeze

### Grinder Fan

A grinder bites into a finished bead and throws a fan of orange sparks. They fall in a tight arc, bounce across the concrete and die out one by one.

*observed · object · once*<br>
Suggested methods — particles, motion, trails<br>
Controls — disc speed, spark angle, bounce count

### Curtain Flicker

Blue-green welding curtains hang around the cell and flicker each time an arc strikes behind them. Their edges glow in brief pulses while the room stays dim.

*observed · scene · loop*<br>
Suggested methods — lighting, shadows, texture<br>
Controls — curtain count, flash rate, edge glow

### Lattice of Arcs

Tiny welders stitch a frame in midair, striking one node at a time. Each arc lets the structure show through from inside until the whole lattice shines.

*imagined · scene · loop*<br>
Suggested methods — instancing, lighting, geometry<br>
Controls — node count, strike delay, glow life

### Heat Print

A finished weld stores its heat as a faint pattern in the air above it. The pattern slowly sinks into a lower layer of color that reveals the steps of each pass.

*imagined · object · transition*<br>
Suggested methods — color, fields, time<br>
Controls — print depth, cool speed, layer count

## Warehouse Swarms

Low shelf carriers cross grids of aisles, forming lanes, jams and clusters that re-form as pallets move through the building.

### Lane Braid

Low carts glide along painted lanes and weave past one another without stopping. Each cart leaves a short trail that fades before the next cart enters the crossing.

*observed · scene · loop*<br>
Suggested methods — trails, geometry, motion<br>
Controls — lane count, cart spacing, trail length

### Shelf Lift

A squat carrier slides beneath a loaded shelf, raises it with a soft click and turns so the stock faces the picker. Its shadow slides across the floor during the turn.

*observed · object · once*<br>
Suggested methods — motion, geometry, shadows<br>
Controls — lift height, turn angle, settle time

### Jam Ripple

When one cart stops at a crossing, a dim color wave runs backward through the grid. Each cart slows in turn until the lane clears and the wave dies at the far wall.

*observed · scene · reactive*<br>
Suggested methods — fields, motion, color<br>
Controls — halt point, wave speed, clear delay

### Route Map

A top-down plan of the warehouse draws each cart route as a thin line. Lines brighten as carts pass, then fade to a faint grid that shows where traffic was heaviest.

*designed · screen · sustained*<br>
Suggested methods — trails, color, data<br>
Controls — route count, line width, fade rate

### Shelf Constellation

Hundreds of small lights hang between the shelves, each one a moving cart. At the start of a shift they drift together and rebuild a city skyline above the aisles.

*imagined · scene · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — light count, drift speed, rebuild time

### Flock Between Racks

Carts flow through the racks like a flock of birds, bending around columns in one shared wave. Their paths split and rejoin each time the aisle opens wider.

*inferred · scene · sustained*<br>
Suggested methods — motion, fields, depth<br>
Controls — flock size, bend radius, column gap

### Pallet Puzzle

Pallets drop into a grid of empty slots and rotate until each one fits its gap. A finished row flashes white and the grid slides up to make room for the next.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, masking<br>
Controls — slot count, drop speed, fit delay

### Stacked Floor Glow

Polished floor reflects the overhead lights in long stripes that carts cut as they pass. Each cart leaves a wake of soft brightness that fades slowly behind it.

*observed · scene · sustained*<br>
Suggested methods — lighting, reflection, fields<br>
Controls — floor sheen, stripe count, glow radius

## Pavement Couriers

Small wheeled couriers roll along pavements, climb curbs, yield to pedestrians and show their route through light and sound.

### Curb Hop

A six-wheeled courier tilts its body and lifts one front wheel over a curb. Its shadow stretches across the pavement before the wheels settle on the far side.

*observed · object · once*<br>
Suggested methods — motion, shadows, animation<br>
Controls — tilt angle, wheel lift, settle time

### Crossing Stripe

When a pedestrian steps off the curb, a courier projects a pale stripe across the road ahead of it. The stripe dims as the crossing clears and the walker reaches the far side.

*designed · scene · reactive*<br>
Suggested methods — lighting, color, shadows<br>
Controls — stripe width, projection delay, fade time

### Yield Pause

A courier spots a walker approaching and stops with a soft amber glow. Its wheels stay still until the walker passes, then it rolls on at the same steady pace.

*observed · scene · reactive*<br>
Suggested methods — fields, motion, lighting<br>
Controls — yield distance, pause length, hold glow

### Route Ribbon

A courier's planned path hangs in the air as a soft ribbon that bends around planters. The ribbon shortens behind the robot as each corner is passed.

*designed · landscape · sustained*<br>
Suggested methods — ribbons, trails, color<br>
Controls — route length, ribbon width, shrink rate

### Sidewalk Parade

Five couriers wait at a corner and roll into a loose row across the crosswalk. Each one pauses on the same beat, so the whole line moves like a slow column.

*observed · scene · loop*<br>
Suggested methods — instancing, motion, depth<br>
Controls — courier count, gap width, step rhythm

### Puddle Halos

A courier rolls through a rain puddle and its reflection breaks into rings. Each ring carries a warped outline of the robot across the wet pavement.

*observed · landscape · sustained*<br>
Suggested methods — reflection, distortion, refraction<br>
Controls — puddle size, ring spacing, wobble strength

### Night Vines

Each courier leaves a faint vine of light along the pavement. After midnight the vines join into a web that can be seen from the rooftops above the district.

*imagined · landscape · loop*<br>
Suggested methods — trails, lighting, data<br>
Controls — vine length, pulse rate, growth step

### Parcel Flight

A parcel slides out of a courier's lid and rises in midair toward an open doorway. Its path bends until the parcel reaches the hand waiting just inside the frame.

*imagined · scene · transition*<br>
Suggested methods — motion, depth, masking<br>
Controls — flight arc, lid height, door reach

## Robot Vacuums

Floor cleaners trace paths through rooms, leaving stripes, missed corners and dust trails that record each route they take.

### Spiral Floor

A round vacuum draws a slow inward spiral across a hardwood floor. Brushed stripes catch the window light in alternating bands that tighten toward the center.

*observed · scene · sustained*<br>
Suggested methods — trails, lighting, texture<br>
Controls — spiral gap, stripe width, window light

### Corner Return

At a wall, the vacuum makes a tight turn and retraces its path. The return stripe overlaps the first one in a faint seam that stays visible on the boards.

*observed · object · once*<br>
Suggested methods — trails, motion, geometry<br>
Controls — turn radius, seam width, pass count

### Dust Streamer

The vacuum sucks in a line of dust and the particles lift off the carpet in a spinning ribbon. The ribbon vanishes into the intake as the robot rolls forward.

*observed · scene · reactive*<br>
Suggested methods — particles, fluids, shadows<br>
Controls — intake width, spin speed, drift delay

### Sofa Detour

A low sofa blocks the robot's path. It backs out, turns and sweeps a clean diagonal past the legs before rejoining its usual spiral pattern.

*observed · object · reactive*<br>
Suggested methods — motion, lighting, depth<br>
Controls — sofa gap, reverse distance, arc width

### Floor Plan Map

A plan view of the apartment draws each path as the robot clears it. Covered cells shift from grey to pale green while the uncleaned rooms remain dim.

*designed · screen · sustained*<br>
Suggested methods — trails, color, data<br>
Controls — cell size, covered tint, path glow

### Table Legs Forest

Table and chair legs turn into a forest of pale columns that the vacuum threads through. Each column lights briefly as the robot passes, leaving a comb of light across the room.

*imagined · scene · loop*<br>
Suggested methods — geometry, depth, instancing<br>
Controls — leg count, threads per pass, highlight time

### Dust Return

Dust specks drift backward along the vacuum's path and gather into a tidy line. The line lifts toward the robot and slides into its bin, leaving the floor bare.

*imagined · scene · transition*<br>
Suggested methods — particles, fields, time<br>
Controls — migration speed, gather width, bin delay

### Carpet Grain

Magnified carpet fibers lean in the direction of the vacuum brush. They spring back upright in a slow wave as the robot leaves each small patch behind.

*observed · micro · sustained*<br>
Suggested methods — texture, displacement, lighting<br>
Controls — fiber tilt, spring rate, brush speed

## Operating Theatre

Surgical arms hold instruments with precise steadiness, showing tremor filtering, camera views and slow motion inside a sealed working field.

### Tremor Filter

A surgeon's hand jitters slightly, but the instrument tip draws a smooth arc on the screen. The small wobble is filtered out and only the intended curve remains.

*inferred · body · sustained*<br>
Suggested methods — motion, displacement, trails<br>
Controls — tremor size, filter lag, path smoothing

### Needle Thread

A needle driver carries suture thread along a short curved path. The thread leaves a faint line that tightens into a neat loop once the needle passes through.

*observed · micro · sustained*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — needle arc, thread tension, loop size

### Floating Crosshair

A small crosshair floats over the camera view and moves toward the active instrument when the pedal is pressed. It fades once the instrument settles into place.

*designed · screen · reactive*<br>
Suggested methods — typography, masking, depth<br>
Controls — crosshair size, shift speed, fade delay

### Scope Sweep

A camera head sweeps a soft ring of light across the open field. Each instrument casts a long shadow that follows the light until the ring settles over the target.

*observed · object · transition*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — ring radius, sweep speed, shadow length

### Arms Fold Away

Four jointed arms fold toward the ceiling in sequence. Their shadows slide across the drape until the table is clear and the room lights rise again.

*observed · object · transition*<br>
Suggested methods — motion, shadows, geometry<br>
Controls — joint count, fold delay, drape height

### Stitch Counter

Each completed stitch lights a small dot on a progress bar. The dots brighten in a steady rhythm until the bar is full and the counter resets to empty.

*designed · screen · loop*<br>
Suggested methods — typography, color, trails<br>
Controls — stitch count, pulse rate, bar length

### Filament Lattice

A tiny instrument tip grows a lattice of fine filaments that reach toward the tissue. Each filament glows only when it touches a healthy cell and dims once contact ends.

*imagined · micro · loop*<br>
Suggested methods — sdf, lighting, geometry<br>
Controls — filament count, reach length, glow delay

### Lens Sky of Arms

A camera lens opens into a room-sized sky where many arms hang like constellations. Each arm points toward the same target and glows as it tilts into alignment.

*imagined · scene · loop*<br>
Suggested methods — instancing, depth, lighting<br>
Controls — arm count, align speed, glow life

## Robot Dogs

Four-legged machines walk, trot and recover their balance, showing leg rhythm, footprints and the weight shifting over each stride.

### Gait Ladder

A quadruped walks at an easy pace with its legs moving in a diagonal rhythm. The shadows on the floor form a moving ladder of paired steps.

*observed · body · loop*<br>
Suggested methods — animation, motion, shadows<br>
Controls — stride length, leg offset, step rhythm

### Stumble Recovery

A robot dog catches a front paw on a rug and dips its shoulders. It sweeps one leg forward to recover in a single fluid move, then resumes its walk.

*observed · body · once*<br>
Suggested methods — motion, animation, lighting<br>
Controls — catch angle, dip depth, recovery speed

### Paw Print Lamps

Each step leaves a small pool of light on the snow. The pools fade over a few seconds and form a trail of glowing paw marks behind the dog.

*designed · landscape · sustained*<br>
Suggested methods — decals, lighting, depth<br>
Controls — step spacing, lamp radius, fade time

### Balance Spine

A thin band of colored light runs along the robot's back. It tilts whenever the dog shifts weight and changes hue as its body leans into the turn.

*designed · body · reactive*<br>
Suggested methods — geometry, motion, color<br>
Controls — spine length, tilt range, hue shift

### Slope Lean

A dog climbs a steep hill and its legs spread wider to hold the slope. The stance widens near the top and narrows again once the ground levels out.

*inferred · landscape · transition*<br>
Suggested methods — fields, depth, motion<br>
Controls — slope angle, leg spread, ground contact

### Pack in Step

A dozen dogs stride in a grid with each gait phase-locked to its neighbors. A wave of lifted legs travels across the pack as though it were a single animal.

*imagined · scene · loop*<br>
Suggested methods — instancing, motion, fields<br>
Controls — pack size, phase spacing, wave speed

### Folding Stride

A walking frame begins as a flat plate and unfolds into four legs. Each joint clicks into place as the body rises clear of the floor.

*imagined · object · transition*<br>
Suggested methods — geometry, animation, depth<br>
Controls — panel count, joint speed, lift height

### Reverse Gait

A stride plays backward, drawing each leg back into a fan of glowing arcs. The arcs fold into the robot's body and the dog stands still again.

*imagined · body · reactive*<br>
Suggested methods — time, animation, trails<br>
Controls — rewind speed, trail length, reset delay

## Assembly Choreography

Arms, conveyors and fixtures hand work from station to station in timed sequences where every motion is set to a shared beat.

### Station Relay

Parts pass from one arm to the next along a line of stations. Each arm lifts its part at the same instant and passes it on as the next one swings in.

*observed · scene · loop*<br>
Suggested methods — motion, trails, depth<br>
Controls — station gap, relay time, lane width

### Conveyor Cadence

Identical parts ride a conveyor at an even spacing. Overhead lights pulse in time with the belt so each part seems to pause briefly beneath a lamp.

*observed · scene · sustained*<br>
Suggested methods — motion, instancing, lighting<br>
Controls — belt speed, part spacing, light pulse

### Screw Gun Chorus

Several screwdrivers drive fasteners in unison and a faint glint rises at each seat. Their flashes line up in a steady rhythm across the workpiece.

*observed · object · loop*<br>
Suggested methods — animation, particles, lighting<br>
Controls — driver count, torque pulse, glint delay

### Gripper Dance

A gripper closes on a small housing, then turns it to face the next station. Its shadow moves across the bench as the part changes orientation.

*observed · object · reactive*<br>
Suggested methods — motion, fields, shadows<br>
Controls — grip pressure, sweep angle, release delay

### Fixture Pulse

A clamp map shows each fixture as a node that flashes when it closes. The flashes travel down the line in a repeating loop that marks the cycle time.

*designed · screen · loop*<br>
Suggested methods — data, color, trails<br>
Controls — node count, pulse period, flow speed

### Overhead Bay

The cell is seen from above as lights rise across the bay and the arms come into view. The masked corners fill in as the assembly line begins its shift.

*observed · scene · transition*<br>
Suggested methods — depth, masking, lighting<br>
Controls — bay height, beam width, fade curve

### Cell Rhythm Map

Each station on a diagram becomes a colored bar that grows and shrinks with its cycle. The bars line up on the beat, creating a visible rhythm across the whole cell.

*designed · abstract · loop*<br>
Suggested methods — data, geometry, color<br>
Controls — cell count, beat length, hue spread

### Beat Ghosts

Each arm leaves a faint afterimage of its last cycle. The afterimages line up into a rolling chorus that moves across the cell in step with the beat.

*imagined · scene · loop*<br>
Suggested methods — trails, time, depth<br>
Controls — ghost count, echo delay, fade rate

## Cobots and Dark Factories

Collaborative arms pass parts to people and to each other, while lights-out factories run alone under dim guide strips and slow shift changes.

### Hand Handoff

A cobot holds a part steady while a worker's hand reaches up to take it. The arm loosens its grip in one gentle motion and withdraws beneath the light.

*observed · body · once*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — hand gap, grip hold, release speed

### Safety Halo

A soft ring of light glows around a cobot and brightens as a hand comes near. It dims when the arm slows to a stop and the work area is clear again.

*designed · object · reactive*<br>
Suggested methods — fields, color, lighting<br>
Controls — halo radius, warm threshold, dim time

### Part Relay Arc

Two cobots pass a bracket across the bench in a smooth arc. The path stays visible as a thin line that fades once each handover is complete.

*observed · scene · sustained*<br>
Suggested methods — trails, motion, depth<br>
Controls — arc height, relay count, dwell time

### Lights-Out Floor

A night shift floor shows only low guide strips and standby indicators. The lights dim in sequence as the last machine finishes its cycle and goes idle.

*observed · scene · sustained*<br>
Suggested methods — lighting, fields, depth<br>
Controls — guide strip, standby dim, aisle depth

### Shift Change Wave

When the last worker leaves, the conveyor lights switch from warm to cool. A single wave runs along the hall to the far end and stops at the loading doors.

*inferred · scene · transition*<br>
Suggested methods — lighting, fields, time<br>
Controls — wave speed, warm cool shift, hall length

### Handover Tokens

Each completed part sends a small token drifting across a status screen. The tokens land in a column and sort themselves by batch before the screen clears.

*designed · screen · once*<br>
Suggested methods — typography, particles, motion<br>
Controls — token count, fall speed, settle delay

### Factory Windows

From high above, a factory city's windows flicker in patterns that match the arms inside. Each cluster of lights moves in step with its machines until the night ends.

*imagined · planetary · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — window count, flicker rate, cycle length

### Quiet Hall Choir

A dark hall holds a choir of hanging lamps, each tuned to one machine. When the machines run together, the lamps brighten in harmony and form a shimmering column of light.

*imagined · scene · loop*<br>
Suggested methods — instancing, color, lighting<br>
Controls — lamp count, tone spread, column height
