[All domains](../README.md) · [Source data](../domains/motorsport.json) · [Contribution guide](../../CONTRIBUTING.md)

# Real-World Motorsport

Pit stops, glowing brakes, gravel spray, airborne jumps and night laps show how racing machines and crowds make motion visible.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Pit Lane Work](#pit-lane-work)
- [Brake Glow](#brake-glow)
- [Rally Gravel](#rally-gravel)
- [Motocross Air](#motocross-air)
- [Drag Launch](#drag-launch)
- [Endurance Night](#endurance-night)
- [Podium Spray](#podium-spray)
- [Flags and Corners](#flags-and-corners)

## Pit Lane Work

Follow the fast choreography of a tyre change, from jacks and wheel guns to fuel rigs, pit boards and crew signals.

### Five Second Change

Four crew members lift a car on jacks while each wheel spins off in a blur. Four fresh wheels snap onto the hubs before the signal light turns green.

*observed · scene · once*<br>
Suggested methods — motion, trails, time<br>
Controls — wheel count, gun speed, lug spacing

### Tyre Stack Tower

Spare tyres stand in tall towers along the pit wall with their treads catching the overhead lights. As a wheel is pulled, the tower shortens by one tyre and the stack slides to close the gap.

*observed · object · sustained*<br>
Suggested methods — instancing, geometry, lighting<br>
Controls — stack height, tread depth, rack spacing

### Fuel Rig Pour

A fuel nozzle locks into the car's inlet and a bright stream fills the tank. When the flow stops, a faint wisp of vapour curls up past the rig's glowing indicator light.

*observed · object · reactive*<br>
Suggested methods — fluids, particles, lighting<br>
Controls — flow rate, nozzle gap, vapour wisp

### Pit Board Flip

A pit board flips through lap numbers one digit at a time. Each new digit lands with a bright flash, then the panel holds steady as the car bursts out of the box.

*observed · object · once*<br>
Suggested methods — typography, motion, lighting<br>
Controls — digit height, flash strength, hold time

### Ghost Wheel Rehearsal

Before the car enters, pale ghost wheels rehearse each lug nut turn in the air above the lane, tracing bright spirals that fade as the real wheels arrive.

*imagined · scene · loop*<br>
Suggested methods — trails, motion, lighting<br>
Controls — ghost count, spiral tightness, fade delay

### Lug Nut Ring

Each lug nut turns under a whirring gun, its hex edges catching a line of bright light. Metal shavings bloom off the thread in a small fan as the nut seats against the rim.

*observed · micro · reactive*<br>
Suggested methods — geometry, lighting, particles<br>
Controls — nut spacing, spark count, thread depth

### Jack Pad Slide

A hydraulic jack pad rises to meet the sill of a car. The long shadow of the chassis shortens and slides off the pad as the car drops clear of the lane.

*observed · object · transition*<br>
Suggested methods — motion, shadows, lighting<br>
Controls — pad height, shadow length, clearance

### Crew Hand Signal

A mechanic raises one arm and the arm leaves a short arc of light behind it. The arc fades and repeats each time the crew raises a new gesture to the driver.

*designed · body · loop*<br>
Suggested methods — animation, motion, trails<br>
Controls — signal speed, arm arc, trail length

## Brake Glow

Show heat moving through carbon discs, calipers and tyre rubber as braking turns motion into a visible glow.

### Disc Glow Ring

A carbon disc heats in a ring of orange around its friction track. The glow spreads inward as the driver brakes and dims to a dull rim as the wheel rolls free.

*observed · object · sustained*<br>
Suggested methods — lighting, color, texture<br>
Controls — glow width, heat band, cooling rate

### Caliper Heat Haze

Hot air shimmers above a red caliper after a long descent. Its outline wobbles in the rising heat while the bright slots of the disc stay sharp beneath.

*observed · object · sustained*<br>
Suggested methods — distortion, fields, depth<br>
Controls — caliper height, haze width, wobble speed

### Brake Dust Veil

Fine grey dust sheds from a brake pad and drifts across the wheel's spokes. Each spoke catches the dust in a faint trail that smears as the wheel turns.

*observed · object · sustained*<br>
Suggested methods — particles, trails, lighting<br>
Controls — dust density, spoke count, smear length

### Thermal Cooldown Sweep

In a thermal view, the paddock glows as each car rolls in. Each set of discs fades from white to orange to dark red in turn, until the warm trail recedes toward the garage.

*inferred · scene · transition*<br>
Suggested methods — fields, color, time<br>
Controls — sweep speed, band count, fade rate

### Lap Ring Record

Each braking zone stamps a faint ring of heat onto a carbon disc, like growth rings in a tree. After a race, the disc shows a bright band for every corner it has slowed.

*imagined · object · sustained*<br>
Suggested methods — texture, color, feedback<br>
Controls — band width, stamp delay, fade rate

### Pad Spark Drag

A worn pad drags a fine line of sparks along a steel disc. Each spark cools into a dark bead as it falls past the lower edge of the rotor.

*observed · micro · reactive*<br>
Suggested methods — particles, motion, lighting<br>
Controls — spark rate, drag length, pad width

### Warm Track Map

Across a race track, a thermal overlay shows each braking zone as a warm patch on the asphalt. The patches pulse once per lap, brightest where the cars slowed hardest.

*inferred · landscape · loop*<br>
Suggested methods — fields, color, geometry<br>
Controls — zone count, heat spread, loop period

### Fade Warning Ring

A dashboard ring glows amber when the brake temperature climbs past its limit. Its colour fills from the edge inward and a small numeral flickers inside the ring as it pulses.

*designed · screen · reactive*<br>
Suggested methods — color, typography, masking<br>
Controls — ring width, pulse rate, warn delay

## Rally Gravel

Gravel spray, dust clouds and loose surfaces show how small stones leave the tyre, hang in the air and settle again.

### Rooster Tail Spray

A rally car skids through a long bend and throws a fan of gravel from its rear wheels. Stones arc out in a wide curtain, then drop in a loose line along the verge.

*observed · scene · sustained*<br>
Suggested methods — particles, trails, fields<br>
Controls — spray arc, stone size, plume height

### Dust Cloud Trail

A dust cloud trails a car across a dry plain and hangs in the air long after it has passed. Its edges thin in the wind while the low sun turns the cloud into a warm brown wall.

*observed · landscape · sustained*<br>
Suggested methods — volumes, depth, noise<br>
Controls — cloud height, lag distance, haze density

### Gravel Trap Ridge

A tyre pushes a furrow through loose gravel and the displaced stones pile into a low ridge. The ridge slumps back into flat ground as the next car ploughs through.

*observed · landscape · transition*<br>
Suggested methods — displacement, geometry, texture<br>
Controls — ridge height, bank angle, spill width

### Fender Scuff Star

A loose stone strikes a fender and leaves a pale star-shaped scuff in the paint. Several chips flick away and the scuff settles into a thin chalky line.

*observed · micro · once*<br>
Suggested methods — decals, particles, texture<br>
Controls — scuff size, chip count, settle time

### Stone Calligraphy

Each stone leaves the tyre on a glowing tail, and the spray writes a curling stroke across the air. The stroke closes into a loop, then dissolves before the next car arrives.

*imagined · landscape · loop*<br>
Suggested methods — trails, typography, motion<br>
Controls — stroke width, stone count, loop period

### Sun Through Dust

Low sun passes through a dust haze behind the car and turns the air into a soft orange sheet. Darker bands of cloud cut across it as each gust rolls through the valley.

*observed · landscape · sustained*<br>
Suggested methods — scattering, lighting, depth<br>
Controls — haze density, sun angle, sky band

### Slide Mark Cross

A sideways slide leaves a long dark stripe in the gravel, its edges sharp where the tyre bit hardest. Loose stones from the stripe roll into the furrow as the car recovers.

*observed · scene · once*<br>
Suggested methods — decals, displacement, texture<br>
Controls — mark length, spray width, edge crisp

### Dust Window Wipe

A wiper sweeps a fan of dust off the windscreen in a clean arc. Each pass reveals a little more of the bend before a fresh cloud rolls back in from the edge.

*designed · screen · reactive*<br>
Suggested methods — masking, noise, depth<br>
Controls — wipe speed, clear width, cloud return

## Motocross Air

Jumps, whips and landings turn a rider's arc into a readable trail of dust, sand and shadow.

### Whip Arc Trail

A rider flicks the bike sideways in midair, and the rear wheel swings in a flat arc. A thin trail of dust hangs in the shape of that arc before it drifts apart.

*observed · scene · once*<br>
Suggested methods — motion, trails, particles<br>
Controls — whip angle, arc height, trail decay

### Takeoff Dust Burst

A front wheel lifts off the lip of a jump and throws a fan of sand upward. The cloud spreads in a broad dome before sinking back onto the dirt.

*observed · scene · once*<br>
Suggested methods — particles, volumes, animation<br>
Controls — lip height, burst size, settle time

### Landing Shadow Sink

A bike's shadow stretches across a sandy slope as it comes down, then sharpens into a dark dot. The slope gives way in a shallow crater that spreads out from the tyre.

*observed · landscape · transition*<br>
Suggested methods — shadows, fields, depth<br>
Controls — sink depth, shadow length, rut width

### Berm Ripple Wave

A rider's wheel presses down a row of sandy berms, and each one ripples forward in a low wave. The waves catch up with the next bank and fold the ridge flat.

*observed · landscape · reactive*<br>
Suggested methods — displacement, texture, fields<br>
Controls — berm height, wave count, ripple speed

### Afterimage Chain

Each whip leaves a ghost copy of the rider hanging in the air, and the copies link into a chain. The chain spins slowly over the jump and dissolves at the landing.

*imagined · body · loop*<br>
Suggested methods — motion, trails, depth<br>
Controls — ghost spacing, chain spin, dissolve time

### Spinning Spoke Disc

In the air, the rear wheel spins fast enough that its spokes blur into a disc. The disc flickers as the spokes pass the light, then slows into visible spokes as the bike drops.

*observed · object · once*<br>
Suggested methods — motion, lighting, animation<br>
Controls — spoke speed, flicker rate, drop slowdown

### Tread Print Fade

A bright sand patch under a landing tyre shows its tread pattern for a moment. The grooves fade from the edges inward as the wind sweeps the sand back over the print.

*observed · object · once*<br>
Suggested methods — decals, texture, noise<br>
Controls — print clarity, groove count, wind speed

### Sand Tail Ribbon

A long ribbon of sand streams off the rider's back wheel as the bike flies over a crest. The ribbon twists in crosswinds and breaks into short wisps at its end.

*observed · scene · sustained*<br>
Suggested methods — ribbons, fluids, noise<br>
Controls — ribbon width, twist rate, wisp count

## Drag Launch

Burnouts, launch lights and tyre smoke turn a standing start into a dense, short-lived spectacle of heat and haze.

### Burnout Smoke Column

Rear tyres spin on the line and a thick white column of smoke climbs past the stands. Sunlight behind it turns the column into a bright glowing shape that drifts slowly sideways.

*observed · scene · sustained*<br>
Suggested methods — volumes, fluids, lighting<br>
Controls — smoke density, column height, wind drift

### Staging Light Tree

Three amber lamps light one after another above the lane, then a green lamp blinks on. Each lamp leaves a short bloom of color that fades before the next one begins.

*observed · object · once*<br>
Suggested methods — lighting, animation, color<br>
Controls — lamp spacing, bloom size, blink rate

### Stacked Smoke Plates

Each burnout pushes a flat ring of smoke up from the tyres, and the rings stack like plates above the lane. The stack slowly tilts and spills its layers onto the stands.

*imagined · scene · sustained*<br>
Suggested methods — volumes, fluids, depth<br>
Controls — ring spacing, stack tilt, spill rate

### Driver Pressed Back

At the launch, the driver's helmet snaps back into the seat and the background stretches into streaks. The streaks shrink back to points once the car reaches its top speed.

*observed · body · once*<br>
Suggested methods — motion, distortion, depth<br>
Controls — snap speed, streak length, settle point

### Slick Burn Mark

A burnout leaves a dark glossy ring on the asphalt where the tyre rubber has melted. The ring fades from the outside in as the smoke clears and the surface cools.

*observed · object · once*<br>
Suggested methods — decals, texture, time<br>
Controls — mark ring, fade edge, cool time

### Finish Flash Cloud

At the finish, a bright camera flash lights the cloud of tyre smoke from within. The cloud glows for an instant, then its edges drift apart and the lane clears.

*observed · scene · once*<br>
Suggested methods — lighting, volumes, fluids<br>
Controls — flash strength, cloud glow, drift apart

### Tyre Bulge Under Load

Under launch torque, a drag slick bulges outward at its contact patch. The bulge ripples around the tyre and flattens as the car gains traction.

*observed · object · sustained*<br>
Suggested methods — displacement, geometry, animation<br>
Controls — bulge height, ripple speed, contact width

### Timing Beam Break

A timing beam across the lane flickers as the car breaks it. A bright tick flashes on the display and a thin line of light hangs in the air for a moment.

*observed · object · once*<br>
Suggested methods — lighting, trails, animation<br>
Controls — beam height, tick flash, line fade

## Endurance Night

Headlights, track lamps and dawn light pick out long race laps in darkness, each beam revealing a different part of the circuit.

### Headlight Sweep

A car's twin headlights swing across a dark corner and pick out the barriers one by one. Each beam fades into the night as the car exits and the next pair of lights rises from the straight behind.

*observed · scene · loop*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — beam angle, sweep speed, fall off

### Track Lamp Rows

Rows of floodlights line a long straight and form a bright chain that runs into the distance. Moths drift through the glow and cast tiny flickering shadows on the track surface.

*observed · landscape · sustained*<br>
Suggested methods — instancing, lighting, depth<br>
Controls — lamp spacing, glow radius, horizon fade

### Dawn Headlight Fade

As the sky lightens over the circuit, the headlight beams grow pale and thin against the rising dawn. Each beam disappears in turn until only the glowing dashboard lamps of the cars remain.

*observed · landscape · transition*<br>
Suggested methods — color, lighting, time<br>
Controls — beam pallor, dawn glow, lamp persist

### Rain Light Streaks

Rain on the track catches each headlight and stretches it into a long white streak. The streaks shift and break apart in the puddles where a passing car throws a sheet of spray.

*observed · scene · reactive*<br>
Suggested methods — reflection, particles, lighting<br>
Controls — wet sheen, streak length, puddle count

### Light Lattice Night

Tall light towers around the circuit link their beams into a glowing lattice. The lattice tilts slowly as the wind moves, and each car passes through its moving squares.

*imagined · landscape · loop*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — tower count, lattice sway, square size

### Lap Light Trail

Over a long night, each lap's headlights leave a faint trail of light across the timing screen, and the trails stack into a bright ring of lines. As the laps pass, the oldest trails fade first.

*designed · screen · sustained*<br>
Suggested methods — trails, lighting, data<br>
Controls — lap count, trail fade, stack spacing

### Oil Sheen Patch

Oil drips from a car's underside and leaves dark patches that catch the headlight beams. The patches glow with rainbow sheen before drying into a dull stain.

*observed · object · once*<br>
Suggested methods — reflection, color, texture<br>
Controls — patch size, sheen shift, drying time

### Pit Garage Window

A pit garage glows through its open shutter and throws a long rectangle of warm light across the lane. Crew shadows cross the rectangle in turn, stretching and shortening as they move.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — window width, crew count, shadow stretch

## Podium Spray

Champagne, confetti and camera light show how liquid, paper and glints scatter outward, fall and fade.

### Champagne Cork Pop

A cork pops from a bottle and a pale cloud of mist bursts from the neck. Droplets fan out in a crown of tiny arcs that catch the podium lights before falling.

*observed · object · once*<br>
Suggested methods — fluids, particles, lighting<br>
Controls — cork speed, spray arc, foam count

### Champagne Fan Spray

A winner sprays a long fan of champagne across the crowd, and each droplet traces a glittering arc. The fan keeps moving as the bottle swings, sweeping the front row in turn.

*observed · scene · sustained*<br>
Suggested methods — particles, trails, motion<br>
Controls — fan width, droplet count, swing speed

### Confetti Burst Rain

Paper confetti bursts from a cannon above the podium and spreads into a wide ring. The flakes flip as they fall and catch the light in flashes before they land on the steps.

*observed · scene · once*<br>
Suggested methods — particles, motion, fields<br>
Controls — burst radius, flake count, fall speed

### Foam Rivulet

A thin stream of champagne runs down the side of a glass and leaves a lace of bubbles. The bubbles rise in a steady column, each one popping at the surface with a tiny ring.

*observed · object · sustained*<br>
Suggested methods — fluids, refraction, texture<br>
Controls — foam density, rise speed, pop size

### Camera Flash Bloom

Camera flashes pop across the crowd in a random scatter. Each flash leaves a bright starburst that fades in a second, and then a new one flares somewhere else.

*observed · scene · loop*<br>
Suggested methods — lighting, sprites, animation<br>
Controls — flash rate, starburst size, fade time

### Cup Gleam Sweep

A gold cup on the podium catches a sweep of light from one side. The reflection slides across its curved surface and the bright highlight stops at the engraved rim.

*designed · object · once*<br>
Suggested methods — reflection, lighting, geometry<br>
Controls — sweep speed, highlight width, rim stop

### Golden Mist Weather

A pop releases a golden cloud that rises above the podium and condenses into a slow drizzle of tiny bubbles. The drizzle falls back over the winners and coats them in a glittering haze.

*imagined · scene · sustained*<br>
Suggested methods — volumes, particles, lighting<br>
Controls — mist height, drizzle density, haze glow

### Pour Light Column

A bottle held high pours a thin column of liquid that catches the stage light. The column bends in the air and splits into separate drops that glitter as they fall into a glass.

*observed · object · once*<br>
Suggested methods — fluids, lighting, particles<br>
Controls — column width, split height, drop glitter

## Flags and Corners

Flags, sidecar leans and karting slides show how banners, bodies and small machines hold their balance through a turn.

### Chequered Flag Wave

A chequered flag unfurls and flaps in the wind, its black squares folding into bright white ripples. Each wave pulls the pattern tighter until the flag snaps flat and the squares line up.

*observed · object · loop*<br>
Suggested methods — animation, geometry, lighting<br>
Controls — flag width, ripple count, snap delay

### Finish Line Slice

The leading car crosses a painted line and a thin slice of light cuts across the whole frame. The slice widens into a bright stripe before the rest of the field passes through it in a rush.

*observed · scene · once*<br>
Suggested methods — masking, lighting, motion<br>
Controls — slice width, stripe glow, field rush

### Sidecar Lean Arc

A sidecar crew hangs out over the rail as the outfit turns, and the passenger's shadow stretches across the track. The lean angle grows until the sidecar wheel lifts clear of the surface.

*observed · scene · sustained*<br>
Suggested methods — motion, shadows, depth<br>
Controls — lean angle, shadow stretch, wheel lift

### Kart Oversteer Arc

A kart slides through a tight hairpin with its rear end swinging wide. A thin line of rubber dust traces the slide and dims as the kart straightens.

*observed · object · once*<br>
Suggested methods — trails, particles, motion<br>
Controls — slide angle, dust line, fade time

### Kart Exhaust Puffs

A small two-stroke kart throws a puff of blue exhaust with each pulse of the engine. The puffs fan out behind it in a beaded trail that drifts sideways in the wind.

*observed · object · loop*<br>
Suggested methods — particles, trails, time<br>
Controls — puff rate, puff size, drift angle

### Flag Echo Tunnel

Each chequered flag leaves a faint copy of its squares in the air. The copies stack as the flag waves and form a pale checkered tunnel above the grid.

*imagined · landscape · loop*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — echo count, tunnel height, echo fade

### Kart Dust Halo

Dust kicked up by a line of karts forms a hazy halo around the pack. The halo grows wider in the corners and shrinks back on the straights as the cloud is blown away.

*observed · scene · sustained*<br>
Suggested methods — volumes, fields, depth<br>
Controls — halo width, corner swell, cloud decay

### Green Flag Drop

A starter lowers a green flag and the pack leaves the line in a surge. Dust lifts from every wheel in a row, and the flag's shadow slides off the grid as the field accelerates away.

*observed · scene · once*<br>
Suggested methods — motion, shadows, particles<br>
Controls — surge speed, dust count, shadow slide
