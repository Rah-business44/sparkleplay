# Complete adventure inventory

Extracted from the actual `data/words.js` and `data/adventures.js`, plus V7 mechanics. There are 25 Word Adventures and five Letter Sound Adventures. The welcome HTML still says V3 / 25 worlds; this is stale copy, not the full catalog. No additional playable adventures were inferred from unused legacy modules.

## Shared Word Adventure teaching sequence

Every word retains individual-sound pass → cumulative blending pass/review → picture recognition → its authored mini-game → interactive finale → stars and next word. Sessions use five rotating words. Required assets are gated by the shipped inventory. `inventories/word-adventures.json` contains every descriptor, phoneme path, blend path, picture choice and required asset; `inventories/assets.json` contains actual shipped file hashes.

| ID | Adventure | Engine | Configured successes | Sound tiles | Scene / finale |
| --- | --- | --- | --- | --- | --- |
| CAT | Yarn party | moving-tap | 5 | c · a · t | `assets/scenes/cat.svg` / Ring the bell! |
| PIG | Piggy splash park | tap-pop | 5 | p · i · g | `assets/scenes/pig.svg` / Give piggy a shower! |
| SUN | Sunshine rescue | swipe-clean | 4 | s · u · n | `assets/scenes/sun.svg` / Wake the rainbow! |
| DOG | Puppy fetch festival | launcher | 4 | d · o · g | `assets/scenes/dog.svg` / Give puppy a high-five! |
| BUG | Blooming garden trail | maze | 4 | b · u · g | `assets/scenes/bug.svg` / Open the giant flower! |
| BAT | Firefly night flight | catcher | 5 | b · a · t | `assets/scenes/bat.svg` / Light up the night! |
| HAT | Starlight magic show | launcher | 4 | h · a · t | `assets/scenes/hat.svg` / Do a magic trick! |
| MAT | Toy tidy adventure | maze | 4 | m · a · t | `assets/scenes/mat.svg` / Bounce on the mat! |
| BAG | Apple orchard picnic | catcher | 5 | b · a · g | `assets/scenes/bag.svg` / Open the picnic! |
| CAP | Designer’s patch parade | decorate-select | 3 | c · a · p | `assets/scenes/cap.svg` / Start the fashion parade! |
| BED | Cloud pillow party | launcher | 4 | b · e · d | `assets/scenes/bed.svg` / Tuck in the stars! |
| HEN | Egg delivery garden | maze | 4 | h · e · n | `assets/scenes/hen.svg` / Hatch a little surprise! |
| PEN | Rainbow drawing studio | trail | 4 | p · e · n | `assets/scenes/pen.svg` / Bring your drawing to life! |
| WEB | Dewdrop orchestra | moving-tap | 5 | w · e · b | `assets/scenes/web.svg` / Play the sparkling web! |
| BIB | Messy picnic makeover | swipe-clean | 4 | b · i · b | `assets/scenes/bib.svg` / Pop the clean-bib bubbles! |
| PIN | Pin detective workshop | find | 5 | p · i · n | `assets/scenes/pin.svg` / Launch the pinwheel! |
| LID | Silly soup kitchen | spin-fit | 3 | l · i · d | `assets/scenes/lid.svg` / Make the soup bubble! |
| FISH | Coral bubble reef | tap-pop | 5 | f · i · sh | `assets/scenes/fish.svg` / Swim through the reef! |
| LOG | Woodland discovery | swipe-clean | 4 | l · o · g | `assets/scenes/log.svg` / Meet the forest friends! |
| MOP | Rainbow floor rescue | swipe-clean | 4 | m · o · p | `assets/scenes/mop.svg` / Slide across the shiny floor! |
| POT | Rainbow soup chef | launcher | 4 | p · o · t | `assets/scenes/pot.svg` / Stir your rainbow soup! |
| FOX | Secret woodland trail | trail | 4 | f · o · x | `assets/scenes/fox.svg` / Play woodland peekaboo! |
| CUP | Teddy’s tea party | sort-snap | 3 | c · u · p | `assets/scenes/cup.svg` / Pour the pretend tea! |
| BUS | Happy town road trip | guide-route | 4 | b · u · s | `assets/scenes/bus.svg` / Beep! Start the bus parade! |
| MUD | Dinosaur mud discovery | swipe-clean | 4 | m · u · d | `assets/scenes/mud.svg` / Find the hidden dinosaur! |

Route engine authored paths have six route stops; the configured success count is not a substitute for inspecting that path. Mini-game completion alone is not a reading assessment. Each word has three cumulative blend recordings and a complete-word recording. FISH has three sound tiles (`f`, `i`, `sh`); FOX uses `ks.mp3` for x.

## Letter Sound Adventures

| ID | Adventure | Actual mechanics and sequence | Files | Checkpoint and learning notes |
| --- | --- | --- | --- | --- |
| garden | Sound Garden | The Sleeping Garden → Floating Stones → Butterfly Valley → Butterfly Bridge → The Secret Blooming Valley. Search five buds and match their sounds in each valley; 15 recognition challenges, valley finales and guests. | `js/sound-garden.js`, `js/garden-travel.js`, `js/v7.js`; Garden art in v6 and sound-garden folders | Own detailed solved-bud/lesson or travel checkpoint; travel has no phonics scoring. |
| echo | Echo Cave | Glowing Crystal Cave → Crystal Light Path → The Underground River → Echo Door → The Secret Echo Chamber. Five forks per chapter; 15 branching sound matches and Echo Crystal finale. Choice cap 2/3/4 by chapter and available sound pool. | `js/echo-cave.js`, `js/v7.js`; six `assets/echo-cave/*.webp` | Persists trails, pool, travel and retry/support state; routes are not interchangeable with Garden progress. |
| sling | Sound Slingshot | Three rounds; hear sound, aim/release toward moving letter targets, avoid independent butterflies, recover gently and celebrate. | `js/v7-mechanics.js` sling; `v5-engine.js` physics; v6 slingshot art | Round checkpoint; aiming/hazards must not become a phonics mistake without an actual wrong-letter response. |
| catch | Meadow Letter Catch | Three rounds; listen, position basket/catch fruit carrying the target letter, handle rotten fruit/butterfly distractions, celebrate. | `js/v7-mechanics.js` catch; v7 fruit and v6 scenery | Round checkpoint; synchronize scheduled fruit and outcomes, not every basket coordinate. |
| firefly | River Rescue | Three rounds of 3/4/5 crossings; choose matching letter on lily/log/stone, wait for safe moving hazards, jump, recover after splash, reach bank. Internal ID remains firefly. | `js/v7-mechanics.js` firefly; v7 river, platforms and alligator | Round checkpoint; timing miss is separate from recognition error. Do not rename stored ID. |

All five letter games begin with M/S and can introduce A then T under the preserved V7 progression rules. The public sound-practice buttons replay the original recordings without answering. Historical files such as foundations.js and v5.js represent earlier implementations, not extra inventory entries.
