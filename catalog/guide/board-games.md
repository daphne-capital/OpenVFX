[All domains](../README.md) · [Source data](../domains/board-games.json) · [Contribution guide](../../CONTRIBUTING.md)

# Board and Tabletop Games

Dice towers and card deals sit beside meeples and go stones while tiles join and boards unfold toward endgame clocks and victory moments.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Dice Tower Drops](#dice-tower-drops)
- [Card Deals Around the Ring](#card-deals-around-the-ring)
- [Meeples and Token Stacks](#meeples-and-token-stacks)
- [Go Stones on the Grid](#go-stones-on-the-grid)
- [Tile Placement Joins](#tile-placement-joins)
- [Boards Unfolding Panels](#boards-unfolding-panels)
- [Miniatures and Roleplay Maps](#miniatures-and-roleplay-maps)
- [Endgame Clocks and Wins](#endgame-clocks-and-wins)

## Dice Tower Drops

Dice fall through stepped towers and scatter off table edges before settling into readable faces with a clear finish.

### Peg Ladder Tumble

A die drops down a stepped tower and knocks against each peg in turn. Its shadow runs ahead across the tray until the final bounce sends it skidding to rest.

*observed · object · once*<br>
Suggested methods — meshes, shadows, motion<br>
Controls — peg spacing, drop height, bounce loss

### Tray Haze Landing

A die lands on a felt tray and throws up a fine haze of lint. The haze hangs in the lamplight and sinks over the pips as the die goes still.

*observed · scene · reactive*<br>
Suggested methods — particles, volumes, depth<br>
Controls — tray depth, landing force, dust count

### Row of Sixes

A row of dice tumbles in a loop until every top face shows six. Each die lights its pips in turn, and the lit row stays on the table as the next roll begins.

*observed · object · loop*<br>
Suggested methods — instancing, animation, lighting<br>
Controls — row count, spin rate, pip glow

### Roll Past the Edge

A die rolls off the edge of a wooden table and keeps falling past the chair legs. Its path stretches into a long diagonal streak as the floor rushes up to meet it.

*observed · scene · once*<br>
Suggested methods — motion, depth, trails<br>
Controls — table edge, fall speed, fall spin

### Glass Dome Caustics

A die rests under a thick glass dome that bends its pips into swimming shapes. Caustic light ripples across the felt as the dome tilts slowly back and forth.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, reflection<br>
Controls — glass thickness, tilt angle, caustic size

### Frozen Spin Ghosts

A die hangs in midair as a stack of ghost copies, each a few degrees further through its spin. The copies collapse into one solid die as the time slice closes.

*designed · object · once*<br>
Suggested methods — time, motion, trails<br>
Controls — frame rate, blur length, freeze hold

### Dice Unfold Into Stairs

A die opens like a paper net and each face swings out as a step. The next roll folds the steps back into a cube that climbs the tray and sets itself down.

*imagined · object · transition*<br>
Suggested methods — geometry, animation, motion<br>
Controls — unfold speed, step height, fold count

### Die Moons in Orbit

A dark tray opens into a sky with a spinning die at its center. Each of its six faces becomes a small moon, lit from a different star and circling the die in steady orbit.

*imagined · cosmic · loop*<br>
Suggested methods — lighting, depth, geometry<br>
Controls — moon spacing, spin period, face glow

## Card Deals Around the Ring

Dealt cards travel from one hand to every seat and stack up so each share reads at a glance.

### Spiral Deal Sweep

Cards leave a dealer's hand one after another and curve out in a wide spiral. Each card lands face down in front of its seat, and the spiral closes behind the last player.

*observed · scene · once*<br>
Suggested methods — trails, motion, geometry<br>
Controls — seat count, deal gap, arc height

### Dealer's Hand Tremor

A dealer's fingers grip a short stack and the top card trembles before it slides free. Each release flicks the next card forward with a tiny snap across the felt.

*observed · body · reactive*<br>
Suggested methods — displacement, noise, motion<br>
Controls — grip tension, card spacing, tremble speed

### Seats Warm in Turn

Each seat glows warm as its cards arrive, and the ring brightens with every deal. Once every seat holds the same count, the whole ring dims together in one slow breath.

*designed · scene · sustained*<br>
Suggested methods — lighting, color, masking<br>
Controls — seat radius, glow width, pulse rate

### Reveal Bar Across Face

A card lies face down until a bright bar sweeps across its back. The bar pulls the face into view in one motion and leaves a thin glint on the lacquered corner.

*observed · object · once*<br>
Suggested methods — masking, lighting, motion<br>
Controls — reveal width, sweep speed, corner bevel

### Dealt Blooms

Each card dealt onto the table opens into a flower over its seat, with the card face printed on every petal. The blooms fold shut again as the next card lands.

*imagined · object · transition*<br>
Suggested methods — growth, color, motion<br>
Controls — bloom speed, petal count, face size

### Cards Thread a Ring

Dealt cards become threads that pass through a floating ring above the table. Each thread weaves through and drops onto its seat, leaving the ring tied with a loose knot of light.

*imagined · scene · transition*<br>
Suggested methods — ribbons, trails, depth<br>
Controls — ring radius, thread count, weave speed

### Wind From the Deal

A fast deal stirs a breeze across the felt that lifts fine streamers behind each card. The streamers trace a loop around the table and drop back at the dealer's place.

*observed · landscape · loop*<br>
Suggested methods — fields, ribbons, depth<br>
Controls — wind strength, ribbon count, gust period

### Shelves of Dealt Cards

Each player's cards lean into a short shelf in front of them. Shadows fall into the gaps between shelves, and the tallest pile throws a long edge across the table.

*observed · scene · sustained*<br>
Suggested methods — geometry, shadows, depth<br>
Controls — cut depth, shelf height, stack count

## Meeples and Token Stacks

Small wooden figures march and climb while tokens pile into stacks that count up the score.

### Meeple Hop Along Path

A wooden figure hops along a painted track, pausing on each square before the next leap. Its small shadow follows beneath it and shrinks as the figure lands.

*observed · object · loop*<br>
Suggested methods — animation, shadows, motion<br>
Controls — hop height, path curve, step rate

### Meeple Queue at the Gate

A line of identical figures waits at a town gate and steps forward one at a time. Each gap closes with a small shuffle until the front figure passes under the arch into the lit square.

*observed · scene · sustained*<br>
Suggested methods — instancing, motion, depth<br>
Controls — queue length, gap spacing, walk speed

### Stack Grows Tall

Coins and round tokens stack one on another until the tower sways over the table. Each new token slides onto the top with a faint click and its shadow lengthens up the wall behind.

*observed · object · sustained*<br>
Suggested methods — meshes, shadows, geometry<br>
Controls — stack height, wobble amount, tower width

### Tokens by Color

Scattered tokens slide into columns sorted by color and line up in neat rows. The rows collapse into stacks at the bottom edge while a counter in the corner ticks upward.

*designed · screen · transition*<br>
Suggested methods — color, geometry, motion<br>
Controls — sort speed, column count, token size

### Tokens Pour From a Cup

A cup tips and a cascade of tokens pours across the table. They bounce, scatter and come to rest in a loose pile that catches the lamplight.

*observed · object · once*<br>
Suggested methods — particles, shadows, motion<br>
Controls — pour rate, token count, bounce decay

### Hand Sweeps Pieces

A hand sweeps across a scatter of figures and gathers them in one swoop. Each figure leaves a short trail as it lifts toward the palm.

*observed · body · reactive*<br>
Suggested methods — motion, trails, depth<br>
Controls — hand speed, sort count, path length

### Tally Above the Stacks

A tally rises above a row of token stacks and adds one digit at a time. Each stack glows as it is counted and dims once its total is locked in place.

*designed · screen · loop*<br>
Suggested methods — typography, color, motion<br>
Controls — counter speed, digit height, tally gap

### Tokens Sprout Gardens

Each token stack sprouts a tiny garden of pale stalks, and every token becomes a bud. The buds open in sequence until the stalks meet and fence the table in green.

*imagined · landscape · transition*<br>
Suggested methods — growth, color, motion<br>
Controls — stalk height, bud count, open delay

## Go Stones on the Grid

Black and white stones settle onto the grid and capture groups before fading into territory as a quiet board becomes a contest.

### Stone Drops to the Grid

A black stone falls onto a wooden grid and rocks once on its rim. Its shadow narrows into a small dark disc as the stone settles over the crossing.

*observed · object · once*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — drop height, stone gloss, contact bounce

### Capture Ripple

When a white group is surrounded, its stones flash and fade one by one from the center outward. The empty points glow briefly before dimming back into the grid lines.

*observed · scene · once*<br>
Suggested methods — color, fields, masking<br>
Controls — ripple width, capture count, fade speed

### Territory Tint

Each finished area of the board fills with a soft color wash that stops exactly at the stone walls. The wash settles into a clear map of ownership along the grid edges.

*observed · landscape · sustained*<br>
Suggested methods — color, masking, lighting<br>
Controls — tint depth, border softness, fill speed

### Group Breathing Pulse

A connected group of stones brightens and dims on a slow pulse. Each stone lights at the same moment, as if the whole group breathed with one shared rhythm.

*observed · scene · loop*<br>
Suggested methods — lighting, time, depth<br>
Controls — pulse period, glow depth, group size

### Polished Sheen Glints

Polished stones catch the light and show a faint sheen that slides across their domes. Nine star points glint on the grid, each one throwing a small crossed highlight.

*observed · object · sustained*<br>
Suggested methods — lighting, reflection, refraction<br>
Controls — star point count, glass gloss, sheen angle

### Numerals in Play Order

Each newly placed stone shows a small numeral that appears beside it and then drifts away. The numerals line up around the board in the order they were played, ending as one clean sequence.

*designed · screen · once*<br>
Suggested methods — typography, geometry, motion<br>
Controls — numeral size, placement order, fade delay

### Board as a Night Sky

A Go board opens into a night sky where each stone becomes a small star. Lines of light link stars of the same color, and a captured group dims into a cold cluster that drifts away.

*imagined · cosmic · sustained*<br>
Suggested methods — lighting, depth, geometry<br>
Controls — board size, stone count, star density

### Stones Walk and Net

Stones roll across the grid on their own, each leaving a faint trail that joins the others. The web of trails tightens over time until it lies flat against the board and the stones stop.

*imagined · object · loop*<br>
Suggested methods — trails, motion, geometry<br>
Controls — walk speed, trail length, net tightness

## Tile Placement Joins

Tiles click into place and match edges to grow terrain so each placement reshapes a shared map.

### Edge Click Snap

A square tile slides toward the board and snaps into a gap once its edges line up. A thin shadow flashes along the seam, and the tile sits flush with its neighbors.

*observed · object · once*<br>
Suggested methods — motion, shadows, geometry<br>
Controls — snap distance, edge match, settle bounce

### Road Through the Seam

A painted road runs across a placed tile and carries straight through its seam into the next. The lines meet exactly at the border, and the road shifts color where new terrain begins.

*observed · landscape · sustained*<br>
Suggested methods — ribbons, geometry, color<br>
Controls — road width, seam count, curve tightness

### Hex Field Blooms

A new hex lands on the map and its terrain spreads into the neighboring hexes. Each adjacent hex lights and takes on the color of the newcomer, then calms back to its own tone.

*observed · scene · reactive*<br>
Suggested methods — growth, color, lighting<br>
Controls — hex size, ring count, bloom delay

### Tile Lifts Off the Stack

A tile slides off the top of a tall stack and rises to the table. The gap below closes with a soft shadow sweep, and the stack beneath lowers by one notch.

*observed · object · transition*<br>
Suggested methods — motion, shadows, depth<br>
Controls — lift height, stack depth, edge shine

### Valid Spots Glow

Legal spots on the grid glow in soft outlines while a tile hovers above them. The outlines fade one by one as the tile drops toward the square the player chose.

*designed · screen · reactive*<br>
Suggested methods — masking, color, lighting<br>
Controls — outline width, hint pulse, fade delay

### Mosaic Seam Glint

Glazed tiles reflect light differently at each seam where two edges meet. A thin glint crawls along the joints as the lamp moves across the finished mosaic.

*observed · object · sustained*<br>
Suggested methods — refraction, lighting, texture<br>
Controls — glaze thickness, seam gap, glint speed

### Map Reverses Into Stack

A finished map breaks into tiles that fly back to a blank stack and reorder themselves. Each tile gives back the scene it once held, and the map erases inward from its outer edge.

*imagined · landscape · transition*<br>
Suggested methods — feedback, fracture, geometry<br>
Controls — tile count, return speed, memory length

### Tile Roads in the Dark

Glowing tiles drift through a dark void and link their edges like threads in a loom. Each join draws a bright line between tiles until a whole web of them forms in the dark.

*imagined · cosmic · loop*<br>
Suggested methods — ribbons, lighting, depth<br>
Controls — thread count, tile spacing, pulse rate

## Boards Unfolding Panels

Closed game boxes open into flat playing fields where hinges and creases reveal the terrain beneath.

### Hinge Panels Swing Open

A folded board lies closed on the table, then its panels swing open one hinge at a time. Each panel lands with a short flat slap, and a shadow grows across the felt as the halves separate.

*observed · object · once*<br>
Suggested methods — geometry, motion, shadows<br>
Controls — hinge count, fold speed, panel width

### Creases Flatten Out

A paper map folded into quarters smooths out from its creases. Each fold line relaxes with a faint ripple, and light catches the furrows until the sheet lies flat.

*observed · object · once*<br>
Suggested methods — displacement, texture, lighting<br>
Controls — crease depth, flap count, paper sheen

### Terrain Layers Stand Up

Hills and rivers printed on a board stand up as layered panels under side lighting. Each layer casts a shadow onto the one beneath, forming a shallow model of the valley.

*observed · landscape · sustained*<br>
Suggested methods — geometry, depth, shadows<br>
Controls — layer gap, relief height, light angle

### Lid Becomes the Board

A box lid lifts and flips over, and its inside becomes a playing surface. Four walls slide outward and lock into a flat square of printed terrain.

*observed · object · transition*<br>
Suggested methods — motion, geometry, masking<br>
Controls — lid angle, panel count, flip speed

### Seal Strip Unzips

A bright seal strip along the box edge parts in a clean line as the pull tab runs along it. Thin glints follow the tear, and the lid folds open to show the sealed board.

*designed · object · once*<br>
Suggested methods — fracture, motion, lighting<br>
Controls — seal length, tear speed, glint count

### Dust Clears the Print

A soft brush sweeps dust off a fresh board and reveals the printed roads. The cleared path stays crisp while the dust settles into the grooves along its edges.

*observed · landscape · reactive*<br>
Suggested methods — particles, masking, depth<br>
Controls — dust density, sweep width, settle time

### Folded World Unfolds

A folded board opens into a flat world the size of the room. Each panel grows into a continent, and rivers draw themselves between coastlines until the whole floor is printed.

*imagined · planetary · transition*<br>
Suggested methods — geometry, fields, motion<br>
Controls — panel count, coast detail, river speed

### Layers Slide Past

Under a clear overlay, hidden layers of the board slide past one another in a slow loop. Roads appear and vanish as the sheets pass, so the map changes at every turn.

*imagined · scene · loop*<br>
Suggested methods — depth, refraction, time<br>
Controls — layer count, slide speed, map overlap

## Miniatures and Roleplay Maps

Painted figures stand on hand-drawn dungeon maps where fog and inked walls show where adventurers go and what they uncover.

### Dust on the Base

A painted figure stands on a textured base with fine sand clinging to its rim. Light from the side throws a sharp shadow across the grains as they slowly settle into the cracks.

*observed · object · sustained*<br>
Suggested methods — particles, shadows, texture<br>
Controls — dust density, base radius, settle rate

### Wash Over Grey Armor

A brush sweeps a thin wash across a grey figure and bright color follows the stroke. The wash dries from the edges inward, leaving a matte finish on the armor.

*observed · object · transition*<br>
Suggested methods — color, texture, masking<br>
Controls — wash speed, band width, dry delay

### Figure Walks the Map

A small painted figure walks across a hand-drawn dungeon map and leaves faint footprints. Its shadow stretches over the stone walls as the lamp moves slowly overhead.

*observed · landscape · loop*<br>
Suggested methods — motion, shadows, depth<br>
Controls — step size, path length, shadow offset

### Fog Pulls Back

Fog covering a map pulls back around each figure and reveals the rooms within a short radius. The fog drifts back over the edges of the cleared area as the figure moves away.

*designed · landscape · reactive*<br>
Suggested methods — masking, noise, lighting<br>
Controls — fog density, reveal radius, drift speed

### Walls Drawn in Ink

A dungeon wall is drawn in dark ink while the pen tip races ahead of the line. Each segment locks into place with a soft scratch, and the room closes at the final corner.

*observed · landscape · once*<br>
Suggested methods — decals, trails, motion<br>
Controls — pen speed, line weight, corner count

### Lantern Sweeps the Corridor

A lantern carried through a painted corridor casts a circle of light across the map. Shadows lengthen behind each figure and retreat as the lantern swings around the next corner.

*observed · scene · loop*<br>
Suggested methods — lighting, shadows, depth<br>
Controls — lantern radius, swing arc, shadow length

### Dungeon Stands Up

A flat dungeon map rises into a standing model with stone walls and stairs. Its painted rooms lift one by one and fold into real corridors around a figure stepping inside.

*imagined · landscape · transition*<br>
Suggested methods — geometry, depth, motion<br>
Controls — room height, wall thickness, lift delay

### Map Pulls Into the Sky

A roleplay map bends into a star chart where each room becomes a small glowing star. Paths between rooms draw bright threads across the night until the dungeon floats above the table.

*imagined · cosmic · sustained*<br>
Suggested methods — lighting, color, trails<br>
Controls — room count, star size, thread glow

## Endgame Clocks and Wins

Turn timers drain and flash as the last move approaches, then the winning move lands with a clear and satisfying finish.

### Sand Stream Drains

A sand timer drains in a thin stream, each grain tapping the glass as it falls. As the top bulb empties, the last few grains slow and stop one by one.

*observed · object · sustained*<br>
Suggested methods — particles, fluids, depth<br>
Controls — grain count, stream width, glass depth

### Pendulum Count

A brass pendulum swings across a timer face and casts a sharp shadow on each tick. Its swing shortens as the turn runs out, and the final swing lands with a soft chime.

*observed · object · loop*<br>
Suggested methods — motion, shadows, audio<br>
Controls — swing period, tick volume, shadow sharpness

### Final Seconds Flicker

The counter flickers red when only a few seconds remain, each digit jittering before it settles. A tight vignette closes in around the board as the last second ticks down.

*designed · screen · reactive*<br>
Suggested methods — lighting, noise, color<br>
Controls — jitter amount, vignette width, flicker rate

### Time Thickens

The timer's hands drift slower as the board fills, and the air around them stretches like soft wax. Each new move thickens the space, so the final seconds take longer to fall than the first.

*imagined · abstract · sustained*<br>
Suggested methods — time, distortion, depth<br>
Controls — thickness level, drift rate, wax stretch

### Last Piece Seals

The final piece slides into its slot with a clean click, and a bright seam runs around the board border. The seam closes into a crisp outline that holds the winning pattern for one long beat.

*observed · object · once*<br>
Suggested methods — lighting, shadows, motion<br>
Controls — seal speed, seam width, hold time

### Winning Line Lights

A row of pieces across the grid lights up one square at a time, starting from the last move. The glow runs both ways until the full line shines and the other pieces fade into shadow.

*designed · landscape · once*<br>
Suggested methods — lighting, color, trails<br>
Controls — glow speed, line length, fade back

### Crown Token Lowers

A small gold crown token drops from above the winner's stack and settles onto its top. Its shadow lands last as a dark ring that sharpens as the crown seats.

*observed · object · transition*<br>
Suggested methods — motion, lighting, shadows<br>
Controls — drop height, crown size, seat delay

### Victory Echo Rings

The winning move sends a ring of light outward across the board and into the dark around the table. The ring widens into concentric circles, each one carrying the winner's color.

*imagined · cosmic · once*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — ring count, ring speed, fade distance
