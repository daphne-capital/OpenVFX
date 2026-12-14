[All domains](../README.md) · [Source data](../domains/starship-interiors.json) · [Contribution guide](../../CONTRIBUTING.md)

# Starship Interiors

Lit spaces inside a starship, from helm consoles and red alert to cryo bays, engine rooms, galleys and the view through a warp viewport.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Bridge and Helm Consoles](#bridge-and-helm-consoles)
- [Red Alert and Breach](#red-alert-and-breach)
- [Corridor Lighting](#corridor-lighting)
- [Cryo Bays](#cryo-bays)
- [Engine Rooms and Gravity](#engine-rooms-and-gravity)
- [Medbay Procedures](#medbay-procedures)
- [Galley and Hydroponics](#galley-and-hydroponics)
- [Warp Viewports](#warp-viewports)

## Bridge and Helm Consoles

Show how helm stations, status panels and command chairs light up as orders, sensors and course changes move through the bridge.

### Helm Handover

When a new pilot takes the helm, the panels go dark from the far edge and reboot in turn. Each screen flashes a short bright sweep before its course line settles into place.

*observed · object · once*<br>
Suggested methods — animation, lighting<br>
Controls — sweep speed, reboot stagger

### Sensor Sweep Ring

A circular scope on the tactical console turns once per cycle, leaving a fading green wake. Each contact it crosses flares, holds for a beat, then dims back into the gray.

*observed · object · loop*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — ring radius, sweep period

### Command Chair Pivot

A command chair swivels to face the forward window. Its reflection slides across the curved glass, drifting from one side of the view to the other before it settles over the stars.

*inferred · object · transition*<br>
Suggested methods — depth, motion, reflection<br>
Controls — pivot arc, glass tilt

### Course Plot Ribbon

A course plotted on the navigation table draws as a thin line that bends around hazards. Each waypoint snaps into a numbered marker and the ribbon brightens along the chosen route.

*designed · screen · sustained*<br>
Suggested methods — ribbons, typography, data<br>
Controls — route length, trace speed

### Night Watch Dimming

During the long night watch, the bridge lights step down one level each hour. The consoles keep their glow while the ceiling fades to a deep blue and the crew faces take on a cooler cast.

*observed · scene · transition*<br>
Suggested methods — lighting, color<br>
Controls — dim steps, cool shift

### Target Lock Reticle

A ship drifts across the main viewer and a reticle swings in to meet it. When the reticle locks, its corners snap inward and a readout line unrolls beside the target.

*designed · screen · reactive*<br>
Suggested methods — sprites, typography, motion<br>
Controls — reticle speed, lock delay

### Brownout Flicker Wave

A distant impact sends a sag through the power grid. Consoles flicker in a ragged wave from the bridge doors toward the helm, each dropping to black for a frame before it returns.

*observed · scene · reactive*<br>
Suggested methods — lighting, noise<br>
Controls — sag depth, flicker rate

### Warp Chart Fold

A route chart rises from the table as a ribbon folded into a loop. Once the heading is set, the loop unfurls into a straight line and drops back flat against the table.

*imagined · screen · transition*<br>
Suggested methods — geometry, depth, ribbons<br>
Controls — fold height, unfold speed

## Red Alert and Breach

Trace the shift from calm to alarm as red light, pressure faults and failing seals spread through the interior.

### Red Alert Wash

A red alert begins at the bridge and the white ceiling lights turn crimson one section at a time. The wash spreads down each passage, leaving the lower decks pale until the wave reaches them.

*observed · scene · transition*<br>
Suggested methods — lighting, color, post<br>
Controls — wash speed, hue depth

### Alarm Pulse Wall

A red pulse travels along the wall panels from one hatch to the next and back. Where two pulses cross, the wall brightens, and the sweeps settle into a steady rhythm of flashes down the corridor.

*observed · scene · loop*<br>
Suggested methods — lighting, time, post<br>
Controls — pulse period, peak glow

### Window Crack Star

A porthole takes a sudden hit and a crack shoots out from one point. Light bends along each new fracture line, and the branches slow down and stop at the frame edge.

*observed · object · once*<br>
Suggested methods — fracture, lighting, refraction<br>
Controls — crack speed, branch count

### Bulkhead Lockdown

Blast doors drop one after another along a corridor, each leaving a thin bright gap that narrows to nothing. The last door seals with a hard edge that cuts the red wash in two.

*designed · scene · transition*<br>
Suggested methods — masking, displacement, motion<br>
Controls — shutter speed, seal gap

### Breach Frost Spread

Near a breach, frost creeps across a window in branching lines that lengthen as cabin pressure falls. Each line hesitates, then races forward, leaving a white lattice that thickens around the seal.

*inferred · scene · sustained*<br>
Suggested methods — growth, texture, lighting<br>
Controls — frost rate, crack count

### Pressure Gauge Whip

A pressure needle whips across its dial when a seal fails and lands deep in the red zone. The zone flashes once per second until the needle drops back into its safe band.

*designed · screen · reactive*<br>
Suggested methods — motion, typography, sprites<br>
Controls — needle swing, zone flash

### Hull Map Walls

The corridor walls turn into a live map of the hull. Each breach draws a glowing contour that grows around its edge until the whole ship is outlined in red, then softens as seals close.

*imagined · scene · sustained*<br>
Suggested methods — decals, feedback, lighting<br>
Controls — breach count, contour spread

### Alarm Echo Trails

A single alarm sends a bright flash down a corridor. Each lamp it passes flashes back toward the source, so the echoes return in reverse and fill the hull with trails that fade slowly.

*imagined · scene · reactive*<br>
Suggested methods — trails, lighting, feedback<br>
Controls — relay delay, echo count

## Corridor Lighting

Follow lamps, panels and wet floors along narrow passages as they dim, shift color and respond to the people who walk through.

### Hatch Light Breath

As a crew member nears a hatch, the lamps along the corridor brighten one by one ahead of them. The lights behind dim in turn, so a bright pool follows the walker like a slow breath.

*observed · scene · reactive*<br>
Suggested methods — lighting, fields, depth<br>
Controls — sensor range, fade time

### Lamp Fade Curtain

At the start of the night cycle, lamps go out in a wave from one end of the passage. A long gradient of gray shrinks toward the far hatch until only a single lamp glows in the distance.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — fade length, dim level

### Exit Sign Spill

An exit sign above a hatch flickers once and its green glow spills onto the floor. The spill reaches across the deck in a soft band and fades out before it touches the opposite wall.

*observed · object · reactive*<br>
Suggested methods — lighting, color, masking<br>
Controls — sign width, spill reach

### Ceiling Panel Shift

At the start of the morning cycle, the ceiling panels shift from cold white to warm amber one row at a time. The change moves down the corridor like a slow tide until every panel sits in its new color.

*observed · scene · transition*<br>
Suggested methods — color, lighting, geometry<br>
Controls — shift speed, panel grid

### Passing Doorway Shadow

A crew member crosses a lit hatch and casts a long shadow down the corridor floor. As they pass beneath each lamp, the shadow shortens, swings and fades out at the far end.

*observed · body · reactive*<br>
Suggested methods — shadows, lighting, masking<br>
Controls — door width, shadow length

### Stripe Glare on Wet Floor

A mopped corridor floor mirrors the ceiling lamps as bright stripes. The stripes narrow and break up as the wet patch dries, until only the grain of the metal remains.

*observed · scene · transition*<br>
Suggested methods — reflection, lighting, texture<br>
Controls — dry speed, stripe count

### Corridor Bloom

Overhead lamps along a long passage create soft halos where their light meets dust in the air. The halos grow where the air is thickest and shrink to pinpoints once the air clears.

*observed · scene · sustained*<br>
Suggested methods — lighting, post, depth<br>
Controls — bloom radius, dust density

### Light Follows Down

When the ship's sense of down changes, corridor light pours toward the new floor like liquid. It gathers in the lowest panels and leaves the old ceiling dark and cool.

*imagined · scene · transition*<br>
Suggested methods — lighting, motion, fluids<br>
Controls — pour speed, floor pool

## Cryo Bays

Depict sleeping pods, frost, status lights and slow thaw sequences as sleepers are held, woken or endangered by a fault.

### Pod Frost Lines

A cryo pod's glass slowly fogs as frost threads spread from the seal. Each thread branches toward the pod's center and catches the blue indicator light that pulses inside the chamber.

*observed · object · sustained*<br>
Suggested methods — lighting, texture, growth<br>
Controls — frost rate, line spacing

### Thaw Clearing Ring

When the thaw cycle starts, the pod's frost softens from the top and turns clear. A clear ring spreads down the glass, revealing the still outline of the sleeper before the light fades to amber.

*observed · object · transition*<br>
Suggested methods — color, lighting, fields<br>
Controls — ring speed, amber shift

### Bay Indicator Chain

Down the length of a cryo bay, a row of pod indicators blinks in a slow chain. Each light waits for the one before it to finish, so a steady wave crosses the room and returns to the far wall.

*observed · scene · loop*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — pod spacing, pulse period

### Coolant Floor Mist

A coolant line weeps a low cold mist across the bay floor. The mist slides between pod bases and climbs the nearest legs, catching the status light in soft pale bands.

*observed · scene · sustained*<br>
Suggested methods — volumes, fluids, scattering<br>
Controls — mist height, drift speed

### Pod Fault Crack

When one pod detects a fault, its indicator turns from blue to red and its frost cracks in a sharp zigzag. The crack runs across the glass once and stops, leaving the chamber lit in a steady warning glow.

*designed · object · reactive*<br>
Suggested methods — fracture, lighting<br>
Controls — crack speed, warn glow

### Sleep Memory Drift

A sleeper's dreams leave the pod as drifting points of light that rise toward the ceiling and gather into a loose field. As the sleeper wakes, the points fall back into the glass and fade out.

*imagined · body · transition*<br>
Suggested methods — particles, motion, depth<br>
Controls — drift length, rise speed

### Frozen Prism Bay

Coolant freezes into a crystal lattice that refracts the lamps into a repeating pattern along the walls. Each cycle the lattice reshapes into a new geometric arrangement without ever losing its grid.

*imagined · scene · loop*<br>
Suggested methods — geometry, growth, refraction<br>
Controls — lattice scale, regrow rate

### Ice Seal Crystal

Under close view, an ice crystal sprouts branching arms across a pod's seal in six-fold patterns. Each arm stops when it meets another, and the crystal finally fills the seal's groove with a pale rim.

*observed · micro · once*<br>
Suggested methods — growth, texture, lighting<br>
Controls — arm count, growth speed

## Engine Rooms and Gravity

Show drive heat, plasma flow and the gravity plates that decide which way is down inside the engine compartment.

### Vent Heat Shimmer

Above the engine room vents, the air warps in rippling bands that bend the catwalk railing behind. The bands rise and thin out, and the distortion weakens where cooler air from a side passage mixes in.

*observed · scene · sustained*<br>
Suggested methods — distortion, volumes, lighting<br>
Controls — shimmer height, vent spacing

### Conduit Plasma Packets

A transparent conduit carries packets of hot plasma around the engine ring. Each packet glows brighter as it nears the coil, then dims as it passes and leaves a warm afterglow along the inner wall.

*inferred · object · loop*<br>
Suggested methods — lighting, fluids, color<br>
Controls — packet spacing, glow speed

### Reactor Grate Pulse

A reactor core sits behind a grate and pulses in a slow, steady cycle. Each pulse flares through the gaps in the grating and lights the dust in the air before it settles to a dim ember.

*observed · scene · loop*<br>
Suggested methods — lighting, volumes, noise<br>
Controls — pulse period, core glow

### Engine Shutdown Cascade

When the drive is shut down, its coil lights fade in order from the core outward. The last glow hangs in the coolant haze, then dies, leaving the room lit only by orange maintenance lamps.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, time<br>
Controls — fade order, ember time

### Gravity Plate Ripple

When artificial gravity engages, the floor plates send a faint ripple up through the air. Dust above each plate bends toward it, and a shallow distortion rolls outward until the room settles flat.

*inferred · scene · reactive*<br>
Suggested methods — distortion, fields, depth<br>
Controls — plate spacing, ripple speed

### Dust Settles at Power-Up

As gravity plates power up, loose dust falls from the ceiling vent in a pale sheet onto the deck. It settles and leaves a dark patch wherever a crew member is standing, then the patches slowly fade.

*observed · scene · once*<br>
Suggested methods — particles, decals, lighting<br>
Controls — dust density, print depth

### Coil Spark Crawl

A coil connection arcs across a gap, and small blue sparks crawl along the conductor. Each spark hops a little farther before dying out, and the last one lingers as a thin trail above the bench.

*observed · object · reactive*<br>
Suggested methods — particles, lighting, trails<br>
Controls — spark reach, trail life

### Gravity Fold Stairs

When the gravity plates tilt, the engine room stairs fold upward into a loop a walker can climb back to the floor. As the plates settle, the loop unfurls and the stairs flatten into their normal shape.

*imagined · scene · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — fold angle, unfold speed

## Medbay Procedures

Show monitors, scanners and sterile instruments as care moves from routine checks to urgent treatment, kept non-graphic throughout.

### Vital Trace Sweep

A bedside monitor draws a steady trace that sweeps across its screen. Each beat brightens the line for an instant, then the trace fades as the next one arrives and the sweep repeats.

*observed · object · loop*<br>
Suggested methods — lighting, data, typography<br>
Controls — sweep speed, beat glow

### Scanner Ring Pass

A diagnostic ring glides along the bed in a slow band of pale light. Where the band passes, a faint layered outline appears on the display and fades once the band reaches the feet.

*observed · body · once*<br>
Suggested methods — lighting, depth, sprites<br>
Controls — ring width, pass speed

### Sterile Lamp Shift

A surgical lamp swings into place and the shadows in the room shift from heavy to thin. The bright circle settles over the bed while the corners fall back into a softer dim.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, masking<br>
Controls — lamp arc, shadow softness

### Sterilizer Vapor Clear

A sterilizer door opens and a thin cloud of warm vapor rolls across the instrument shelves. The vapor clears from the top down, leaving the steel gleaming under the overhead lights.

*observed · object · once*<br>
Suggested methods — volumes, scattering, lighting<br>
Controls — vapor depth, clear speed

### Triage Board Slide

A triage board shows a column of patient cards. When a reading changes, its card turns from calm blue to amber and slides up the board, pushing the others down with a short glide.

*designed · screen · reactive*<br>
Suggested methods — sprites, motion, color<br>
Controls — slide speed, card count

### Nanite Lattice Veil

A cloud of medical nanites rises from the injector and spreads into a faint glowing veil above the bed. The veil tightens over the patient's arm and fades once the surface reads as stable.

*imagined · object · sustained*<br>
Suggested methods — particles, fields, motion<br>
Controls — veil density, drift rate

### Pulse Echo Dome

A dome of pale light sits over the bed and swells with each heartbeat. Rings roll outward through the room and fold back into the scanner, returning the dome to its resting size.

*imagined · scene · loop*<br>
Suggested methods — geometry, lighting, feedback<br>
Controls — dome size, ring spacing

### Drip Chamber Bead

A drip chamber lets one bead fall at a time into the tubing, each catching the window light before it lands. The beads slow as the bag empties, and the last one hangs in the chamber.

*observed · object · sustained*<br>
Suggested methods — particles, lighting, refraction<br>
Controls — drip rate, bead size

## Galley and Hydroponics

Show grow lighting, tank levels and galley steam as food is cooked and grown on a ship.

### Tier Pump Fill

Nutrient fluid is pumped to the top of a tower, then fills each tray in turn from the top down. Each full tray overflows in a thin bright sheet onto the tray beneath before the cycle drains and starts again.

*observed · scene · loop*<br>
Suggested methods — fluids, lighting, instancing<br>
Controls — fill rate, tray count

### Spectrum Band Crawl

Grow lamps above the bench step through a slow spectrum, so colored bands crawl across the racks from one end to the other. Each band lights the leaves in its color, then fades as the next one enters.

*observed · scene · loop*<br>
Suggested methods — color, lighting, instancing<br>
Controls — band width, crawl speed

### Galley Steam Plume

A large pot releases a broad plume of steam as its lid lifts. The plume rises toward the exhaust hood, bends sharply toward the duct and disappears into the metal opening.

*observed · object · once*<br>
Suggested methods — volumes, scattering, lighting<br>
Controls — plume width, hood pull

### Mess Table Ripples

Lamps hang low over a long mess table, and their reflections ripple across the polished surface with each faint vibration of the hull. The ripples fade within seconds and the table lies flat again.

*observed · scene · loop*<br>
Suggested methods — reflection, depth, fields<br>
Controls — table length, ripple decay

### Tank Waterline Tilt

When the ship turns, the water in a clear hydroponic tank slides to one side and climbs the glass. The surface rocks back and forth, sending light bands across the leaves above before it settles flat.

*inferred · object · reactive*<br>
Suggested methods — fluids, reflection, motion<br>
Controls — tilt angle, wobble decay

### Sprout Shelf Mirage

A grow shelf projects a translucent ghost of the plant it will hold next week. The ghost slowly fills in with real leaves until its outline and the living plant overlap exactly.

*imagined · object · transition*<br>
Suggested methods — sprites, color, feedback<br>
Controls — ghost opacity, fill speed

### Food Lift Shaft

A food lift rises between decks, its glass door throwing a moving square of light down the shaft. As the car passes each landing, the square sweeps across the wall and fades before the next floor.

*observed · scene · transition*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — lift speed, shaft light

### Stock Pot Bubbles

Under a close view of a simmering stock, bubbles rise and burst at the surface one after another. Each burst leaves a ring that spreads and fades, and the rings overlap into a shifting web.

*observed · micro · loop*<br>
Suggested methods — fluids, lighting, geometry<br>
Controls — bubble rate, ring size

## Warp Viewports

Show what a viewport displays as a ship enters warp, holds the fold, drops back to ordinary space and loses its field.

### Streak Stretch

As the ship crosses into warp, the stars in the viewport stretch into thin streaks that bend around the frame's edge. The streaks lengthen from the center outward until the view fills with colored light.

*inferred · cosmic · transition*<br>
Suggested methods — trails, distortion, depth<br>
Controls — streak length, bend radius

### Shear Seam

A sharp seam crosses the viewport and the stars on either side slide in opposite directions. The seam sweeps from top to bottom, leaving the outer stars smeared into bands behind it.

*inferred · cosmic · once*<br>
Suggested methods — distortion, fields, trails<br>
Controls — seam width, edge speed

### Warp Echo Ghosts

The viewport shows faint echoes of the ship's previous positions, repeated like afterimages down a long hallway. Each echo drifts sideways and fades, and new ones form whenever the ship changes heading.

*imagined · cosmic · loop*<br>
Suggested methods — feedback, trails, depth<br>
Controls — echo count, echo drift

### Destination Pinpoints

Exiting warp, the streaks shrink back into points one star at a time. A destination readout unrolls across the lower corner as the nearest sun appears small and bright at the center.

*designed · screen · transition*<br>
Suggested methods — typography, motion, sprites<br>
Controls — pinpoint speed, readout length

### Glass Tint Ripple

The viewport glass shows a faint rainbow tint as warp stress flexes its surface. The colors slide across the pane in slow bands, then the tint settles to a steady blue.

*inferred · object · reactive*<br>
Suggested methods — color, refraction, texture<br>
Controls — tint spread, ripple width

### Field Collapse Snap

If the warp field collapses, the streaks in the viewport snap back to points within a single frame. The glare on the glass goes dark, then a bright sun flashes at the center before the view steadies.

*designed · cosmic · once*<br>
Suggested methods — distortion, lighting, motion<br>
Controls — snap speed, glare fade

### Fold Crossing Pulse

As the ship reaches the fold, the stars gather into a thin bright disc that pulses once. The disc then spreads back out into the field, carrying every star slightly out of its old place.

*imagined · cosmic · once*<br>
Suggested methods — depth, color, lighting<br>
Controls — pulse size, pulse count

### Parallax Dust Swing

As the ship turns, specks of dust on the inside of the glass slide faster than the stars beyond. The specks sweep across the frame in a slow arc while the distant starfield barely shifts.

*observed · scene · reactive*<br>
Suggested methods — depth, motion, masking<br>
Controls — dust count, swing arc
