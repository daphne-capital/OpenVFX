[All domains](../README.md) · [Source data](../domains/shipwrecks.json) · [Contribution guide](../../CONTRIBUTING.md)

# Shipwrecks

Sunken and stranded hulls, coral-crusted guns, portholes with fish, diver lamps, drifting silt, rusting steel and the legends told about them.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Seabed Hulls](#seabed-hulls)
- [Coral-Crusted Cannons](#coral-crusted-cannons)
- [Portholes and Fish](#portholes-and-fish)
- [Diver Light Sweeps](#diver-light-sweeps)
- [Silt Clouds](#silt-clouds)
- [Shoreline Wrecks](#shoreline-wrecks)
- [Rusting Steel Hulls](#rusting-steel-hulls)
- [Ghost Hull Legends](#ghost-hull-legends)

## Seabed Hulls

Hulls resting on the seabed, settling into sand, gathering life and letting lamps reach the holds that stayed hidden.

### Keel Settles Slowly

A hull settles stern-first into the sand and a ring of silt climbs its sides. The bow tips slowly upward until the keel rests flat in a fresh bed.

*observed · object · transition*<br>
Suggested methods — meshes, displacement, fluids<br>
Controls — sink speed, silt ring

### Hold Light Glint

A stray sunbeam slides down through an open hatch and catches a glint of gold inside the hold. The shine rolls across waterlogged planks as the light moves, then fades back into darkness.

*observed · scene · once*<br>
Suggested methods — lighting, reflection<br>
Controls — beam angle, glint count

### Hull Halfway Buried

Sand drifts across the seabed and slowly covers a hull from the stern forward, one plank at a time. The buried line climbs the rail until only the mast tip pokes through the surface of the sand.

*observed · scene · sustained*<br>
Suggested methods — volumes, noise, fields<br>
Controls — burial line, sand drift

### Hull Grows Its Own Reef

A sunken hull sprouts a soft lattice of living rails that fan outward and close again each night. Its ribs bloom in pale blue, while the colour drains from the rail tips.

*imagined · object · sustained*<br>
Suggested methods — growth, meshes, color<br>
Controls — bloom rate, reef hue

### Hull Exhales Bubbles

Every few seconds the hull exhales a column of bubbles from its open seams, and the plates lift a finger's width. Between breaths the seams close and the seabed goes flat and quiet again.

*imagined · object · loop*<br>
Suggested methods — particles, displacement, fluids<br>
Controls — breath rate, bubble size

### Stress Load Field

Colour fills the invisible field of weight across the hull, deepening where sand presses hardest and fading toward the bow. The field shifts slightly with each swell, as if the wreck breathes its burden.

*inferred · abstract · sustained*<br>
Suggested methods — color, fields, data<br>
Controls — load scale, field tint

### Hull Scanner Sweep

A slow grid-lit sonar band rises along the hull from keel to deck, drawing its outline in thin amber lines. Each pass leaves a fading trail, and the plate edges sharpen as the band crosses them.

*designed · object · loop*<br>
Suggested methods — sdf, lighting, trails<br>
Controls — sweep speed, trail length

### Hull Turns to Glass

When a school of fish passes overhead, the hull turns briefly into clear glass and shows its empty hold. As the school thins out, the planks turn opaque again, one at a time.

*imagined · object · reactive*<br>
Suggested methods — refraction, distortion, lighting<br>
Controls — glass depth, swap speed

## Coral-Crusted Cannons

Iron guns wrapped in reef growth, whose outlines, crabs and sponges change with the seasons and the light that finds them.

### Muzzle Crust Grows

A small pale coral polyp opens at the bore of an old cannon and spreads over the muzzle. Each day the crust grows a little thicker until the black mouth is a bumpy ring of pink.

*observed · object · sustained*<br>
Suggested methods — growth, meshes, color<br>
Controls — growth rate, crust tint

### Carriage Wheel Sponge

A sponge spreads over the iron wheel of a gun carriage, its orange lobes swelling as the current bends toward it. The wheel spokes soften into rounded shapes while tiny crabs slip through the gaps.

*observed · object · sustained*<br>
Suggested methods — growth, displacement, color<br>
Controls — lobe swell, current pull

### Crab in the Barrel Hollow

A crab steps out from a hollow in the crusted barrel when a shadow crosses the seabed. It backs into the cavity again, and the coral bulges slightly around the closing mouth.

*observed · micro · reactive*<br>
Suggested methods — sprites, animation, displacement<br>
Controls — crab size, hollow depth

### Barrel Blooms Light

When a diver's lamp touches the encrusted barrel, the coral lights up in a ring of cold colour, one polyp at a time. The glow sinks back into the crust once the lamp moves away.

*imagined · object · reactive*<br>
Suggested methods — particles, lighting, color<br>
Controls — pulse count, glow hue

### Coral Signal Spire

A coral spire grows from a cannon's crust and flashes a pale signal at each full moon. Between flashes the spire folds back down into the crust, leaving only a ring of tiny lights.

*imagined · object · loop*<br>
Suggested methods — growth, lighting, geometry<br>
Controls — spire height, flash period

### Crust Layer Peel

A cut-away wipe peels the reef crust away in stacked layers, showing grey iron beneath as each band lifts. The last layer curls back like wet paper and reveals the rough black bore.

*designed · object · transition*<br>
Suggested methods — masking, displacement, compositing<br>
Controls — peel depth, layer count

### Growth Ring Age Map

Concentric growth rings appear on a cannon's crust, each one marking a season in which the coral thickened. The rings tint from pale at the rim to deep red near the iron.

*inferred · object · sustained*<br>
Suggested methods — geometry, color, data<br>
Controls — ring spacing, age tint

### Cannon Row Overgrowth

A row of cannons on a sunken deck is covered one by one as coral spreads from the stern toward the bow. Each barrel loses its outline within a season, and a red sponge marks where growth began.

*observed · scene · sustained*<br>
Suggested methods — instancing, growth, color<br>
Controls — row length, overgrowth rate

## Portholes and Fish

Round windows on flooded hulls frame passing fish, whose silver flashes and darting schools change how the interior looks.

### Fish Slips Through Porthole

A single silver fish swims into a porthole frame, its body filling the round opening for one brief pass. It flicks out the far side and the dark glass returns to a plain blank circle.

*observed · object · once*<br>
Suggested methods — sprites, motion, masking<br>
Controls — fish speed, window size

### School Shutter Flicker

A school passes across a row of portholes, and each window flashes silver as the fish cross its circle. The school keeps flowing on, and the windows repeat the flicker in sequence along the hull.

*observed · scene · loop*<br>
Suggested methods — instancing, masking, motion<br>
Controls — school density, flicker rate

### Eel Threads Three Rings

A long eel threads through three portholes in a row, its body bending as each window passes. Its tail slips out of the last ring and the whole length of its body leaves a faint silver wake.

*observed · object · transition*<br>
Suggested methods — ribbons, motion, masking<br>
Controls — eel length, ring tint

### Porthole Mirror Shoal

When a diver approaches, each porthole turns into a mirror that shows the diver's own lamp and a ghost school drifting inside the cabin. The ghost fish swim opposite to the real fish passing outside.

*imagined · scene · reactive*<br>
Suggested methods — reflection, instancing, refraction<br>
Controls — shoal size, mirror tilt

### Porthole Petals Open

Each porthole's rim slowly unfolds like a pale flower, and a fish drifts out of the centre before the petals close again.

*imagined · object · loop*<br>
Suggested methods — animation, geometry, lighting<br>
Controls — petal count, close speed

### Drift Lane Map

Faint drift lines appear across the hull, showing where the current pushes fish toward open portholes. The lines brighten where the flow narrows and fade where it spreads out across the wreck.

*inferred · scene · sustained*<br>
Suggested methods — fields, ribbons, data<br>
Controls — lane count, drift speed

### Porthole Cutaway Reveal

A circular mask opens over a flat hull wall, revealing a cutaway of fish swimming through the room inside. The circle widens until the whole panel shows the cabin, then closes around the school again.

*designed · object · transition*<br>
Suggested methods — masking, compositing, depth<br>
Controls — cut radius, fish count

### Cabin Lamp Pulse

A dim cabin lamp inside a porthole pulses slowly, and small fish gather in a loose ring around the warm light. When the lamp dims, the ring scatters and drifts back into open water.

*observed · object · loop*<br>
Suggested methods — lighting, sprites, color<br>
Controls — pulse rate, lamp hue

## Diver Light Sweeps

Torch beams sweep through dark wreck rooms, picking out coins, doorways and dust before the darkness closes over them again.

### Beam Finds the Gangway

A diver's beam slides down a corridor of ribs and picks out a narrow doorway. Dust hangs in the cone of light, and the doorway's frame throws a sharp black shadow across the floor.

*observed · scene · once*<br>
Suggested methods — lighting, shadows, volumes<br>
Controls — beam width, dust count

### Coin Glint in Sweep

A slow torch sweep crosses a heap of coins and each one flashes gold as the beam passes it. The glints fade behind the light, leaving the pile dull until the next pass brings them back.

*observed · object · reactive*<br>
Suggested methods — reflection, lighting, particles<br>
Controls — glint size, sweep speed

### Silt Tunnel Carved

A diver's beam pushes into a grey wall of drifting silt and carves a narrow tunnel through it. The tunnel closes slowly behind the beam as the sediment settles back in soft drifts.

*observed · scene · sustained*<br>
Suggested methods — volumes, noise, lighting<br>
Controls — beam reach, silt density

### Light Remembers Its Path

Each torch sweep leaves a faint luminous trail hanging in the water, and later sweeps brighten those old paths. After a few passes the whole room is threaded with glowing lines of past light.

*imagined · scene · reactive*<br>
Suggested methods — trails, feedback, lighting<br>
Controls — trail fade, echo count

### Flashlight Finds Hatch Ring

A beam drawn as a bright wedge slides across a round hatch and outlines its brass rim in a single bright stroke. The wedge continues past, leaving the hatch's inner ring glowing for a moment longer.

*designed · object · once*<br>
Suggested methods — masking, geometry, lighting<br>
Controls — ring radius, hatch tint

### Beam Visibility Grid

A grid of tiny dots lights up where the torch beam reaches and dims where it cannot. The lit zone pulses outward from the lamp, then falls back into the dark.

*inferred · scene · loop*<br>
Suggested methods — geometry, lighting, fields<br>
Controls — grid step, fade length

### Torch Charge Arc

A thin arc on the screen shows how much battery is left in a torch, shrinking as each beam sweep draws it down. The arc turns amber, then red, and a faint pulse marks the final seconds.

*designed · screen · loop*<br>
Suggested methods — geometry, color, motion<br>
Controls — arc radius, warn threshold

### Torch Splits Into Shoal

A diver's beam breaks apart into a loose school of small lights that drift off along the walls. The lights then gather back into one beam, which swings to a new spot in the room.

*imagined · scene · transition*<br>
Suggested methods — particles, instancing, motion<br>
Controls — split count, light tint

## Silt Clouds

Sediment lifted by fins, hands and currents hangs in the water, then settles back across the hull and the sand below.

### Fin Kick Silt Burst

A diver's fin kicks against the seabed and throws a fan of brown sediment up around the hull's rail. The cloud hangs for a moment, lit from one side, then slowly thins out into the current.

*observed · object · once*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — burst size, settle time

### Current Sweeps Sand Veil

A steady current lifts a fine veil of sand off the deck and drags it across the wreck in long grey streaks. The veil thickens behind each rib, where the water slows and drops its load.

*observed · scene · sustained*<br>
Suggested methods — particles, fluids, noise<br>
Controls — veil density, sweep angle

### Hand Spiral in Murk

A diver's gloved hand sweeps through the murk and sends a silt cloud spiralling up past the portholes. The spiral unwinds into a wide ring and drops away, leaving a clean patch of sand beneath the glass.

*observed · body · transition*<br>
Suggested methods — particles, motion, fluids<br>
Controls — spiral turns, clear patch

### Silt Keeps Shapes

A silt cloud that is disturbed holds the shape of the last thing that touched it, such as a fin, a hull rib or a lamp, before settling. The shape falls apart into grains over several seconds.

*imagined · scene · reactive*<br>
Suggested methods — noise, displacement, sdf<br>
Controls — shape memory, fall rate

### Murk Density Dial

As the murk dial turns up, the water grows opaque in soft layers and the far hull blurs into grey. Turning it back down lets the outline return, one rib at a time.

*designed · scene · loop*<br>
Suggested methods — volumes, color, lighting<br>
Controls — murk density, light reach

### Settling Flux Chart

Coloured bands show how quickly each grain size drops from a churned cloud, with coarse grit landing first. The bands stack into a striped gradient across the deck within a few minutes.

*inferred · scene · sustained*<br>
Suggested methods — data, color, depth<br>
Controls — flux scale, layer count

### Tidal Silt Rise

Each tide lifts a brown haze off the flats around a stranded hull and carries it out to sea. Then it returns the haze with the next flood.

*observed · landscape · loop*<br>
Suggested methods — fluids, particles, noise<br>
Controls — tide height, haze density

### Silt Halo Around Lamp

A diver's lamp is wrapped in a soft brown halo of silt, and the glow stays a tight disc at the centre. Each stir widens the halo, which drifts back toward the lamp.

*observed · object · reactive*<br>
Suggested methods — lighting, particles, refraction<br>
Controls — halo width, stir speed

## Shoreline Wrecks

Hulls stranded on sand and rock, where tides, surf and blown dunes slowly rework the broken frame above the waterline.

### Tide Lifts the Stern

Each rising tide lifts a stranded hull's stern a few centimetres, and the water pours out from under its keel. As the ebb sets in, the stern sinks back onto the wet sand with a splash of foam.

*observed · landscape · loop*<br>
Suggested methods — fluids, displacement, motion<br>
Controls — tide height, stern tilt

### Surf Rakes the Ribs

Surf runs in against a beached hull and pulls back through its open ribs. Each set of waves scours more paint from the planks. The grain of the wood shows through in pale streaks at the waterline.

*observed · scene · loop*<br>
Suggested methods — fluids, fracture, animation<br>
Controls — surf height, paint loss

### Rock Spine Breaks Through

A hull driven onto a reef splits along its spine over several seasons, and the halves lean apart in opposite directions. Each crack opens a little wider on every winter storm.

*observed · scene · sustained*<br>
Suggested methods — fracture, displacement, geometry<br>
Controls — crack width, lean angle

### Ribs Glow With Tide

A stranded hull's interior glows faintly as the tide rises and the light traces the path of water through its ribs. When the sand dries, the light lines drain into the grooves and disappear.

*imagined · object · reactive*<br>
Suggested methods — lighting, trails, fields<br>
Controls — glow tint, trace speed

### Dune Swallows the Bow

A dune slides slowly over a hull's bow, filling each gap between the planks as the wind pushes sand up the slope. The stern stays exposed, and a sharp ridge forms along the rail.

*observed · scene · sustained*<br>
Suggested methods — volumes, particles, displacement<br>
Controls — dune height, ridge sharpness

### Storm Wave Strikes Hull

A storm wave climbs the beached hull and bursts over the rail in a white curtain of spray. The wave drains away, leaving the deck shining wet and a line of foam trailing down the side.

*observed · scene · once*<br>
Suggested methods — fluids, displacement, particles<br>
Controls — wave height, spray count

### Contour Erosion Lines

Contour lines spread across the sand around a stranded hull, marking the depth at which the dune has been scoured away. The lines bunch up on the seaward side where the current works hardest.

*inferred · landscape · sustained*<br>
Suggested methods — geometry, color, data<br>
Controls — contour spacing, cut depth

### Tidal Pool Frame Reflection

A shallow tidal pool beside the hull holds a clean reflection of the broken frame, which wobbles whenever a crab walks past. The reflection steadies and returns to a sharp outline as the surface stills.

*observed · object · reactive*<br>
Suggested methods — reflection, distortion, motion<br>
Controls — pool depth, calm speed

## Rusting Steel Hulls

Steel plates corroding in stages, with rust blooms, paint flakes and colour shifts that show elapsed time across the surface.

### Orange Bloom Spreads

A pinprick of orange rust appears on a hull plate and spreads in a rough circle over several weeks. The bloom's edge stays ragged while its centre darkens to a crust of deep brown.

*observed · object · sustained*<br>
Suggested methods — color, growth, noise<br>
Controls — spread rate, crust tone

### Paint Flake Peel

Grey paint lifts from the plate in curling flakes that snap away from the steel one at a time. Each gap shows bright orange underneath, and the flakes drop slowly into the water below.

*observed · object · transition*<br>
Suggested methods — fracture, displacement, lighting<br>
Controls — flake size, drop speed

### Pitting Catches the Light

Each pit in a corroded plate throws a small shadow when a lamp passes, so the surface reads as a field of dark dots. The shadows stretch and shrink as the light sweeps across the hull.

*observed · object · reactive*<br>
Suggested methods — lighting, geometry, shadows<br>
Controls — pit depth, sweep angle

### Rust Rings Keep Time

Rust forms thin rings across a steel plate, each ring a season of exposure that reads like tree growth. The rings grow outward unevenly, and the newest band glows a brighter orange at its edge.

*imagined · object · sustained*<br>
Suggested methods — color, growth, depth<br>
Controls — ring spacing, edge glow

### Microbes Chew the Plate

Tiny orange microbes cluster along a rusted seam and sweep across the plate like a lit tide. Where they pass, the rust dissolves into bright silver and the microbes thin out again.

*imagined · micro · transition*<br>
Suggested methods — particles, fields, color<br>
Controls — microbe count, wave speed

### Rivet Stencil Rust

A cut-out stencil of a rivet pattern is laid over the plate, and orange rust fills each rivet hole first and spreads outward between them. The stencil lifts away, leaving the rivet lines dotted in fresh rust.

*designed · object · once*<br>
Suggested methods — masking, compositing, texture<br>
Controls — rivet spacing, fill speed

### Corrosion Cell Glow

Corrosion-cell colours spread across a plate in soft gradients, with the strongest tint where oxygen is scarce. The gradient spreads along the plate's underside, changing the surface from bronze to pale green.

*inferred · object · sustained*<br>
Suggested methods — fields, color, noise<br>
Controls — gradient width, glow hue

### Rust Run Streaks

Rain washes orange streaks down a rusting hull's side, each streak pooling at a rivet before it runs on. The streaks fade in the dry hours and return with the next rain shower.

*observed · scene · loop*<br>
Suggested methods — trails, fluids, color<br>
Controls — streak length, drip rate

## Ghost Hull Legends

Tales of a hull seen in fog that vanishes on approach, shown as silhouettes and lights that fade in and out on cue.

### Fog Hull Outline Forms

A hull's silhouette gathers out of the fog, its ribs first and then its tall mast, as the fog thickens into a soft wall. The outline holds for a breath, then dissolves back into grey haze.

*designed · scene · transition*<br>
Suggested methods — fields, volumes, lighting<br>
Controls — outline hold, fog density

### Lamp Vanishes on Approach

A lantern sways on a broken mast, and as a boat draws near its glow shrinks to a point and the whole hull vanishes. The lantern reappears behind the boat, flickering once before it steadies.

*imagined · object · reactive*<br>
Suggested methods — lighting, distortion, fields<br>
Controls — glow shrink, return delay

### Hull Sings at Dusk

At dusk a ring of pale shapes rises from the hull's open ribs and drifts upward like slow sound. Each ring fades as it climbs past the mast, and the next begins from the keel.

*imagined · scene · loop*<br>
Suggested methods — audio, trails, motion<br>
Controls — ring rate, fade length

### Hull Replays Its Last Hour

Once per night the hull's deck lights replay a looping scene from its final hour, each lamp flaring in turn. The replay runs in reverse for the last seconds, then the lamps go dark until the next night.

*imagined · scene · loop*<br>
Suggested methods — time, trails, lighting<br>
Controls — replay speed, reverse length

### Bell Ring Beneath Sand

A ring of light pulses out from beneath the sand each time a bell is said to toll, spreading across the seabed. Each pulse stops at the wreck's edge and folds back in.

*designed · landscape · loop*<br>
Suggested methods — distortion, fields, motion<br>
Controls — pulse rate, ring spread

### Sighting Frequency Chart

Coloured dots mark each shore where a hull is said to have appeared, spread across an ocean-wide chart. Over time the dots cluster along one channel, outlining the route the ship is said to follow.

*inferred · planetary · sustained*<br>
Suggested methods — data, color, geometry<br>
Controls — sighting count, cluster tightness

### Legend Card Flips

A legend card flips over on screen, its ink title fading into a sketch of the hull as the tale is turned. The sketch lifts off the card and drifts across to a fog-filled corner.

*designed · screen · transition*<br>
Suggested methods — typography, motion, depth<br>
Controls — flip speed, sketch fade

### Letters Drift From Stern

Letters of the hull's name slowly drift off the stern and settle as dust across the plates, one letter at a time. A few letters refuse to leave and hover above the deck after the rest have gone.

*imagined · object · sustained*<br>
Suggested methods — typography, noise, particles<br>
Controls — drift rate, letter count
