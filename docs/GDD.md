# Prismatic Rancher: Guts & Glitter — Game Design Document

Version 1.12, 2026-12-08 (batch 4c.2 built: the crops that are not bait, and plots bought at the counter; stated assumptions 76 to 86 in section 14). Owner-confirmed plan from the grill sessions. Renamed on 2026-12-07 from "Prismatic Poacher"; older project docs still use the old name.
Companion docs (claude.ai Project "prism unicorn", folder `prismatic-poacher/`): `GLOSSARY.md` (all terms), `docs/tone-brief.md`, `docs/adr/0001`–`0005`. Repo: heavenfort77-cpu/prismatic-rancher (private).

## 1. Pitch and tone
- 2D top-down slapstick hunting, breeding and harvest tycoon. Catch farting felt-plush unicorns, breed them, tap and trim the live ones, and pop the rest in the harvester for upgrades.
- Hook (owner's words): "horror and abuse of animals packaged as comedy". Candy gore only, no blood. The horror comes from contrast and stays level all game. Full rules and locked lines: tone brief.
- Voices: the old poacher (cheerful mentor, key moments only) and company notices (upgrade cards). Everything else is wordless.

## 2. Platform and tech
- three.js, orthographic camera looking straight down, all art as 2D pixel sprites on flat quads (ADR 0003, 0005). Free, pay-what-you-want web build on itch.io first; plays on phone, laptop and desktop. Desktop is master; phone is a clearly lighter build (closer camera, baked light, fewer effects).
- One seamless world with chunk streaming; no level loads (ADR 0001). Autosave at the barn, at pickup posts and whenever the tab or app hides.
- Every speed, colour and timing lives in one CONFIG block. Performance rules 23–44 apply from the first playable build, with gates every batch.

## 3. Core loop
Track a unicorn by its coloured trail and ping → catch it with capture tools while dodging gas → haul it home in the cart (or drop it at a pickup post and fetch it later) → keep it (breed, tap or trim pen) or pop it in the harvester → spend the three resources on upgrades and gear → push into the next biome ring. The hunt and the barn get equal weight.

## 4. World
- Rings outward from the barn, each with a candy name and its old name: Frosting Meadows (Whispering Meadows) around the barn, Syrup Bog (Bean-Stalk Bog), Rock-Candy Caverns (Crystal Caverns), Cake Volcano (Mount Flatulon) at the edge.
- The land is original glossy real candy (owner decision 2026-12-07; inspired by a candy-world feel, nothing taken from any film): frosting ground with piped ridges and sprinkles, cookie-crumb paths, lollipop trees, candy-cane fences, jelly-bean stalks, toffee mud, rock-candy crystal, caramel flows and soda geysers. It reads sweet and happy almost everywhere; quietly wrong details (a bite out of the scenery, a stale patch, a wrapper like shed skin) are rare, like quiet beats. Deeper means farther, so cart upgrades and pickup posts matter more the further out you go.
- Gating is layered: gear gates (waders for deep mud, sonic earmuffs for the caverns, insulated suit for Flatulon), physical barriers and tougher unicorns.
- Meadows: slow unicorns, glitter puffs that stun. Bog: deep mud, propulsion dashes (toxic pastel fog deferred). Caverns: cutaway caves with no load; sonic farts ricochet off crystal walls (nets do not). Flatulon: Elder blasts stamp craters (shader plus circle collider), reset when you leave.

## 5. Hunting
- Tracking: skid marks and glitter in the unicorn's body colour, stereo fart sounds, and a HUD track ping tinted with its colour plus a rarity pip, so it works muted.
- Capture tools only, no killing weapons: net gun, candy-cane clamps (placed traps), bait, the Toot Tap (corks a bloated unicorn; it pops after a warning; net and tie it before the pop to keep a small fuel canister), and late in the game the Elder harness. Using the wrong tool sets off a balloon rocket.
- Catching (owner-confirmed 2026-12-07):
  - Awareness: unicorns notice by noise (running makes a noise ring, walking is quiet) and sight (a cone ahead); sneaking up from behind works; a "!" tell (at least 0.4 s) before they bolt.
  - Net gun: a hit gives a tangle window. Rarer colours break free sooner; big types need 2 nets. Nets are limited per trip (upgrade: Horn-Shrapnel), refilled at the barn or a pickup post; a net that catches is spent, a missed net lands and can be picked up.
  - Clamps: placed on a unicorn's trail or used by herding it into them (it flees away from the player). Rarer colours dodge unbaited clamps. Clamps can be picked back up.
  - Bait, one kettle item with two uses: drop a portion (about 30 s; raises the odds a matching colour or trait comes, and it stands eating) or throw a handful (a portion splits into a few; a unicorn that sees it walks over and eats about 3 s). Wary unicorns ignore bait.
  - Tie: tap-mash to fill a struggle meter that the unicorn's struggle drains; rarer and bigger unicorns drain faster. No hold alternative (owner decision). Mashing does not pause the window.
  - During the tie it may fire a gas jet after a 0.4 s tell: stop mashing and dodge, or take the effect.
  - Break free: if the window ends first, it bolts and stays wary for a while (ignores bait, dodges unbaited clamps).
  - Bloated unicorns: a net or clamp sets off the balloon rocket. Cork it with the Toot Tap first, then net and tie before the cork pops to keep the fuel canister.
  - All timings, counts and drain rates live in CONFIG.
- Gas effects: launch (a knockdown), smear (a few seconds, no pip), reverse (a few seconds, no pip, can be switched off in settings). Each has its own tell of at least 0.4 s.
- Failure: a knockdown makes you drop your catch. Three knockdown pips per trip; the third knockdown is a faint (wake in the barn, lose the cargo). Pips refill at the barn or a pickup post.
- Haul cart with an upgradeable capacity; pickup posts unlock later.
- Controls: desktop WASD and mouse; phone twin sticks with aim assist and 44 px touch targets.

## 6. Unicorns
- Roster: 5 types per biome, each with its own silhouette, plus the Elder Mega-Unicorns. Colour is a separate layer, so any type can come in any colour.
- Colour rarity (body felt), commonest first: red, orange, yellow, green, blue, indigo, violet, then pink, black and bone-white (equal), silver, gold. Rarer pays more at harvest and bounties and flees a little sooner (capped at 1.4×). Rarity pips make it readable without colour.
- Traits: 25+ in total, up to 3 per unicorn. Wild-only traits and off-rainbow colours are first obtained from wild catches. Trait fade: a rising chance per bred generation, shown on the breed screen; crossing in a wild catch restores the line. A foal takes one parent's colour; rare colours can fade too.
- Elders: the harvest jackpot. Caught with the harness and a rodeo wrestle.

## 7. Barn
- Pens hold 2 unicorns, each in one mode: tap (Toot Tap fuel), trim (horn regrowth for Horn-Shrapnel) or breed. The ranch starts with 4 pens; bought pens extend the row east of the barn (owner grill 2026-12-07 22:00). Pen count is upgradeable.
- Feeding: a hungry pen stops producing. If it stays hungry during play, a unicorn can escape after a warning (hungry icon, then a rattling gate); escapees run to unlocked biomes and can be recaught. Nothing is ever lost while the game is closed. Pickup posts hold 2 caught unicorns each (drop off, fetch later with the cart, later by workers) and get hungry the same way, with the same timers; the warning also flashes the HUD edge ping and the post's minimap dot; feeding them or fetching them fixes it (owner grill 2026-12-07 22:00).
- Harvester look (approved 2026-12-07): a cheerful carnival machine about twice a unicorn's height: candy stripes, bulb lights, a smiling face whose eyes watch the intake, a tunnel-of-fun mouth with strip curtains, a glass dome showing candy organs, a chute spilling debris. Unicorns ride a raised conveyor into the mouth. Tap pens show a brass cork, a hose and a glass tank of layered Rainbow Fuel with a gauge.
- Harvester: a piñata pop with one pop-tap timing bonus that can be skipped after the first harvest. The action button means the pop tap only while the bar sweeps. The pop throws all three resources out as debris in one burst; they count only once collected (walk near it, magnet pull; pieces past the debris pool bank at once, never lost), and the harvester runs slower until the floor is clean. The conveyor carries one unicorn at a time; a harvester upgrade (Fuel line) raises it. A catch that doesn't fit the pens waits at the intake and pops only when the player sends it (owner grill 2026-12-07 22:00).
- Workers, bought once: the goblin janitor first, upgraded in four tiers that look more menacing each time (T1 Sweeper, T2 Mopper, T3 Scrubber, T4 Disposer: taller, more hunched, narrower then glowing eyes, more teeth, bigger tools, more candy stains). Workers can feed pens, tend plots, trim horns, fetch from posts and mix bait at the kettle (weaker bait than hand-mixed). Never the harvester.
- Candy crops: impossible sugar-and-spice plants (toffee plants, jelly-bean stalks) grown in bait plots and found wild. Sweets lure a colour, spices lure a trait, and both feed the pens. Rare candies grow wild only in deeper biomes; once found, their seeds can be farmed slowly.
- Candy kettle: mix one sweet and an optional spice into bait. Hand-mixing is the better choice (one timing tap); bait raises the odds but never guarantees.
- Away progress: breeding, tap fuel, horn regrowth and crop growth continue while the game is closed, up to a cap (about 8 h), gains only (ADR 0002).

### Crop list (owner-confirmed 2026-12-07)
Sweets, one per rarity colour (lure that colour). Frosting Meadows: Cherry Gumdrop Bush (red), Taffy Vine (orange), Lemon Drop Shrub (yellow), Sour Apple Jelly-Bean Stalk (green), Blue Raspberry Rock-Candy Reed (blue), Bilberry Bonbon Tree (indigo), Violet Cream Bulb (violet). Wild only in deeper rings at first: Bubblegum Blossom (pink, Syrup Bog), Marshmallow Mushroom (bone-white, Syrup Bog; grows in little bone shapes, a rare wrong detail), Black Licorice Root (black, Rock-Candy Caverns), Dragee Pod (silver, Rock-Candy Caverns), Honeycomb Hive-Plant (gold, Cake Volcano).
Spice families (lure a trait group; one variant per trait once the roster is set): Fizz, Sherbet Root (gas traits); Heat, Cinnamon Fire Pepper (speed); Spike, Clove Thorn (horn); Swirl, Star-Anise Swirl (coat); Puff, Ginger Puffball (size); Hush, Cardamom Hush Pod (temperament); Glow, Saffron Spark (rare traits, Cake Volcano only).
Not bait (owner: not all crops are bait): Cotton Candy Grass (everyday pen feed), Sprinkle Clover (fertiliser, faster plots), Nougat Pumpkin (pen treat, delays hungry-pen escapes), Soda Bean (tap pens make more fuel), Rock-Candy Carrot (faster horn regrowth), Love-Heart Melon (shorter breeding time; trait fade unchanged), Peppermint Leaf (eaten in the field, refills one knockdown pip; also wild), Gobstopper Gourd (worker snack, faster for a while), Popping Corn (fed before a harvest: bigger pop, more yield, more debris).

## 8. Economy
- Upgrade shop (owner 2026-12-07): a counter in the barn run by a cocolito, a chocolate truffle shopkeeper in a pink paper cup who speaks only in the Company notice voice. Approved 2026-12-07 (`art/chibi-folk/chibi_cocolito.py`, 8 directions).
- The three harvest resources are the only currency, one upgrade line each: Liquid Rainbow Fuel (cart, harvester), Sparkle-Steaks (bait, workers, pens, plots), Horn-Shrapnel (gear, capture tools).
- One kill, two sustain (ADR 0004): fuel and shrapnel come from live unicorns; steaks only from a harvest.
- Bounties pay resources for wild-caught unicorns, often with set traits or colours.

## 9. Progression and ending
- Long-term goal: fill the trait book. The first Elder harvest rolls the credits (the Elder ending); play continues afterwards.
- Guided first trip with the old poacher; short prompts at each new step; can be skipped on a new save.

## 10. Art (ADR 0005)
- Camera split (owner decision 2026-12-07): the ground is drawn straight down, characters and props are rendered upright at a 10 degree pitch so they stand and walk instead of lying on the ground. Calm ground (low busyness) and contact shadows keep them seated in the world.
- Felt Plush Chibi style, approved round 5: chibi stuffed-felt unicorns, rainbow yarn, gold-spiral horn, half-lidded plush eye, darker edge-stitch dashes, embroidered butcher cut-line. 64 px frames, 8 directions, rendered from 3D parts models, each frame with a normal map and a material map.
- Desktop: palette-ramp lighting (owner-confirmed). Phone: baked tones. Colour variants are ramp swaps.
- Source: `art/felt-plush-chibi/` in this repo and Felt-Plush-Chibi-style.zip (owner's copy).
- Land: glossy candy around the felt unicorns, so the toys stand out by material. Approved 2026-12-07 as the round 2 meadow and ranch scenes (`art/scenes/`).
- Approved 2026-12-07: unicorn and rancher at 10 degrees, ranch scene, harvester, goblin janitor tiers (`art/chibi-folk/chibi_goblin.py`, 8 directions each).

## 11. Audio
Generated in code. Sunny farm tunes, slightly detuned. Wet-brass farts, with every gameplay-critical sound carrying a 1–4 kHz layer. Tap to begin unlocks audio. Details deferred.

## 12. Prototype scope (owner decision 2026-12-07: "add everything settled")
Box-and-shape art (the approved sprite only where it proves something), all settled systems, built in numbered batches. Each batch ends playable and passes the performance gate. This is larger than rule 1's cheap loop test; the loop is playable from batch 2.
1. Foundation: scene, CONFIG, fixed-step loop, seamless chunk streaming (meadow and bog rings), movement and controls (desktop and touch), autosave, static check plus bot perf test.
2. Hunt: unicorn wander and flee (noise and sight awareness, wary state), coloured trails, track ping and pips, net gun with tangle window, clamps, bait drop and throw, tap-mash tie with struggle meter, gas jets with tells and effects, knockdown, pips, faint, haul cart, pickup posts.
3. Barn: pens and modes, feeding, hungry pens and escapes, breeding with traits, colours, fade odds, harvester with pop tap and debris, resources, upgrades (waders), bounty board. Owner decisions 2026-12-07:
   - Split: 3a pens, delivery into pens, harvester with pop tap and debris, resources; 3b feeding, hungry pens and escapes, upgrade counter, deep mud and waders, bounty board; 3c breeding with traits, colours and fade odds.
   - 3b split (stated 2026-12-08, one scope per batch): 3b.1 feeding, hungry pens and posts, escapes; 3b.2 upgrade counter, waders and toffee mud, more pens, conveyor capacity; 3b.3 bounty board and yield tuning with counter prices by bot runs.
   - 3a.1 (owner grill 2026-12-07 22:00): 3a rework before 3b: debris is the pay, action-button gating, posts hold unicorns, posts on the minimap, pens-full icon (no words), 4 starting pens, overflow waits at the intake, clearance 14 m / 24 m. Post hunger and the conveyor upgrade come with 3b.
   - Traits: 7 placeholder traits, one per spice family (Fizz, Heat, Spike, Swirl, Puff, Hush, Glow), each with a small real effect; Heat, Hush, Fizz and Puff carry the race stats (section 13). They are swapped for the real 25+ list later.
   - Pen modes: breed only in batch 3; the mode switch is built now, tap and trim join in batch 4.
   - Feed: a free feed bin at the barn that refills slowly (stand-in for Cotton Candy Grass until crops in batch 4); the player carries feed to a pen with the action button.
   - Deep mud and waders now: toffee mud pools in the bog slow the player to a crawl; waders are the first upgrade at the counter.
4. Sustain and crops: Toot Tap (pens and field), horn trim, candy crops, plots, wild patches, kettle (hand and worker), workers, away progress.
   - Split (stated 2026-12-08, one scope per batch): 4a tap and trim pen modes; 4b Toot Tap in the field (bloated unicorns, balloon rocket, cork, fuel canister); 4c candy crops, plots and wild patches (Cotton Candy Grass replaces the feed bin); 4d candy kettle; 4e workers (goblin janitor); 4f away progress (ADR 0002, breeding included).
   - Horn trim action, batch 4b.1 after 4b (owner grill 2026-12-08): each unicorn in a trim pen holds one grown horn and stops regrowing until it is trimmed; a hand trim is one trim tap per grown horn, the same sweep as the pop tap (hit x1.5, miss the plain amount); the box hops and a horn chip flies (the real gag at the art pass); a worker's trim (4e) pays the plain amount. Replaces the 4a bin (items 47 and 50). Built 2026-12-08; stated assumptions in section 14, items 60 to 66.
   - 4c split (stated 2026-12-08, one scope per batch): 4c.1 crops held as counts, wild patches in the meadow and bog, plots west of the barn, Cotton Candy Grass as the only pen feed (the free bin refill goes); 4c.2 the non-bait crops' effects (Sprinkle Clover, Nougat Pumpkin, Soda Bean, Rock-Candy Carrot, Love-Heart Melon, Peppermint Leaf, Gobstopper Gourd, Popping Corn) and plots bought at the counter; 4c.3 the econ bot keeps pens (breed, tap, trim), feeds them grass and tends plots, then one econ run and tuning. Sweets and spices wait for the kettle (4d). 4c.1 built 2026-12-08; stated assumptions items 67 to 75. 4c.2 built 2026-12-08 (owner "go" on the design note); stated assumptions items 76 to 86.
5. Outer rings: caverns (cutaway, ricochet), Flatulon (crater stamps, Elder harness and rodeo), trait book, Elder ending, guided first trip.

## 13. Deferred
Art for the other unicorn types, the player and the props (after the loop is approved); animation (Mesh2Motion horse rig); other sprite sizes; audio details; the bog's toxic fog; Elder and type designs; the 25+ trait list.

### Racecourse (owner grill 2026-12-07; designed, built after batch 4)
- Purpose: a paying job for kept unicorns. Pays Liquid Rainbow Fuel and Horn-Shrapnel only, never Sparkle-Steaks (ADR 0004 holds); gives speed traits a use.
- Two modes. Ride your own unicorn: pays less, steady. Bet on rival ranchers' unicorns: volatile. You never bet on your own unicorns.
- Betting: stake and win Fuel or Horn-Shrapnel, with a house edge (average return about 0.9x), so betting is a sink over time; long odds pay big.
- Riding: free steering with the move stick, no lanes. A buck is a sideways shove shown at least 0.4 s ahead (the Elder rodeo's buck and tell, built once); counter it by steering against it. The action button fires the fart boost. Bumps with rivals are slapstick.
- Race stats: Heat (speed), Hush (how often it bucks), Fizz (boost power), Puff (bump weight). Colour rarity has no effect on racing.
- Rivals: faceless, wordless rival ranchers on generated unicorns, scaled to the player's best racer; they carry the industry satire.
- Location: a candy racecourse in Frosting Meadows near the barn, part of the seamless world (ADR 0001); the camera pulls back for a race.
- Wear: each race adds wear. A worn-out racer can no longer race but can still breed, tap or trim; the harvester is where it ends up. Nothing dies on the track (tone guardrail).
- Pay: first place pays about a third of the Fuel and Horn-Shrapnel that harvesting the same unicorn would give; lower places get a small appearance fee. Numbers in CONFIG, tuned by bot runs.
- Race meets: every 10 minutes of play time (the clock stops while the game is closed), with a bell and a HUD ping 60 s ahead. A meet is two bet races, then one ride race, about 3 minutes; you ride only if you are at the start gate with a rested racer. A missed meet costs nothing; its results are posted on the tote board.
- Race length: 45 to 60 s, two laps.
- Unlock: bought at the upgrade counter with Sparkle-Steaks after the bog opens, sold with a Company notice.

## 14. Assumptions (owner-confirmed 2026-12-07; any can be overruled)
1. Every sprite has the same on-screen pixel size, no rotation, and snaps to the pixel grid.
2. The harness clips on only after the Elder's big blast. Rodeo: lean against each buck (each signalled at least 0.4 s ahead); being thrown off is a knockdown.
3. Missing the pop tap gives the normal yield.
4. Workers beyond the janitor unlock after the bog, as a large one-time cost.
5. Piñata pieces follow scripted arcs, using pooled sprites, with no physics library.
6. The cave lantern is one of the 2–3 real lights; crystals use emissive cards.
7. Extra pens and plots cost Sparkle-Steaks.
8. Escapees run only to unlocked biomes and show on the track ping.
9. Hand-mixing at the kettle is one timing tap; a kettle worker makes average bait.
10. The approved lilac sample is the violet tier.
11. The title is "Prismatic Rancher: Guts & Glitter"; the mentor keeps the name "old poacher".
12. Pop tap: one 1.2 s sweep, sweet zone 0.6–0.8, hit ×1.5; the first harvest ever waits for the tap, later ones pop plain after one sweep. Yields (Fuel 2+s, Steaks 4+2s, Shrapnel 1+ceil(s/2), big ×2) are placeholders, tuned with the counter prices in 3b.
13. Props stay 14 m and unicorn spawns 24 m from the barn centre; props that would land on the yard are skipped and spawns inside it are pushed out.
14. A unicorn waiting at the harvester intake never gets hungry or escapes.
15. Minimap: no tap or zoom, range 60 m; wild unicorns never shown.
16. (3a.1, stated, not yet confirmed) The harvester intake holds 2 waiting unicorns, opened like a pen (stand at it: Harvest per slot, keys 1 and 2); a catch that fits neither the pens nor the intake stays in the cart. Up to 6 pens fit the yard.
17. (3a.1, stated) Post panel: stand at a post; each of its 2 slots shows Fetch (into the cart, if it has room) or Drop (the newest cart catch). A faint loses only the cart, never post-held unicorns.
18. (3a.1, stated) Each pop's debris pieces split its three yields: every resource gets at least one piece, the rest go where a piece would carry the most; pieces are coloured by resource (blue Fuel, pink Steaks, grey Shrapnel). Debris saved by 3a carries no pay (it was banked at the pop).
19. (3a.1, stated) The pens-full icon is a red fence badge on the cart counter, shown while catches ride in the cart and every pen is full.
20. (3b.1, stated) Hunger, in play time only: a pen or post that holds a unicorn stays fed 240 s, then is hungry 60 s (yellow marker above it), then rattles 20 s (red shaking marker, the pen fence shakes: the escape tell), then one unicorn escapes. A pen of two then starts hungry again. Empty pens and posts are always fed. Hungry pens produce nothing (production comes with 3c and batch 4).
21. (3b.1, stated) Feed bin beside the barn door: 4 portions, refills 1 per 30 s; the player carries up to 2; the action takes one at the bin and gives one at a pen gate or post panel; a pen or post takes feed only at half its food or less, otherwise the press fires a net.
22. (3b.1, stated) An escapee is a wary wild unicorn of the same colour and size, starting at the pen gate or post; if the player is over 56 m away it appears 56 m from the player toward the pen, so it is not despawned at once. With the unicorn pool full the escape waits; a catch is never silently lost.
23. (3b.1, stated) A hungry or rattling post out of view shows a flashing tan square at the screen edge pointing to it; its minimap dots blink twice a second.
24. (3b.1, stated) The feed bin and hungry markers are box placeholders until the art pass.
25. (3b.2, stated) The upgrade counter stands beside the barn door across from the feed bin (cocolito as a box until the art pass). Stand at it: a panel lists the three items with price swatches in the resource's colour; tap or press 1, 2, 3. A purchase shows its Company notice card for 4 s.
26. (3b.3, tuned by econ bot runs; 3b.2 had 8, 12 +4, 20) Prices: waders 20 Horn-Shrapnel; a pen 240 Sparkle-Steaks, +60 for each pen past the starting 4, up to 6 pens; belt +1 for 90 Rainbow Fuel (2 on the belt at most). Yields unchanged (item 12).
27. (3b.2, stated) Belt capacity 2 means the rider plus one unicorn waiting at the belt start; the waiting one starts its ride when the rider pops. Each still needs its own send.
28. (3b.2, stated) Toffee mud: 10 fixed pools in Syrup Bog (radius 8 to 12 m), clear of the posts; walking in one is a quarter of normal speed, with waders three quarters. Only the player is slowed.
29. (3b.2, stated) Company notice lines (new, tone brief voice, 2 lines each): waders "Toffee-proof to the hip! / The best stock hides in the sticky bits."; belt "Twice the riders, half the waiting! / Our harvester loves a crowd."; pens use the locked line "More pens, more friends! Every one a future steak."
30. (3b.2, stated) Spending: the ledger rule is resources plus spending never go down; spending is saved with the ranch.
31. (3b.3, stated) Bounty board beside the barn, west of the feed bin (box placeholder). 3 bounties open at once, each a different colour, weighted toward meadow and bog colours (commonest red asked for less). Pay: Rainbow Fuel 4 + 2 per rarity step or Horn-Shrapnel 2 + 1 per step, an even chance; a big type pays double; never steaks (ADR 0004).
32. (3b.3, stated) Stand at the board: a panel lists the rows (asked colour with its rarity pip, pay swatch in the resource colour, Hand in / None here / Soon); tap or press 1, 2, 3. A hand-in takes a matching unicorn from the cart first, then the intake, then the pens.
33. (3b.3, stated) An open bounty lasts 480 s of play; its swatch blinks in the last 60 s (the tell); a filled or closed row stays empty 90 s, then opens a new colour. Play time only.
34. (3b.3, stated) Every unicorn counts as wild-caught until breeding (3c), which must mark foals and keep them off the board.
35. (3b.3, stated) Company notice on a hand-in, 3 s: "Bounty filled, payment sent! / The Company always pays its partners."
36. (3c, stated) Breed clock, play time only: a breed pen holding two fed unicorns makes one foal every 300 s. Hungry or rattling pauses the clock (no reset); one unicorn alone never breeds (its clock is back to 0). Breeding while the game is closed waits for batch 4 (ADR 0002).
37. (3c, stated) A foal goes to the first free pen slot (never the intake). With none free, its pen holds it (a small box in the middle of the pen; the bar on the pen panel turns full and yellow) and does not breed again until the foal moves into a slot that opens. Never lost.
38. (3c, stated) Colour: one parent's, an even chance. Pink and rarer can fade one rarity step at the fade odds (black and bone-white share a step, so both fade to pink).
39. (3c, stated) Size: one parent's, an even chance.
40. (3c, stated) Traits: wild unicorns carry 0, 1 or 2 traits (55/33/12%); Glow is wild-only and bog-only in the prototype, a low chance. A foal inherits each parent trait at 50% (a trait both carry: 75%), each inherited trait can then fade (be lost) at the fade odds; at most 3 traits, extras dropped at random.
41. (3c, stated) Generation: a wild catch is 0; a foal is the lower parent generation + 1, so crossing in a wild catch restores the line. Fade odds = 8% x the foal's generation, capped at 60%.
42. (3c, stated) Placeholder trait effects (Heat, Hush, Fizz and Puff also carry the race stats later): Heat moves 10% faster, inside the 1.4x rarity cap; Hush makes the tie struggle drain 15% slower; Fizz brings tie gas jets sooner (gaps x0.8) and +1 Rainbow Fuel at harvest; Puff +2 Sparkle-Steaks; Spike +1 Horn-Shrapnel; Swirl drops its trail marks closer together (gap x0.6, a denser trail); Glow multiplies every harvest yield by 1.25, rounded up.
43. (3c, stated) Pen panel, wordless: per row the colour swatch with its rarity pip, trait marks (one shape per family: Fizz circle, Heat triangle, Spike diamond, Swirl ring, Puff dot, Hush down-triangle, Glow star) and a generation badge on bred ones; a breed bar (grey when the pen cannot breed) and the next foal's fade odds as a percent beside a half-circle mark. The mode row shows Breed lit, Tap and Trim greyed until batch 4. The intake panel shows trait marks too.
44. (3c, stated) Foals carry a bred mark: a white dot on the panel swatch (pens, intake, posts). No mark above the box in the world (no extra draw call until the art pass). The bounty board skips bred unicorns wherever they are (cart, intake, pens), so a bred match shows None here; an escaped foal recaught stays bred.
45. (3c, stated) Save v9: every unicorn in the cart, posts, pens, intake and on the conveyor keeps its gene; pens keep breed clocks and held foals. v8 migrates: no traits, generation 0, wild, clocks at 0. A saved gene that does not make sense (stray bits, 4+ traits, bred at generation 0) is read as a plain wild unicorn.
46. (4a, stated) Tap pen: each fed unicorn fills the pen's tank with Rainbow Fuel, one drip per 120 s of play. A tank holds 10; a full tank stops the pen. One unicorn alone taps (unlike breeding).
47. (4a, stated; replaced in 4b.1 by the horn trim action, section 12) Trim pen: each fed unicorn regrows its horn in 180 s of play; every grown horn drops Horn-Shrapnel in the pen's bin. A bin holds 6; a full bin stops the pen.
48. (4a, stated) Per drip or horn: 1; 2 from blue to pink; 3 for black, bone-white, silver and gold. Fizz +1 Fuel per drip, Spike +1 Shrapnel per horn, a big type x2; other traits do nothing here. Placeholders, tuned when Fuel and Shrapnel get sinks.
49. (4a, stated) Hungry or rattling pauses the clocks (no reset); an emptied slot's clock is 0; tap and trim pens never breed. Play time only; away progress comes in 4f.
50. (4a, stated; for trim pens replaced in 4b.1, items 61 and 62) Collect: at a tap or trim pen the panel's third row shows the tank or bin (a swatch in the resource colour with the amount) and Collect (tap or key 3). It banks straight into the resources, no debris (debris stays the pop's pay). An empty store shows Empty, greyed. Key 3 still does nothing at the intake and posts.
51. (4a, stated) The mode switches any time at the pen panel: a switch banks what the store holds and restarts the tap or trim clocks; the breed clock keeps its time; a held foal stays held in any mode. The pen bar shows the slot nearest its next drip or horn (full and yellow while the store is full, grey while it cannot produce). No world mark for the tank or bin until the art pass (no extra draw call).
52. (4a, stated) Save v10: stores and clocks are saved; v9 migrates with empty stores and clocks at 0. Bad saved values are clamped; a breed pen holds no store.
53. (4b, stated) Bloated unicorns: 12% of natural wild spawns, meadow and bog. A bloated unicorn waddles at 0.75 of its wander and flee speeds and is drawn as a wider box (the always-visible tell that a net or clamp is the wrong tool). Escapees, unicorns dropped from the cart and foals are never bloated; a tied one is flat in the cart.
54. (4b, stated) Balloon rocket: a net or clamp on a bloated, uncorked unicorn launches it straight away from the player at 22 m/s for 1.2 s (about 26 m, arcing up), then it stands dazed 2 s and flees wary. It stays bloated. The net is spent; the clamp is left sprung, to be picked back up.
55. (4b, stated) The Toot Tap is the fourth tool (key T, phone button left of the clamp button): 3 corks per trip, refilled with the nets at the barn and at pickup posts. It corks the nearest bloated unicorn within 2.2 m of its body; out of reach, or on a flat or corked unicorn, it does nothing and uses no cork. Corking does not startle it by itself.
56. (4b, stated) A cork holds 14 s of play. A corked unicorn takes nets and clamps as normal. In the cork's last 3 s the box shakes (the tell), then the cork pops: the balloon rocket (item 54), also from a net or a clamp's hold. A brass cube on its back shows the cork (placeholder).
57. (4b, stated) A corked unicorn tied before the pop gives a fuel canister: 3 Rainbow Fuel, a big type 6. Canisters ride in the cart (a blue can with the count on the cart row), bank as Rainbow Fuel when the cart reaches the barn (whether or not the unicorns fit the pens), and are lost in a faint. A knockdown does not drop them.
58. (4b, stated) The econ bot does not use the Toot Tap and nets bloated unicorns like any other; the economy run waits for 4c (owner grill 2026-12-08).
59. (4b, stated) Save v11: corks and canisters are saved with the hunt; v10 migrates with 3 corks and no canisters. Wild unicorns are not saved (as before).
60. (4b.1, stated) Grown horn: each fed unicorn in a trim pen grows one horn in 180 s of play and holds it; its clock stops until the horn is trimmed. One unicorn alone grows. Hunger and the pause menu stop the clocks (no reset), as in 4a. Grown horns are drawn as a larger gold cone on the unicorn's own horn (one instanced mesh with the chips, hidden when none). A trim pen holds no store.
61. (4b.1, stated) Trim tap: at an owned trim pen holding a grown horn, the pen panel's third row shows the grown-horn count (Horn-Shrapnel colour) and Trim; the marker sweeps across the button (1.2 s, sweet zone 0.6 to 0.8, as the pop tap) and repeats until tapped. No tap, no trim: automatic trims are the worker's job (4e). Key 3 or a tap on Trim trims the pen's first grown horn: inside the zone x1.5 rounded half up (1 to 2, 2 to 3, 3 to 5), outside the plain amount (item 48). It banks straight into Horn-Shrapnel and saves; the sweep restarts for the next horn. The action button is not used (at a pen it carries feed).
62. (4b.1, stated) No grown horn yet: the third row shows Growing, greyed, and no sweep. The pen bar shows the unicorn nearest its next horn, full and yellow while every unicorn holds a grown horn, grey while hungry. A hungry pen's grown horns can still be trimmed.
63. (4b.1, stated) Trim gag (placeholder until the art pass): the trimmed box hops 0.6 m for 0.35 s and a horn chip flies forward and up for 0.7 s from a fixed pool of 4 (the oldest reused).
64. (4b.1, stated) A unicorn that leaves a trim pen (sent to the harvester, escaped) takes its grown horn, unpaid. Switching a trim pen to another mode banks its grown horns at the plain amount (as 4a banked the bin); switching into trim starts the clocks at 0.
65. (4b.1, stated) Save v12: grown horns are saved per slot; a horn on an empty slot, a breed or tap pen or an unowned pen is dropped on load. v11 migrates: a trim pen's bin is banked as Horn-Shrapnel (at most 6), no horns grown, clocks kept.
66. (4b.1, stated) The econ bot never keeps pens (it harvests everything), so it never trims; trim yields stay untuned until Fuel and Shrapnel get sinks (as item 48).
67. (4c.1, stated) Crops are held as counts per crop (all 28 of the crop list). A crop is found the first time a wild patch of it is picked; Cotton Candy Grass is found from the start. Only found crops can be sown. No crop book yet: the plot panel shows the count of the crop it would sow.
68. (4c.1, stated) Wild patches: each crop that grows wild in Frosting Meadows or Syrup Bog has 2 patches (grass 4), 50 in all, at fixed spots placed once on a golden-angle spiral in its ring (meadow 40 to 160 units from the barn, bog 165 to 310), at least 6 units from toffee pools and posts. Caverns and volcano crops (Black Licorice Root, Dragee Pod, Honeycomb Hive-Plant, Saffron Spark) have none until batch 5. Ring per crop: sweets as in section 7; spices: Sherbet, Cinnamon, Star-Anise and Ginger in the meadow, Clove and Cardamom in the bog; non-bait: Sprinkle Clover, Nougat Pumpkin, Peppermint Leaf and Popping Corn in the meadow, Soda Bean, Rock-Candy Carrot, Love-Heart Melon and Gobstopper Gourd in the bog.
69. (4c.1, stated) Picking: the action picks the nearest ripe patch within 1.6 m (after the pop tap and feed, before the net; the action button turns pink with a leaf shape). It banks 2 portions (grass 3) at once, like debris pay, and the patch regrows in 240 s of play (shown small and soil-brown meanwhile).
70. (4c.1, stated) Plots: 4 soil squares west of the barn (centres x -9.5, -13.5, -17.5, -21.5, z -1.5), free to sow. Stand at a plot's front: row 1 shows the crop it would sow (colour, count held, name; tap or key 1 for the next found crop), row 2 the crop growing and Harvest, Plant, Replant (swap a growing crop, growth lost) or Growing, greyed (tap or key 2). The bar shows growth, full and yellow when ripe, grey when empty. Buying more plots comes in 4c.2.
71. (4c.1, stated) Growth in play time only: grass ripens in 120 s for 3 portions, every other crop in 300 s for 2. A ripe crop waits; a harvest banks it and sows the chosen crop again. Placeholders, tuned in 4c.3.
72. (4c.1, stated) Feed: the barn's feed bin holds the grass count (no free refill); the action takes one portion there as before. Grass is the only pen feed for now (section 7 also lets sweets and spices feed pens; not built, to keep them for bait). A new run starts with 6 grass and plots 1 and 2 sown with grass.
73. (4c.1, stated) Crops are drawn as five-sided sprouts in the crop's colour (one instanced mesh for patches and plot crops, its size showing growth), soil as one merged mesh: 2 draw calls. Plots are not on the minimap yet.
74. (4c.1, stated) The pen panel is capped at 240 px wide so long crop names wrap (measured: at phone portrait 390x844 the plot panel reached x 346 and hit the minimap at 262; capped, it ends at 248).
75. (4c.1, stated) Save v13: crop counts, found crops, plots and patch clocks. v12 migrates: its bin portions (0 to 4) become grass, plots 1 and 2 sown with grass, every patch ripe; saves without feed state get 6 grass. Bad values are clamped; a plot of an unfound crop is empty.
76. (4c.2, stated 2026-12-08, owner "go") Treat row: the pen, post and intake panels get a fourth row (key 4 or a tap on its button): the treat's colour and the count held, a badge with the charges the pen holds, and Give (Load / Loaded for Popping Corn), greyed when it cannot be given. A fed pen offers its mode's treat (breed Love-Heart Melon, tap Soda Bean, trim Rock-Candy Carrot); a hungry or rattling pen or post offers Nougat Pumpkin instead; a fed post has no treat row. Charges stay with the pen through mode switches and work only in their mode. Short screens (max height 430 px) put the store row and the treat row side by side (measured: stacked, a tap pen's panel ended at 406 of 390).
77. (4c.2, stated) Love-Heart Melon: one melon makes the pen's next foal at twice the clock speed (150 s from empty); a pen holds at most 3. Fade odds unchanged.
78. (4c.2, stated) Soda Bean: +1 Rainbow Fuel on each of the tap pen's next 5 drips; a pen holds at most 10 (a bean that would pass it cannot be given). A drip cut by a full tank still uses its bonus.
79. (4c.2, stated) Rock-Candy Carrot: the trim pen's next 3 horns grow at twice the speed (90 s from empty); a pen holds at most 6.
80. (4c.2, stated) Nougat Pumpkin: a hungry or rattling pen or post goes back to the start of its hungry time (60 s hungry, then the 20 s rattle again), so the escape comes up to 80 s later per pumpkin; it is not feed (it still produces nothing). Not givable in the moment hunger starts (nothing to undo).
81. (4c.2, stated) Sprinkle Clover: the plot panel's third row (clover count, Fertilise, key 3) cuts half the time left on the growing crop, once per growth (marked, cleared on a sow); greyed on an empty or ripe plot.
82. (4c.2, stated) Peppermint Leaf: key H (Q is the clamp) or a leaf button on phone (right 176, bottom 92, above the Toot Tap button), shown only while a knockdown pip is missing and a leaf is held, eats one: one pip back. Not while knocked down.
83. (4c.2, stated) Popping Corn: at the intake panel, Load (key 4) loads one; the next pop's yields are x1.5 rounded up each and its debris pieces x1.5 rounded up (still at most one piece per resource unit). One loaded at a time; it stays (and saves) until a pop.
84. (4c.2, stated) Gobstopper Gourd: picked and sown as any crop; no effect until workers (4e).
85. (4c.2, stated) Plots at the counter: a fourth item (key 4), 120 Sparkle-Steaks plus 40 for each plot past the starting 4, up to 8; the row runs west every 4 units (plot 8 at x -37.5; the yard box reaches x -41). Company notice (new line, tone brief voice): "More soil, more sugar! / A well-fed herd pops bigger." Prices are placeholders, tuned in 4c.3.
86. (4c.2, stated) Save v14: treat charges per pen, the loaded corn, plots owned, clover marks. v13 migrates with 4 plots and none of the rest. Bad values are clamped (charges to their caps, plots 4 to 8, a mark only on a sown plot).
