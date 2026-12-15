[All domains](../README.md) · [Source data](../domains/karaoke.json) · [Contribution guide](../../CONTRIBUTING.md)

# Karaoke Rooms and Singalongs

Lyric wipes, bouncing highlights, private rooms, score screens and crowd choruses turn a small stage into a shared, glowing sing-along.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Lyric Light Sweeps](#lyric-light-sweeps)
- [Bouncing Highlights](#bouncing-highlights)
- [Crowd Singalongs](#crowd-singalongs)
- [Private Room Disco](#private-room-disco)
- [Pitch Bars](#pitch-bars)
- [Score Screens](#score-screens)
- [Duet Splits](#duet-splits)
- [Backing Video Cheese](#backing-video-cheese)

## Lyric Light Sweeps

Light sweeps across the words so a room can follow each line syllable by syllable, from the first note to the last.

### Syllable Brush Wipe

A bright brush of color crosses a lyric line one syllable at a time. Each filled syllable locks in place as the singer's voice reaches it.

*observed · scene · sustained*<br>
Suggested methods — masking, color, motion<br>
Controls — wipe speed, edge softness

### Backwards Fill Return

When a singer restarts a line, the fill drains backward through the words in reverse. The cleared letters return to a dim outline before the lit wipe runs again.

*inferred · scene · reactive*<br>
Suggested methods — masking, time<br>
Controls — fill direction, rewind length

### Letter Wipe Dissolve

Each finished word breaks into thin letter shards that drift off the screen. The shards clear the surface so the next line starts on a clean page.

*designed · object · transition*<br>
Suggested methods — decals, fracture<br>
Controls — wipe edge, dust amount

### Rainbow Progress Seam

A thin hue seam runs along the baseline of the current line and cycles through a gradient. The seam lags a fraction behind the voice so every syllable reads as already sung.

*designed · screen · loop*<br>
Suggested methods — color, distortion, texture<br>
Controls — seam hue, seam width

### Ink Fill Stroke

The letters of a lyric fill from the inside like wet ink soaking into a page. Thin highlight strokes creep outward until each word looks fully printed.

*observed · screen · sustained*<br>
Suggested methods — typography, fields<br>
Controls — ink density, stroke weight

### Double Row Stagger

The current line and the next line sit on separate rails that shift by one row. When the wipe finishes a line, the upper rail slides up to reveal the following verse.

*designed · screen · sustained*<br>
Suggested methods — typography, geometry<br>
Controls — row offset, row gap

### Letters That Hum Ahead

Unsung letters hum ahead of the voice and lift a fraction off the screen. Each one settles flat only when a matching syllable is sung, leaving a faint trail of pitch.

*imagined · screen · reactive*<br>
Suggested methods — typography, audio, displacement<br>
Controls — hum reach, letter lift

### Word Shadow Flood

The dark area under unsung words fills like a slow tide of shadow across the lyric lines. When the words are sung, the tide drains back into a cool light that rises out of the letters.

*imagined · screen · sustained*<br>
Suggested methods — shadows, fluids, lighting<br>
Controls — flood level, shadow tint

## Bouncing Highlights

Highlights hop from word to word on a rhythm of their own, lifting, squashing and landing so the next syllable is easy to find.

### Hopping Glow Dot

A small glowing dot hops along the line and squashes flat on each word. It lands on the first syllable just as the melody begins.

*observed · screen · loop*<br>
Suggested methods — animation, sprites, motion<br>
Controls — hop height, squash amount

### Stretch Lozenge Beat

A pill-shaped highlight stretches across a long word and snaps back into a round blob. Its bounce period follows the song's pulse rather than the singer's pace.

*designed · screen · loop*<br>
Suggested methods — geometry, motion<br>
Controls — stretch ratio, bounce period

### Bounce Arc Trails

Each hop leaves a bright arc that hangs in the air above the lyrics. Older arcs fade as new ones form, drawing a row of little bridges over the line.

*designed · scene · reactive*<br>
Suggested methods — trails, animation, ribbons<br>
Controls — arc height, trail fade

### Chord Hop Ladder

Highlights climb a ladder of text rows, one rung for each melodic step. When the melody drops, they slide down the rungs as if pulled by a thread.

*inferred · scene · sustained*<br>
Suggested methods — sprites, depth<br>
Controls — rung spacing, ladder tilt

### Bounce Shadow Pair

A highlight casts a soft shadow onto the lyric background below it. The shadow sharpens as the highlight drops and blurs as it rises, so the bounce reads from the floor.

*designed · screen · loop*<br>
Suggested methods — shadows, animation<br>
Controls — shadow offset, bounce height

### Bouncing Syllable Splash

When a highlight lands on a held note, a few warm sparks spill sideways from the letters. The sparks die quickly and leave the word outline lit for one long beat.

*observed · screen · once*<br>
Suggested methods — particles, motion, color<br>
Controls — splash count, splash spread

### Bounce Through Walls

The highlight bounces through the back of the screen and reappears on a wall behind it. Each rebound bends the lyric line a little deeper into the room.

*imagined · abstract · loop*<br>
Suggested methods — displacement, depth, motion<br>
Controls — wall count, hop reach

### Rings Tower Over Verse

Each landing on a syllable adds one ring of light around the lyric, so the verse becomes a tower of rings. When the verse ends, the rings collapse into a single polygon that hovers above the text.

*imagined · abstract · once*<br>
Suggested methods — geometry, procedural, sdf<br>
Controls — ring count, collapse speed

## Crowd Singalongs

The room joins in with voices, tambourines and clapping, and the lights answer each group that sings or shakes.

### Clap Ripple Rows

Clapping seats send a ripple down the rows, and each row lights faintly as the sound reaches it. The wave bends the lyric screen for the length of one chorus.

*observed · scene · reactive*<br>
Suggested methods — distortion, animation, sprites<br>
Controls — row delay, ripple width

### Tambourine Jingle Sparks

Each tambourine shake throws a short spray of silver sparks that shimmer in the air before dimming. The spark color shifts to match whichever hand is shaking.

*observed · object · reactive*<br>
Suggested methods — particles, audio, color<br>
Controls — jingle density, spark size

### Shaker Crowd Grid

Hundreds of small shakers in the crowd appear as a grid of tiny lit points. Each point blinks in time with its shake, so the room looks like a field of little lanterns.

*observed · scene · loop*<br>
Suggested methods — instancing, lighting, shadows<br>
Controls — shaker count, grid gap

### Singalong Word Wash

The glow of the lyric line spills outward onto faces in the crowd and fades at the edge of the room. The wash is brightest where the singing is loudest and thins toward the back wall.

*designed · scene · sustained*<br>
Suggested methods — fields, color, noise<br>
Controls — wash reach, wash noise

### Chorus Bloom Canopy

The first line of a chorus starts a canopy of soft light that grows from the stage and fills the ceiling. It sinks back into the stage floor when the chorus stops.

*observed · scene · once*<br>
Suggested methods — growth, particles, lighting<br>
Controls — bloom speed, canopy height

### Hands-up Silhouette Line

Raised hands in the crowd appear as dark silhouettes against a bright backdrop. Their shapes rise and fall in a jagged line that tracks the melody of the song.

*observed · scene · sustained*<br>
Suggested methods — shadows, masking, depth<br>
Controls — silhouette height, line spacing

### Voices as Weather

Each singing voice forms a soft cloud over the room, and the clouds drift toward the loudest group. When two clouds meet, they merge into a storm front of pale light that rolls back toward the lyric screen.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, audio, fields<br>
Controls — front speed, cloud thickness

### Choir Reflected Backwards

The sound of the crowd returns to the room a few seconds late, and each echo appears as a mirrored copy of the crowd. The copies stack up behind the audience until the chorus ends and they fold together.

*imagined · scene · loop*<br>
Suggested methods — time, reflection, displacement<br>
Controls — echo delay, mirror depth

## Private Room Disco

A small private room runs its own disco, with colored beams, a ceiling of mirror tiles and a light show that follows the song and the guests.

### Booth Beam Spill

Thin colored beams sweep through a haze-filled room from a single rig in one corner. Each beam pauses on a guest and holds until the song changes its color.

*designed · scene · loop*<br>
Suggested methods — lighting, volumes, fields<br>
Controls — beam count, haze density

### Mirror Ceiling Glitter

A ceiling of small mirror tiles scatters tiny points of light across the walls. The points drift slowly and gather into a bright wash each time the bass drops.

*designed · scene · loop*<br>
Suggested methods — reflection, particles, lighting<br>
Controls — glitter density, ceiling tilt

### Cabinet Strobe Stutter

A quick strobe freezes the room in short bursts, so everyone seems to stop mid-step. Between bursts the lights go dark and the next pose appears a little closer to the screen.

*designed · scene · reactive*<br>
Suggested methods — shadows, time, animation<br>
Controls — strobe rate, freeze count

### Velvet Haze Pocket

Warm haze fills a small curtained alcove and softens the color of every beam that passes through it. Beams inside the haze turn into soft columns that fade as they reach the walls.

*observed · scene · sustained*<br>
Suggested methods — volumes, scattering, lighting<br>
Controls — haze thickness, pocket glow

### Table Lamp Pulse

Small lamps along the table brighten and dim in a slow chase that follows the song's rhythm. Each lamp leaves a short afterglow in the wood grain.

*observed · object · loop*<br>
Suggested methods — lighting, animation, color<br>
Controls — lamp count, pulse rate

### Door Light Seam

When the door opens, a thin bright seam from the hallway slices across the disco beams. The seam widens, the room lights wash out, and the hallway light holds for a moment before the rig returns.

*designed · scene · transition*<br>
Suggested methods — masking, lighting, motion<br>
Controls — seam width, open speed

### Room That Retunes Its Light

Each song played changes the palette of the room, so the walls take on the notes of the music as hues. Chords blend into mixed colors, and a sour note leaves a cold stripe across the ceiling.

*imagined · scene · reactive*<br>
Suggested methods — color, audio, procedural<br>
Controls — retune speed, palette width

### Walls Remember the Dance

Light trails left by dancers stay on the walls for a while and fade slowly, building a layered record of the night. Old trails drift toward the ceiling and vanish when the next song starts.

*imagined · scene · sustained*<br>
Suggested methods — time, feedback, trails<br>
Controls — memory length, fade curve

## Pitch Bars

Pitch bars show how close each sung note lands to its target, drawing the voice as a bar that climbs, wobbles and settles on each note.

### Pitch Ladder Climb

A bright bar rises rung by rung as the singer moves upward through the melody. The rungs glow in the key of the song and dim when the voice slips below them.

*observed · screen · reactive*<br>
Suggested methods — geometry, motion, color<br>
Controls — rung height, climb speed

### Wobble Tail Bar

A vibrato makes the bar wobble, and a fading tail trails behind it to show the sway. A steady held note leaves a clean straight bar with no tail at all.

*observed · screen · reactive*<br>
Suggested methods — distortion, trails, motion<br>
Controls — wobble amplitude, tail length

### Target Dot Dock

A small dot marks the target note, and the singer's bar docks onto it when the voice is close enough. A miss makes the bar bounce off the dot and fall back.

*designed · screen · reactive*<br>
Suggested methods — sprites, color, animation<br>
Controls — dock radius, dot size

### Gradient Strain Fill

The bar fills with a gradient that shifts from cool to warm as the voice pushes higher. Sustained high notes make the fill brighten and thicken until the note ends.

*observed · screen · sustained*<br>
Suggested methods — color, lighting<br>
Controls — strain gradient, fill width

### Pitch Ribbon Trail

The voice draws a thin ribbon across the screen, curling up or down with the melody. Each finished phrase is pinned to the lyric line as a short, flat curl.

*designed · screen · sustained*<br>
Suggested methods — ribbons, geometry<br>
Controls — ribbon width, ribbon curl

### Staircase Ghost Notes

Notes the singer has already sung drop behind the bar as faint steps, forming a staircase that sinks away from the screen. The steps fade as they recede, keeping the track readable.

*inferred · screen · transition*<br>
Suggested methods — sprites, depth, trails<br>
Controls — step depth, ghost fade

### Pitch Lengthens Into Corridors

Each higher note extends a corridor of light that runs away from the viewer, so a melody becomes a long hallway. A low note digs a shallow pit that the singer can only climb out of by singing higher.

*imagined · abstract · sustained*<br>
Suggested methods — depth, geometry, motion<br>
Controls — corridor length, pitch spacing

### Colour of Intervals

Every interval between two sung notes becomes a band of color, with harmony shown as a warm overlap and dissonance as a jagged seam. The bands braid together into a woven strip across the top of the screen.

*imagined · abstract · reactive*<br>
Suggested methods — color, data, procedural<br>
Controls — interval palette, blend width

## Score Screens

After each song, the score screen turns the performance into a short spectacle of medals, bars and stars that rewards the singer and teases the next turn.

### Medal Lift Sequence

A medal rises from the bottom of the screen and rotates into view with a bright flare. Its rim lights up in sections to show how many notes landed.

*designed · screen · transition*<br>
Suggested methods — sprites, animation, lighting<br>
Controls — lift height, medal glow

### Tally Shelf Bars

Score bars rise one at a time along a shelf, and each bar stops at the total for one verse. The final bar tips over and forms a small crown above the shelf.

*designed · screen · once*<br>
Suggested methods — geometry, motion, color<br>
Controls — shelf count, bar width

### Crowd Vote Stripes

Stripes of color slide across the score panel to show the crowd's reaction to each chorus. Bright stripes mark loud sections, pale ones mark quiet sections, and a total closes the sequence.

*observed · screen · once*<br>
Suggested methods — color, texture, motion<br>
Controls — stripe count, stripe speed

### Number Confetti Score Burst

A short burst of confetti explodes from the score number when a personal best is reached. The pieces fall in stacked layers and settle as a glowing number on the screen.

*designed · screen · once*<br>
Suggested methods — particles, motion, color<br>
Controls — burst count, burst spread

### Star Rating Row

A row of stars fills one at a time from left to right as the score climbs. The fill pauses at each threshold, so the room watches the rating build in clear steps.

*designed · screen · transition*<br>
Suggested methods — sprites, lighting, motion<br>
Controls — star size, fill speed

### Ranking Ladder Climb

The singer's name climbs a ladder of rankings and passes the names that dim on the way up. The climb stops at a new row, which glows for a moment before settling into place.

*designed · screen · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — ladder steps, climb speed

### Score as Sky Weather

The final score turns into a bank of clouds over the room, and the brighter the score, the more the clouds break open. A high score shows a sun break that spills gold light down onto the audience.

*imagined · landscape · once*<br>
Suggested methods — fluids, lighting, noise<br>
Controls — cloud bank, sun break

### Score Kept as a Shape

Each verse adds one side to a shape that hovers in the middle of the screen. The finished shape spins once and folds into a compact solid that stays visible until the next song starts.

*imagined · abstract · once*<br>
Suggested methods — geometry, procedural, sdf<br>
Controls — shape sides, shape spin

## Duet Splits

Two singers share the stage, and the lights split, mirror, weave and merge as their voices trade lines and meet on the final chorus.

### Center Line Divide

A bright line divides the stage down the middle, and each singer keeps one half of the light. The line stays sharp while each half glows in its own color.

*designed · scene · transition*<br>
Suggested methods — lighting, masking, shadows<br>
Controls — split width, split speed

### Hand-off Light Relay

When one singer finishes a phrase, a spark runs across the stage to the other singer. The spark leaves a trail that brightens the second singer's spot as it lands.

*designed · scene · reactive*<br>
Suggested methods — sprites, motion, trails<br>
Controls — relay speed, trail count

### Two Voice Ribbons

Each singer's voice draws a separate ribbon, and the two ribbons twist around each other during harmony. They part again when the lines separate.

*observed · scene · sustained*<br>
Suggested methods — ribbons, color, motion<br>
Controls — ribbon spacing, ribbon twist

### Mirror Spot Pair

Two spotlights reflect in a shared floor, so each singer appears to stand on a second copy of themselves. The reflections pulse slightly out of phase with one another.

*designed · scene · loop*<br>
Suggested methods — reflection, lighting, depth<br>
Controls — spot spacing, mirror tilt

### Shared Shadow Sheet

When the singers stand close, their shadows merge into one dark sheet across the back wall. The sheet splits again as they step apart, leaving two separate silhouettes.

*observed · scene · sustained*<br>
Suggested methods — shadows, masking, depth<br>
Controls — sheet height, overlap amount

### Verse Baton Swap

The lyric line slides from one singer's side of the screen to the other's and shifts color as the lead passes. A thin baton of light marks the exact word where the handover happens.

*designed · screen · transition*<br>
Suggested methods — masking, motion, typography<br>
Controls — swap speed, baton width

### Duet as Two Rivers Joining

Two streams of colored light flow across the floor and meet in a broad confluence where the singers harmonize. The confluence deepens into a pool of mixed color that slowly drains away.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, fields, noise<br>
Controls — river width, confluence depth

### Twin Mirror Bodies

Each singer leaves a delayed copy of their body that repeats each gesture a half beat late. The copies drift apart in long ribbons of light and fold back into the singer as the song ends.

*imagined · body · loop*<br>
Suggested methods — displacement, reflection, sdf<br>
Controls — body offset, mirror lag

## Backing Video Cheese

Backing videos play behind the lyrics with saturated, slightly wobbly and gloriously corny imagery of sunsets, dancing silhouettes and gentle wipes between scenes.

### Sunset Loop Gradient

A stylized sunset repeats behind the lyrics, its orange bands sliding slowly up the screen. The sun sits low and never sets, which gives every verse the same warm glow.

*observed · screen · loop*<br>
Suggested methods — texture, color, animation<br>
Controls — gradient speed, sun size

### Ocean Postcard Drift

A postcard view of a calm bay drifts across the screen with waves that wobble like a faded print. The wobble speeds up slightly on the chorus and settles again when the verse returns.

*designed · landscape · loop*<br>
Suggested methods — texture, distortion, motion<br>
Controls — wave height, drift speed

### Silhouette Dancer Loop

A pair of dark silhouettes sways in front of a bright backdrop and repeats the same dance at the same tempo. The edges of the figures blur a little each time the loop restarts.

*observed · body · loop*<br>
Suggested methods — masking, shadows, animation<br>
Controls — dancer count, loop length

### Glitter Border Wipe

A glittering border slides in from the sides and frames the lyrics between scenes. It sheds a few sparkles as it passes, then folds into the next backdrop.

*designed · screen · transition*<br>
Suggested methods — particles, masking, motion<br>
Controls — border width, glitter density

### Film Grain Overlay

A soft grain covers every frame of the backing video, with occasional scratches racing down the picture. The grain flickers slightly on every beat, the way a worn film reel does.

*observed · screen · sustained*<br>
Suggested methods — noise, texture, post<br>
Controls — grain amount, scratch rate

### Cloud Drifts Through Frame

Puffy clouds drift across a painted sky at a leisurely pace and pass behind the lyric line. Each cloud casts a faint shadow that moves across the text as it goes.

*designed · landscape · sustained*<br>
Suggested methods — fluids, fields, lighting<br>
Controls — cloud count, drift angle

### Backing Video Folds Itself

The backing video folds itself along a crease that moves down the screen, so each half shows a different moment of the same scene. The folds repeat until the verse ends and the picture lies flat again.

*imagined · screen · loop*<br>
Suggested methods — geometry, displacement, time<br>
Controls — fold count, fold speed

### Scenery That Answers the Lyric

Each lyric word sets off a new background palette, and the scenery changes shape to match the mood of the word. A sour word freezes the scenery into a pale blue stripe that slowly melts into the next scene.

*imagined · abstract · reactive*<br>
Suggested methods — color, procedural, audio<br>
Controls — scenery palette, palette jump
