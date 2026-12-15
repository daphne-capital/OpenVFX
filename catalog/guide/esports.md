[All domains](../README.md) · [Source data](../domains/esports.json) · [Contribution guide](../../CONTRIBUTING.md)

# Esports and Competitive Gaming

Stage visuals for competitive play, from player cameras and LED walls to scoreboards, clutch moments, trophy lifts, caster desks and invented formats.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Player Cameras](#player-cameras)
- [Stage Walls](#stage-walls)
- [Team Entrances](#team-entrances)
- [Overlay Feeds](#overlay-feeds)
- [Clutch Moments](#clutch-moments)
- [Trophy Lifts](#trophy-lifts)
- [Caster Desks](#caster-desks)
- [Imagined Formats](#imagined-formats)

## Player Cameras

Frame each player's face and hands with borders, focus shifts and light that answer the pace of every round.

### Pulse Edge

A player's camera frame brightens along its edge each time a shot lands. The glow runs inward, fades over a few beats and leaves a thin rim that keeps breathing until the next round begins.

*designed · screen · reactive*<br>
Suggested methods — masking, lighting<br>
Controls — pulse strength, glow falloff

### Focus Pull

Behind a player's hands the background blurs as the camera pulls focus onto their face. The sharp region narrows to a soft band around the eyes before the frame opens again to the wider stage.

*observed · screen · transition*<br>
Suggested methods — depth, camera<br>
Controls — blur radius, pull speed

### Tension Frame

A thin border of cool blue narrows around the player's cam as the team's lead slips. The border warms toward amber as the final opponent falls out of view in the last seconds of the round.

*designed · screen · sustained*<br>
Suggested methods — color, masking<br>
Controls — frame width, warm tint

### Reaction Split

The player cam and the main stage share one frame, divided by a bright horizontal seam. The seam slides down to reveal the full stage as the player leans back to watch the result.

*observed · screen · once*<br>
Suggested methods — compositing, masking<br>
Controls — split height, seam glow

### Ghost Overlay

Faint copies of the player's face trail behind on each head turn and drift toward the corners. They fade in a fixed rhythm, so the cam seems to hold a slow memory of every glance.

*imagined · screen · loop*<br>
Suggested methods — sprites, depth<br>
Controls — echo count, echo delay

### Glass Pane Cam

The player cam sits behind a tilted pane of glass that bends the light from the stage around its edges. As the pane tilts, a bright crescent travels across the face and back again.

*designed · object · sustained*<br>
Suggested methods — refraction, lighting<br>
Controls — pane tilt, glass thickness

### Mirror Lane

Each player's cam appears in a narrow lane of mirrors that repeat their face into a receding row. When a shot lands the mirrors snap apart and rejoin in a fixed sequence.

*imagined · screen · reactive*<br>
Suggested methods — reflection, geometry<br>
Controls — lane width, mirror count

### Hand Cam Tide

A ribbon of soft light flows from the player's hands across the frame in a steady tide. Each swell rolls over the knuckles and retreats, keeping time with the rhythm of the keys.

*observed · body · loop*<br>
Suggested methods — motion, ribbons<br>
Controls — tide period, ribbon length

## Stage Walls

Turn a row of LED panels into shifting scenery, from sweeping gradients to dot grids that follow the match.

### Dot Matrix Dusk

A large wall of tiny lamps fades from day to dusk across its full width. Each dot holds its color for a slow beat, then slides toward a warmer tone and leaves a faint trail that loops back.

*designed · scene · loop*<br>
Suggested methods — sprites, lighting<br>
Controls — dot pitch, dusk speed

### Panel Seam Split

A flat wall of panels separates along its vertical joins as the match begins. Each gap widens unevenly and lets the dark stage show through, then the panels snap together into one bright image.

*designed · scene · once*<br>
Suggested methods — geometry, lighting<br>
Controls — seam count, split width

### Crest Ripple

A slow ripple travels across the entire wall from left to right, bending the team color along each crest. When it meets the far edge it folds back as a fainter echo that moves through the same bright bands.

*designed · scene · sustained*<br>
Suggested methods — distortion, lighting<br>
Controls — ripple period, crest height

### Floor Reflection

The glossy stage floor mirrors the wall as a stretched copy beneath the players. When the wall changes color the reflection lags a beat behind and then catches up in one warm wash.

*observed · landscape · reactive*<br>
Suggested methods — reflection, color<br>
Controls — floor gloss, lag time

### Flip Board Field

Each tile on the wall turns over in a sequence that spreads from the center to the corners. The surface reads as a board of cards being shuffled, and the final tiles settle into the match graphic.

*designed · scene · sustained*<br>
Suggested methods — animation, instancing<br>
Controls — tile count, flip delay

### Highlight Clip Wall

The wall keeps the colors of the previous match as faded ghosts behind the current picture. Each ghost fades slowly while the new scene lights up, and the old colors vanish in one soft pass across the screen.

*imagined · scene · transition*<br>
Suggested methods — sprites, feedback<br>
Controls — ghost opacity, fade length

### Glow Under Glass

A glass floor pours the wall's light downward, tinting the players' shoes from underneath. Each time the wall brightens, a pale band sinks through the glass and spreads across the floor like spilled light.

*imagined · landscape · reactive*<br>
Suggested methods — refraction, lighting<br>
Controls — glass depth, glow spread

### Pixel Crowd Swell

A grid of small lights mimics a crowd rising and falling across the wall in a steady loop. The swell passes from the left stands to the right, and each light returns to its resting color once the wave passes.

*designed · scene · loop*<br>
Suggested methods — instancing, color<br>
Controls — swell width, crowd density

## Team Entrances

Introduce each lineup with reveal sequences, lights and silhouettes that build anticipation before the first round.

### Silhouette Lineup

Five dark figures stand in a row behind a sheet of haze, each lit by a single hard beam. The beams snap on one at a time from the left until the whole line stands revealed against the back wall.

*designed · scene · once*<br>
Suggested methods — masking, lighting<br>
Controls — beam count, beam delay

### Haze Gate

A heavy curtain of haze parts from the center as the team walks forward. The gap widens to the stage walls, then the haze curls back into layers that drift upward and thin out under the rafters.

*designed · scene · transition*<br>
Suggested methods — volumes, masking<br>
Controls — gate width, haze density

### Card Deal Reveal

Five name cards slide in from the edge of the screen and turn face up one after another. Each card lands on a crisp edge, shows the team color and leaves a bright outline that fades in a moment.

*designed · screen · once*<br>
Suggested methods — motion, texture<br>
Controls — card spacing, flip speed

### Roster Ring

The players stand on a slowly turning platform as each one passes a bright spotlight. Each figure brightens when it faces the crowd and dims as the ring carries it back into the dark.

*observed · scene · loop*<br>
Suggested methods — instancing, lighting<br>
Controls — ring speed, spotlight width

### Footfall Line

A line of light follows each player across the stage floor, keeping pace under every footstep. The line thickens where the stride lands and thins into a faint ribbon behind the final pair of feet.

*observed · body · sustained*<br>
Suggested methods — trails, lighting<br>
Controls — step spacing, line glow

### Projected Emblem

A team emblem forms in the air above the stage from a swirl of drifting sparks. It is wider than the arena and bends light around its edges before it settles flat into a banner the crowd can read.

*imagined · landscape · transition*<br>
Suggested methods — refraction, fields<br>
Controls — emblem scale, edge bend

### Shadow Walk-Out

Each player's shadow walks out across the stage floor a step ahead of the body. The shadows turn to face the crowd first, then the players arrive and the two forms merge into one figure.

*imagined · scene · sustained*<br>
Suggested methods — shadows, time<br>
Controls — shadow lead, catch up delay

### Echo Entrance

Every footstep leaves a ring of faint copies that drift outward from the entrance. The copies travel toward the back row of seats, grow fainter with each step and vanish just before the crowd can count them.

*imagined · scene · once*<br>
Suggested methods — feedback, fields<br>
Controls — echo spacing, echo fade

## Overlay Feeds

Show kill feeds and score tallies as legible overlays that stack, slide and count up without hiding the play beneath.

### Kill Feed Stack

Short entries slide in from the right edge and push older lines upward. When a line reaches the top it breaks into a few fading shards and leaves the newest entry in clear view.

*designed · screen · reactive*<br>
Suggested methods — typography, motion<br>
Controls — feed length, slide speed

### Score Tick

A single digit rolls from one value to the next, with the old numeral sliding out as the new one locks in. A brief flash ripples across the figure before the score settles back into its resting outline.

*designed · screen · once*<br>
Suggested methods — typography, animation<br>
Controls — digit count, roll speed

### Tally Columns

Team totals rise as stacked bars that grow in uneven steps at the end of each round. The taller bar holds its height while the shorter one catches up in a short run of bright blocks.

*observed · screen · sustained*<br>
Suggested methods — geometry, color<br>
Controls — column count, step size

### Replay Ribbon

A thin strip of past eliminations slides out along the bottom edge and folds into a loop. The strip stops at the most recent entry, then retracts into a single icon in the corner of the frame.

*designed · screen · transition*<br>
Suggested methods — ribbons, motion<br>
Controls — ribbon length, retract speed

### Glyph Tally

Each elimination writes a glowing glyph into the air above the score bar. The glyph drifts toward the team name, and when it arrives the name shifts color and the glyph dissolves into dust.

*imagined · screen · once*<br>
Suggested methods — typography, particles<br>
Controls — glyph size, drift speed

### Honeycomb Score

Every point becomes a hexagonal cell that slides into a growing honeycomb along the score bar. When a cell completes a ring the honeycomb flares, spilling a warm wash across the bar before it dims again.

*imagined · screen · loop*<br>
Suggested methods — geometry, lighting<br>
Controls — cell size, ring glow

### Score Ribbon Sweep

A bar of score information sweeps in from the left edge at a slight angle and holds its place for a short beat. The bar then sweeps back out in the same direction, leaving the play area clear again.

*designed · screen · transition*<br>
Suggested methods — masking, motion<br>
Controls — sweep angle, hold time

### Bracket Caption

A caption for each match stays pinned under the score bar and updates line by line as the round develops. The lines fade into a neutral gray while the next pair of teams is named below.

*observed · screen · sustained*<br>
Suggested methods — typography, color<br>
Controls — caption width, update rate

## Clutch Moments

Give the last seconds of a close round visible pressure through shrinking timers, slowed motion and a narrowing window of light.

### Last Second Ring

A circular timer shrinks around the final seconds, its arc thinning as the number drops. At zero the ring breaks into short dashes that drift off the edge of the frame and disappear.

*designed · screen · sustained*<br>
Suggested methods — typography, motion<br>
Controls — ring radius, arc thinning

### Slowed Breach

Time slows as the last opponent is reached and the player's trail hangs in the air. Motion blur stretches each stride into a pale arc until the shot lands and the frame snaps back to normal speed.

*observed · scene · once*<br>
Suggested methods — time, trails<br>
Controls — slow factor, trail length

### Held Breath Vignette

The edges of the picture darken as the round tightens, leaving a narrow window of light in the center. The window pulses once for each shot that is still in flight before the edges fade back in.

*designed · screen · sustained*<br>
Suggested methods — masking, lighting<br>
Controls — vignette depth, window size

### Ring Wave Hit

A ring of light expands from the player when the final shot connects. It passes through the seats and crowd, then ends in a faint haze that hangs over the front row before it thins out.

*observed · scene · reactive*<br>
Suggested methods — fields, lighting<br>
Controls — ring speed, haze spread

### Crowd Hush

The seats dim from the top row down as the crowd goes quiet and only the lit floor remains. A few faces stay bright in the lower rows until the lights return all at once in a flash of white.

*observed · scene · transition*<br>
Suggested methods — lighting, masking<br>
Controls — dim speed, floor hold

### Stopped Stadium

Every seat's shadow in the stadium swings toward the last opponent and stretches across the floor. When the round ends the shadows snap back to their seats in a single arc, leaving the court in full light.

*imagined · landscape · transition*<br>
Suggested methods — shadows, time<br>
Controls — shadow sweep, snap back

### Heartbeat Aim

A glowing line runs from the player's aim point toward the target and brightens with each beat. The beat sends a pale ripple along the line, and the line dims as the player's ammunition runs low.

*imagined · body · loop*<br>
Suggested methods — trails, animation<br>
Controls — pulse rate, line glow

### Replay Echo

A mirror image of the final round plays across the stage, starting one second behind the real play. The two images stay apart until the player scores, then the copies fuse into a single frame.

*imagined · screen · reactive*<br>
Suggested methods — reflection, time<br>
Controls — copy lag, fusion speed

## Trophy Lifts

Celebrate a win with rising trophies, falling paper and light that climbs the stage as the team raises the prize.

### Trophy Rise

A silver cup rises slowly from its pedestal and catches light on every curve. A narrow beam settles on the team name as the cup reaches its highest point and the shine holds steady.

*observed · object · once*<br>
Suggested methods — lighting, motion<br>
Controls — cup speed, beam width

### Paper Fall

A burst of paper sheets falls from the rafters in layered drifts. Some flutter sideways, some drop straight, and all of them settle on the stage floor in a glittering carpet of color.

*observed · scene · once*<br>
Suggested methods — particles, depth<br>
Controls — sheet count, drift spread

### Team Banner Drop

A team banner unrolls down the front of the stage in one steady motion. The cloth folds at its corners, then settles flat and shows the final color under a bright light that fades to rest.

*designed · object · once*<br>
Suggested methods — ribbons, animation<br>
Controls — banner length, fold speed

### Light Column

A column of white light climbs from the stage floor and wraps the winning players. The column narrows to a point as it leaves through the rafters and the stage returns to its ordinary glow.

*designed · scene · transition*<br>
Suggested methods — volumes, lighting<br>
Controls — column width, column height

### Shared Lift

The players raise the cup together and their shadows stretch up the back wall behind them. The shadows lengthen with each inch of rise until the cup reaches its peak and the shadows hold still.

*observed · body · sustained*<br>
Suggested methods — motion, shadows<br>
Controls — lift height, shadow length

### Prize Ascent

A trophy rises through the ceiling and keeps climbing past stacked prize cases. Each case lights up as the cup passes it, until the trophy vanishes into a glowing gap in the sky above the arena.

*imagined · landscape · transition*<br>
Suggested methods — refraction, depth<br>
Controls — tier count, case glow

### Winners Halo

A ring of gold dust forms above the winners' heads and drifts down in tight spirals. The dust gathers into the bowl of the trophy and the ring rebuilds itself, glowing for the length of one slow turn.

*imagined · scene · loop*<br>
Suggested methods — particles, motion<br>
Controls — halo radius, spiral speed

### Gold Dust Chamber

A sealed chamber of fine gold dust hangs above the stage and reacts to the team's joy. Each cheer pulls the dust into a wide sheet that settles over the players as a soft, shimmering veil.

*imagined · scene · reactive*<br>
Suggested methods — fields, particles<br>
Controls — chamber depth, dust pull

## Caster Desks

Frame the commentary booth with desk lights, waveform strips and replay monitors that keep pace with each spoken call.

### Mic Meter Lamp

A desk lamp dims and brightens with each spoken line. A small meter beside the microphone fills and empties in quick bars, lighting one notch for each word the caster says.

*designed · object · reactive*<br>
Suggested methods — audio, lighting<br>
Controls — meter steps, lamp glow

### Replay Monitor Stack

A stack of small monitors cycles through three replays, each showing the same moment from another angle. Their edges glow in turn as the caster points at each one, then the glow dims and the cycle starts again.

*observed · scene · loop*<br>
Suggested methods — instancing, lighting<br>
Controls — monitor count, cycle period

### Desk Map Pins

Pins on a map of the arena move in small steps as the caster names each position. A thin line draws between the pins and fades before the next call, so the map keeps a faint record of the round.

*designed · scene · sustained*<br>
Suggested methods — geometry, lighting<br>
Controls — pin count, trace fade

### Caption Typewriter

Each caption rises from the desk edge and types one word at a time. The line stops with a bright underline, which fades before the next caption replaces it with a fresh slide from below.

*designed · screen · sustained*<br>
Suggested methods — typography, motion<br>
Controls — word speed, underline width

### Waveform Ribbons

The commentary waveform lifts off the desk as translucent ribbons that the casters can reach into. Their hands bend the ribbons into the lower third, and the ribbons straighten as the voice falls quiet.

*imagined · object · reactive*<br>
Suggested methods — ribbons, audio<br>
Controls — ribbon height, curl amount

### Crowd Halo Lamps

A ring of lamps around the booth brightens with each cheer from the crowd. The light travels down into the desk, where it pools around the replay controls and dims in step with the applause.

*imagined · scene · loop*<br>
Suggested methods — lighting, color<br>
Controls — halo count, pulse rate

### Ghost Commentary

Past commentaries hang over the desk as faint lines of text, one for each earlier round. Each line drifts away from the caster and fades until the desk holds only the current call.

*imagined · screen · transition*<br>
Suggested methods — typography, depth<br>
Controls — ghost count, drift distance

### Live Bench Lights

A row of bench lights warms from white to amber in a single stroke as the desk goes live. The first light sets the rhythm, and each one after it joins with a slight delay until the row glows warm.

*designed · object · once*<br>
Suggested methods — lighting, color<br>
Controls — bench count, warm shift

## Imagined Formats

Invent competitions that rewrite their own rules on screen, with brackets, arenas and rankings that fold, swap and rise.

### Bracket Loop

A tournament bracket curls into a ring so the final match touches the opening round. Winners travel around the ring until the last pair meets in the middle, then the ring unrolls back into a straight bracket.

*imagined · screen · loop*<br>
Suggested methods — geometry, motion<br>
Controls — loop radius, travel speed

### Arena Swap

Two arenas slide past each other like floors of a building. Teams step across the seam as the stages exchange places, and the emptied stage tilts into the sky before it vanishes behind the other.

*imagined · landscape · transition*<br>
Suggested methods — depth, motion<br>
Controls — swap gap, tilt angle

### Rank Range

Ranks become a mountain range where each peak rises from the points a team has won. Climbing players leave glowing footprints on the slopes that slowly sink back into the stone as the range settles.

*imagined · landscape · sustained*<br>
Suggested methods — meshes, lighting<br>
Controls — peak height, footprint glow

### Reversed Match

A match begins from its final score and runs backward through every round. Each goal unwinds into a tangle of light that flies back to the opening whistle, where the field stands empty and waiting.

*imagined · scene · once*<br>
Suggested methods — time, particles<br>
Controls — unwind speed, tangle density

### Split Mirror Match

A two-team match is split down the middle by a mirror and each player faces their own reflection. A point is scored when a player's copy overlaps a target, and the mirror glows on the side that scored.

*imagined · screen · reactive*<br>
Suggested methods — reflection, geometry<br>
Controls — split angle, target count

### Shared Lane

Three teams share one lane of light that bends at each checkpoint. Each team's color flows into the lane at its own speed, and the lane runs bright in whichever color is leading.

*imagined · scene · loop*<br>
Suggested methods — ribbons, color<br>
Controls — lane bends, flow speed

### Tilting Dome

A dome of seats slowly tilts to show the match from above. The crowd becomes a ring of lights circling the arena floor, and the ring brightens wherever a team scores.

*imagined · planetary · sustained*<br>
Suggested methods — geometry, lighting<br>
Controls — dome tilt, ring count

### Score Weather

Points fall as rain across the arena and pool on the floor in front of each team. The team with more water holds the lower ground, and its color spreads outward until the rain eases and starts again.

*imagined · landscape · loop*<br>
Suggested methods — fluids, lighting<br>
Controls — rain density, pool depth
