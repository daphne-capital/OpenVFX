[All domains](../README.md) · [Source data](../domains/broadcast.json) · [Contribution guide](../../CONTRIBUTING.md)

# Broadcast TV and News Graphics

Breaking-news banners, tickers, weather maps, generic results boards, score bugs, live indicators and channel idents, plus imagined broadcasts.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Breaking Banners](#breaking-banners)
- [Scrolling Tickers](#scrolling-tickers)
- [Weather Maps](#weather-maps)
- [Results Boards](#results-boards)
- [Sports Score Bugs](#sports-score-bugs)
- [Live Indicators](#live-indicators)
- [Channel Idents](#channel-idents)
- [Imagined Broadcasts](#imagined-broadcasts)

## Breaking Banners

Lower-third and breaking-news strips slide in, swap their lines and retreat again without showing any real channel mark.

### Lower Third Slide

A plain bar wipes in from the left edge of a news frame. Its headline types out one character at a time before the bar folds back into the corner.

*designed · screen · transition*<br>
Suggested methods — animation, masking, typography<br>
Controls — slide distance, ease curve, hold time

### Breaking Strip Flash

A thin strip flashes across the bottom of a studio frame when an alert arrives. Each pulse brightens the banner edge, then the strip settles into a steady red glow.

*designed · screen · reactive*<br>
Suggested methods — color, animation, post<br>
Controls — flash rate, red depth, pulse count

### Headline Roll Swap

Two headlines stack inside one banner and the top line rolls upward out of view. The incoming line rises through the gap and locks flush with the bar.

*designed · screen · transition*<br>
Suggested methods — masking, motion, typography<br>
Controls — swap speed, stack depth, line gap

### Stacked Alert Cards

Four alert cards fan out from one corner and drift in a slow loop. Each card lifts forward, swaps places with the next and sinks back behind the stack.

*designed · screen · loop*<br>
Suggested methods — compositing, depth, motion<br>
Controls — card count, stack offset, cycle time

### Freeze Frame Stamp

The picture freezes and a bold stamp slams onto the still frame. A hard flash and a short shake mark the impact before the stamp settles at an angle.

*designed · screen · once*<br>
Suggested methods — displacement, color, motion<br>
Controls — shake amplitude, stamp size, flash count

### Map Callout Pin

A pin drops onto a city map and a thin leader line draws toward a label. The label opens into a small box that holds the place name steady.

*designed · landscape · once*<br>
Suggested methods — decals, geometry, motion<br>
Controls — callout length, pin size, leader angle

### Shake and Settle

The whole frame jolts when a banner slams into place. Its edges ring for a moment with fading offsets before everything comes to rest.

*designed · screen · once*<br>
Suggested methods — displacement, motion, depth<br>
Controls — shake amplitude, decay time, impact count

### Corrected Line Scratch

A headline line is struck through by a quick diagonal slash. The corrected words print underneath as the struck text fades to a faint gray.

*designed · screen · once*<br>
Suggested methods — fracture, masking, typography<br>
Controls — scratch count, strike width, reprint delay

## Scrolling Tickers

Ticker tapes carry headlines, prices and scores across the frame, and show how a steady crawl can stall, split, loop and reverse.

### Endless Crawl Loop

A line of short headlines scrolls leftward and slides out of the frame. The last item rolls past the edge so the first one returns from the right.

*observed · screen · loop*<br>
Suggested methods — typography, masking, motion<br>
Controls — crawl speed, gap width, text length

### Ticker Tape Hiccup

A moving line of text stutters when a new item is inserted at the back. The strip jerks backward a few letters, then picks up speed again.

*observed · screen · reactive*<br>
Suggested methods — motion, distortion, typography<br>
Controls — stall length, jitter amount, resume speed

### Reverse Crawl Split

A ticker pauses and splits into two strips running in opposite directions. The gap between them widens until the lower strip is moving the other way.

*designed · screen · transition*<br>
Suggested methods — motion, masking, depth<br>
Controls — split height, reverse speed, seam width

### Rolling Price Digits

Each digit in a price rolls upward as its value changes. Tens and units turn at different speeds, so the whole column ripples like a mechanical counter.

*observed · object · loop*<br>
Suggested methods — animation, typography, motion<br>
Controls — digit count, roll height, tick rate

### Ticker Letters Drift

Letters at the end of a ticker slowly lean toward the screen edge and leave faint trails. Each one is pulled off the frame and fades out in a long glowing tail.

*imagined · screen · sustained*<br>
Suggested methods — fields, trails, typography<br>
Controls — edge gravity, trail length, letter drift

### Stacked Ticker Shelves

Several tickers hang as parallel shelves in depth, each moving at its own speed. Their reflections sweep across a glossy floor beneath them.

*designed · scene · sustained*<br>
Suggested methods — depth, motion, reflection<br>
Controls — shelf count, row tilt, reflect strength

### Headline Pile Fall

Words from a ticker break loose and fall like tiles onto a dark floor. Each word lands, bounces once and locks into a readable line of text.

*imagined · scene · once*<br>
Suggested methods — particles, motion, typography<br>
Controls — letter count, fall speed, scatter width

### Crawl Rewind Reel

A ticker reverses in a quick reel when a viewer taps the stopped line. Faint echoes of each earlier headline trail behind as the text runs back.

*designed · screen · reactive*<br>
Suggested methods — feedback, motion, time<br>
Controls — rewind speed, echo count, hold time

## Weather Maps

Forecast maps show pressure rings, rain bands and temperature fields as layers that move, morph and answer a presenter's pointer.

### Pressure Ring Spin

Concentric isobars wind slowly around a low-pressure center on a weather map. Each ring tightens and loosens with a quiet pulse as the spin carries on.

*observed · landscape · loop*<br>
Suggested methods — fields, ribbons, color<br>
Controls — ring count, spin rate, contour step

### Rain Band Sweep

A green-to-yellow rain band slides across the map from the west. Its leading edge breaks into speckled cells that drop away behind the front.

*observed · landscape · sustained*<br>
Suggested methods — particles, fields, color<br>
Controls — band width, sweep speed, drop density

### Cold Front Teeth

A cold front is drawn as a line of teeth that creeps across a regional map. Each tooth flips to the other side as the line passes over it.

*designed · landscape · transition*<br>
Suggested methods — ribbons, animation, geometry<br>
Controls — front spacing, crawl length, teeth size

### Isotherm Band Morph

Bands of temperature shade into one another as the forecast day advances. Boundary contours slide across the map while the warm colors expand outward.

*observed · landscape · transition*<br>
Suggested methods — fields, color, depth<br>
Controls — step count, warm shift, blend time

### Forecast Probe Glow

A pointer touching a city opens a small card with the forecast. Its light lifts the surrounding area while the rest of the map dims behind it.

*designed · screen · reactive*<br>
Suggested methods — lighting, shadows, typography<br>
Controls — probe radius, label delay, glow size

### Jet Stream Ribbon

A narrow band of fast wind wraps around the globe in a wavy path. Its meanders shift slowly as faint streaks ride along the flow.

*observed · planetary · loop*<br>
Suggested methods — ribbons, noise, motion<br>
Controls — ribbon width, meander depth, flow speed

### Forecast Ink Lines

Isobar lines lift off the paper as wet ink and run across the map. They settle into the next day's pattern and dry in place as the day ends.

*imagined · landscape · sustained*<br>
Suggested methods — trails, fluids, geometry<br>
Controls — ink width, flow speed, redraw delay

### Sky Ribbon Fold

The sky over the map folds like paper, lifting its cloud layer into a stack of ribbons. Each fold reveals a lower layer of wind arrows drawn beneath it.

*imagined · planetary · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — fold count, tilt angle, fold speed

## Results Boards

Generic results boards tally votes across a district map, with counters, share bars and fills that climb and reorder as returns arrive.

### Tally Counter Climb

Two generic totals count upward in a steady race as returns arrive. Each digit rolls over once the count passes a round number.

*designed · screen · sustained*<br>
Suggested methods — animation, typography, data<br>
Controls — digit count, climb rate, rounding step

### Share Bar Reorder

Horizontal share bars slide past one another when a new return changes the order. The leader's bar rises to the top while trailing bars drop down to fill its place.

*designed · screen · transition*<br>
Suggested methods — geometry, motion, color<br>
Controls — bar count, swap speed, bar width

### District Fill Wave

Districts on an abstract map fill with color one by one as their counts arrive. A soft edge sweeps outward from each completed district toward its neighbors.

*designed · landscape · sustained*<br>
Suggested methods — fields, color, masking<br>
Controls — district count, fill speed, edge softness

### Swing Arrow Trace

Arrows on a map trace how each district moved between two rounds. A longer trail appears wherever the margin shifted most, and the arrow tips point toward the gain.

*designed · landscape · reactive*<br>
Suggested methods — trails, geometry, color<br>
Controls — arrow count, trace length, swing angle

### Ballot Pollen Jars

Pale grains drop from a shelf into a row of glass jars, one jar per tally. Each jar fills to a level line and overflows into the next when the count grows too high.

*imagined · object · sustained*<br>
Suggested methods — particles, fluids, fields<br>
Controls — jar count, grain rate, fill height

### Recount Shudder

When a recount corrects a total, the number shakes and steps down through each change. The old digits flicker out as the revised figure settles into place.

*designed · screen · reactive*<br>
Suggested methods — displacement, typography, motion<br>
Controls — shudder amplitude, lag time, settle steps

### Turnout Segment Ring

A ring of segments fills clockwise to show how many expected results have reported. Each new segment flashes once, then holds its color until the next one arrives.

*designed · object · loop*<br>
Suggested methods — geometry, color, animation<br>
Controls — ring segments, fill speed, gap angle

### Slip Tower Stack

Paper slips rise from a box and stack into a tower that grows past the top of the frame. Each slip shifts the tower's tilt, and the whole stack sways gently once the last slip lands.

*designed · object · once*<br>
Suggested methods — compositing, motion, depth<br>
Controls — stack height, stamp spacing, slide distance

## Sports Score Bugs

Score bugs in a sports broadcast show clocks, scores and possession markers that pop, slide, freeze and flash as play changes.

### Clock Digit Flip

A game clock in the corner flips its seconds digit once per tick. The colon between minutes and seconds blinks at the start of each second.

*observed · screen · loop*<br>
Suggested methods — animation, typography, time<br>
Controls — digit flip, tick rate, flash width

### Score Jump Pop

When a team scores, its number jumps larger and flashes bright before shrinking back. A short glow lingers on the bar for a moment after the number settles.

*observed · screen · once*<br>
Suggested methods — animation, post, color<br>
Controls — pop scale, glow length, settle time

### Possession Arrow Slide

A small arrow beside the score slides across to the team that now has the ball. The old side fades as the arrow lands with a crisp, short stop.

*designed · screen · transition*<br>
Suggested methods — motion, geometry, color<br>
Controls — arrow size, slide distance, fade time

### Replay Sheen Sweep

A bright sheen crosses the score bug as a replay begins. The bug dims for an instant and returns with a faint outline around its edges.

*observed · screen · once*<br>
Suggested methods — masking, motion, lighting<br>
Controls — sweep width, sheen speed, bug tint

### Score Confetti Burst

A score bug bursts into thin paper tokens that float up and drift toward the viewer. Each token catches the light and vanishes before reaching the top of the frame.

*imagined · scene · once*<br>
Suggested methods — particles, motion, color<br>
Controls — burst count, drift speed, fade length

### Field Marker Sweep

A marker line slides across a painted field in perspective. As it passes each stripe, the stripe changes color before the line comes to rest.

*designed · landscape · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — line count, slide speed, stripe spacing

### Clock Freeze Pulse

When play stops, the clock freezes and its digits flash in a slow pulse. Restarting the clock brings back the running time with a quick color sweep.

*designed · screen · reactive*<br>
Suggested methods — time, color, typography<br>
Controls — freeze length, flash rate, resume delay

### Arena Beam Sway

Four towers of light beam into an invented arena and sway across a field that changes color with the score. Where the beams cross they break into bright stripes that fade slowly at the edges.

*imagined · landscape · sustained*<br>
Suggested methods — lighting, color, shadows<br>
Controls — beam count, sway speed, beam angle

## Live Indicators

Small on-air signals such as tally lamps, live dots and signal bars show whether a feed is live, delayed, weak or dropping out.

### Red Tally Lamp

A small red lamp on a camera housing glows steadily while the feed is live. Its glow brightens and dims in a slow beat around the lamp's edge.

*observed · object · loop*<br>
Suggested methods — lighting, color, animation<br>
Controls — pulse period, glow radius, lamp size

### Live Dot Blink

A tiny dot beside the word LIVE blinks once per second. Its halo fades in and out in step while the text stays perfectly steady.

*observed · screen · loop*<br>
Suggested methods — animation, color, masking<br>
Controls — blink period, dot size, halo width

### Signal Bar Dropout

A model of a hidden radio path drives the signal bars in the corner. When the path weakens, the top bar flickers first and the others fall back to the bottom row.

*inferred · screen · reactive*<br>
Suggested methods — geometry, noise, color<br>
Controls — bar count, dropout chance, recover speed

### Delayed Stamp Fade

A label changes from live to delayed as a faded band slides over it. The new word settles in place with a steady gray outline.

*designed · screen · transition*<br>
Suggested methods — typography, masking, color<br>
Controls — fade time, stamp size, delay length

### Anchor Glitch Tear

A dropped frame tears a strip across an anchor's face. Color channels separate briefly before the face locks back into place.

*observed · body · reactive*<br>
Suggested methods — displacement, noise, color<br>
Controls — tear height, channel shift, tear frequency

### Cue Lamp Chase

A row of cue lamps lights in sequence to show which feed is next. Each lamp brightens in turn and leaves a fading trail on the one before it.

*designed · object · sustained*<br>
Suggested methods — lighting, trails, animation<br>
Controls — lamp count, chase speed, trail length

### Heartbeat Trace Line

A thin line sweeps across a panel and draws a spike at each beat of incoming data. Each spike leaves a soft afterimage that fades within a few seconds.

*designed · abstract · loop*<br>
Suggested methods — geometry, data, motion<br>
Controls — trace width, peak height, sweep speed

### Ghost Signal Haze

A signal indicator is surrounded by faint copies of itself that drift outward through the frame. The echoes thin out and vanish while the real indicator stays bright.

*imagined · abstract · sustained*<br>
Suggested methods — fields, noise, depth<br>
Controls — haze density, drift speed, echo count

## Channel Idents

Generic station idents and bumpers open and close a program with marks built from light, motion and sound-timed flashes.

### Logo Shard Assembly

Loose shards fly inward from the frame edges and snap into a geometric channel mark. A bright flash marks the moment the last shard locks into place.

*designed · screen · once*<br>
Suggested methods — particles, motion, lighting<br>
Controls — shard count, burst radius, assembly time

### Light Bar Reveal

A thin light bar slides across a dark frame and reveals a channel name in its wake. Each letter catches a glint as the bar passes over it.

*designed · screen · once*<br>
Suggested methods — lighting, reflection, motion<br>
Controls — bar width, sweep speed, glint count

### Color Wipe Bumper

A colored wipe crosses the screen and carries the next opening frame along with it. The wipe leaves a clean edge that stops in one corner of the frame.

*designed · screen · transition*<br>
Suggested methods — masking, motion, color<br>
Controls — wipe angle, wipe width, hold time

### Ribbon Logo Unwind

A long ribbon unwinds into the shape of a channel mark and tucks under itself. Its folds settle into a flat logo that holds still for a beat.

*designed · object · once*<br>
Suggested methods — ribbons, animation, depth<br>
Controls — ribbon length, twist count, unwind time

### Glass Block Caustics

Light from a channel mark passes through a block of glass on a desk. Bright caustic lines wander across the table as the block slowly turns.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, reflection<br>
Controls — glass depth, caustic count, tilt angle

### Ident Liquid Chain

Three channel marks melt into one another as a single viscous shape. Each mark pours into the next before the shape cools and splits into the final logo.

*imagined · scene · transition*<br>
Suggested methods — fluids, displacement, color<br>
Controls — blob count, flow speed, settle time

### Sound Bloom Mark

A logo blooms outward from a tone, with each petal growing at its own pitch. The petals close in reverse order when the sound fades away.

*imagined · screen · reactive*<br>
Suggested methods — audio, growth, particles<br>
Controls — bloom size, petal count, tone decay

### Night Mark Shadow

A giant channel mark hangs over a dark city and throws shadows across the rooftops. Its shadow stretches a little further each loop until it reaches the far horizon and starts over.

*imagined · landscape · loop*<br>
Suggested methods — depth, shadows, fields<br>
Controls — echo count, shadow length, fade rate

## Imagined Broadcasts

Invented channels and transmissions that carry images no real studio could send, each explained by one plain rule a viewer can follow.

### Broadcast Through Glass

A newscast passes through a stack of panes, and each pane bends the picture a little further. The anchor's face stretches into a long arc near the edge of the frame.

*imagined · screen · sustained*<br>
Suggested methods — refraction, distortion, depth<br>
Controls — pane count, bend strength, image drift

### Forecast Sung in Color

A forecast map turns each temperature band into a note and plays colors in time with a tone. Bands rise and fall in pitch as the sky warms and cools.

*imagined · landscape · loop*<br>
Suggested methods — color, audio, fields<br>
Controls — hue count, pitch spread, band speed

### Headlines in the Brick

Headlines climb up a brick wall like ivy, each letter sitting in its own gap. The letters reach the top edge of the wall and drop back down as fresh ink.

*imagined · scene · sustained*<br>
Suggested methods — typography, depth, motion<br>
Controls — letter size, wall depth, climb speed

### Studio Corridor Echo

A news studio repeats into a corridor of smaller studios, each showing the broadcast a few seconds later. The nearest copy moves ahead while the farthest one fades into a bright mist.

*imagined · scene · loop*<br>
Suggested methods — depth, reflection, motion<br>
Controls — studio count, shrink ratio, lag time

### Signal Fish Schools

Radio static swims over a dark sea as schools of tiny glowing fish. Each school forms the outline of a station tower, then breaks apart and joins another.

*imagined · landscape · loop*<br>
Suggested methods — particles, motion, noise<br>
Controls — school size, swim speed, turn rate

### Ticker Clouds Overhead

Clouds of drifting light hang over a town and carry a headline crawl across their undersides. Each cloud brightens as a new line passes beneath it.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, lighting, displacement<br>
Controls — cloud count, drift speed, ticker glow

### Tide Runs Backward

Waves climb back up a beach and gather into a bright sheet that hangs above the water. Each wave carries one fragment of the broadcast as it returns to the sea.

*imagined · planetary · transition*<br>
Suggested methods — fluids, time, color<br>
Controls — tide height, reverse speed, shore glow

### Remote Ribbon Knot

Signal ribbons run from a set-top box to a dozen screens and knot whenever a viewer changes channel. Each knot unties itself in a flick and the ribbons spring back into straight lines.

*imagined · object · reactive*<br>
Suggested methods — ribbons, feedback, motion<br>
Controls — knot tightness, strand count, pull speed
