[All domains](../README.md) · [Source data](../domains/space-trading.json) · [Contribution guide](../../CONTRIBUTING.md)

# Space Sim and Flight Games

Flight-sim cockpits, station traffic, jump drives and mining beams, built from the grammar of cold void, amber lamps, white flares and tight camera chases.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Docking Guides](#docking-guides)
- [Hyperspace Spool](#hyperspace-spool)
- [Cargo Scanning](#cargo-scanning)
- [Mining Beams](#mining-beams)
- [Flight HUD and Gunsights](#flight-hud-and-gunsights)
- [Glare Bursts](#glare-bursts)
- [Frameshift Exit](#frameshift-exit)
- [Station Traffic Lights](#station-traffic-lights)

## Docking Guides

Show how a ship lines up with a port through approach corridors, alignment rings and guide lights that tighten as the final meters close.

### Corridor of Pale Lamps

Rows of pale lamps line a docking corridor and narrow toward the port mouth. When the ship drifts off center, the lamps on one side flicker amber until the hull slides back into the middle.

*observed · scene · sustained*<br>
Suggested methods — lighting, geometry, depth<br>
Controls — lamp spacing, corridor taper, approach speed

### Rings Closing on the Hull

Three concentric guide rings hover around a docking collar. Each ring turns green and snaps tight as the nose moves inward, while the outer ring flashes red whenever the hull drifts off line.

*observed · object · reactive*<br>
Suggested methods — geometry, color, motion<br>
Controls — ring count, close rate, offset tint

### Thread of Guide Light

Fine threads of light trail from a port arm and sway in the thruster wash. Each thread bends toward the ship's nose and pulses slowly as it reaches the hull.

*designed · object · loop*<br>
Suggested methods — particles, trails, lighting<br>
Controls — thread length, sway rate, glow width

### Last Meter Shadow

As the hull slides into the collar, the port's shadow stretches across the hull and shrinks until the inner lip cuts a thin dark line. Light spills in as the seal locks shut.

*observed · object · transition*<br>
Suggested methods — shadows, depth, lighting<br>
Controls — shadow offset, dock depth, fade distance

### Approach Vector Spokes

Evenly spaced thin arrows fan out from the port face and mark the safe approach path. The arrows bend when the ship yaws and straighten again once its heading returns to center.

*inferred · scene · sustained*<br>
Suggested methods — ribbons, geometry, instancing<br>
Controls — spoke count, vector length, drift rate

### Grip Spiral

Docking arms wrap the ship in slow spiral coils of light and draw it along a helix toward the port. The coils tighten with every meter until they fuse into one warm ring around the hull.

*imagined · scene · transition*<br>
Suggested methods — ribbons, lighting, motion<br>
Controls — coil count, tighten rate, hold glow

### Dust Through the Bay Grid

Dust motes in a docking bay drift through a grid of light beams. When thrusters blast through the grid, the motes scatter and then drift back into neat rows.

*observed · scene · reactive*<br>
Suggested methods — particles, fields, lighting<br>
Controls — dust density, beam width, settle time

### Ghost Berth Outline

A translucent outline of the berth hovers over the approaching ship. The outline sharpens and slides into place as the ship matches its contour, then fades away once the lock is made.

*designed · screen · transition*<br>
Suggested methods — compositing, depth, masking<br>
Controls — outline opacity, ghost offset, lock delay

## Hyperspace Spool

Build tension before a jump as charge gathers in the drive, stars stretch into streaks and the hull begins to pull away from ordinary space.

### Coil Charge Ring

A drive nozzle wraps its exhaust into a rising ring of blue coils. Each coil brightens in turn until the whole ring hums white and the hull begins to shimmer.

*designed · object · sustained*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — coil count, charge rate, glow width

### Star Streak Ramp

Pinpoint stars stretch into thin lines as the spool climbs. The lines lengthen from the edges inward until the whole field becomes a tunnel of bright strokes.

*designed · cosmic · transition*<br>
Suggested methods — motion, trails, depth<br>
Controls — streak length, ramp time, star density

### Hull Edge Tear

The hull outline splits along a thin seam of light and drifts apart from itself. The gap widens toward the bow until the ship reads as two overlapping copies of its silhouette.

*designed · object · transition*<br>
Suggested methods — distortion, masking, lighting<br>
Controls — tear width, edge speed, fade length

### Mass Lock Ripple

A gravity pull sends faint rings across the starfield as the ship nears a jump point. Each ring travels outward and dims until the lock clicks and the rings stop in place.

*designed · scene · reactive*<br>
Suggested methods — displacement, lighting, fields<br>
Controls — ripple count, lock radius, pulse delay

### Spool Wake in Dust

A dusty wake lingers behind the spooling ship and pulses with each charge beat. The dust brightens in rings along the trail and drifts into a slow spiral before fading into the dark.

*designed · scene · loop*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — wake spacing, dust drift, glow life

### Tunnel Lensing

Starlight bends around the ship into a spinning lens that stretches the view into a long tunnel. The lens tightens until the ship's own shadow is the only dark point inside a ring of color.

*imagined · scene · transition*<br>
Suggested methods — refraction, distortion, depth<br>
Controls — lens strength, tunnel radius, bend speed

### Gate of Sealed Light

A distant gate of light seals in a single beat and folds the stars into one bright arc. The ring closes behind the ship and the arc shrinks to a point no bigger than a pinprick.

*imagined · planetary · once*<br>
Suggested methods — lighting, geometry, time<br>
Controls — gate width, seal time, ring count

### Breath of the Drive

Space around the ship swells and shrinks in slow breaths that tint the stars from blue to red. On each inhale faint filaments drift inward toward the drive, and on each exhale they scatter outward.

*imagined · cosmic · loop*<br>
Suggested methods — fields, noise, color<br>
Controls — breath period, pulse depth, hue shift

## Cargo Scanning

Reveal what a hold contains through scanning sweeps, density layers, tag checks and hidden bays that flicker as containers are sorted.

### Sweep Through the Crates

A flat blue scan sheet passes across a stacked hold. Each crate turns translucent for a moment, showing dark machine cores, bright food packs and sealed tubes before the sheet moves on.

*observed · object · once*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — sweep speed, sheet width, core glow

### Density Slices

A crate splits into horizontal slices colored by density. Dense metal glows deep red while foam padding fades to pale green, and the slices drift slightly apart as the scan runs.

*inferred · object · sustained*<br>
Suggested methods — volumes, color, depth<br>
Controls — slice count, density scale, hue range

### Pallet Grid Check

Rows of pallets light up in a grid as the scanner reads each one. A pallet whose contents disagree with its tag flares orange and holds that color while the rest settle to green.

*designed · scene · reactive*<br>
Suggested methods — geometry, color, instancing<br>
Controls — grid pitch, flash delay, mismatch tint

### Hidden Bay Reveal

A false wall in the hold fades as the scanner passes through it. A faint seam appears, then the compartment opens and reveals a second row of containers stacked behind the first.

*inferred · scene · transition*<br>
Suggested methods — masking, depth, fields<br>
Controls — wall thickness, reveal speed, seam glow

### Grain Count in the Hold

Dust grains drifting through a hold catch the scanner light and sparkle. Their count builds across the sweep, and the cloud thickens where a loader has shaken loose a container lid.

*observed · micro · sustained*<br>
Suggested methods — particles, lighting, noise<br>
Controls — grain density, sheen width, count rate

### Tag Unroll

A label on a crate unrolls as the scanner reads its barcode. Printed characters slide into place, a stamp flashes, and the tag curls back onto the crate.

*designed · object · once*<br>
Suggested methods — typography, decals, motion<br>
Controls — tag length, unroll speed, stamp count

### Scan Echo Stack

Each scan of a crate leaves a fading copy of its outline floating above the hold. The copies stack upward in a tower, each one older, fainter and slightly offset from the last.

*imagined · scene · loop*<br>
Suggested methods — trails, feedback, depth<br>
Controls — echo count, fade rate, stack height

### Route Memory on Steel

A crate's past journey is traced as faint lines of light across its surface. Each port it visited lights up as a node, and the trace links them into a looping path that dims slowly.

*imagined · object · reactive*<br>
Suggested methods — ribbons, lighting, data<br>
Controls — route count, trace speed, glow life

## Mining Beams

Show laser cuts on rock as heat, fracture, dust and exposed crystal, with each beam made visible through the air it passes.

### Beam Heat Halo

A steady red-orange laser meets a dusty rock and throws a warm halo across its face. The halo spreads and turns toward white as the spot heats, then dims when the beam pauses.

*observed · scene · sustained*<br>
Suggested methods — lighting, color, fields<br>
Controls — beam width, halo radius, heat shift

### Cut Seam in Glow

A narrow seam glows as the beam drills into stone. Thin cracks split outward from the bright line and tiny flakes drop away as the seam deepens.

*observed · object · sustained*<br>
Suggested methods — fracture, lighting, growth<br>
Controls — seam depth, glow width, crack speed

### Crystal Flash Sweep

A beam sweeps over a band of crystal and every facet flashes in turn. The flashes trail behind the beam and settle into a faint sheen once the light moves on.

*observed · object · reactive*<br>
Suggested methods — lighting, color, refraction<br>
Controls — vein width, flash count, sparkle size

### Dust Column Fan

A cutting beam lifts a column of gray dust that fans out in the thin wind. The column bends as it rises and thins to a haze high above the surface.

*observed · landscape · sustained*<br>
Suggested methods — particles, fluids, volumes<br>
Controls — plume height, fan width, drift rate

### Harmonic Groove

The beam sings into the rock and a groove forms in the shape of its tone. Each pitch carves a ridge, and the ridges settle into a striped spiral that wraps the stone.

*imagined · object · transition*<br>
Suggested methods — displacement, audio, geometry<br>
Controls — tone count, groove depth, sweep speed

### Prism Lattice Loop

A beam enters a lattice of crystal rods and splits into a fan of colored lines. Each line bounces off a rod and reforms into the next beam, looping through the lattice indefinitely.

*imagined · scene · loop*<br>
Suggested methods — refraction, instancing, lighting<br>
Controls — lattice pitch, split count, ray speed

### Grid Scan Pulse

A mining beam sweeps a cliff face in a grid of rapid pulses. Each row flashes where the beam lands, then goes dark as the next row lights up above it.

*designed · object · loop*<br>
Suggested methods — sprites, motion, lighting<br>
Controls — pulse rate, row spacing, fade delay

### Cutting Shadows

A beam slices through a dust cloud and casts sharp shadows of drifting grains across the rock. The shadows slide as the dust settles and vanish when the beam is shut off.

*inferred · scene · reactive*<br>
Suggested methods — shadows, volumes, scattering<br>
Controls — shadow width, dust depth, light angle

## Flight HUD and Gunsights

Pitch ladders, bank arcs, lead markers and shell tracks show how the aircraft is angled and where a shot will meet a moving target.

### Pitch Ladder Scroll

Horizontal bars labeled in degrees slide up and down the display as the nose rises and falls. The rungs bend near the edge of the field while the center bar stays fixed on the horizon.

*designed · screen · sustained*<br>
Suggested methods — typography, geometry, motion<br>
Controls — rung spacing, pitch speed, rung width

### Bank Arc Sweep

A curved bank scale rotates along the top of the display as the aircraft rolls. A marker stays upright on the arc and shifts color when the bank passes into a steep turn.

*designed · screen · reactive*<br>
Suggested methods — geometry, motion, color<br>
Controls — arc radius, bank tick, roll delay

### Lead Marker on the Target

A small circle appears ahead of a moving enemy to show where a shell will meet its path. The circle slides further ahead as the target speeds up and locks solid once the lead is correct.

*designed · screen · reactive*<br>
Suggested methods — sprites, motion, compositing<br>
Controls — lead distance, target speed, mark pulse

### Shell Track Ghost

A faint arc of light traces a shell's predicted path across the sky before the shot fires. The arc bends with the drop of gravity and fades into the sky as the shell passes along it.

*observed · scene · sustained*<br>
Suggested methods — trails, lighting, depth<br>
Controls — arc height, trace fade, shell speed

### Lead Spiral

A lead marker trails a spiral of light that wraps around the target like a leash. The spiral tightens as the target turns and loosens into a wide loop when the target breaks away.

*imagined · screen · loop*<br>
Suggested methods — ribbons, trails, motion<br>
Controls — spiral turns, trail length, spin rate

### Hazard Cage

Corner brackets close around a target that crosses too far off the nose. The brackets shrink and turn red until the target drops out of the cage and the brackets snap back open.

*imagined · screen · transition*<br>
Suggested methods — geometry, depth, masking<br>
Controls — cage radius, closing speed, warning hue

### Ladder Around the Planet

Pitch rungs bend around a planet's curve and wrap it like rings of latitude. As the craft climbs, the rungs slide toward the limb and show the ship's angle against the planet's surface.

*imagined · planetary · sustained*<br>
Suggested methods — geometry, camera, depth<br>
Controls — rung arc, planet radius, horizon warp

### Horizon Line Drift

A thin horizon line drifts across a gray field as the craft levels off. Its color shifts from white to amber when the nose dips below it and returns to white when the nose lifts.

*designed · screen · sustained*<br>
Suggested methods — motion, depth, color<br>
Controls — line width, drift speed, tint shift

## Glare Bursts

Sun glare, lens bloom and sudden starburst flashes wash across the view, then ease back as the displays dim and the eye adjusts.

### Sun Edge Stripe

A bright horizontal stripe crosses the view as the sun clears a planet's limb. The wash spreads from one edge until the instruments fade into a flat white sheet.

*observed · scene · transition*<br>
Suggested methods — lighting, compositing, depth<br>
Controls — stripe width, flare length, wash speed

### Bloom on Polished Hull

A reflection flares across the hull when a thruster fires near a polished panel. The bloom spreads over the metal and then recovers while the panel slowly darkens again.

*observed · object · reactive*<br>
Suggested methods — lighting, post, color<br>
Controls — bloom radius, hull gloss, recovery time

### Iris Stop Down

A bright star blooms into a hexagonal starburst across the display. An iris narrows the view to a small clear circle as the glare fades into a dark ring.

*designed · screen · transition*<br>
Suggested methods — post, masking, depth<br>
Controls — iris size, flare count, close speed

### Panels Dim in Steps

Display panels dim in steps as a flare passes, leaving the brightest readout visible. Each dimmed panel fades to a dark tint that slowly returns to its normal color.

*designed · screen · transition*<br>
Suggested methods — color, lighting, masking<br>
Controls — dim steps, hold time, edge tint

### Ghost Ring Lens

A bright star throws a chain of faint colored rings across the view. The rings drift along a line through the frame and collapse into a single point of light at the far edge.

*imagined · scene · loop*<br>
Suggested methods — compositing, refraction, geometry<br>
Controls — ring count, ghost spacing, drift speed

### Sheen on Dusty Rock

Sunlight skims over a dusty asteroid field and forms a silver sheen across the rocks. The sheen slides from one rock to the next as the camera turns slowly.

*observed · landscape · sustained*<br>
Suggested methods — scattering, lighting, fields<br>
Controls — glare width, dust sheen, sweep angle

### Light Burns Through

A sudden spike of light burns a hole through the dark side of the sky. The hole crackles with noise and then fills back in from its edges as the view returns.

*imagined · cosmic · once*<br>
Suggested methods — lighting, noise, depth<br>
Controls — burn radius, noise scale, heal time

### Visor Flare Trail

A helmeted pilot turns toward a bright sun and a thin trail of light sweeps across the visor. The trail shortens as the head turns away and fades out.

*observed · body · reactive*<br>
Suggested methods — lighting, trails, compositing<br>
Controls — flare length, trail decay, visor angle

## Frameshift Exit

Show emergence from faster-than-light travel as the ship resolves out of stacked afterimages, stars snap back into place and loose debris catches up.

### Ghost Stack Resolve

A ship emerges as a stack of dim copies offset along its path. Each copy snaps into the real hull from front to back until a single bright ship remains.

*imagined · object · transition*<br>
Suggested methods — trails, feedback, depth<br>
Controls — copy count, resolve speed, offset width

### Stars Snap Back

Long star streaks shrink into points in one surge. The field flashes once as the points settle back to their normal sizes around the ship.

*designed · scene · transition*<br>
Suggested methods — motion, trails, lighting<br>
Controls — snap speed, streak decay, return rate

### Drag Burst on the Hull

As the ship drops out of the jump, a ring of loose particles flares from the hull and drifts outward. The particles cool from white to gray and scatter through the dark ahead of the bow.

*designed · object · once*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — burst radius, drift count, glow decay

### Debris Catch-Up

Debris left behind during the jump streaks back into view and overtakes the ship. Each piece brakes with a small flare and settles into a loose cloud near the hull.

*designed · landscape · once*<br>
Suggested methods — particles, motion, depth<br>
Controls — debris count, catch up speed, lag distance

### Exit Frost Ring

A ring of distorted light spreads across the space the ship occupies, and each crystal in it clears to show the new stars. The clear region then widens outward until the whole frame is sharp again.

*imagined · scene · transition*<br>
Suggested methods — refraction, distortion, depth<br>
Controls — ring radius, frost speed, clear time

### Relock Brackets

Target brackets sweep across the view to find the nearest landmark. Each bracket locks onto a star or station and turns from amber to green as it snaps into place.

*designed · screen · sustained*<br>
Suggested methods — geometry, color, motion<br>
Controls — bracket count, lock tint, scan speed

### Layered Exit Echo

The exit sends faint layers of light back through the jump in repeated echoes. Each echo arrives a little later and fainter, and the stack of echoes dims toward the dark.

*imagined · scene · loop*<br>
Suggested methods — feedback, time, depth<br>
Controls — echo delay, layer count, dim rate

### Hull Solidifies

A hull of dim static flickers and firms up from the bow backward. Each patch of grain settles into smooth metal until the whole ship holds one steady surface.

*designed · object · once*<br>
Suggested methods — noise, lighting, texture<br>
Controls — grain size, solid width, hull tint

## Station Traffic Lights

Port control lamps, berth beacons and lane markers signal which ships may move, hold or yield as traffic flows around a busy station.

### Berth Beacons Count Down

Small beacons along a berth ring blink in a countdown sequence that tells an arriving ship when to slow. The sequence restarts each time a new ship enters the lane.

*observed · object · loop*<br>
Suggested methods — lighting, color, motion<br>
Controls — beacon count, blink rate, tone shift

### Hold Pattern Lamps

Amber lamps circle a station on stacked orbits and signal waiting ships to hold. The rings brighten in turn and slide past one another as the traffic shifts.

*observed · scene · sustained*<br>
Suggested methods — lighting, motion, depth<br>
Controls — lane count, orbit speed, lamp spacing

### Yield Light Chain

A chain of green lights runs down a traffic lane and turns amber when a ship must yield. The amber link ripples back up the chain and each lamp dims in order behind it.

*designed · scene · reactive*<br>
Suggested methods — lighting, color, motion<br>
Controls — chain length, yield delay, green flow

### Control Tower Sweep

A rotating beacon on a station's crown throws thin light beams across the traffic. Each beam pauses on a cleared ship and lingers until that ship moves off the lane.

*observed · object · sustained*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — beam count, sweep rate, beam width

### Lane Markers Across the Void

Pale markers trace a traffic lane through empty space. A pulse travels down the lane at the speed of a passing freighter, then the markers return to a steady line.

*observed · cosmic · loop*<br>
Suggested methods — lighting, geometry, depth<br>
Controls — marker spacing, lane curve, pulse rate

### Cleared Corridor Glow

A corridor on a station map turns from red to green in a single pass. The glow spreads outward from the port mouth until the whole approach lane reads clear.

*designed · screen · transition*<br>
Suggested methods — color, motion, masking<br>
Controls — corridor width, clear speed, flash length

### Gridlock Knot

When too many ships hold the same lane, their lamps tangle into a knot of color. Each lamp loosens in turn and the knot unravels into straight lanes of light.

*imagined · scene · reactive*<br>
Suggested methods — lighting, geometry, motion<br>
Controls — knot count, untangle delay, lamp swirl

### Station Speaks in Light

A station flashes a pattern of colored lights across its hull that reads like a line of script. Each glyph slides into a new order until the lights settle into a steady ring around the hub.

*imagined · planetary · transition*<br>
Suggested methods — lighting, time, color<br>
Controls — glyph count, shift speed, signal width
