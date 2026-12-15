[All domains](../README.md) · [Source data](../domains/forecasts.json) · [Contribution guide](../../CONTRIBUTING.md)

# Weather Forecasts and Radar Maps

Radar loops, moving front lines, temperature color fields, wind arrows, storm cones and app icons, plus imagined forecast displays.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Precipitation Radar Loops](#precipitation-radar-loops)
- [Front Lines on the Map](#front-lines-on-the-map)
- [Temperature Color Fields](#temperature-color-fields)
- [Wind Arrows](#wind-arrows)
- [Storm Cones and Tracks](#storm-cones-and-tracks)
- [Animated Weather Icons](#animated-weather-icons)
- [Imagined Forecast Displays](#imagined-forecast-displays)
- [Hourly Strips and Dials](#hourly-strips-and-dials)

## Precipitation Radar Loops

Precipitation echoes brighten, fade and drift across a radar loop as a sweep arm and a playback scrubber reveal rain, snow and hail.

### Sweep Arm Wake

A thin bright arm turns around the radar center once per pass. Each rain cell it crosses lights up, then fades to a faint ghost until the next sweep returns.

*observed · landscape · loop*<br>
Suggested methods — sprites, fields, animation<br>
Controls — sweep period, beam width, echo decay

### Echo Bloom Over Hills

Dense echoes swell over a range of hills while the scan holds steady. Their edges bloom outward as the cells grow, then the valleys darken where the signal cannot reach.

*observed · landscape · sustained*<br>
Suggested methods — fields, lighting, scattering<br>
Controls — cell spacing, bloom rate, hill shadow

### Snow Ring Melt

A pale snow echo sits in a blue band on the radar. As the cloud warms, its pixels shift through pink and purple until a band of green rain sweeps over it.

*inferred · scene · transition*<br>
Suggested methods — particles, color, fields<br>
Controls — flake size, palette shift, melt rate

### Hail Spike Glint

A cluster of intense cells reaches a sharp peak on the radar. Tiny white spikes flash along its top edge in one burst, then fall into a dimmer smear as the storm passes.

*observed · scene · once*<br>
Suggested methods — sprites, lighting, noise<br>
Controls — spike count, glint size, fade time

### Playback Scrubber Replay

A playhead slides along a timeline under the radar frame. Each time it passes a frame, that frame's echo lights into focus while the rest of the loop dims to a faint outline.

*designed · screen · loop*<br>
Suggested methods — typography, motion, data<br>
Controls — scrub speed, frame count, label glow

### Missing Frame Stutter

A radar loop skips one frame and the rain cell jumps forward in a visible step. A pale interpolated ghost fills the gap, then slides back into place as the true frame returns.

*designed · screen · reactive*<br>
Suggested methods — animation, feedback, time<br>
Controls — frame gap, ghost blend, jump size

### Cell Track Trail

A storm cell leaves a fading trail of recent positions as it moves across the map. Where the cell splits in two, the trail forks and each branch carries its own pale ghost onward.

*observed · landscape · sustained*<br>
Suggested methods — trails, geometry, motion<br>
Controls — track length, cell speed, fork count

### Clear Air Halo

A dark ring of no echoes surrounds the radar center on a quiet morning. Faint speckles of insects and dust flicker in it, then the ring narrows as the first showers arrive from the edge.

*observed · landscape · once*<br>
Suggested methods — masking, noise, fields<br>
Controls — ring radius, noise grain, fade delay

## Front Lines on the Map

Cold, warm and occluded boundaries creep across a base map, pushing bands of cloud ahead and rearranging their edges.

### Occlusion Seam Zip

A warm front and a cold front meet on the map and their lines fold into one purple seam. The seam zips outward in a short stitch, shedding a faint trail behind it as the two lines vanish.

*inferred · landscape · transition*<br>
Suggested methods — geometry, motion, trails<br>
Controls — seam speed, zip length, merge delay

### Stalled Front Wobble

A front stalls over a coastline and its drawn line goes slack like a loose string. Each pulse of rain pushes the middle bulge outward, then the anchored ends snap the curve back flat.

*inferred · landscape · sustained*<br>
Suggested methods — distortion, ribbons, time<br>
Controls — bow depth, pulse period, anchor spacing

### Warm Sector Wedge

A wedge of warm air sits between two fronts on a continental map. Its pale tint spreads outward from the point of the wedge while the edges sharpen into clean lines.

*inferred · landscape · sustained*<br>
Suggested methods — fields, color, masking<br>
Controls — wedge angle, tint rate, edge sharpness

### Front Breaks on a Ridge

A cold front meets a mountain ridge on the map and its line cracks into several short segments. The fragments slide around the peaks separately, then rejoin into one continuous line on the far side.

*inferred · landscape · once*<br>
Suggested methods — fracture, motion, geometry<br>
Controls — split gap, rejoin time, fragment count

### Clearing Line Behind

A clear line of sky slides in behind a passing front and erases the cloud band pixel by pixel. Its leading edge glows faintly, marking the exact boundary where the clouds dissolve.

*inferred · landscape · transition*<br>
Suggested methods — masking, lighting, motion<br>
Controls — clearing width, sweep speed, edge glow

### Fronts Spiral Inward

Two fronts wrap around a low pressure center on the map and begin to turn. Each lap pulls their lines inward until they coil into a tight spiral with a bright eye at the middle.

*inferred · landscape · loop*<br>
Suggested methods — motion, trails, geometry<br>
Controls — orbit speed, spiral tightness, center pull

### Tide Front Over Coast

A front on this map is a glowing tide that climbs over the coastline. Each wave of light pushes a little farther inland, then drains back to the edge of the chart in one smooth pull.

*imagined · landscape · loop*<br>
Suggested methods — fluids, color, displacement<br>
Controls — tide height, wave count, retreat speed

### Front Strung Between Stations

Weather stations on the map each send a thin taut line toward the approaching front. When the front arrives, the lines snap to a single curve that bends where the pressure drops.

*designed · screen · reactive*<br>
Suggested methods — ribbons, geometry, motion<br>
Controls — line tension, station count, snap speed

## Temperature Color Fields

Gradients of warm and cool color spread across regions as heat builds, drops and crosses coastlines, with boundaries drifting over the chart.

### Afternoon Hot Spot

A warm patch on the map starts as a single orange dot in the city. Over the afternoon it grows outward in rings, softening from red to amber as the edges spread into the countryside.

*observed · landscape · sustained*<br>
Suggested methods — fields, color, lighting<br>
Controls — ring spacing, warmth gain, edge soften

### Cold Pool Fills Valley

A cold pool gathers in a valley as the sun drops below the ridge line. Deep blue color rises from the floor, fills the basin in layers, and spills over its lowest notch onto the plain.

*observed · landscape · transition*<br>
Suggested methods — fields, color, volumes<br>
Controls — basin depth, spill notch, layer count

### Scale Bar Repaint

A horizontal color bar runs along the bottom of a temperature map. As a cursor drags along it, the map repaints each region in the matching shade, from icy violet to deep red.

*designed · screen · reactive*<br>
Suggested methods — color, fields, typography<br>
Controls — cursor speed, bar length, repaint lag

### Degree Readout Climb

A single number in the corner rolls up from 14 to 21 in a steady tick. Each digit change tints the surrounding region a shade warmer until the readout stops on its final degree.

*designed · screen · once*<br>
Suggested methods — typography, color, animation<br>
Controls — tick rate, tint spread, digit glow

### Warm Lid Over Basin

A round lid of warm color settles over a basin and stops the cooler air from entering. Its edge shivers with a soft noise, while the colors inside slowly deepen from orange toward crimson.

*observed · landscape · sustained*<br>
Suggested methods — fields, color, noise<br>
Controls — dome radius, edge flicker, lid height

### Sea Breeze Color Seam

Along a coastline the cool blue of the sea and the warm brown of the land meet in a seam. The seam slides inland through the afternoon and drifts back toward the shore as evening cools.

*observed · landscape · loop*<br>
Suggested methods — fields, color, displacement<br>
Controls — shore drift, seam sharpness, daily period

### Floating Temperature Pools

Each town on this map is a floating pool of color that sits above the ground. Pools drift toward one another, merge into a larger warm lake, then split apart when a cold air mass passes through them.

*imagined · landscape · loop*<br>
Suggested methods — volumes, fluids, color<br>
Controls — pool count, merge radius, sink rate

### Quilted Temperature Patches

The map is stitched from square patches of color, each one a region's temperature. Thin threads of light run along the seams, and a warm thread pulls one patch's color into its neighbor until the quilt evens out.

*imagined · landscape · sustained*<br>
Suggested methods — texture, color, geometry<br>
Controls — patch size, thread glow, pull strength

## Wind Arrows

Arrow glyphs and streamlines trace airflow across a map, bending around obstacles, swelling in gusts and tangling where winds meet.

### Arrow Grid Fills In

A grid of small arrows fills the map one row at a time, each pointing the way the air is moving. When a gust reaches a cell, its arrow stretches longer and rotates to match the new heading.

*designed · screen · once*<br>
Suggested methods — instancing, geometry, motion<br>
Controls — arrow length, grid spacing, turn rate

### Streamlines Hook Around Hills

Thin streamlines run across a valley toward a hill and split around its shoulders. Each one curls back together on the far side, leaving a calm pocket where the lines stop bunching.

*observed · landscape · loop*<br>
Suggested methods — ribbons, geometry, displacement<br>
Controls — stream count, hook radius, flow speed

### Gust Ripple Outward

A single gust front arrives at a station on the map and its arrow flashes brighter. A ring of smaller arrows ripples outward from it, each one brightening a moment after the last.

*observed · landscape · reactive*<br>
Suggested methods — lighting, instancing, time<br>
Controls — ring speed, flash gain, ring spacing

### Wind Vane Turns

A weathervane on a rooftop turns to face a shifting breeze, and its arrow throws a long shadow across the shingles. Each gust jolts the arrow a few degrees before it settles back.

*observed · object · loop*<br>
Suggested methods — shadows, animation, lighting<br>
Controls — vane speed, shadow length, gust jitter

### Confluence Arrow Tangle

Arrows from two sides of a valley point toward each other and meet along a thin seam. Where they collide, the glyphs tangle, then turn sharply upward and peel away along the seam.

*observed · landscape · reactive*<br>
Suggested methods — geometry, fields, motion<br>
Controls — meet line, tangle depth, split angle

### Ribbon Arrows Knit Together

Each wind arrow on the map is a strip of ribbon that knits itself into a longer chain. Where neighboring chains meet, the stitches loop around one another until the whole region is a single woven flow.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, motion, texture<br>
Controls — strip width, stitch loop, chain length

### Arrow Flocks Ride the Current

Wind arrows on the chart gather into flocks of small winged glyphs that follow the current. Each flock turns when it meets a ridge, splitting into two wings that rejoin on the lee side.

*imagined · landscape · loop*<br>
Suggested methods — instancing, animation, displacement<br>
Controls — flock size, wing span, ridge turn

### Wind Rose Fills by Hour

Each hour's wind direction stacks onto a small rose beside the map as a slice of colored wedge. Older slices fade toward gray, and the rose slowly fills into a full circle over the day.

*designed · screen · sustained*<br>
Suggested methods — data, geometry, animation<br>
Controls — wedge count, rose radius, fade speed

## Storm Cones and Tracks

Forecast cones widen as a storm track is drawn, with uncertainty shading, past runs and timed markers that show where the storm may go.

### Forecast Cone Opens

A narrow cone of pale shading leaves the storm's current position on the chart. Each forecast hour it opens a little wider, until its outer edge reaches the far coastline.

*inferred · landscape · transition*<br>
Suggested methods — geometry, masking, motion<br>
Controls — cone angle, hour step, edge softness

### Track Markers Pop In

Small dots appear along the storm's path at six-hour intervals, popping into view one after another. Each dot grows slightly, then settles into a dark outline as the next one begins its pop.

*designed · screen · once*<br>
Suggested methods — instancing, animation, time<br>
Controls — marker count, pop delay, outline weight

### Cone Breathes on Update

Each time a new model run arrives, the forecast cone briefly swells, then tightens around a fresh track. The cone's edge hums softly in and out, as if the storm is taking a breath.

*designed · landscape · reactive*<br>
Suggested methods — distortion, animation, feedback<br>
Controls — swell amount, settle time, hum rate

### Earlier Tracks Fan Out

Earlier forecast tracks from past model runs appear as faint dashed lines fanning out from the same storm. Each older line fades further, leaving the newest track bright and solid across the chart.

*observed · landscape · transition*<br>
Suggested methods — trails, animation, color<br>
Controls — track count, fade rate, dash length

### Coast Touch Warning Band

As the forecast cone's outer edge reaches the shoreline, a thin band of warning color lights along the coast. The band thickens in steps while the inland edge of the cone remains dim.

*designed · landscape · reactive*<br>
Suggested methods — lighting, masking, color<br>
Controls — band width, step count, light gain

### Hinged Cone Swings

A forecast track curves to the north and the whole cone swings around the storm's current position like a hinged fan. Its tip sweeps through an arc before locking in place over the new heading.

*designed · landscape · transition*<br>
Suggested methods — motion, geometry, time<br>
Controls — hinge arc, swing speed, lock delay

### Wire Cage Cone

The forecast cone becomes a cage of thin glowing wires that holds the storm's center in place. Wires tighten one by one as the forecast firms up, and loosened ones drift away like loose hairs.

*imagined · landscape · sustained*<br>
Suggested methods — ribbons, geometry, lighting<br>
Controls — wire count, glow strength, drift speed

### Forecast Column Rises

The forecast cone lifts off the chart and stands as a translucent column above the coastline. Its layers drift up and down in a slow loop, and each layer shows the storm's likely position for a later hour.

*imagined · landscape · loop*<br>
Suggested methods — volumes, depth, fields<br>
Controls — layer count, column height, drift speed

## Animated Weather Icons

Small app-style weather symbols morph between states, with clouds, suns, rain and wind marks flowing into one another on a tiny canvas.

### Cloud Parts for the Sun

A small gray cloud icon drifts aside to reveal a yellow sun behind it. Thin rays draw outward one at a time, each ending with a tiny pulse, until the whole sun glows at its full size.

*designed · object · once*<br>
Suggested methods — masking, animation, motion<br>
Controls — cloud shift, ray count, sun rise

### Rain Streaks Restart

Short blue streaks fall from the underside of a cloud icon in a steady loop. Each streak reaches the baseline, squashes into a small bounce, and restarts from the top with a slightly different offset.

*designed · object · loop*<br>
Suggested methods — particles, animation, motion<br>
Controls — drop count, fall speed, bounce height

### Bolt Strike on Icon

A bolt zigzags from the cloud icon's underside whenever a small flash is triggered. The icon shakes once, the bolt holds for a single frame, and its color fades back to a dull gray within half a second.

*designed · object · reactive*<br>
Suggested methods — lighting, displacement, animation<br>
Controls — bolt jag, flash length, shake amount

### Sun Sinks Into Moon

A sun icon slides down a small arc while a crescent moon rises from the opposite edge. Their colors cross somewhere in the middle, and the sun's rays shrink into the moon's pale glow.

*designed · object · transition*<br>
Suggested methods — masking, motion, color<br>
Controls — arc speed, crescent width, glow fade

### Wind Strokes Roll Past

Three curly wind strokes sit under a small icon and roll slowly from left to right. Each stroke curls over its own crest, then drops back to the baseline as the next one takes its place.

*designed · object · loop*<br>
Suggested methods — ribbons, motion, animation<br>
Controls — curl count, roll speed, line gap

### Snowflake Arms Sprout

A snowflake icon turns slowly on its axis while its six arms sprout from the center, one after another. Near the end of each turn a single arm wobbles loose and reattaches, leaving the icon briefly lopsided.

*designed · object · loop*<br>
Suggested methods — geometry, animation, motion<br>
Controls — arm count, spin rate, arm breakup

### Cloud Icon Walks Off

A cloud icon stands up on tiny legs and walks to the edge of the tile. It leaves a flat shadow on the tile where it stood, and the shadow slowly fills with a faint gray rain.

*imagined · object · once*<br>
Suggested methods — animation, shadows, displacement<br>
Controls — leg length, walk speed, shadow fill

### Week Icon Constellation

Seven weather icons for the week float apart and draw faint lines between one another. Each icon brightens in turn, and the lines form a constellation shaped like the week's pattern of rain and sun.

*imagined · screen · loop*<br>
Suggested methods — geometry, lighting, instancing<br>
Controls — icon count, line fade, pulse order

## Imagined Forecast Displays

Speculative forecast panels show weather that does not exist yet, from frost on glass to ink words that rearrange into symbols.

### Frost Forecast on Glass

The forecast appears as frost growing across a pane of sky, with each branch marking a coming hour. Thin white feathers spread from the pane's corners and meet in the middle, where the pane clears.

*imagined · landscape · sustained*<br>
Suggested methods — texture, growth, lighting<br>
Controls — frost spread, pane tint, branch count

### Tide Rings Forecast Panel

A round panel holds a column of concentric water rings, one ring for each forecast hour. Each ring rises with its expected rain and drains through a small gap, so the whole stack sloshes once per loop.

*imagined · screen · loop*<br>
Suggested methods — fluids, data, typography<br>
Controls — ring height, tide period, hour spacing

### Gauge Tails Ripple

Each forecast gauge on the panel casts a thin tail of light whose length follows its needle. As the needles swing, the tails rise and fall together into a wave that settles flat when the forecast does.

*designed · screen · reactive*<br>
Suggested methods — lighting, trails, animation<br>
Controls — tail length, wave speed, needle count

### Forecast Book Turns Pages

A forecast book lies open on a desk and turns its own pages, one per hour. Each page shows a stranger sky, with clouds of pale ribbon and rain that climbs back up from the paper.

*imagined · object · sustained*<br>
Suggested methods — ribbons, particles, animation<br>
Controls — page turn, cloud weave, rain rise

### Altitude Glass Stack

Forecast layers stack above a city like sheets of colored glass, each showing winds at a different height. The sheets slide in sequence, and where two sheets overlap they blend into a third color.

*designed · landscape · transition*<br>
Suggested methods — fields, masking, color<br>
Controls — sheet gap, overlap blend, slide order

### Lanterns Lift Over Grid

Each town in the forecast is a lantern hanging over a grid. When a storm approaches, its lanterns lift and drift upward, leaving dark squares behind until the storm has passed and they settle back down.

*imagined · screen · reactive*<br>
Suggested methods — volumes, shadows, motion<br>
Controls — lift height, drift speed, settle delay

### Prism Dial Rainfall

A round dial splits its light into colored bands, one band for each rainfall level. As rain intensity changes, the bands widen or narrow, and the dial's glass tilts slightly toward the heavier bands.

*designed · object · sustained*<br>
Suggested methods — refraction, color, lighting<br>
Controls — band width, tilt angle, glass thickness

### Ink Words Forecast Midair

Each word of the forecast floats in midair as ink strokes, and the letters rearrange into weather symbols. A strong gust scatters the letters, then they reform into a sentence that reads a little differently.

*imagined · screen · reactive*<br>
Suggested methods — typography, motion, displacement<br>
Controls — word gap, scatter force, reform time

## Hourly Strips and Dials

Hourly strips, dials, sparkline charts and day cards animate as forecast values update, with bars, needles and markers moving through time.

### Hourly Bars Climb

A row of hourly bars rises from the baseline one column at a time as the day begins. Each bar's top shifts through shades of blue and yellow until the final column settles at the day's expected peak.

*designed · screen · sustained*<br>
Suggested methods — animation, color, instancing<br>
Controls — column gap, rise stagger, bar tint

### Dial Needle Overshoot

A half-circle dial's needle swings past the new temperature, overshoots by a small tick, then drifts back and rests on the mark. Behind it a colored arc fills from cold to warm to match the reading.

*designed · object · once*<br>
Suggested methods — motion, color, masking<br>
Controls — needle swing, overshoot tick, arc fill

### Now Rule Slides Across

A thin vertical rule slides across the hourly strip to mark the current time. Each icon it crosses lifts slightly and reveals its exact value, and the others sink back into the row.

*designed · screen · reactive*<br>
Suggested methods — motion, typography, masking<br>
Controls — rule speed, lift amount, sink depth

### Sparkline Draws the Week

A thin line draws itself left to right across the week's strip, leaving a faint glow behind its tip. Small dots pop onto the highest and lowest points as the line reaches them, labeling the week's range.

*designed · screen · once*<br>
Suggested methods — trails, geometry, animation<br>
Controls — line glow, dot delay, draw speed

### Day Cards Flip Over

Seven day cards in a row each flip face down to face up, one after the other. The top edge of each card shows a bright high number that rolls into place before the card lies flat.

*designed · screen · once*<br>
Suggested methods — animation, depth, typography<br>
Controls — flip stagger, card tilt, roll height

### Humidity Tube Bubbles

A slim glass tube holds a column of blue liquid that climbs as humidity rises. Small bubbles break loose from the surface and rise through the column, then the liquid drops back and the bubbles shrink into the base.

*observed · object · sustained*<br>
Suggested methods — fluids, volumes, particles<br>
Controls — column height, bubble rate, drop speed

### Chance Dots Fill Unevenly

A row of ten dots fills from the bottom in a soft wave, each dot only as full as its share of rain. As the wave passes, a few dots drain back to empty, leaving the chance visibly uneven.

*designed · screen · sustained*<br>
Suggested methods — fluids, masking, color<br>
Controls — dot count, wave speed, drain share

### Hour Planets Orbit Center

Each hour's temperature sits on a small planet that orbits a central sun in the middle of the display. Faster winds spin the planets around more quickly, and a cold front drags one planet inward until it dims.

*imagined · screen · loop*<br>
Suggested methods — motion, geometry, typography<br>
Controls — orbit speed, planet count, drag pull
