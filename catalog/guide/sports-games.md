[All domains](../README.md) · [Source data](../domains/sports-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Sports Video Game Presentation

The on-screen language of sports games, from marker rings and power gauges to replays, broadcast overlays and arcade streak effects.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Player Markers](#player-markers)
- [Power and Swing Gauges](#power-and-swing-gauges)
- [Pass Lanes](#pass-lanes)
- [Instant Replay Wipes](#instant-replay-wipes)
- [Broadcast Overlays](#broadcast-overlays)
- [Rhythm and Timing Meters](#rhythm-and-timing-meters)
- [Skill Move Trails](#skill-move-trails)
- [Hot Streak Flames](#hot-streak-flames)

## Player Markers

Mark the active player, show which teammates are open, and keep one controlled figure easy to find in a crowded field.

### Ring Under the Captain

A soft ring lies flat on the grass beneath the active player and tightens each time the controller presses a button. When the player stops, the ring slowly widens and fades into the turf.

*designed · body · reactive*<br>
Suggested methods — geometry, lighting, motion<br>
Controls — ring radius, pulse rate, glow width

### Teammate Halo Set

Several teammates each wear a faint halo ring of a different tint, all drawn flat on the pitch. Their rings brighten in turn from the nearest player outward, then dim until the next pass call.

*designed · scene · loop*<br>
Suggested methods — geometry, color, depth<br>
Controls — halo count, tint shift, ring spacing

### Open Man Beacon

A teammate in open space sends up a thin column of light that flickers against the crowd. Each defender who closes the gap dims the beacon until only a small dot remains above the player.

*designed · landscape · reactive*<br>
Suggested methods — particles, lighting, depth<br>
Controls — beacon height, pulse count, fade rate

### Rink Ring Dance

On an ice rink a marker ring tilts flat and spins beneath the skater, leaving a short arc of scraped light. The arc lengthens with speed and collapses into a small circle when the skater stops dead.

*designed · scene · sustained*<br>
Suggested methods — motion, trails, geometry<br>
Controls — ring tilt, trail length, spin speed

### Crowd Ring Lock

When the camera locks onto one player, the crowd fades to a dim haze and only nearby players stay visible. The lock releases as the ring widens and the full scene returns to color.

*designed · scene · transition*<br>
Suggested methods — masking, depth, lighting<br>
Controls — lock radius, fade width, crowd dim

### Jersey Plate Flip

A small plate bearing the player's number flips up from the ground beneath them as the match begins. It lands flat and tilted, then folds down into the marker ring and stays there for the rest of the play.

*designed · body · once*<br>
Suggested methods — typography, motion, lighting<br>
Controls — plate size, flip speed, plate tilt

### Ripple Ring Ghost

A walking player leaves rings of light on the grass that spread and fade like stones dropped in still water. Each new ring carries a slightly different hue, so the steps read as a rainbow.

*imagined · landscape · loop*<br>
Suggested methods — fields, displacement, color<br>
Controls — ghost count, ripple speed, hue shift

### Lifted Disc Marker

A marker ring lifts off the grass and bends into a tilted disc that hovers at knee height above the active player. Light bends around its edge, and the disc settles back toward the ground whenever the player stands still.

*imagined · body · sustained*<br>
Suggested methods — geometry, depth, distortion<br>
Controls — bend strength, lift height, tilt angle

## Power and Swing Gauges

Show how much force a shot carries, and how a golf swing builds, peaks and releases along a readable arc.

### Power Bar Fill

A horizontal bar fills with a bright gradient while the shot button is held, shifting from cool to hot. Releasing the button snaps the bar shut and a small spark leaps from the filled end.

*designed · object · sustained*<br>
Suggested methods — volumes, color, motion<br>
Controls — fill rate, bar length, color ramp

### Swing Meter Pendulum

A needle swings back and forth across a curved gauge while the golfer waits to strike. The sweet-spot zone glows a narrow green band, and the needle dims as it approaches the edge of the arc.

*observed · object · loop*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — pendulum length, sweet spot, swing speed

### Golf Arc Preview

Before a golf shot, a row of dots climbs from the ball toward the flag and drops onto the green. The dots brighten in sequence as power is set, and the arc stretches or shrinks with it.

*designed · landscape · once*<br>
Suggested methods — trails, geometry, depth<br>
Controls — arc height, arc width, dot spacing

### Swing Plane Ribbon

A golfer's club leaves a ribbon of light along the path of the swing, tilted upward on the backstroke and flat through the strike. The ribbon fades in segments from the top of the swing down toward the ball.

*observed · body · once*<br>
Suggested methods — trails, motion, depth<br>
Controls — swing speed, ribbon width, arc tilt

### Dispersion Cloud

After each shot, a loose cloud of faint dots marks where earlier shots with the same club came down. The cloud gathers tighter with practice, and the outlying dots fade as the grouping slides toward the flag.

*designed · landscape · sustained*<br>
Suggested methods — particles, volumes, scattering<br>
Controls — cloud spread, dot count, fade speed

### Shot Spin Pinwheel

A shot leaves a small pinwheel of colored lines that turns as the ball flies, showing its spin rate. The lines unwind and shrink as the ball lands and bounces, then gather into a single dot.

*designed · object · once*<br>
Suggested methods — geometry, motion, color<br>
Controls — spin count, pinwheel size, fade delay

### Concentric Power Rings

Rings of light grow outward from the tee and stack into a dial as the shot charges. The outer ring turns from amber to red at full power, then all rings collapse into the tee at the strike.

*designed · object · sustained*<br>
Suggested methods — geometry, color, lighting<br>
Controls — ring count, ring spacing, glow rate

### Folded Force Bulb

A shot's force is drawn as a bulb that swells in three dimensions around the ball. The bulb grows smoother with each extra second of charge and folds inside out at full power, then settles into a clean sphere.

*imagined · abstract · transition*<br>
Suggested methods — fields, color, geometry<br>
Controls — field radius, hue span, settle time

## Pass Lanes

Reveal open paths between teammates, and show how a pass is weighed before it leaves the foot.

### Dotted Lane Line

A thin dashed line appears on the pitch from the passer to a teammate as the pass button is pressed. Its dashes march toward the target, and the line disappears once the ball leaves the foot.

*designed · landscape · once*<br>
Suggested methods — trails, geometry, color<br>
Controls — dash length, lane width, fade rate

### Lane Clearance Shade

A translucent green wedge runs from the passer across the pitch, shaded more deeply wherever an opponent leans into it. The wedge narrows and turns faintly red as defenders step closer, leaving only a sliver of clear grass.

*designed · landscape · reactive*<br>
Suggested methods — masking, shadows, lighting<br>
Controls — shade width, opponent count, clear tint

### Lane Scan Sweep

A soft ribbon of light sweeps across the pitch as a passer scans the field for an option. Each pass of the sweep pauses for a beat on the teammate who is most open, then carries on across the grass.

*observed · scene · loop*<br>
Suggested methods — trails, motion, lighting<br>
Controls — sweep speed, ribbon width, sweep count

### Through Ball Thread

A thread of light runs from the passer through the gap between two defenders into the empty space behind them. The thread bows gently as it stretches, then pulls taut at the point where a runner will meet it.

*designed · landscape · once*<br>
Suggested methods — trails, geometry, refraction<br>
Controls — thread tension, thread length, curve bend

### Defender Shadow Lanes

Low sunlight stretches the defenders' shadows across the pitch and leaves gaps where the shadows do not join. Each gap becomes a usable lane that brightens when the light is right and closes when a shadow sweeps across it.

*observed · scene · sustained*<br>
Suggested methods — shadows, lighting, depth<br>
Controls — shadow length, sun angle, gap width

### Pass Weight Preview

A preview ball hovers over the pitch at the chosen pass weight, shrinking and dropping as the power grows. When the pass is confirmed the preview ball slides along the lane and vanishes at the receiver's feet.

*designed · object · transition*<br>
Suggested methods — geometry, color, motion<br>
Controls — ball scale, drop height, hue span

### Ghost Passers

Before a pass is played, faint copies of the ball flicker along several possible lanes at once, each one repeating its route. The copies lock onto the lane the player picks and fade out from all the others.

*imagined · scene · loop*<br>
Suggested methods — particles, time, feedback<br>
Controls — ghost count, echo spacing, fade rate

### Lattice of Open Paths

The whole field becomes a glowing lattice whose strands brighten wherever a pass could travel without interception. Each defender bends the strands near them, and the open strands pull tight toward the teammate calling for the ball.

*imagined · abstract · sustained*<br>
Suggested methods — geometry, fields, depth<br>
Controls — grid density, path glow, warp strength

## Instant Replay Wipes

Bring a moment back from the past, slow it down and return it cleanly to live play.

### Freeze and Rewind Wipe

A stripe of brightness sweeps across the frame and freezes the action in its wake. The stripe then reverses direction and drags the image back through the same play at speed until it reaches the moment of the touch.

*designed · scene · transition*<br>
Suggested methods — time, masking, motion<br>
Controls — wipe speed, freeze length, reverse speed

### Slow Motion Bloom

Slow motion begins with a soft bloom that spreads from the key moment and washes the frame edges in warm light. The bloom holds over a few seconds of slow action, then contracts into a crisp normal-speed frame.

*designed · scene · transition*<br>
Suggested methods — time, lighting, depth<br>
Controls — slow factor, bloom radius, hold time

### Split Frame Sweep

The screen splits along a diagonal seam, with the replay on one side and live play on the other. The seam sweeps across in a few beats until only the replay remains, then live play slides back.

*observed · screen · transition*<br>
Suggested methods — masking, compositing, motion<br>
Controls — split angle, sweep speed, seam width

### Stripe Reveal Replay

Thin bands of light cross the pitch one after another as a replay wipe slides over the grass. Each band uncovers the earlier play as it passes, and the last band reveals the goal mouth with a short flash.

*observed · landscape · once*<br>
Suggested methods — masking, motion, color<br>
Controls — stripe count, stripe width, draw speed

### Rewind Ghost Trail

A player's replayed sprint is drawn as a series of fading copies while the clip runs backward. Each copy lags and dims behind the one ahead of it until the final copy stops at the spot where the run began.

*designed · body · transition*<br>
Suggested methods — trails, feedback, time<br>
Controls — ghost spacing, reverse speed, ghost fade

### Angle Cut Sequence

Several camera angles of the same goal are chained in a quick run, each cut a little tighter than the one before. The shots overlap for a beat, and the angles swing around the ball before a wide shot holds.

*observed · scene · transition*<br>
Suggested methods — compositing, camera, motion<br>
Controls — cut count, camera arc, cut speed

### Pixel Resolve Replay

The replay appears as a grid of coarse blocks that resolves into sharp detail from the middle outward. The blocks shrink into fine pixels, and the frame locks to full resolution just as the ball crosses the line.

*designed · screen · transition*<br>
Suggested methods — masking, noise, compositing<br>
Controls — pixel size, dissolve rate, edge hardness

### Time Crease Replay

The replay is folded like a sheet of paper so that moments from the play stack on top of one another. The fold opens slowly, and each layer slides out in turn, revealing the action in the order it happened.

*imagined · scene · transition*<br>
Suggested methods — time, displacement, geometry<br>
Controls — crease width, fold depth, fold count

## Broadcast Overlays

Stadium screens and on-air graphics that carry the score, the clock and the stats without hiding the game.

### Score Bug Slide

A small score bug slides in from the corner of the screen and shows the score and game clock. After a few seconds it retracts to a thin tab and waits in the corner for the next change.

*designed · screen · transition*<br>
Suggested methods — typography, motion, color<br>
Controls — slide distance, bug corner, hold time

### Stadium Board Wave

Rows of illuminated boards around the pitch flicker in a rolling wave as play goes on. A bright patch of boards flashes when a goal goes in, and the wave carries on around the bowl.

*observed · scene · loop*<br>
Suggested methods — lighting, typography, color<br>
Controls — board count, scroll speed, stripe pitch

### Possession Bar Ticker

A slim bar along the bottom of the frame divides into two colors to show possession. Its divider slides toward whichever side holds the ball, and the stat numbers roll over with each change.

*designed · screen · sustained*<br>
Suggested methods — data, color, motion<br>
Controls — bar split, ticker speed, bar thickness

### Stat Strip Callout

A bold strip wipes in across the lower frame and names the player with a short stat line. The strip wipes off after a few seconds and leaves a faint underline beneath the player's name on the screen.

*designed · screen · once*<br>
Suggested methods — typography, motion, masking<br>
Controls — wipe speed, text hold, stripe width

### Stat Tile Mosaic

A grid of small stat tiles flips over one by one when an event updates a number. The flips run in a wave from the changed tile outward and settle into the new values.

*observed · screen · reactive*<br>
Suggested methods — typography, geometry, animation<br>
Controls — tile count, flip speed, tile gap

### Game Clock Ring Dial

A ring dial around the game clock drains as the period runs down, turning amber in the final minute and red in the last seconds. It gives a short pulse each time the clock ticks over a whole second.

*designed · screen · sustained*<br>
Suggested methods — geometry, color, time<br>
Controls — dial radius, sweep speed, warn threshold

### Crowd Halo Scoreboard

A giant score panel hovers above the stadium, ringed by colored light rising from the crowd. Each stand gives its own hue, and the halo spirals around the panel whenever a goal is scored.

*imagined · landscape · loop*<br>
Suggested methods — lighting, color, particles<br>
Controls — halo height, flicker rate, crowd tint

### Holographic Stat Column

A stat column rises from the pitch as a stack of transparent data sheets, each one showing a different number. The sheets turn slowly, and one sheet pulls forward to the front whenever a player breaks a record.

*imagined · screen · loop*<br>
Suggested methods — data, depth, motion<br>
Controls — sheet count, column height, rotation rate

## Rhythm and Timing Meters

Ask the player to press at the right instant, with timing windows, beat rings and meters that respond to the music.

### Beat Ring Timing

A ring contracts toward a fixed target circle in time with the beat. When the ring meets the target edge the target flashes, and the window for a clean press is drawn as a bright arc around it.

*designed · screen · loop*<br>
Suggested methods — geometry, audio, motion<br>
Controls — ring speed, target width, beat rate

### Timing Window Bar

A marker slides along a horizontal bar that holds three colored zones. Landing in the center zone lights the bar with a bright flash, while an outer zone gives a dull pulse and a small wobble to the frame.

*designed · screen · reactive*<br>
Suggested methods — geometry, color, motion<br>
Controls — window width, marker speed, zone count

### Shot Rhythm Strip

A row of pale ticks scrolls under a fixed line as the music sets the pace. Each tick that reaches the line brightens with a small pop of light, and the strip stops once the shot is taken.

*designed · screen · loop*<br>
Suggested methods — motion, color, depth<br>
Controls — strip length, tick spacing, pulse rate

### Heartbeat Meter

A thin trace runs across a small panel beside the player and spikes each time a press lands on the beat. The line warms as the streak grows, and a missed beat drops it flat for a moment.

*designed · body · loop*<br>
Suggested methods — audio, motion, color<br>
Controls — pulse rate, trace width, spike height

### Drum Pad Ripple

A rhythm pad on the pitch sends out a ripple of light with every beat the player hits. Ripples cross one another and merge into a bright patch wherever the timing was almost perfect.

*designed · landscape · reactive*<br>
Suggested methods — fields, displacement, audio<br>
Controls — ripple count, ripple speed, pad size

### Charged Slider Hold

A slider fills with bright fluid while the button is held and sloshes as the beat changes. Releasing it at the top leaves a clean line of light, while releasing early leaves a dark and drained slot.

*designed · object · sustained*<br>
Suggested methods — fluids, color, motion<br>
Controls — fill level, fluid wave, hold time

### Metronome Tempo Ghost

A ghostly metronome arm swings over the game's scene at the speed of the music. Each swing leaves a fading trail of light across the field, and the players seem to take on its pace as the arm settles.

*designed · scene · loop*<br>
Suggested methods — motion, lighting, trails<br>
Controls — tempo rate, pendulum count, ghost fade

### Beat Tide Field

A flat stretch of pitch rises and falls like a tide in time with the beat. Each swell carries a line of timing marks toward the near touchline, and the ground drains back to flat once the rhythm stops.

*imagined · landscape · loop*<br>
Suggested methods — fluids, time, displacement<br>
Controls — tide height, beat period, wave count

## Skill Move Trails

Leave readable marks behind feints, spins and tricks so a clever move stays on screen after the body has moved on.

### Step-Over Afterimage

A quick step-over leaves a set of pale afterimages of the leg as it sweeps across the path of the ball. Each copy slides a little further than the last and vanishes before the foot reaches the grass.

*designed · body · once*<br>
Suggested methods — trails, motion, depth<br>
Controls — afterimage count, fade speed, foot arc

### Stutter Dribble Shear

The feints of a dribbler leave jagged slices in the trail, each one shifted sideways from the last. The slices repeat in rhythm as long as the stutter lasts, then close into a single unbroken line.

*designed · body · loop*<br>
Suggested methods — displacement, motion, trails<br>
Controls — shear width, stutter rate, drag length

### Ribbon Spin Move

A spinning move wraps a ribbon of light around the player's body as the turn happens. The ribbon thickens as the turn tightens and falls away as the player comes out of the spin.

*designed · body · once*<br>
Suggested methods — trails, motion, lighting<br>
Controls — spin count, ribbon width, ribbon fade

### Cutback Speed Lines

A sharp cutback leaves thin lines of color streaming behind the dribbler. The lines shorten as the dribbler slows, shift hue at top speed and gray out once the move is over.

*observed · scene · sustained*<br>
Suggested methods — trails, motion, color<br>
Controls — line count, line length, hue shift

### Rainbow Flick Arc

A ball flicked high over a defender's head traces a long rainbow arc of light. The arc passes behind the defender's shoulders and dims into nothing as it lands in the space beyond.

*designed · object · once*<br>
Suggested methods — trails, geometry, lighting<br>
Controls — arc height, arc span, glow fade

### Juke Afterimage Stack

Each time the player changes direction, a copy of the figure is left behind at the old position. The copies stack into a column of color that cycles through the palette, and the oldest copy fades first.

*designed · body · reactive*<br>
Suggested methods — feedback, trails, color<br>
Controls — stack count, hue cycle, stack spacing

### Foot Brush Shadow Ribbon

A brushing touch of the boot leaves a dark ribbon on the grass that trails the foot's shadow for a moment. The ribbon thins as the foot lifts and disappears before the next step lands.

*observed · object · once*<br>
Suggested methods — shadows, trails, motion<br>
Controls — brush speed, ribbon length, shadow offset

### Glide Trace Loop

Each skill move paints a glowing trace on the pitch that replays itself in a slow loop. Old traces keep looping over the grass, and a new move overlaps them only when the route repeats.

*imagined · landscape · loop*<br>
Suggested methods — fields, trails, time<br>
Controls — glide width, trace length, echo count

## Hot Streak Flames

Arcade-style fire that grows with a run of clean plays, then goes out in steam when the streak is broken.

### Streak Flame Ignition

A player's boots sprout small blue flames once the streak counter reaches its first threshold. The flames climb up the shins over a few beats, lift embers, and settle into a steady flame that marks the streak.

*designed · body · transition*<br>
Suggested methods — particles, lighting, color<br>
Controls — flame height, ignite speed, ember count

### Trail Fire Stripe

A long stripe of fire follows the hot player across the pitch, flickering at its edges and bright at its core. The stripe lengthens as the streak builds and breaks into puffs of smoke when the streak ends.

*designed · scene · loop*<br>
Suggested methods — particles, lighting, trails<br>
Controls — stripe length, flicker rate, stripe width

### Crowned Heat Aura

A crown of flame rises around the hot player's head as a ring of short tongues. The crown bends with each stride and burns brighter with every clean hit until the streak is lost.

*designed · body · sustained*<br>
Suggested methods — particles, lighting, volumes<br>
Controls — aura radius, flame count, heat shimmer

### Spark Wake Trail

Sparks drift off a burning player and trail across the pitch in a long wake. The embers fall with the wind and go dark as they land, and the wake brightens whenever the player speeds up.

*observed · scene · reactive*<br>
Suggested methods — particles, motion, lighting<br>
Controls — ember rate, wake length, drift speed

### Heat Haze Ring

A faint ring of heat distortion rolls outward from the hot player and bends the grass and crowd behind it. The ring thins with each pulse and fades before the next wave starts.

*designed · landscape · loop*<br>
Suggested methods — refraction, distortion, noise<br>
Controls — haze width, shimmer rate, ring spacing

### Blaze Rank Scale

The streak meter steps up through color tiers, each bursting into a bigger flame. The top tier fills the frame edges with a red and gold glow, then drops a tier after a mistake.

*designed · screen · transition*<br>
Suggested methods — color, typography, lighting<br>
Controls — tier count, flare length, hue ramp

### Cold Snuff Streak

When a streak breaks, the flames go out in a rush of steam that curls away from the body. The steam hangs briefly, and the player silhouette turns cold and gray.

*designed · body · once*<br>
Suggested methods — particles, fluids, lighting<br>
Controls — snuff speed, steam count, flame dim

### Burning Gravity Pillar

A tall column of fire rises from the hot player and bends toward the goal, pulled by unseen gravity. It sags and curls at the top as the streak grows, and folds back into the feet when it breaks.

*imagined · landscape · sustained*<br>
Suggested methods — volumes, fields, distortion<br>
Controls — pillar height, gravity pull, heat curl
