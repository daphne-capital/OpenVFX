[All domains](../README.md) · [Source data](../domains/space-battles.json) · [Contribution guide](../../CONTRIBUTING.md)

# Space Battles and Fleet Combat

Fighters, capital ships, missile swarms and fleet arrivals show how engagements in open space read as bright, legible choreography.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Fighter Dogfights](#fighter-dogfights)
- [Capital Broadsides](#capital-broadsides)
- [Missile Swarms](#missile-swarms)
- [Point Defense](#point-defense)
- [Hull Breaches](#hull-breaches)
- [Fleet Warp-Ins](#fleet-warp-ins)
- [Debris Fields](#debris-fields)
- [Imagined Warfare](#imagined-warfare)

## Fighter Dogfights

Small craft wheel, dive and chase one another through lanes of light, debris and rolling shadow.

### Corkscrew Pursuit

A small wedge fighter rolls around a pursuing craft and leaves a cyan spiral behind it. The spiral tightens each time the pursuer cuts inside the turn.

*imagined · scene · sustained*<br>
Suggested methods — motion, trails, depth<br>
Controls — roll rate, chase gap, trail length

### Pair Break

Two fighters fly side by side until a flare lights between them. They split in opposite directions and their engine glows separate into two diverging arcs.

*designed · scene · once*<br>
Suggested methods — motion, particles, lighting<br>
Controls — break angle, burn time, spark count

### Canopy Glare

A pilot's visor catches a sun flare through the cockpit window. Each banking turn sweeps a bright blade of reflected light across the curved glass.

*imagined · body · loop*<br>
Suggested methods — reflection, lighting, depth<br>
Controls — visor tilt, sun angle, glint rate

### Wingman Shadow

A wingman's shadow falls across the armored hull beneath it. When the leader breaks left, the shadow slides over the plating and stops at the seam.

*imagined · scene · reactive*<br>
Suggested methods — shadows, fields, compositing<br>
Controls — shadow length, trail fade, tail gap

### Lane Weave

Fighters thread a gap between two slowly rotating towers of ice. Each craft leaves a brief wake that the next pilot crosses at full speed.

*designed · landscape · sustained*<br>
Suggested methods — volumes, trails, fields<br>
Controls — lane width, wake decay, weave period

### Afterburn Ladder

A fast fighter climbs through a ladder of afterburn rings, each one lighting as the craft passes. The rings fade from white to orange and drop away behind it.

*imagined · screen · transition*<br>
Suggested methods — particles, trails, color<br>
Controls — rung spacing, heat fade, climb rate

### Strafing Run

Cannon tracers cross a dark formation in rows of bright dashes. The fighter's path leaves a dotted line that hangs in space for a few seconds.

*designed · scene · once*<br>
Suggested methods — particles, trails, lighting<br>
Controls — pass length, tracer spacing, return delay

### Dead Stick Glide

A damaged fighter cuts its engines and coasts on a long silent arc. Its last glow flickers out and a thin cloud of loose paint drifts after it.

*imagined · object · once*<br>
Suggested methods — motion, lighting, particles<br>
Controls — glide angle, engine flicker, debris count

## Capital Broadsides

Massive hulls turn their batteries into long rows of fire, with each salvo arriving in a visible sequence.

### Broadside Rake

A capital ship turns its flank to the frame and fires a row of gun ports in sequence. Each bright lance leaves a glowing line that stays visible across the dark hull.

*designed · landscape · once*<br>
Suggested methods — lighting, trails, particles<br>
Controls — gun spacing, salvo delay, beam width

### Turret Lag

Heavy turrets rotate in slow tandem and lag behind a target crossing their arcs. Each turret fires once it catches up, leaving a staggered set of tracer threads.

*imagined · object · sustained*<br>
Suggested methods — motion, animation, trails<br>
Controls — turret count, track speed, recoil lag

### Shield Ripple

A hit lands on a faint curved shield and sends a ring of light across the hull. The ring bends around each antenna and dissolves at the far edge.

*imagined · scene · reactive*<br>
Suggested methods — distortion, lighting, fields<br>
Controls — ripple width, impact angle, fade rate

### Gun Deck Bloom

Gun ports flash in a repeating sequence along a long deck. Each flash opens a small cloud of white vapor that rises past the next port before fading.

*designed · object · loop*<br>
Suggested methods — lighting, volumes, particles<br>
Controls — port count, flash length, smoke rise

### Armor Scar

A beam crosses a gray armor plate and leaves a dark scorched band. The discoloration fades back to the original paint as the plate cools in the dark.

*designed · object · transition*<br>
Suggested methods — decals, texture, color<br>
Controls — scorch width, cool rate, paint return

### Escort Screen

A cordon of small escorts drifts ahead of the capital ship and each one weaves a faint trail. The trails cross into a net that thickens as the fleet advances.

*imagined · landscape · sustained*<br>
Suggested methods — particles, trails, depth<br>
Controls — screen depth, escort spacing, drift speed

### Salvo Count

Each salvo is tracked by a row of bright markers that light in order. The markers blink out one by one as the shots arrive at the target.

*designed · scene · once*<br>
Suggested methods — lighting, particles, time<br>
Controls — salvo size, marker spacing, hit delay

### Hull Lattice

A long hull is drawn as a lattice of glowing frames. Each cross-brace flashes in turn as firing travels through the structure and restarts when the last brace goes dark.

*imagined · object · loop*<br>
Suggested methods — geometry, lighting, depth<br>
Controls — frame count, brace spacing, pulse speed

## Missile Swarms

Dense clouds of small warheads swerve, scatter and close on targets through overlapping paths of exhaust.

### Swarm Fan

A missile rack opens and hundreds of small warheads fan outward in a widening cone. Each one traces a short arc, and the whole swarm curls toward the same distant point.

*imagined · scene · once*<br>
Suggested methods — particles, trails, motion<br>
Controls — launch spread, curve tightness, fan width

### Flock Turn

A missile swarm banks as one body with every member sharing a single turn. Stragglers split off and rejoin a moment later, leaving loose threads of exhaust.

*imagined · scene · sustained*<br>
Suggested methods — animation, trails, depth<br>
Controls — flock size, turn rate, cohesion

### Chaff Curtain

A cloud of bright chaff unfolds in front of an incoming swarm. Missiles dive into the glittering curtain, lose their bearing and spiral outward along confused paths.

*designed · scene · reactive*<br>
Suggested methods — particles, fields, noise<br>
Controls — chaff count, drift speed, flicker rate

### Seeker Lock

A missile seeker sweeps a thin cone of light across the sky. When the cone catches the target it snaps shut and the missile bends into a sharp new course.

*designed · object · once*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — lock width, lead angle, ping count

### Warhead Split

A missile breaks open in midair and releases a spray of smaller warheads. Each piece turns toward a different target and draws a branching tree of trails.

*imagined · scene · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — split count, split height, spray width

### Empty Racks

Launch cells along a hull empty one after another and each goes dark as its missile leaves. The ready lamps wink off in a fading row toward the bow.

*designed · object · transition*<br>
Suggested methods — animation, masking, lighting<br>
Controls — rack count, eject delay, ready glow

### Carrier Bloom

A carrier releases a steady ring of missile trails that expand outward like the petals of a flower. The petals fade slowly as the swarm disperses across the dark sky.

*imagined · landscape · loop*<br>
Suggested methods — particles, trails, color<br>
Controls — ring count, petal fade, bloom period

### Interception Net

A line of interceptors meets an incoming swarm and draws a net of bright links through it. Each link snaps when a missile is caught and the net tightens around the survivors.

*imagined · screen · reactive*<br>
Suggested methods — lighting, trails, geometry<br>
Controls — link spacing, snap delay, net shrink

## Point Defense

Small fast guns and lasers sweep incoming fire, leaving short bursts that catch debris before it reaches the hull.

### Flak Bloom

A point defense gun fires a rapid string of flak shells that burst into bright puffs. Each puff hangs for a moment and thins as the fleet's wake pushes it aside.

*designed · scene · once*<br>
Suggested methods — particles, lighting, volumes<br>
Controls — burst rate, puff size, settle time

### Lattice Cannon

A rotating cannon turret sprays a thin lattice of light across the sky. Each beam pulses on and off in a rhythm that matches its tracking speed.

*imagined · object · loop*<br>
Suggested methods — lighting, trails, animation<br>
Controls — beam count, pulse rate, track speed

### Missile Snap

A near miss flashes past the hull and a point defense laser catches it. The missile's trail curls backward as its fuel flares and the wreck falls away.

*designed · object · reactive*<br>
Suggested methods — trails, lighting, motion<br>
Controls — near miss gap, flare length, recoil curl

### Phalanx Wall

A dense bank of short beams hangs in front of a ship like a closed fan. Each beam rises to meet incoming fire and leaves a grid of cold white marks on the sky.

*imagined · screen · sustained*<br>
Suggested methods — lighting, fields, depth<br>
Controls — beam spacing, raise speed, mark fade

### Flak Shadows

The shadows of spent flak bursts stretch across the hull in the glare of a distant star. Each dark shape shortens and blurs as the burst cloud thins away.

*observed · scene · once*<br>
Suggested methods — shadows, lighting, fields<br>
Controls — shadow count, star angle, fade time

### Sensor Ping Ring

A sensor sweep rolls outward as a ring that lights each target it crosses. The marks left behind fade in the same order the ring touched them.

*imagined · screen · transition*<br>
Suggested methods — fields, distortion, feedback<br>
Controls — sweep speed, ring width, mark hold

### Debris Shield

A drifting shard strikes the glowing shield and bounces off as the bubble ripples. The ripple pushes nearby fragments outward in a short scatter.

*designed · object · reactive*<br>
Suggested methods — particles, displacement, fields<br>
Controls — shield radius, bounce angle, scatter reach

### Hot Gun Cooldown

A gun barrel glows bright orange after a long firing run. The color drains from the muzzle toward the breech as the barrel cools in the dark.

*observed · object · transition*<br>
Suggested methods — color, lighting, texture<br>
Controls — glow start, cool rate, ring spacing

## Hull Breaches

Seams open, air escapes and emergency seals close, shown through machinery and light rather than any harm to people.

### Seal Ribbon

A hull seam splits along a fine line and a sheet of white vapor vents outward. An emergency seal ribbon unrolls across the gap and locks as the flow thins away.

*imagined · object · once*<br>
Suggested methods — volumes, fluids, masking<br>
Controls — seam length, ribbon speed, lock delay

### Vent Plume

A cracked hull panel vents a frosted cloud across a dark bay. The plume drifts past floodlights and slowly turns into glittering crystals.

*designed · scene · sustained*<br>
Suggested methods — volumes, fluids, scattering<br>
Controls — plume width, drift speed, frost spread

### Pressure Door

A heavy door slides shut over a damaged compartment and the light inside turns amber. Each rivet on the closing edge flashes green as its seal engages.

*designed · object · transition*<br>
Suggested methods — masking, motion, lighting<br>
Controls — door width, close speed, seal count

### Patch Weld

A welding arc crawls along a seam and leaves a bright line of molten sparks. The sparks cool to a dull gray bead that hardens behind the torch.

*observed · object · sustained*<br>
Suggested methods — lighting, texture, particles<br>
Controls — weld speed, spark rate, bead width

### Air Cascade

Air rushes through a series of sealed bulkheads and forms a repeating cascade of white ripples. Each bulkhead closes behind the flow, so the ripples shrink with distance.

*imagined · scene · loop*<br>
Suggested methods — fluids, trails, depth<br>
Controls — bulkhead gap, ripple period, flow decay

### Shard Gutter

A plate of armor splits into bright shards that drift away from the seam. The broken edges glow red for a moment, then turn cold and dark.

*imagined · object · once*<br>
Suggested methods — fracture, particles, lighting<br>
Controls — plate size, shard count, edge glow

### Coolant Drip

A coolant line drips from a split pipe in a steady row of silver beads. Each bead catches the light of a passing lamp before it falls into the dark.

*designed · micro · loop*<br>
Suggested methods — fluids, lighting, trails<br>
Controls — drip rate, bead size, fall height

### Frozen Gap

A hull gap fills with frost that spreads across the inner ribs in a white lattice. The frost melts back in the order it formed once the heaters switch on.

*imagined · scene · transition*<br>
Suggested methods — texture, color, fields<br>
Controls — frost spread, ice lattice, melt order

## Fleet Warp-Ins

Whole task groups arrive out of folded space with bright rings, ghostly outlines and staggered flashes.

### Ring Opening

A bright ring blooms in empty space and widens into a rim of white light. Ships arrive through it one at a time, their outlines sharpening as the ring shrinks.

*imagined · cosmic · once*<br>
Suggested methods — lighting, distortion, volumes<br>
Controls — ring radius, arrival gap, outline sharpen

### Shadow Tide

A dark ripple spreads across a starfield and draws the stars toward a hidden point. The fleet emerges inside the ripple as a dense block of silhouettes.

*imagined · cosmic · transition*<br>
Suggested methods — fields, depth, compositing<br>
Controls — tide speed, star pull, silhouette count

### Staggered Arrival

Ships flicker into place in a long line and each leaves a bright tail that fades. The line settles into formation as the last arrivals lock on.

*designed · landscape · sustained*<br>
Suggested methods — instancing, animation, lighting<br>
Controls — arrival gap, tail length, lock speed

### Phase Ghosts

Translucent copies of a fleet flicker in and out of view across the frame. Each copy holds its position for a beat, then slips back into the dark.

*imagined · scene · loop*<br>
Suggested methods — masking, depth, texture<br>
Controls — ghost count, hold time, fade depth

### Cold Entry Frost

A fleet emerges coated in a shell of frost that melts from the leading edge inward. Thin cracks run down the ice and let warm light escape in narrow lines.

*imagined · scene · once*<br>
Suggested methods — color, fields, texture<br>
Controls — shell thickness, melt speed, crack count

### Wake Collapse

A warp bubble shrinks behind a departing fleet and pinches the space around it. The pinch closes into a small bright point that fades to nothing.

*designed · cosmic · transition*<br>
Suggested methods — volumes, distortion, fields<br>
Controls — bubble size, pinch speed, flash size

### Gate Queue

A queue of ships waits at a glowing gate and enters one by one with each pulse. Every entry sends a short trail of light back across the waiting line.

*designed · screen · reactive*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — queue length, gate pulse, entry spacing

### Rendezvous Web

Ships gathering around a shared signal each draw a thin line toward the lead vessel. The lines form a bright web that tightens as the fleet locks onto its course.

*imagined · screen · reactive*<br>
Suggested methods — data, trails, lighting<br>
Controls — link count, course lock, web tightness

## Debris Fields

Wreckage, dust and frozen fragments drift, collide and settle into long glittering lanes behind a battle.

### Drift Lane

A wide lane of wreckage drifts in a long current after a fleet has passed. Pieces at the front spread apart while the ones behind bunch into a dense cloud.

*observed · landscape · sustained*<br>
Suggested methods — particles, trails, depth<br>
Controls — lane width, current speed, density gradient

### Tumble Spin

A broken hull section tumbles slowly and turns its scorched face to the light. Each rotation shows a fresh stripe of paint and ash along its outer skin.

*imagined · object · loop*<br>
Suggested methods — motion, lighting, texture<br>
Controls — spin period, paint stripe, ash count

### Collision Shower

Two drifting fragments meet and burst into a shower of sparks and dust. The shower falls back along the lane in a bright fan that fades with distance.

*observed · scene · once*<br>
Suggested methods — particles, fracture, lighting<br>
Controls — impact angle, spark count, fan width

### Ice Shell Glint

A cloud of frozen coolant drifts past a dim sun and throws flashes into the lane. Each shard catches the light in turn as it rotates.

*observed · object · loop*<br>
Suggested methods — reflection, lighting, texture<br>
Controls — shard size, turn rate, glint period

### Magnetic Sweep

A pulse from a collector draws loose fragments into a curved sweep line. The fragments gather along the sweep and trail behind it like iron filings.

*imagined · scene · reactive*<br>
Suggested methods — fields, particles, trails<br>
Controls — sweep radius, pull strength, trail length

### Salvage Beam

A tow beam holds a wreck steady while the debris around it shifts and settles. The beam bends slightly as it pulls the wreck in toward the hauler.

*designed · object · sustained*<br>
Suggested methods — lighting, volumes, motion<br>
Controls — beam width, tow tension, wreck drift

### Dust Curtain

Fine gray dust hangs in layers over a debris field and catches light at each fold. The layers slowly sink as the lane cools.

*observed · landscape · sustained*<br>
Suggested methods — volumes, scattering, depth<br>
Controls — layer count, sink rate, light angle

### Scattered Lane Map

A tactical map of a debris field shows each fragment as a tiny point. The points merge into a clean grid as the view pulls back.

*designed · screen · transition*<br>
Suggested methods — geometry, typography, texture<br>
Controls — point size, merge rate, grid spacing

## Imagined Warfare

Speculative battles stretch fleets across impossible scales, with strange physics and legible tactics.

### Lattice Storm

Ships form a lattice of rotating rings around a dim star like a storm. The storm breathes in and out as vessels enter and leave the outer rings.

*imagined · cosmic · loop*<br>
Suggested methods — particles, fields, geometry<br>
Controls — ring count, breath period, storm radius

### Tidal Fleet

A planet's gravity tide pulls a fleet through a wave of bending light. The waves drag each wake into a long curved band above the planet's rim.

*imagined · planetary · sustained*<br>
Suggested methods — fluids, distortion, depth<br>
Controls — tide height, wave spacing, wake bend

### Sound Through Hull

A low hum passes through a fleet and each ship's lights flicker in time with its frequency. Ships out of step go dark until they rejoin the pattern.

*imagined · scene · reactive*<br>
Suggested methods — audio, animation, lighting<br>
Controls — hum pitch, flicker rate, sync delay

### Gravity Ridge

A line of gravity ridges bends the paths of a fleet into long arcs across the void. As each ridge shifts, the arcs fold together into one curving wave.

*imagined · cosmic · transition*<br>
Suggested methods — fields, distortion, trails<br>
Controls — ridge count, arc curve, fold speed

### Crystal Hunt

Thousands of glass shards drift through an abstract battlefield and each one reflects a different ship's color. The shards turn together and flash whenever a weapon crosses the cloud.

*imagined · abstract · loop*<br>
Suggested methods — geometry, color, instancing<br>
Controls — shard count, turn unison, flash delay

### Time Fold Duel

Two fleets trade shots across a fold in time, and each shot arrives slightly before it was fired. The trails loop back on themselves and leave a double image of each salvo.

*imagined · screen · reactive*<br>
Suggested methods — time, feedback, trails<br>
Controls — fold depth, lead offset, echo fade

### Brittle Star Net

A ring of glowing shell plates splits outward from a dying star. Each plate breaks along a pale fault line and scatters ahead of the blast front.

*imagined · cosmic · once*<br>
Suggested methods — fracture, lighting, particles<br>
Controls — plate count, fault glow, blast speed

### Signal Mirror Fleet

A fleet of mirror-faced ships tilts to bounce a beam back across the battlefield. Each reflection bends the light into a new arc and builds a bright web across the void.

*imagined · landscape · sustained*<br>
Suggested methods — reflection, refraction, depth<br>
Controls — mirror tilt, beam bend, web density
