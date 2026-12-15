[All domains](../README.md) · [Source data](../domains/interactive-fiction.json) · [Contribution guide](../../CONTRIBUTING.md)

# Text Adventures and Interactive Fiction

Show the text-game craft of blinking prompts, typed narration, branching choices, parser replies, linked words, story maps, carried item lists and words that change on reread.

64 concept briefs. Each suggests a visual event, rendering methods and adjustable controls.

- [Blinking Prompts](#blinking-prompts)
- [Typed Narration](#typed-narration)
- [Branching Options](#branching-options)
- [Parser Replies](#parser-replies)
- [Hypertext Blooms](#hypertext-blooms)
- [Story Maps](#story-maps)
- [Inventory Lists](#inventory-lists)
- [Rereading Words](#rereading-words)

## Blinking Prompts

Show the command cursor that waits, blinks and reacts when a player is ready to type.

### Caret Heartbeat

A block cursor blinks at the end of a green command line. Each blink slows slightly while the room stays silent, then quickens when a key is pressed.

*observed · screen · loop*<br>
Suggested methods — typography, animation, color<br>
Controls — blink rate, cursor width, glow level

### Doorway Caret

A caret blinks inside a lit doorway drawn into the room wall. When the player stands still for a while, the caret steps outward and the doorway light brightens around it.

*designed · scene · reactive*<br>
Suggested methods — sprites, lighting, typography<br>
Controls — caret height, door glow, pause length

### Dust Prompt

Specks of dust hang in a shaft of light above a dark command line. The specks drift together into a blinking underline until a key press scatters them back.

*inferred · object · sustained*<br>
Suggested methods — particles, fields, lighting<br>
Controls — dust density, drift speed, dim level

### Prompt Sleep

A command prompt slowly falls asleep, its cursor sinking into a dim violet haze that bleeds up the screen. A single keystroke pulls the cursor back as a bright rung of light climbing the margin.

*imagined · abstract · transition*<br>
Suggested methods — time, color, fields<br>
Controls — dim curve, sleep delay, wake flash

### Two Cursors Trading Turns

Two cursors blink on alternate lines, each waiting for the other to finish a sentence. When the second cursor stops, a thin bridge of light draws across the gap and the first cursor flares.

*imagined · screen · reactive*<br>
Suggested methods — sprites, time, color<br>
Controls — turn gap, cursor tint, handoff speed

### Keyboard Pulse Under the Keys

A small square under each key of a virtual keyboard blinks in turn, spelling the next suggested word. Each pulse grows into a faint ring that fades before the next key lights.

*designed · object · loop*<br>
Suggested methods — animation, geometry, color<br>
Controls — pulse period, ring size, hue shift

### Cursor Lost in Fog

A cursor blinks somewhere inside a valley of fog, visible only as a faint pulse. The fog thins over the hills and the cursor sharpens, pulling a line of light behind it across the ridge.

*imagined · landscape · sustained*<br>
Suggested methods — fields, fluids, noise<br>
Controls — fog thickness, cursor visibility, drift angle

### Hour Hand Prompt

Thirteen tiny cursors circle a dying star, each blinking out of step with the rest. Once every orbit they fall into unison, and the star brightens along the line where they line up.

*imagined · cosmic · loop*<br>
Suggested methods — geometry, time, lighting<br>
Controls — orbit period, ring count, blink offset

## Typed Narration

Show narration arriving one character at a time, with pauses, corrections and text that settles into place.

### Letter by Letter

Each letter of a room description lands with a soft tick while the cursor runs one step ahead. At the period, the whole line holds still for a breath before the next sentence begins.

*observed · scene · once*<br>
Suggested methods — typography, animation, audio<br>
Controls — char rate, pause length, cursor lead

### Backspace Rewrite

A sentence types itself out, then backs away letter by letter as a different word takes its place. The erased characters leave a brief ghost that fades over the new phrase.

*observed · object · once*<br>
Suggested methods — typography, motion<br>
Controls — erase speed, retype delay, flash width

### Stammer of Dread

A narrator's line repeats its first syllable when the player lingers near a dark doorway. Each repeat jitters a little wider until the whole sentence stumbles and resolves into a clean line.

*designed · body · reactive*<br>
Suggested methods — typography, distortion, audio<br>
Controls — stutter count, jitter width, settle time

### Typing Speed Tide

Text flows across a dark plain like a tide, each letter rising to crest before sinking back. The crests move faster where the sentence grows longer and slow to a crawl over punctuation.

*imagined · landscape · sustained*<br>
Suggested methods — fields, fluids, typography<br>
Controls — wave height, flow speed, crest gap

### Letters Born in Mist

Narration materializes in a gray mist, each letter condensing from drifting droplets. Once the sentence is complete, the mist lifts and leaves the words fixed on glass.

*imagined · scene · transition*<br>
Suggested methods — particles, fields, typography<br>
Controls — birth rate, mist depth, settle speed

### Typed Under Snow

Each sentence is typed into falling snow, letters glowing briefly where flakes land on them. The line melts away when the next one begins, and the same snow spells the phrase again in mirror order.

*imagined · landscape · loop*<br>
Suggested methods — particles, fields, depth<br>
Controls — snowfall rate, letter spacing, melt time

### Gravity Typewriter

Typed letters drop from the top of a tall page, each landing with a small bounce before it settles into the line above. A letter that misses its slot rolls away and is retyped by an unseen hand.

*imagined · object · once*<br>
Suggested methods — fields, motion, typography<br>
Controls — drop height, bounce count, slot tolerance

### Sentence Burned Into Wood

A sentence is branded into a wooden table one character at a time. Each mark smokes briefly and cools to a dark outline before the iron moves on.

*designed · object · sustained*<br>
Suggested methods — typography, fracture, depth<br>
Controls — burn depth, char edge, smoke rate

## Branching Options

Show a set of options lighting up, dimming and forking as the player weighs each path through the story.

### Lit Option Ladder

A list of three choices sits down the screen, and the one under the pointer lights with an amber bar. The bar slides down when the player presses a key, dimming the choice it leaves.

*designed · screen · reactive*<br>
Suggested methods — typography, lighting, motion<br>
Controls — highlight width, fade rate, step gap

### Forking Path Glow

A dusty trail forks into three faint lines in the grass. The line the player faces brightens as a warm band, and the other two lines dim toward the horizon.

*inferred · landscape · reactive*<br>
Suggested methods — trails, lighting, geometry<br>
Controls — fork count, glow spread, fade length

### Brighter Branch Vines

Vines grow out of a stone junction, each one ending in a choice. The vine the player picks blooms with color while the others wither gray and fall away.

*designed · scene · transition*<br>
Suggested methods — growth, trails, color<br>
Controls — vine speed, bloom width, leaf count

### Pen Stroke Branch

A pen draws a single stroke that splits at a dot into two paths, each tinted a different shade. The path the reader follows grows darker while the other fades to pencil gray.

*observed · object · once*<br>
Suggested methods — trails, ribbons, color<br>
Controls — stroke width, ink spread, branch angle

### Selection Lock Flash

A chosen option flashes white twice and locks in place, while the unchosen options slide upward and fold into the margin. A faint outline of the old selection stays where the cursor stood.

*designed · screen · once*<br>
Suggested methods — animation, lighting, masking<br>
Controls — flash count, fold speed, outline fade

### Choice Web Across the Sky

Each possible branch of a story is drawn as a thread of starlight across the night sky. When the player leans toward one, its thread brightens to full gold and every rival thread dims into the dark.

*imagined · cosmic · reactive*<br>
Suggested methods — geometry, lighting, trails<br>
Controls — web spread, star count, pulse speed

### Ripple Vote Pool

Three story branches ride ripples spreading across a still pool. When the player commits, the first ripple to reach the far bank pulls the rest under and glows its path.

*imagined · landscape · sustained*<br>
Suggested methods — fluids, reflection, lighting<br>
Controls — ripple count, ripple speed, pool calm

### Choice Cards on Shoulders

Three choice cards hang from a reader's shoulders, each swaying toward the path it promises. The card the reader leans toward slides forward and lights while the others drift behind.

*imagined · body · reactive*<br>
Suggested methods — motion, lighting, depth<br>
Controls — lean angle, card spacing, glow level

## Parser Replies

Show the parser answering a typed command with confusion, understanding, corrections and quiet refusals.

### Unknown Verb Shrug

Typing an unknown verb makes the reply shake sideways, as though the parser were shrugging. The reply reads "I do not know that word" and fades after two slow pulses.

*designed · screen · once*<br>
Suggested methods — typography, motion, time<br>
Controls — shrug width, hold time, fade rate

### Noun Lookup Flicker

A typed noun searches the room, and each matching object flickers in turn. When several match, the parser pauses, then lights a small marker beside the most likely one.

*inferred · object · reactive*<br>
Suggested methods — typography, lighting, data<br>
Controls — match count, flicker rate, halo size

### Ambiguous Reply Split

A reply asks which lamp is meant, and the single word splits into two halves that drift apart. Each half glows over a different lamp until the player types an answer that pulls them back together.

*designed · scene · transition*<br>
Suggested methods — typography, displacement, color<br>
Controls — split distance, glow tint, merge speed

### Token Colors Sorting

A typed sentence breaks into colored tokens that slide into rows labeled by role. The verb settles on top, the object beneath it, and the connecting word fades to a thin gray thread.

*inferred · object · once*<br>
Suggested methods — typography, color, geometry<br>
Controls — token count, color spread, sort speed

### Word Swarm Reply

A rejected command breaks into swarming letters that circle a dark planet, each trying to form a word. When the player retypes, the swarm snaps into one bright verb and settles on the horizon.

*imagined · planetary · reactive*<br>
Suggested methods — particles, motion, typography<br>
Controls — swarm size, retype snap, orbit tilt

### Refused Command Veil

A command the game will not allow drops a gray veil over the line, muting its color. The veil lifts slowly once the player types something else, leaving the refused words faint underneath.

*designed · screen · once*<br>
Suggested methods — masking, fields, color<br>
Controls — veil opacity, lift speed, ghost strength

### Hush Band Pulse

Each failed command draws a dark band across the input line, pulsing once per second. Repeated failures thicken the bands until the line fully blurs and the next word the player types sinks into the static.

*imagined · abstract · loop*<br>
Suggested methods — noise, lighting, time<br>
Controls — band thickness, pulse rate, hush depth

### Misspelled Word Nudge

A misspelled word leans toward its correct form, each letter sliding one step to fix itself. The parser's guess glows softly beside the original until the player accepts it or ignores it.

*observed · screen · once*<br>
Suggested methods — typography, displacement, animation<br>
Controls — nudge distance, letter slide, accept glow

## Hypertext Blooms

Show a linked word swelling open into a preview, a tooltip or a branch, then folding back when it is left.

### Link Petal Open

A linked word unfolds into a small bloom of petals, each petal holding a glimpse of the page it points to. The petals close when the cursor leaves, folding back into the underline.

*designed · object · once*<br>
Suggested methods — growth, animation, color<br>
Controls — petal count, open speed, petal tint

### Hover Spread Ink

A pale underline darkens in a drop of ink beneath a link as the pointer rests on it. The ink spreads sideways in a slow halo until the whole word sits inside a pool of color.

*observed · object · transition*<br>
Suggested methods — fluids, growth, color<br>
Controls — ink spread, spread speed, edge softness

### Root Link Sprouting

A link is the root of a plant that grows across a page of text. Each new word the vine reaches becomes another link, branching outward until the page is threaded with green.

*inferred · landscape · sustained*<br>
Suggested methods — growth, trails, color<br>
Controls — vine reach, branch rate, leaf tint

### Rain Blooms on Text

Rain drops strike a page of text, and each drop blooms into a lit link ringed by ripples. The ripples cross and lock the nearest links together into a chain of glowing words.

*imagined · scene · loop*<br>
Suggested methods — particles, refraction, color<br>
Controls — drop rate, bloom size, ring count

### Preview Lantern

A hovered link lifts a small lantern beside the text that reveals the room it leads to. Moving the pointer away dims the lantern and returns the text to flat black.

*designed · screen · reactive*<br>
Suggested methods — sprites, lighting, depth<br>
Controls — lantern size, peek depth, glow level

### Linked Phrase Scatter

A linked phrase breaks into drifting letters that fly toward the place it names. They gather into the opening line of the new page and lock in with a soft flash.

*imagined · abstract · transition*<br>
Suggested methods — particles, motion, fields<br>
Controls — scatter force, word count, settle time

### Tendrils Across the Map

Hyperlinks on a planetary map grow as slow tendrils of light between distant places. Each tendril brightens when visited and withers in a few seconds once the reader stops following it.

*imagined · planetary · sustained*<br>
Suggested methods — trails, growth, lighting<br>
Controls — tendril count, fade time, reach length

### Bloom Stamp Repeat

A rubber stamp marks a linked word over and over, each impression blooming into a faint rose ring. The rings fade out as the stamp lifts and then return on the next pass.

*observed · object · loop*<br>
Suggested methods — sprites, decals, color<br>
Controls — stamp size, pulse speed, ink depth

## Story Maps

Show rooms and passages drawing themselves on a map as the player moves, marking where they have been and fading the unknown.

### Fog of Rooms

A dark grid covers the map until the player enters a room. The fog peels back in a soft circle around the doorway, and the room lights up with its walls drawn in thin lines.

*designed · screen · reactive*<br>
Suggested methods — fields, lighting, masking<br>
Controls — fog radius, reveal speed, edge softness

### Passage Trail Ink

A traveler's pen traces each corridor walked on a paper map. Dead ends are closed with short cross strokes, and the route fades to a pale line as the next region opens.

*observed · object · once*<br>
Suggested methods — trails, geometry, color<br>
Controls — trail width, cross stroke, route fade

### Route Breadcrumbs

Glowing crumbs mark each room the player has passed in order. The oldest crumbs fade away while the newest pulse softly, keeping a short path visible behind the player.

*inferred · scene · loop*<br>
Suggested methods — trails, lighting, time<br>
Controls — crumb spacing, pulse speed, trail length

### Unknown Rooms Breathing

Unexplored rooms on the map breathe with a faint shimmer, their outlines drifting slightly. Each one settles into a crisp shape the first time the player walks through it.

*designed · scene · sustained*<br>
Suggested methods — noise, color, depth<br>
Controls — shimmer rate, outline drift, settle sharpness

### Map Folding in Air

A whole dungeon map folds in midair like a paper crane, each panel hinged on a corridor. When the player steps through a door the panels unfold into a flat plan beneath their feet.

*imagined · landscape · transition*<br>
Suggested methods — geometry, motion, depth<br>
Controls — fold count, hinge width, tilt angle

### Map Drawn by Rain

Rain falling across a vast map carves channels between rooms that the player has not yet found. Each storm deepens the channels and wears away a few walls, so the layout keeps changing between visits.

*imagined · landscape · loop*<br>
Suggested methods — fluids, trails, color<br>
Controls — rivulet count, channel width, wash depth

### Stacked Floor Atlas

Floors of a tower stack as transparent sheets, each showing the rooms its occupant has visited. Looking down through them lines the sheets up, so routes on upper levels cast faint shadows onto the floors below.

*imagined · scene · sustained*<br>
Suggested methods — depth, lighting, geometry<br>
Controls — sheet spacing, shadow length, route glow

### Map Corners Lit

A folded paper map unfolds under a desk lamp, its corners lifting as light spills across each panel. The creases cast thin shadows that fade once the map lies flat.

*observed · object · once*<br>
Suggested methods — lighting, shadows, geometry<br>
Controls — corner glow, edge shadow, fold line

## Inventory Lists

Show carried items as lists that gather, sort, stack and clink into place, with weight and wear shown in the words themselves.

### Item Stack Ticker

A new item slides into the inventory list and pushes the others down with a short bounce. The count beside the list ticks up by one as the entry locks in place.

*designed · screen · reactive*<br>
Suggested methods — typography, motion, data<br>
Controls — row spacing, slide speed, stack depth

### Satchel Contents Spill

A leather satchel tipped over spills its contents onto a table, each item landing with a short scatter. The printed names slide into a neat list as the last object rolls to rest.

*observed · object · once*<br>
Suggested methods — particles, motion, fields<br>
Controls — scatter radius, roll speed, list settle

### Weight Shown in Letters

Heavier items in the list sink their letters lower, stretching each word downward as the player carries more. Dropped items spring back up to a normal baseline.

*inferred · body · sustained*<br>
Suggested methods — typography, depth, distortion<br>
Controls — letter weight, stretch amount, sag depth

### Rusty Name Wear

Items carried for a long time slowly rust, their names flaking into speckled gaps. Repairing an item restores its letters crisp and dark, with a brief flash along each stroke.

*designed · object · transition*<br>
Suggested methods — decals, typography, time<br>
Controls — rust spread, flake size, repair flash

### Inventory Written in Smoke

Each carried item is written in drifting smoke above the player's shoulder. The smoke words rise and thin out, then get redrawn from memory every few seconds with small changes.

*imagined · scene · loop*<br>
Suggested methods — particles, fields, typography<br>
Controls — smoke rate, word lift, fade length

### Pack Pockets as Constellation

Each item the player carries becomes a star, and the stars join into a constellation that grows as the pack fills. Dropping an item unlinks its star, which drifts away as a dim point.

*imagined · cosmic · sustained*<br>
Suggested methods — geometry, lighting, time<br>
Controls — star count, line length, link glow

### Pack Weight Tide

The inventory list floats on a flat dark sea, and its items rise and fall with the weight carried. A heavy haul tilts the whole list toward the horizon until the lightest items wash off the edge.

*imagined · landscape · loop*<br>
Suggested methods — fluids, fields, geometry<br>
Controls — tide height, list spacing, tilt angle

### Coin Purse Column

Coins in a purse stack into a column that grows with each pickup, each new coin landing on top with a small flash. A tipped purse scatters the column into a pile that sorts itself back into rows.

*observed · object · reactive*<br>
Suggested methods — motion, lighting, geometry<br>
Controls — stack height, clink spread, column tilt

## Rereading Words

Show words that shift, erode or reshape each time the reader returns, so the text reveals a different sentence on every pass.

### Sentence Drift Reread

A sentence on the wall shifts one word each time the player returns to the room. The old phrase slides out to the left as the new word eases in.

*designed · scene · reactive*<br>
Suggested methods — typography, animation, time<br>
Controls — drift amount, cycle length, ease curve

### Ink Fade Rewrite

A page of text fades as the reader turns it, the printed letters blurring into pale smudges. The smudges rewrite into fresh words that sharpen while the old ones vanish.

*observed · object · transition*<br>
Suggested methods — typography, fluids, displacement<br>
Controls — blur amount, smudge spread, sharpen speed

### Word Erosion Over Visits

Each visit wears a few letters off a carved word in the stone. The gaps fill with moss slowly, so the rereads reveal a text that is worn but still legible.

*inferred · object · sustained*<br>
Suggested methods — displacement, noise, depth<br>
Controls — erosion rate, crumb size, moss growth

### Lantern Reveals Hidden Line

A wall of text reads one way in daylight, but a lantern carried past it reveals a second line hidden in the same letters. Each reread brings forward a different hidden line depending on the lantern's angle.

*designed · scene · reactive*<br>
Suggested methods — lighting, masking, typography<br>
Controls — reveal radius, line count, glow fade

### Words That Grow Back

A printed phrase grows back a letter at a time after each reading, its strokes sprouting like stems from the old page. Once fully regrown the phrase shifts color and begins to lose letters again.

*imagined · object · loop*<br>
Suggested methods — growth, typography, color<br>
Controls — regrow speed, stem count, bloom tint

### Sentence Tide Reversal

A sentence written on a beach is washed by a tide that reverses direction on every visit. Each wave brings the words back in a new order, and they settle into a meaning the reader must read from the start.

*imagined · landscape · loop*<br>
Suggested methods — fluids, typography, time<br>
Controls — tide speed, word count, reversal rate

### Letters on a Moon-Sized Sign

A text carved across a moon's surface reads differently each time the moon turns. Shadows from distant ridges sweep across the letters, changing which words stand out in bright relief.

*imagined · planetary · sustained*<br>
Suggested methods — displacement, lighting, depth<br>
Controls — sign scale, shadow sweep, relief depth

### Mirror Text Flip

A word written on a window reads backwards from inside and forwards from outside. Each time the reader walks around the glass, the letters flip, and the sentence appears again in its proper order.

*observed · object · reactive*<br>
Suggested methods — reflection, typography, camera<br>
Controls — flip angle, mirror width, reversal speed
