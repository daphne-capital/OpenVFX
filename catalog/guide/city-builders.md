[All domains](../README.md) · [Source data](../domains/city-builders.json) · [Contribution guide](../../CONTRIBUTING.md)

# City Builders and Simulation Games

Show the life of a simulated city through zoning tints, rising buildings, traffic heat, mood cues, disasters, growth timelapses and imagined layers.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Zoning Tints](#zoning-tints)
- [Buildings Popping Up](#buildings-popping-up)
- [Traffic Flow Heatmaps](#traffic-flow-heatmaps)
- [Happiness Indicators](#happiness-indicators)
- [Disaster Events](#disaster-events)
- [Time-Lapse Growth](#time-lapse-growth)
- [Imagined Sim Layers](#imagined-sim-layers)
- [Utility Networks](#utility-networks)

## Zoning Tints

Paint land-use districts as soft colored fields that bleed, sharpen and settle as boundaries are drawn across a city grid.

### Residential Wash

Dragging a brush across a green-tinted lot floods its neighbors with a pale wash. The tint stops sharply at the road edge where the grid lines run beneath.

*designed · landscape · reactive*<br>
Suggested methods — color, fields, masking<br>
Controls — bleed radius, tint depth, edge softness

### Industrial Hatching

Diagonal hatch marks race across a freshly outlined zone, filling the parcel line by line. Each finished row locks into a dense mesh of dark stripes.

*designed · landscape · once*<br>
Suggested methods — decals, texture, geometry<br>
Controls — hatch spacing, stroke angle, fill delay

### Zone Border Tide

A zone boundary shivers as the player nudges it, and the colored edge rises like a tide over the sidewalks. It settles into a crisp line once the cursor lets go.

*designed · landscape · transition*<br>
Suggested methods — fields, distortion, trails<br>
Controls — border width, tide speed, ripple count

### Zone Ghost Preview

A translucent footprint hovers over the cursor before it is placed, its color shifting from red to green as it touches a legal road. The ghost flickers once and then holds still.

*designed · object · reactive*<br>
Suggested methods — sprites, depth, masking<br>
Controls — footprint size, ghost opacity, hover lift

### Mixed Use Stripes

Two zone colors alternate in narrow stripes along a single avenue. The bands drift slowly down the street and wrap around each corner lot without breaking.

*designed · landscape · loop*<br>
Suggested methods — texture, geometry, shadows<br>
Controls — stripe width, band count, stripe drift

### Farmland Dissolve

Green farmland dissolves into a grainy pattern of tilled rows as the city limit creeps outward. Each dissolving field leaves faint stripes that mark where the old boundary ran.

*observed · landscape · transition*<br>
Suggested methods — color, noise, displacement<br>
Controls — grain size, dissolve rate, field edge

### Overlay Peeled Back

The zoning overlay lifts from the street like a sheet of tracing paper. Beneath it, the bare street grid casts a thin shadow before the tint slides back into place.

*designed · screen · transition*<br>
Suggested methods — masking, depth, lighting<br>
Controls — peel angle, layer count, shadow length

### Impossible Zone Shade

Each district sends up a faint shade no paint can mix, a second layer of color hovering above its tint. Where two zones meet, the shades braid into a seam that slowly folds over itself.

*imagined · landscape · loop*<br>
Suggested methods — color, fields, procedural<br>
Controls — hue spread, braid speed, seam width

## Buildings Popping Up

Show new structures arriving on the grid as sprouting, unfolding and dropping motions rather than as finished models.

### Lot Sprout

A seed of a house pushes up from an empty lot, stretching walls out of the grass. The roof snaps shut on top and the grass shrinks back into a neat border.

*designed · object · once*<br>
Suggested methods — growth, meshes, animation<br>
Controls — stem height, leaf count, settle time

### Tower Telescope

A tall block unfolds upward one floor at a time as though its stories were drawers slid out of a cabinet. Each new floor locks with a bright seam before the crown clicks into place.

*designed · object · once*<br>
Suggested methods — geometry, animation, motion<br>
Controls — floor count, slide speed, joint gap

### Block Pop Cascade

Buildings pop up across a neighborhood in a rolling wave, each one flashing white for a moment. The wave runs from the new road outward until the edge of the district goes quiet.

*designed · scene · sustained*<br>
Suggested methods — instancing, animation, lighting<br>
Controls — pop delay, block count, flash strength

### Dropped Into Place

A small shop falls from above the grid and lands with a squash, kicking up a ring of dust. Its shadow shrinks to the footprint a beat before the walls stop shaking.

*designed · object · once*<br>
Suggested methods — motion, shadows, particles<br>
Controls — drop height, bounce count, dust puff

### Ghost Lot Flicker

A faint outline of a building flickers on an empty lot as the budget allows it. When the last coin of funding arrives, the outline fills solid and the lot stops glowing.

*designed · object · reactive*<br>
Suggested methods — lighting, sprites, time<br>
Controls — flicker rate, lock delay, ghost alpha

### Folding Skyline

A cluster of flat cardboard towers folds up from the ground into the skyline. Each panel swings into place and hinges lock, leaving a row of sharp silhouettes against the sky.

*designed · scene · once*<br>
Suggested methods — geometry, animation, depth<br>
Controls — fold count, hinge width, stagger time

### Rooftop Bloom

A rooftop opens into a flower of translucent plates, each showing a floor that has not been built yet. The petals fold shut and the plates sink into the roof, leaving a single lit window.

*imagined · object · transition*<br>
Suggested methods — growth, color, lighting<br>
Controls — petal count, bloom speed, glow radius

### Seed Trade Drift

Glowing seeds drift between empty lots, and every seed that lands sprouts a small building in the shape of the wind that carried it. Each street keeps a faint trail of the shapes it received.

*designed · scene · loop*<br>
Suggested methods — particles, fields, procedural<br>
Controls — seed count, drift speed, landing delay

## Traffic Flow Heatmaps

Turn vehicle movement into heat that gathers at bottlenecks, cools on quiet streets and reveals how flow reroutes.

### Jam Heat Blooms

Red heat gathers where cars queue at a signal, spreading back along the avenue in a thickening tongue. Its edge pulses slowly as each light changes and the tail lengthens.

*observed · landscape · sustained*<br>
Suggested methods — fields, color, noise<br>
Controls — jam radius, heat ramp, pulse rate

### Arterial Rivers

Glowing streams of traffic pour along arterial roads and split at each junction like a river around islands. The branches brighten at rush hour and dim again when the streams run thin.

*observed · landscape · loop*<br>
Suggested methods — fluids, color, trails<br>
Controls — lane width, flow speed, fork count

### Bridge Closure Bend

When a bridge closes, the flow lines bend away from it and sprout a new route through the backstreets. Within seconds the old avenue cools while the detour glows with new traffic.

*designed · scene · reactive*<br>
Suggested methods — trails, fields, feedback<br>
Controls — closure delay, detour count, fade time

### Night Traffic Thinning

As the evening ends, the bright lanes of traffic dim street by street into small embers. The last glowing car crosses an intersection and the whole grid settles to a few warm points.

*observed · landscape · transition*<br>
Suggested methods — fields, color, depth<br>
Controls — dusk span, ember count, dark ratio

### Ramp Merge Pulse

A slip road feeds small glowing dots into a motorway in regular pulses. Each merge pushes the main stream a fraction to one side, and the ripple travels upstream until it fades.

*designed · object · loop*<br>
Suggested methods — sprites, trails, motion<br>
Controls — merge gap, pulse period, lane count

### Bus Lane Current

Slow amber buses form a steady current along a painted lane while cars nudge around them in faster red. Where the lane ends, the buses bunch into a single glowing knot and then spread out again.

*designed · scene · loop*<br>
Suggested methods — particles, trails, color<br>
Controls — bus spacing, lane speed, tail length

### Flow Strand Lattice

Traffic runs in strands of light woven above the streets, each strand a route on its own level. When a strand meets a jam, it knots into a bright lattice cell that tugs its neighbors into the tangle.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, geometry, lighting<br>
Controls — lattice pitch, strand count, glow depth

### Commute Tide

The city breathes in a commute tide, its glowing flow rising into the downtown basin at dawn and draining back to the suburbs at dusk. Dry streets reveal a pale grid of old routes that the water has carved.

*imagined · landscape · loop*<br>
Suggested methods — fluids, time, color<br>
Controls — tide period, wave height, basin count

## Happiness Indicators

Read citizen mood from in-world signs such as warm windows, glowing halos and drifting motes rather than numbers on a panel.

### Smile Float

A small smiling icon rises from a bright storefront and bobs twice before dissolving into the air. A frown from a nearby lot rises the same way, slower, and sinks back into the pavement.

*designed · object · once*<br>
Suggested methods — sprites, animation, fields<br>
Controls — float height, bob count, fade time

### Park Bench Glow

A park lit by warm halos above benches where people linger and talk. Halos brighten as conversations stretch longer and fade to cool blue on benches left empty for the night.

*designed · scene · sustained*<br>
Suggested methods — lighting, fields, color<br>
Controls — glow radius, warmth shift, crowd size

### Window Light Mood

Apartment windows glow warm on a block where residents are content and fall cooler where they are not. Each window flickers gently as a household turns on a lamp or closes its blinds.

*designed · scene · loop*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — window count, flicker rate, warm depth

### Crowd Hum Ripple

A plaza sends a faint ring of light outward whenever a crowd cheers, and the rings grow dimmer as they spread past the crosswalks. A tense crowd sends rings that wobble and bend the paving lines inward.

*designed · scene · reactive*<br>
Suggested methods — displacement, fields, audio<br>
Controls — ripple speed, hum pitch, shell count

### Slow Sigh Haze

A sigh of pale haze drifts out of an overheated apartment block at the end of a long week. It thins over the rooftops and scatters the streetlight into a soft halo.

*observed · landscape · once*<br>
Suggested methods — volumes, scattering, fields<br>
Controls — haze spread, sigh length, fade rate

### Cheer Confetti Drop

When a new park opens, confetti shaped like tiny leaves drops from a window and spirals down past the balconies. Each leaf lands on the path and turns green where it settles.

*designed · scene · once*<br>
Suggested methods — particles, motion, color<br>
Controls — drop count, spin rate, landing spread

### Mood Climate Drift

Each neighborhood carries its own mood weather, a small cloud that drops a faint tint on the streets below. Cheerful districts shed warm drizzle that sparkles on sidewalks, while tense ones release slow sleet of tiny glowing needles.

*designed · landscape · loop*<br>
Suggested methods — volumes, color, procedural<br>
Controls — cloud count, front speed, rain tint

### Mood Tuning Fork

Each citizen hums a note that a wire of light carries to the nearest street lamp, where it rings in the color of its mood. When a mood chord turns discordant, nearby lamps shudder until the tones agree.

*imagined · scene · reactive*<br>
Suggested methods — ribbons, fields, audio<br>
Controls — fork count, resonance width, calm delay

## Disaster Events

Stage fires, floods, quakes and storms in a city model with clear onsets, escalation and aftermaths that players can read.

### Grid Fire Spread

Fire races along the street from one warehouse, jumping gaps with glowing sparks. Each block darkens into a charred square while the fire front moves on toward the next.

*observed · landscape · sustained*<br>
Suggested methods — fields, particles, color<br>
Controls — spread rate, ember count, burn depth

### Flood Tide Entry

Brown water rises through the storm drains and spills onto the low streets. Each doorway it reaches gets a thin dark seam, then the rising edge surges over the curb and flattens the streetlamps' reflections.

*observed · landscape · transition*<br>
Suggested methods — fluids, depth, displacement<br>
Controls — rise rate, ripple spacing, door height

### Quake Grid Shiver

A tremor runs down a block and every rooftop skews a few degrees off its line. Cracks open in the pavement in a branching pattern and the shadows of tilted chimneys sweep across the damaged street.

*observed · landscape · once*<br>
Suggested methods — displacement, geometry, shadows<br>
Controls — shake amplitude, fault length, crack count

### Storm Front Sweep

A dark wall of cloud moves over the skyline and every streetlight flickers in turn. Shutters bang shut one block at a time, and loose awnings lift and fold as the wind passes.

*designed · landscape · transition*<br>
Suggested methods — fields, volumes, motion<br>
Controls — front speed, gust count, roof lift

### Blackout Ripple

A power failure starts at one substation and spreads outward, switching off each lit window in a ring. Then the ring reverses, bringing the lights back block by block until the neighborhood glows again.

*designed · scene · once*<br>
Suggested methods — lighting, fields, trails<br>
Controls — outage radius, ripple speed, restore delay

### Sinkhole Cut

A road splits along a straight seam and a block of asphalt drops into a dark pit. Water seeps up around the broken edges while a hanging streetlamp swings slowly over the hole.

*designed · scene · once*<br>
Suggested methods — geometry, fracture, shadows<br>
Controls — hole width, collapse depth, debris count

### Aftermath Relight

After a disaster, a single warm window lights in a dark block and the glow spreads from house to house as neighbors open their doors. The scorched district slowly takes color again from the outside in.

*designed · scene · transition*<br>
Suggested methods — lighting, trails, color<br>
Controls — relight delay, spread speed, warmth level

### Quake Echo

A tremor leaves an echo that repeats through the city, each repeat drawing a faint glowing ring of the previous collapse. The rings stack into a spiral of ghost buildings that fades slowly, one story per echo.

*designed · landscape · loop*<br>
Suggested methods — ribbons, distortion, time<br>
Controls — echo count, delay length, fade curve

## Time-Lapse Growth

Compress years of expansion into readable sequences where districts ripen, roads knit together and the skyline climbs.

### Road Knit

Thin gray roads stitch between farm plots, each seam tightening as the lines thicken into avenues. Trees along the margins fall away in a sweep that follows the new traffic.

*observed · landscape · sustained*<br>
Suggested methods — trails, growth, time<br>
Controls — knit speed, branch count, season rate

### Skyline Climb

Towers push up one after another, each new story lifting the skyline by a fraction. Clouds slide behind the upper floors and the whole skyline shifts a little toward the sun as it grows.

*observed · scene · loop*<br>
Suggested methods — geometry, growth, depth<br>
Controls — climb rate, tier count, cloud drift

### District Ripening

Each district starts as pale sketch lines and darkens to full color as its blocks fill in. The color travels from the center outward until the edge catches up with the middle.

*designed · landscape · transition*<br>
Suggested methods — color, growth, time<br>
Controls — ripen speed, tint shift, block count

### Season Stamp

The same park cycles through four seasons in a few seconds, its canopy blooming, reddening and thinning to bare branches. Each winter leaves the paths a little wider than the last.

*observed · landscape · loop*<br>
Suggested methods — time, color, texture<br>
Controls — season length, leaf tint, snow depth

### Bridge Stitch

Two riverbanks grow toward each other, and a line of supports threads across the gap one pier at a time. The last span locks into place with a bright flash and the deck lights end to end.

*designed · scene · once*<br>
Suggested methods — geometry, growth, trails<br>
Controls — span count, stitch speed, rivet glow

### Density Heat Wave

Population density spreads across the map as a warm front, each new block heating from pale yellow to dense orange. Behind the front, older blocks cool to a steady amber as they settle into their final shape.

*observed · landscape · sustained*<br>
Suggested methods — color, fields, time<br>
Controls — wave speed, density step, cool lag

### Growth Vine

Roads grow like a vine that climbs over hills, sending new tips into every valley and wrapping around the old towns. Where two tips meet, they weave a braid of streets that holds both towns in one continuous loop.

*imagined · landscape · transition*<br>
Suggested methods — ribbons, growth, procedural<br>
Controls — vine count, tip speed, leaf density

### Inverse Timeline

A finished city runs backward and its towers melt into the layouts they replaced, each ghost layout still visible for a beat. The timeline then runs forward again, but every building keeps a shadow of the plan it abandoned.

*imagined · scene · transition*<br>
Suggested methods — time, feedback, geometry<br>
Controls — rewind rate, ghost count, reshape speed

## Imagined Sim Layers

Overlay the city with layers no simulator ships with, such as dream zones, rumor paths and gravity maps, each legible at a glance.

### Rumor Path Layer

Faint threads of light leave a market stall and travel along the streets, each thread brightening as it passes a new doorway. Where threads cross, they exchange color and drift on toward the edges of town.

*imagined · landscape · loop*<br>
Suggested methods — trails, fields, sprites<br>
Controls — rumor speed, spread radius, fade delay

### Gravity Map Dome

A soft dome of light bulges above the city center, bending nearby rooftops toward it like a tilted bowl. Each building casts a stretched shadow down the slope and the dome breathes slowly as the population moves.

*imagined · landscape · sustained*<br>
Suggested methods — depth, distortion, lighting<br>
Controls — dome height, ring count, warp strength

### Dream Zone Veil

Unbuilt lots fade into a translucent veil showing the districts they might become, each one a soft preview of a future skyline. When the veil lifts, the previews sink into the ground and the empty lots turn to grass.

*imagined · landscape · transition*<br>
Suggested methods — color, masking, depth<br>
Controls — veil opacity, fold speed, zone count

### Sound Pressure Halo

Loud corners wear a dim orange halo that swells with every siren and horn. Quiet courtyards glow pale blue, and the halos fade into one another where a loud avenue meets a silent park.

*designed · scene · reactive*<br>
Suggested methods — audio, fields, color<br>
Controls — halo radius, swell speed, quiet level

### Smog Peel Layer

Smog hangs as a gray sheet over the industrial district and peels back one street at a time as the player plants parks. Each cleared street shows a bright skyline edge that stays sharp until the wind returns.

*designed · landscape · transition*<br>
Suggested methods — fluids, masking, noise<br>
Controls — peel speed, haze density, layer count

### Memory Overlay Ghosts

Each building replays a faint copy of its own past, a ghost stacked behind it that repeats the day's comings and goings. The ghosts drift upward at dusk and dissolve into the sky over the central plaza.

*imagined · scene · loop*<br>
Suggested methods — sprites, feedback, depth<br>
Controls — echo count, ghost alpha, echo delay

### Need Current Field

Invisible currents of need pour from each housing block toward the nearest school and clinic, drawn as faint arrows of color. Arrows that find no destination turn gray and drift back the way they came.

*designed · landscape · loop*<br>
Suggested methods — fields, trails, color<br>
Controls — current speed, field spacing, tint depth

### Ambition Lattice

Unfinished plans float above the map as a lattice of gold rods, each marking a building the city hopes to raise. The rods pulse brighter where a lot is ready and dim where a road would cut across them.

*imagined · landscape · sustained*<br>
Suggested methods — geometry, procedural, color<br>
Controls — rod count, pulse depth, rod spacing

## Utility Networks

Trace the invisible networks of power and water as moving pulses that reveal shortages, leaks and recovery across the grid.

### Power Pulse Trace

Bright packets of power leap along the wires from plant to substation, each packet lighting the poles it passes. A pole the packets skip stays dark, and a gap opens in the line behind it.

*designed · landscape · loop*<br>
Suggested methods — trails, lighting, sprites<br>
Controls — pulse speed, grid density, pulse width

### Water Pressure Bloom

Blue pressure blooms fan out from the pumping station and fill every tap with a faint glow. Where pressure runs low, the blue thins to a cold gray that creeps along the district's edge.

*designed · scene · sustained*<br>
Suggested methods — fluids, depth, color<br>
Controls — pressure level, pipe count, bloom radius

### Leak Bead Stain

A cracked pipe weeps a bead of blue that swells and drops onto the road. Each drop widens a damp stain and cools the pressure glow around it, and the stain spreads until a crew seals the joint.

*observed · object · reactive*<br>
Suggested methods — particles, fluids, color<br>
Controls — drip rate, stain spread, seal delay

### Grid Load Heartbeat

The whole grid's load pulses like a heartbeat, a slow glow that rises at breakfast and dinner and falls through the afternoon. Each surge sends a faint ring outward across the districts, showing where the supply is stretched thinnest.

*inferred · landscape · loop*<br>
Suggested methods — time, fields, color<br>
Controls — pulse period, ring speed, glow depth

### Substation Shadow

A row of pylons casts long shadows across the fields, and each shadow darkens the crops beneath it. As the sun moves, the shadows slide over the farm and their dark bands grow thin at noon.

*inferred · scene · sustained*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — shadow length, sun angle, pylon count

### Reservoir Waterline

A reservoir shrinks in a dry season and reveals a pale ring of old shoreline on the hillside. The ring cracks into plates as the water drops, and a drowned village road appears at the center.

*observed · landscape · transition*<br>
Suggested methods — fluids, texture, depth<br>
Controls — waterline height, drought rate, shore width

### Recycling Loop Ring

Colored crates circulate around a recycling plaza on a conveyor ring, each color sliding into its own chute. When a chute fills, its ring segment brightens and the crates behind it slow to a stop.

*designed · scene · loop*<br>
Suggested methods — trails, color, motion<br>
Controls — loop speed, sorting count, ring radius

### Valve Handshake

A brass valve turns a quarter turn with a click and a pale stripe of light runs down the pipe. The water behind it surges forward and the pipe glows warm briefly before the glow fades back to steel.

*designed · object · once*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — valve turn, flow start, glow delay
