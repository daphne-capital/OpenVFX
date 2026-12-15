[All domains](../README.md) · [Source data](../domains/earth-orbit.json) · [Contribution guide](../../CONTRIBUTING.md)

# Earth Seen From Orbit

A planet viewed from low orbit shows city lights, storms, glowing air and the thin shell of atmosphere that makes them visible.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [City Lights at Night](#city-lights-at-night)
- [Storms from Above](#storms-from-above)
- [Dust Across the Sea](#dust-across-the-sea)
- [Curtains of Light](#curtains-of-light)
- [The Thin Blue Edge](#the-thin-blue-edge)
- [Ninety-Minute Dawn](#ninety-minute-dawn)
- [Launch Trails](#launch-trails)
- [Imagined Skies](#imagined-skies)

## City Lights at Night

Follow the grid of human light as it wakes, spreads along coasts and fades toward the dawn line.

### Terminator Ribbon

A soft line of dusk moves across a continent while lamps brighten in clusters behind it. Coastal cities ignite first and inland grids fill in as the shadow edge passes over them.

*observed · planetary · sustained*<br>
Suggested methods — lighting, shadows, color<br>
Controls — sun angle, city density, haze depth

### Coastline Necklace

Each coastal city appears as a bright bead strung along the shore, and the strand wraps around the rim whenever the planet turns. Small sparkles of traffic slide along the threads between them.

*observed · planetary · loop*<br>
Suggested methods — sprites, instancing, lighting<br>
Controls — bead spacing, coast curve, twinkle rate

### Highway Thread

Headlights on a long interstate pour through a night valley as a single moving thread of light. Where the road bends behind a ridge, the thread breaks into separate beads that vanish one by one.

*observed · landscape · loop*<br>
Suggested methods — trails, lighting, motion<br>
Controls — vehicle speed, road glow, fade length

### Blackout Hole

A storm dims one region of a coastline, leaving a dark crater inside the bright grid. Over the next hour, scattered lights return in rings from the edges until the crater closes.

*observed · planetary · once*<br>
Suggested methods — masking, lighting, depth<br>
Controls — outage size, storm track, recovery speed

### Night Rivers

A river at night carries reflected city glow along its surface while the banks stay dark between bridges. Each bridge drops a bright bar onto the water that stretches and shrinks as the view drifts.

*observed · landscape · sustained*<br>
Suggested methods — lighting, reflection, texture<br>
Controls — river width, glint count, bank glow

### Gas Flare Pinpoints

Remote gas flares appear as hot pinpoints in empty desert and shift color as wind carries their smoke sideways. A faint orange smear grows downwind until the nearest town light swallows it.

*observed · planetary · sustained*<br>
Suggested methods — scattering, fluids, lighting<br>
Controls — flare count, wind speed, smear length

### Sleeping Coast

Lights from a city fade in a slow wave as the morning hour arrives, using data about when people wake. The wave runs in a curve across the map and brightens again over the next evening.

*inferred · planetary · transition*<br>
Suggested methods — color, lighting, data<br>
Controls — activity curve, zone width, dawn speed

### Polar Night Glow

Through a long polar winter a small settlement glows amid a dark plain, its amber haze spreading across the snow. When a ship's floodlights sweep the ice, the haze turns white for one pass before dimming.

*observed · planetary · sustained*<br>
Suggested methods — lighting, scattering, fields<br>
Controls — settlement size, haze tint, pass speed

## Storms from Above

Watch convective storms, lightning and hurricanes from a high vantage, where their scale and rotation become readable.

### Lightning Lattice

A thunderhead flickers from within, and each strike lights a web of branching veins across its top. The veins fade one by one while a fresh flash starts somewhere else in the cloud.

*observed · planetary · reactive*<br>
Suggested methods — lighting, fields, trails<br>
Controls — flash rate, cloud depth, branch length

### Hurricane Turning

A hurricane turns as one slow disk, its spiral bands sliding inward and wrapping tighter around a clear central eye. Every full rotation carries the outer bands a little farther across the sea.

*observed · planetary · loop*<br>
Suggested methods — motion, noise, color<br>
Controls — spiral tightness, eye size, band speed

### Thunder Anvil Shelf

A storm's flat anvil spreads over the horizon, lit gold on top while its underside falls into blue shadow. As the sun sinks, the anvil edge shrinks into a thin orange line before it disappears.

*observed · landscape · sustained*<br>
Suggested methods — volumes, lighting, scattering<br>
Controls — anvil spread, sun angle, shadow depth

### Cell Birth Over Sea

Scattered cumulus fills a patch of warm ocean and begins to bulge at its centers. Within an hour the separate puffs merge into one dense cell that rises high enough to shade the water below.

*observed · planetary · once*<br>
Suggested methods — growth, noise, fields<br>
Controls — cell count, birth speed, merge radius

### Storm Clock

A network of ground sensors records each strike as a small colored tick on a map of the ocean. Ticks pile up along a moving line, then fade over several minutes as the storm drifts away.

*inferred · planetary · loop*<br>
Suggested methods — data, color, trails<br>
Controls — strike rate, fade time, map scale

### Eye of Clear Sky

The hurricane's eye opens as a clear ring of blue sea, its walls rising in towers of white cloud. Sunlight pours down the inner slope and lights the calm water at the bottom.

*observed · planetary · sustained*<br>
Suggested methods — depth, lighting, masking<br>
Controls — eye diameter, wall height, inner glow

### Storm Path Overlay

A storm icon sweeps across a flat map, leaving a fading ribbon of cone-shaped uncertainty behind it. The ribbon narrows to a single line as the forecast settles into one clear track.

*designed · screen · transition*<br>
Suggested methods — typography, trails, color<br>
Controls — cone width, track length, settle time

### Rain Band Bloom

A curved rain band over the sea brightens in pale white patches as cells mature. Each patch swells, then drains into the gray haze beneath, while another bloom rises along the band.

*observed · landscape · reactive*<br>
Suggested methods — scattering, noise, color<br>
Controls — band width, bloom speed, fade time

## Dust Across the Sea

Follow dust, smoke and ash as they cross open water and dim the color of distant coasts.

### Saharan Ribbon

A tan plume lifts off a desert and stretches west across the Atlantic like a flat banner. Its leading edge reaches islands weeks later, dimming the blue water into a pale milky sheet.

*observed · planetary · sustained*<br>
Suggested methods — fluids, scattering, color<br>
Controls — plume width, haze density, drift speed

### Smoke Across the Strait

Wildfire smoke rolls over a coastline and drifts out over the sea in a gray sheet. Sunlight filters through the layer at dusk and turns the whole plume a deep copper.

*observed · planetary · sustained*<br>
Suggested methods — scattering, fluids, lighting<br>
Controls — smoke density, layer height, dusk tint

### Eruption Veil

An eruption column punches through the cloud deck and spreads into a flat anvil of ash. Over the next day the ash sheet thins across the ocean, leaving a pale ghost in the sky.

*observed · planetary · once*<br>
Suggested methods — volumes, scattering, time<br>
Controls — column height, veil spread, fade days

### Coastal Dust Wall

A sharp brown wall of dust rolls off a coast and pushes out over the bay. Ahead of it the water stays blue, and behind it the sea turns the color of tea.

*observed · landscape · transition*<br>
Suggested methods — displacement, lighting, depth<br>
Controls — wall height, roll speed, tint depth

### Pollen Film Lake

Pollen from a coastal forest spreads across a calm lake in a yellow film that thickens along the wind line. Where the film meets a wave, it rolls into curved bands that drift apart.

*observed · landscape · sustained*<br>
Suggested methods — decals, fluids, color<br>
Controls — film thickness, band spacing, drift speed

### Dust Fingers Map

A color-coded map of aerosol density draws long fingers of dust across the Atlantic. Each finger thickens at its tip and then stretches again as the trade winds carry it toward the far shore.

*inferred · planetary · sustained*<br>
Suggested methods — data, trails, color<br>
Controls — finger length, tip thickness, trade speed

### Red Band at Sunset

Dust high above a sea catches the setting sun and spreads a red band across the sky. The band brightens for a few minutes, then cools to violet as the sun dips below its lower edge.

*observed · landscape · sustained*<br>
Suggested methods — scattering, color, depth<br>
Controls — band height, glow minutes, violet shift

### Haboob Wall

A haboob rises as a dark wall at the edge of a valley and rolls forward over the fields. Its front face curls over at the top while sunlight fades behind it in a brown glow.

*observed · landscape · once*<br>
Suggested methods — displacement, fluids, depth<br>
Controls — wall height, front curl, glow depth

## Curtains of Light

Show aurora and airglow as thin sheets of glowing gas, with motion and color that respond to the solar wind.

### Curtain Fold

A green sheet of aurora hangs from the upper air and folds in slow vertical pleats. Each pleat brightens at its lower edge and drifts sideways as the curtain rolls along the horizon.

*observed · planetary · sustained*<br>
Suggested methods — ribbons, lighting, motion<br>
Controls — fold count, ripple speed, sheet height

### Substorm Flash

A quiet arc suddenly brightens and breaks into a rush of rays that race up the sky. The rays dim from the top down in a few minutes, leaving a faint green band over the polar cap.

*observed · planetary · reactive*<br>
Suggested methods — lighting, motion, trails<br>
Controls — rush speed, ray count, dim time

### Red Upper Edge

High above the green band, a dim red edge glows where the upper air is thin. It rises and sinks slowly, like a second curtain hung behind the first.

*observed · planetary · sustained*<br>
Suggested methods — scattering, color, depth<br>
Controls — edge height, pulse speed, glow depth

### Airglow Ribbon

A pale green line hugs the edge of the planet, thinner than a fingernail, and never quite goes out. Along its length it brightens in slow waves that travel from the sunlit side toward the night.

*observed · planetary · loop*<br>
Suggested methods — scattering, lighting, motion<br>
Controls — band thickness, wave period, glow tint

### Airglow Gravity Waves

Faint rows of crests appear in the airglow layer, spaced evenly as if pressed into a sheet. The rows drift slowly across the night and deform gently where they meet a bright aurora band.

*inferred · planetary · loop*<br>
Suggested methods — distortion, noise, color<br>
Controls — crest spacing, drift speed, warp depth

### Magnetic Oval

A glowing oval forms around the planet's pole and swells outward when a solar gust arrives. As the gust passes, the oval contracts and its bright edge rotates slowly around the night side.

*observed · planetary · reactive*<br>
Suggested methods — fields, lighting, growth<br>
Controls — oval size, swell speed, rotation rate

### Curtain Mirror

A green curtain hangs over the Arctic and mirrors faintly in the calm sea below it. The reflection slides left as the surface rolls and breaks into shimmering vertical stripes.

*inferred · planetary · sustained*<br>
Suggested methods — reflection, distortion, lighting<br>
Controls — glint length, sea roll, stripe width

### Aurora Slider

A slider on a flat screen pulls the aurora from faint green to vivid violet, bringing each fold into view one by one. Pulling it back fades the sky to black from the top edge downward.

*designed · screen · transition*<br>
Suggested methods — lighting, color, time<br>
Controls — slider range, fade edge, hue shift

## The Thin Blue Edge

Reveal the atmosphere as a layered shell, with haze, limb glow and the sharp edge where air gives way to dark.

### Limb Haze Layers

Seen edge-on, the atmosphere appears as thin stacked bands of blue, each one a slightly different shade. Sunlight grazing the rim tints the lowest band a warm amber.

*observed · planetary · sustained*<br>
Suggested methods — scattering, depth, color<br>
Controls — band count, haze tint, grazing angle

### Dark Edge Shadow

The night shadow of the planet rises through the atmosphere as a dark arc with a bright blue rim. The rim thins as the sun climbs and the sky above it fades to black.

*observed · planetary · sustained*<br>
Suggested methods — shadows, depth, lighting<br>
Controls — arc curve, rim width, sun climb

### Contrail Thread

A jet's contrail cuts a fine white line across the high cloud and widens into a grey smear. Hours later the smear stretches into a long veil that catches the morning light.

*observed · landscape · sustained*<br>
Suggested methods — trails, fluids, scattering<br>
Controls — contrail width, spread rate, veil length

### Cloud Shadow Ovals

Cloud shadows drift across a sunlit plain, darkening patches of fields before releasing them. Their edges stay soft where the cloud is thin. Each oval passes in minutes, leaving the crops bright again behind its trailing edge.

*observed · planetary · loop*<br>
Suggested methods — shadows, depth, texture<br>
Controls — oval size, softness, pass time

### Peaks Above the Mist

Morning cloud fills the valleys between mountain ranges and leaves the peaks standing like islands. As the sun warms the slopes, the cloud sinks back into the folds in slow, rolling waves.

*observed · landscape · sustained*<br>
Suggested methods — volumes, fields, depth<br>
Controls — mist height, fold speed, peak count

### Stars Behind the Limb

Stars sink behind the planet's limb one at a time, each one dimming through the thin air before it vanishes. A bright bead holds on the last star until the edge closes over it.

*observed · planetary · transition*<br>
Suggested methods — refraction, lighting, depth<br>
Controls — star count, dim depth, edge speed

### Sea Mist Arch

A fog bank hugs a coastline and pushes a bright arc of white cloud out over the water. Where the sun breaks through, the arc splits into short islands that shrink and scatter across the bay.

*observed · landscape · sustained*<br>
Suggested methods — volumes, fields, lighting<br>
Controls — arc width, island count, burn speed

### Layer Veil Breathing

The thin haze layer above a continent swells and sinks over the course of a day. Its lower boundary rises on warm afternoons and settles again after dusk, shifting the color of the horizon.

*observed · planetary · loop*<br>
Suggested methods — depth, scattering, motion<br>
Controls — veil height, breath period, haze drift

## Ninety-Minute Dawn

Trace the sunrise that comes around the planet every orbit, with light sliding across land, sea and cloud.

### Orbit Sunrise Race

Every ninety minutes the spacecraft meets a new sunrise, a thin gold edge that climbs over the horizon and washes across the clouds below.

*observed · planetary · loop*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — edge width, climb rate, gold tint

### Cloud Tops Lit First

The sun's first light touches the tallest cloud tops and paints them rose before the lower decks wake. Each cloud casts a long blue shadow across the sea as the line passes.

*observed · planetary · loop*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — tier count, shadow length, rose tint

### Reef Glints at Dawn

Sunlight strikes the shallow reefs first and reflects in turquoise sparks across the sea. Deeper water stays dark blue, sharp-edged where the reef shelf drops away.

*observed · planetary · sustained*<br>
Suggested methods — refraction, reflection, color<br>
Controls — reef spacing, spark density, shelf depth

### Mountain Shadow Sweep

At sunrise a mountain range throws a shadow over the plain that runs for many kilometers. As the sun climbs, the shadow shrinks back toward the peaks and the valleys flood with light.

*observed · landscape · sustained*<br>
Suggested methods — shadows, depth, lighting<br>
Controls — peak height, shadow reach, valley depth

### Sun Crown Edge

As the sun rises past the rim, a thin golden crown forms around the atmosphere and bends into a bright arc. The arc collapses to a point as the sun clears the horizon.

*observed · planetary · once*<br>
Suggested methods — lighting, refraction, scattering<br>
Controls — crown width, arc bend, collapse speed

### Thermal Dawn Map

A thermal map shows the ground warming as the sunrise line reaches each field. The warm patches spread outward from rivers and cities and cool again at dusk.

*inferred · planetary · transition*<br>
Suggested methods — fields, color, data<br>
Controls — warm spread, cool rate, sunrise speed

### Sea Glitter Track

A column of sunlight glitter sits on the sea just under the sun. As the view moves, the glitter path slides across the waves and narrows toward the bright point.

*observed · planetary · loop*<br>
Suggested methods — reflection, lighting, noise<br>
Controls — glitter width, path taper, wave scale

### Moon Shadow Path

The moon's shadow falls across the cloud deck as a dark oval that races over the sea at supersonic speed. Its umbra darkens everything for a few minutes before the oval leaves the coast behind.

*observed · planetary · once*<br>
Suggested methods — shadows, lighting, motion<br>
Controls — umbra width, path speed, dark hold

## Launch Trails

Show rocket plumes and exhaust climbing from a launch site as seen from above, spreading into the thin upper air.

### Launch Column Rising

A bright flare erupts at a coastal launch pad and a white column climbs through the cloud deck. The column widens near the top and bends eastward as it reaches the jet stream.

*observed · planetary · once*<br>
Suggested methods — volumes, lighting, fluids<br>
Controls — plume width, ignition glow, drift speed

### Plume Shadow on Cloud

The exhaust of a rising rocket casts a faint shadow onto the cloud below it as the sun sits low. The shadow stretches with the plume and fades as the exhaust thins into the high air.

*observed · landscape · sustained*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — shadow length, sun height, fade rate

### Spiral Exhaust

A rocket leaves a pair of pale spiral streaks as sunlight catches its trail far above the coast. The spirals keep widening and turn in opposite directions until the upper winds shred them apart.

*observed · planetary · sustained*<br>
Suggested methods — trails, fluids, lighting<br>
Controls — spiral count, turn rate, shred time

### Ignition Pinpoint

A brief white point marks the ignition at the pad, then a bright spot climbs the night sky, leaving a dim glow behind it. The glow thins to a faint streak before the spot leaves the view.

*observed · planetary · once*<br>
Suggested methods — lighting, trails, scattering<br>
Controls — flash size, climb rate, glow decay

### Stage Separation Puffs

After burnout a set of pale puffs bursts from the stage as it separates. The puffs spread into a small ring and sink slowly as the upper stage keeps climbing.

*observed · planetary · once*<br>
Suggested methods — particles, volumes, motion<br>
Controls — puff count, ring size, sink speed

### Pad Haze Spread

After the launch the white haze spreads across the nearby marsh and sits over the water for hours. Its edge drifts with the sea breeze until the tide of clear air sweeps it away.

*observed · landscape · sustained*<br>
Suggested methods — scattering, fluids, depth<br>
Controls — haze reach, drift speed, clearing time

### Desert Launch Dust

A launch pad sends a fan of pale dust over the desert as the engines light. The dust cloud rolls outward in a ring and turns tan as it settles across the flats.

*observed · landscape · sustained*<br>
Suggested methods — particles, fluids, color<br>
Controls — fan width, ring speed, settle tint

### Launch Track Ghost

A launch track is drawn on a flat map as a dashed line, then the dashes fill in with light as the rocket climbs. The finished line stays on the map until the next pass erases it.

*designed · screen · transition*<br>
Suggested methods — typography, trails, masking<br>
Controls — dash count, fill speed, erase delay

## Imagined Skies

Stretch orbital weather into patterns that no one has seen from space, while keeping each one easy to follow.

### Hurricane Ribbon Ring

A hurricane stretches into a glowing ring that circles the equator and spins at the rate of the storm itself. Each time the ring passes a continent it draws a silver wake across the land below.

*imagined · planetary · loop*<br>
Suggested methods — motion, trails, lighting<br>
Controls — ring width, spin rate, wake length

### Lightning Root Network

A single strike from a storm sends down a pale root that spreads into a network across the sea surface. Each new branch glows for a moment and then sinks back beneath the waves.

*imagined · landscape · reactive*<br>
Suggested methods — growth, lighting, fluids<br>
Controls — root count, branch life, sink depth

### Aurora Tide Pull

An aurora curtain pulls toward a sliver of moon and bulges outward like a tide. When it reaches the horizon it folds back over the land and washes the ground in green.

*imagined · planetary · sustained*<br>
Suggested methods — displacement, fields, lighting<br>
Controls — pull strength, tide height, green wash

### Cloud Checkerboard

Clouds across an ocean arrange into a checkerboard, and each square pulses white in turn like a slow chase of light. The pattern shifts a square each time the sun crosses the sky.

*imagined · planetary · loop*<br>
Suggested methods — geometry, lighting, time<br>
Controls — square size, pulse length, shift rate

### Dust Script

Dust blown off a desert drifts over the ocean and settles into long curved strokes like handwriting. Each stroke lingers for a day before the trade winds smear it into a pale page.

*imagined · landscape · sustained*<br>
Suggested methods — particles, fluids, typography<br>
Controls — stroke length, linger time, smear rate

### Dawn Zipper

The dawn line becomes a glowing zipper that opens across the planet's night side in one smooth pull. Behind each tooth the land turns to gold, while the teeth ahead stay dark and sealed.

*imagined · planetary · transition*<br>
Suggested methods — masking, lighting, motion<br>
Controls — zipper speed, gold width, seal depth

### Storm Eye Lantern

The clear eye of a hurricane glows from within and sends a column of soft light straight down onto the water. The beam sways with the spin and sprinkles sparkles across waves beneath.

*imagined · landscape · loop*<br>
Suggested methods — lighting, volumes, motion<br>
Controls — beam width, sway period, sparkle count

### Aurora Harp

Aurora strands stretch across the night sky like taut strings, each one plucked in turn by a passing solar gust. The vibration ripples along the strand and fades into a faint hum of color.

*imagined · cosmic · reactive*<br>
Suggested methods — ribbons, displacement, audio<br>
Controls — string count, pluck delay, fade length
