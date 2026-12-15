[All domains](../README.md) · [Source data](../domains/music-videos.json) · [Contribution guide](../../CONTRIBUTING.md)

# Music Video Styles

Looks borrowed from music videos, including beat-locked cuts, stage lighting, lyric text, one-take camera moves, datamosh breaks, color strobes and set changes that keep time with a song.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Beat-Locked Cuts](#beat-locked-cuts)
- [Performance Lighting](#performance-lighting)
- [Lyric Overlays](#lyric-overlays)
- [One-Take Looks](#one-take-looks)
- [Datamosh Breaks](#datamosh-breaks)
- [Color Flash Strobes](#color-flash-strobes)
- [Surreal Set Changes](#surreal-set-changes)
- [Imagined Video Looks](#imagined-video-looks)

## Beat-Locked Cuts

Cut, stutter and re-time the picture on each beat so the editing itself carries the rhythm of the song.

### Jump Cut Bounce

A dancer repeats the same arm swing on every kick, and each repeat lands a little farther across the stage. The cut snaps exactly on the drum, so the body seems to bounce from frame to frame.

*observed · scene · reactive*<br>
Suggested methods — time, motion, masking<br>
Controls — beat division, jump distance

### Flash Frame Stutter

A microphone on a stand is lit white for a single frame on each snare hit. Between flashes the room holds still in a dim blue wash until the next hit paints the microphone again.

*observed · object · reactive*<br>
Suggested methods — time, color, post<br>
Controls — flash frames, base tint

### Stutter Repeat Slice

A singer's last word is cut into tiny slices that replay in a loop. Each slice holds her mouth at a slightly different shape until the phrase seems to rewind inside her face.

*observed · body · loop*<br>
Suggested methods — time, motion, trails<br>
Controls — slice length, repeat count

### Frame Edge Pulse

On every downbeat the picture shrinks a few pixels inside a black border and springs back. A thin strip of the next frame shows through the gap for half a beat.

*designed · screen · reactive*<br>
Suggested methods — masking, geometry, motion<br>
Controls — edge inset, pulse decay

### Doubled Cut Ladder

A performer appears on three staggered copies of the same shot. Each copy starts one beat later than the one before, so the cuts stack like the rungs of a ladder climbing up the frame.

*observed · scene · once*<br>
Suggested methods — time, depth, compositing<br>
Controls — ladder rungs, offset step

### Snare Scrub Rewind

On the snare, a clip of a spinning bicycle wheel plays backward for a fraction of a second and then forward again. The reversed spokes flicker slowly before the wheel picks up speed.

*observed · object · transition*<br>
Suggested methods — time, motion, camera<br>
Controls — rewind length, rewind speed

### Cut to the Count

A chorus is sliced into eight equal vertical strips, one for each count of the bar. On every count one strip swaps to a later moment of the song, so the picture refills like a slow shuffle of panels.

*imagined · scene · loop*<br>
Suggested methods — time, geometry, compositing<br>
Controls — count length, slice width

### Mirror Beat Swap

On each beat a dancer's reflection steps out of the mirror and takes the place of the real body. On the next beat the original walks into the glass and the two trade places again.

*imagined · scene · reactive*<br>
Suggested methods — time, reflection, motion<br>
Controls — swap depth, mirror count

## Performance Lighting

Light the performer with looks borrowed from stage rigs, practical lamps and sunlight falling through a room.

### Follow Spot Handoff

Two follow spots chase one singer across the stage. As the first circle fades at the stage edge, the second opens around the same shoulder and her shadow passes between them.

*observed · body · transition*<br>
Suggested methods — lighting, shadows, masking<br>
Controls — spot radius, handoff speed

### Gobo Shadow Drift

A lattice pattern from a projector slides slowly across a dancer's torso and limbs. Where the lattice crosses her face it becomes a ring of bright grids that tighten as she turns.

*observed · body · sustained*<br>
Suggested methods — lighting, shadows, texture<br>
Controls — gobo scale, drift speed

### Rim Light Crescent

A singer stands in a black room with one warm light placed behind her. A thin gold edge traces her hair and shoulders, and it turns cool blue as she steps forward into the open.

*observed · body · sustained*<br>
Suggested methods — lighting, depth, color<br>
Controls — rim width, rim hue

### Practical Lamp Sway

A swinging pendant lamp throws its light across a bedroom wall and back again. Each pass tears the performer's silhouette into a long bright stripe that folds across the ceiling and returns.

*observed · scene · loop*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — lamp swing, shade tint

### Lit Through the Blinds

Sunlight enters through slatted blinds and lays bars across a singer's face. The bars slide down her cheek as she sings, and each slat's shadow sharpens when she leans toward the window.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, texture<br>
Controls — slat spacing, sun angle

### Silhouette Wall Wash

A backdrop glows in a warm wash while the performers stand in front as flat silhouettes. Each time the wash changes hue, the shadows take on its complementary tint so the dancers seem to walk through a second color.

*observed · scene · sustained*<br>
Suggested methods — lighting, shadows, color<br>
Controls — wash height, backdrop hue

### Strobe Afterimage Path

Each time a dancer's arm sweeps through the light, a white flash leaves a short glowing ghost behind it. The ghosts stack in the air and fade in the order in which they were made.

*designed · body · reactive*<br>
Suggested methods — lighting, trails, feedback<br>
Controls — flash rate, trail length

### Light Spilling from the Screen

A bright stage lamp spills out of the screen and pours a warm pool onto the viewer's carpet. As the song builds, the pool grows and climbs the room walls until the whole living room is lit like a stage.

*imagined · screen · sustained*<br>
Suggested methods — lighting, refraction, depth<br>
Controls — spill width, bloom count

## Lyric Overlays

Place words in the frame so a lyric becomes an object that can be touched, read, faded or carried along by the picture.

### Word Stuck to a Hand

A lyric word hovers above a singer's palm and follows the hand when it moves. When she closes her fist the letters crumple into a small ball and drop to the floor.

*designed · body · reactive*<br>
Suggested methods — typography, motion, compositing<br>
Controls — word size, stick strength

### Neon Sign Lyric

A line of lyrics is shaped as a neon sign above a bar. The tubes flicker out one by one in the order of the sung syllables, and the reflection of the sign ripples on wet pavement.

*observed · scene · sustained*<br>
Suggested methods — typography, lighting, reflection<br>
Controls — tube count, flicker rate

### Breath Fogged Letters

A singer's words are written in the condensation on a bathroom mirror. Her breath fogs the glass, and as the phrase ends the letters clear again from the last one forward.

*observed · object · once*<br>
Suggested methods — typography, fluids, masking<br>
Controls — letter count, fog density

### Subtitle Falling Like Snow

Each lyric line drops from the top of the frame as a column of flakes that settle into place on the next beat. Words that were sung earlier keep falling past the bottom edge of the screen.

*observed · screen · loop*<br>
Suggested methods — typography, particles, depth<br>
Controls — flake rate, fall speed

### Chalk Lyric on the Pavement

Lyrics are written in chalk on a sidewalk one letter at a time as the singer walks along it. When the rain begins, the chalk runs into the cracks and the phrase drains into the gutter.

*designed · scene · once*<br>
Suggested methods — typography, decals, texture<br>
Controls — chalk width, rain start

### Word Shelf Stack

Each sung word lifts off the screen and takes a place on a shelf that grows along the frame. When the chorus ends the shelves fold into a book that opens again on the first verse.

*imagined · screen · transition*<br>
Suggested methods — typography, geometry, motion<br>
Controls — shelf count, word spacing

### Lyric Printed on the Air

Each line of the song hangs as a faint sheet of printed text in the air above the crowd. Light passing through the sheets prints shadows of the words on the faces below.

*imagined · abstract · sustained*<br>
Suggested methods — typography, fields, scattering<br>
Controls — line height, air density

### Sung Letter Escape

When the singer holds the final vowel, the letters of the last line crack away from the frame and fly outward. Each letter lands in the audience as a glowing sticker that clings to someone's sleeve.

*imagined · screen · once*<br>
Suggested methods — typography, particles, fracture<br>
Controls — letter speed, break count

## One-Take Looks

Keep a single unbroken camera move while the rooms, the crew and the set change around the performer.

### Hallway Opening Dolly

A camera moves down a hallway that opens into a second room, a third room and a rooftop without a cut. Each wall slides aside as the camera passes its doorframe and then closes again behind it.

*observed · scene · sustained*<br>
Suggested methods — camera, geometry, motion<br>
Controls — door count, slide speed

### Mirror Carry Shot

A handheld shot follows a dancer whose reflection is held in a wide mirror. As the mirror tilts, the camera sees the crew swap places in the glass while the shot keeps moving.

*observed · body · sustained*<br>
Suggested methods — camera, reflection, motion<br>
Controls — mirror angle, carry distance

### Elevator Crew Loop

A shot rides an elevator up and down a building while the performer keeps singing. Each door opens onto a different set, and the same dance step lands on every floor.

*observed · scene · loop*<br>
Suggested methods — camera, depth, motion<br>
Controls — floor count, door timing

### Crane Set Sweep

A crane rises across a field of staged sets that stand one behind another. The camera drops through each set as it passes, and the performer walks the length of the field without a break.

*observed · landscape · sustained*<br>
Suggested methods — camera, depth, texture<br>
Controls — crane height, set spacing

### Stairwell Spiral Take

A camera spirals down a staircase where each landing is lit a different color. The performer dances on every step, and the shot wraps around the stairwell in a seamless loop.

*designed · object · loop*<br>
Suggested methods — camera, geometry, lighting<br>
Controls — step count, spiral tightness

### Costume Change in Motion

A dancer turns through a spinning coat and comes out wearing a different jacket. The camera keeps pace with her so the change happens without a cut.

*observed · body · once*<br>
Suggested methods — camera, masking, animation<br>
Controls — coat speed, turn count

### Ceiling Floor Swap

The camera rolls over the top of a set and the floor becomes the ceiling. The performer keeps walking along the new surface while the furniture hangs upside down above her.

*imagined · scene · transition*<br>
Suggested methods — camera, geometry, reflection<br>
Controls — tilt angle, swap delay

### Shot That Keeps Its Own Time

The camera records the room a few seconds behind itself, so the performer sees the room as it was a moment ago. On each lap through the set her earlier positions still dance in place like afterimages.

*imagined · scene · loop*<br>
Suggested methods — time, camera, depth<br>
Controls — lag frames, echo count

## Datamosh Breaks

Break a clip so its motion is kept while its picture is dropped, letting movement smear, hold and bleed through the frame.

### Motion Carried onto a Still

A still photograph of a crowd takes on the motion of a dancer from the next shot. Her movement carries across the faces, each one pulled sideways in the direction of her turn.

*observed · scene · once*<br>
Suggested methods — feedback, displacement, fields<br>
Controls — vector strength, carry length

### Frozen Chorus Smear

A chorus shot freezes on its first frame while the motion of the singer's hands continues across it. Colored blocks drag behind each gesture and build into a painted smear.

*observed · object · sustained*<br>
Suggested methods — feedback, displacement, trails<br>
Controls — hold length, smear radius

### Stuck Block Hold

A grid of blocks breaks apart on each kick and freezes in place for a fraction of a second. The blocks that stay still form a window where the next line of the song plays in the lower frame.

*designed · screen · reactive*<br>
Suggested methods — noise, masking, fracture<br>
Controls — block size, hold rate

### Motion Bleed Columns

A vertical stripe of the frame keeps the motion of a passing train while the rest of the picture holds still. The stripe widens and narrows with the bass and drags the colors of the shot along its edges.

*observed · scene · loop*<br>
Suggested methods — displacement, fields, noise<br>
Controls — column width, bleed speed

### Keyframe Dropout

A missing keyframe makes the video hold on its last image while the motion keeps running underneath. The image melts into smeared colors and then snaps back to a sharp frame from a new scene.

*observed · screen · once*<br>
Suggested methods — fracture, noise, texture<br>
Controls — dropout length, recovery time

### Vector Tunnel Breakthrough

Motion vectors from a dance shot pull the still image of a corridor forward. The corridor stretches into a tunnel, and the performer appears at the far end walking toward the viewer.

*designed · screen · transition*<br>
Suggested methods — displacement, trails, depth<br>
Controls — tunnel depth, pull speed

### Imagined Breathing Frame

The picture inhales when a singer breathes in, bringing the edges of the frame into a slight curve. Each exhale releases the stored motion so the picture ripples back into a flat frame.

*imagined · screen · sustained*<br>
Suggested methods — displacement, fields, time<br>
Controls — breath rate, smear depth

### Datamosh Glass Crowd

The motion of a crowd is bundled into glass shards that hang in the air above the audience. Each shard keeps the movement of one person and lets it flow through the glass when the bass hits.

*imagined · scene · reactive*<br>
Suggested methods — displacement, refraction, data<br>
Controls — crowd density, glass scatter

## Color Flash Strobes

Flash a color, invert a palette or hold a hue for a beat so the color of the frame carries the rhythm of the track.

### Solid Hue Flash

A full screen goes solid red for a single frame on each snare. The red fades to black in a slow decay until the next hit lights it again.

*observed · screen · reactive*<br>
Suggested methods — color, post, lighting<br>
Controls — flash hue, flash length

### Negative Beat Invert

On the offbeat the whole picture inverts into a photographic negative and snaps back. Skin tones flip into cold blue and the dark background turns into a bright sheet.

*designed · screen · reactive*<br>
Suggested methods — color, post, compositing<br>
Controls — invert rate, invert amount

### Palette Swap Verse

Each verse of the song paints the same set in a new palette. The walls shift from green to amber, and the performer's jacket follows the change one color at a time.

*observed · scene · transition*<br>
Suggested methods — color, lighting, texture<br>
Controls — palette count, swap speed

### Channel Split Pulse

On every beat the red, green and blue channels of the picture slide apart and come back together. The gap between the colors widens on the drop and closes again by the next bar.

*designed · screen · loop*<br>
Suggested methods — color, distortion, post<br>
Controls — split offset, pulse period

### Blackout Color Blink

The room goes fully black for a moment, then a single colored spotlight blinks on and off over the singer. Each blink lights a different part of the set in the same hue.

*observed · scene · once*<br>
Suggested methods — color, lighting, masking<br>
Controls — blackout length, blink hue

### Gradient Strobe Band

A band of saturated color sweeps down the screen on each strobe hit. Behind the band the picture is grayed out, and full color returns across the frame as the band passes.

*observed · screen · reactive*<br>
Suggested methods — color, masking, motion<br>
Controls — band width, strobe hue

### Hue Heartbeat Glow

A singer's pulse appears as a color that flushes through her skin each time the beat lands. The color travels along her arms and settles in her fingertips before the next beat.

*imagined · body · loop*<br>
Suggested methods — color, fields, lighting<br>
Controls — pulse rate, glow depth

### Color That Eats Sound

Each sung note turns into a color and is absorbed by the nearest blank wall. The walls take on the hues in order and give them back one by one when the song goes quiet.

*imagined · abstract · reactive*<br>
Suggested methods — color, audio, fields<br>
Controls — hue count, absorb rate

## Surreal Set Changes

Move, fold and swap the set around the performer while the performance keeps going, so the room itself becomes the cut.

### Wall Turns Into Stage

A plain wall turns on a hinge to reveal a second stage behind it. The performer keeps singing as the wall swings into the room and comes to rest as the new floor.

*designed · scene · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — wall count, turn speed

### Stage Floor Folds

The stage floor folds into a row of pleats that lift the performers as they stand. Each pleat carries a different scene, so the dancers move between rooms as the floor rises under them.

*imagined · landscape · sustained*<br>
Suggested methods — geometry, fields, motion<br>
Controls — fold count, fold speed

### Backdrop Unrolls Mid Song

A painted backdrop rolls out behind the singer and reveals a new town. The old town rolls up at the far end of the stage and drops out of view.

*observed · scene · once*<br>
Suggested methods — geometry, texture, motion<br>
Controls — roll speed, scene count

### Furniture Dance

Chairs and tables slide across a living room in time with the bass. Each piece stops in front of the performer and rests against a different shadow on the wall.

*observed · scene · reactive*<br>
Suggested methods — motion, animation, depth<br>
Controls — chair count, drift speed

### Doorway Relay Set

A line of doors opens one after another along a corridor. Each door reveals the next set with the singer already standing in it, so the room changes on every door.

*designed · scene · loop*<br>
Suggested methods — geometry, depth, masking<br>
Controls — door count, open angle

### Shelves That Pull Apart

A bookshelf draws its shelves apart one at a time and leaves gaps between them. Books slide into the gaps to make a new room, and the performer steps through the shelves into it.

*observed · object · once*<br>
Suggested methods — geometry, motion, fracture<br>
Controls — shelf count, pull gap

### Set Walls Fold Away

A room turns inside out and its walls become the outside of a building. The performer stays in the middle while the street beyond becomes the new set around her.

*imagined · scene · transition*<br>
Suggested methods — geometry, depth, reflection<br>
Controls — turn angle, inside depth

### Set Piece Gravity Flip

Stage pieces hang from the ceiling and drop to the floor one by one as the chorus begins. Each piece lands where its shadow was, and the stage slowly becomes a city of stacked props.

*imagined · scene · sustained*<br>
Suggested methods — geometry, depth, motion<br>
Controls — flip rate, piece count

## Imagined Video Looks

Invented visual treatments that could carry a whole music video, from sound that leaves paper trails to a shadow with a life of its own.

### Shadow Walks Away

A singer's shadow steps away from her feet and walks across the stage. It keeps the same song time as the singer but moves a few steps behind her along a path of its own.

*imagined · body · sustained*<br>
Suggested methods — shadows, animation, depth<br>
Controls — shadow lag, walk distance

### Chorus Rains Upward

At the chorus, drops of rain fall from the ground toward the sky above the set. Each drop carries a faint blue line that marks where it used to fall, and the lines fill the frame.

*imagined · scene · loop*<br>
Suggested methods — particles, fields, motion<br>
Controls — drop rate, rise speed

### Face as Departure Board

A singer's face turns into a flip-board departure sign that shows the chords of her song. Each change of expression flips the rows to the next chord in the progression.

*imagined · body · reactive*<br>
Suggested methods — typography, data, lighting<br>
Controls — board rows, flip rate

### Paper Birds from Sound

Each sustained note releases a flock of folded paper birds from the orchestra pit. The birds unfold as they travel and become sheets of music that drift down across the stage.

*imagined · scene · loop*<br>
Suggested methods — particles, procedural, motion<br>
Controls — bird count, fold rate

### Kaleidoscope Camera Eye

The camera looks through a kaleidoscope lens that splits each dancer into a ring of mirrored copies. The rings turn on the beat and carry the performer's motion into new patterns.

*imagined · screen · sustained*<br>
Suggested methods — geometry, depth, procedural<br>
Controls — mirror facets, turn rate

### Painted Room Fresco

A bassline paints a fresco across the walls of a room, one stroke for each beat. The paint dries under the spotlight, and the figures in the fresco begin to move as the song builds.

*imagined · scene · once*<br>
Suggested methods — texture, color, procedural<br>
Controls — paint spread, brush rate

### Constellation in Hair

A dancer's hair catches small points of light that join into a constellation. As she spins, the stars rearrange into a new pattern that matches the melody.

*imagined · body · reactive*<br>
Suggested methods — lighting, particles, depth<br>
Controls — star count, twinkle rate

### Mirror Reflection Walks Out

A reflection in a dressing room mirror steps out of the glass and walks across the floor. The singer stays in the mirror for a moment, then follows her reflection out of the frame.

*imagined · body · transition*<br>
Suggested methods — reflection, motion, compositing<br>
Controls — walk speed, exit delay
