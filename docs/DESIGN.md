# BloodSurvivor

A 2D pixel-art survival game for the browser, for everyone who has the page open at once. You walk; everything else attacks by itself. The dead come from all sides, and every level you choose one of three cards.

What sets it apart: **nothing you take stands alone.** Weapons and gifts compound, as items do in The Binding of Isaac.

## How things compound

1. **Lessons.** Every weapon teaches all others something, more with every level: own the Pyre and your ravens, blades and bells burn too. Gifts do the same without attacking. All of it is one pool (`game.Traits`) that every attack reads, in its own way: "twin souls" is one more dagger, one more ray, one more raven.
2. **Reactions.** Marks on a foe meet: burn on chill bursts into steam, burn on venom explodes, a heavy blow shatters ice.
3. **Bonds.** Twenty-five pairs awaken by themselves when both halves are at level 3, and change what a weapon *does*. Those that are awake stay in sight below the weapons and gifts, and a card that leads towards one says what it would do.
4. **Awakening.** At level 10, the last, a weapon turns into its final form.
5. **Fusing.** Any two things can be made into one in a safe house, and what comes of it with a third, without end. See below.

Hits caused by other hits are weaker and pass less on (`proc`), so chains are long but end.

Six weapons and six gifts fit into a run, ten levels each, and a chain of fused things takes the place of one. When all are full, a level heals instead.

## Weapons (order of `game.Weapon` and of the icons)

| | Name | Attack | Teaches all attacks |
|---|---|---|---|
| Fang | Bone Fangs | daggers at the nearest foe | pierce |
| Stake | Heartstaker | a heavy stake at the strongest foe near you | mark: marked foes take more from everything |
| Reaper | Red Reaper | a scythe sweeps around you | bleed |
| Pyre | Pyre Flask | bottles that leave burning ground | burn |
| Rime | Rime Nova | a ring of ice splinters | chill, then freeze |
| Storm | Storm Rod | lightning from the sky | chain: hits leap to neighbours |
| Skulls | Grinning Skulls | skulls circle you | size and duration |
| Ravens | Murder of Ravens | ravens hunt from foe to foe and return | homing |
| Ray | Crimson Ray | a ray of blood through everything | critical hits |
| Bell | Grave Bell | a ring of sound pushes the dead back | echo: attacks repeat |
| Miasma | Miasma Censer | poison cloud around you | venom |
| Graves | Restless Graves | graves that burst under the dead | blasts: the slain explode |
| Drill | Grave Drill | a drill that bores slowly through all in line | armour counts for less |
| Coffin | Runaway Coffin | a coffin that bowls the dead over | force and armour |
| Bats | Bag of Bats | bats that bite whoever they find | leech |
| Piano | Falling Piano | a grand piano on somebody's head | worse critical hits, larger blasts |
| Teeth | Wind-Up Teeth | teeth that run about and chew on ankles | critical hits and bleeding |
| Goose | Angry Goose | a goose that guards you and charges | haste |
| Bread | Garlic Bread | flies out and comes back | life and healing |
| Candle | Haunted Candelabra | stands where you leave it and throws flames | duration and burn |
| Moon | Pocket Moon | circles you and pulls the dead in | size and reach |
| Hands | Helping Hands | hands that hold on to the dead | to hold a foe |
| Organ | Church Organ | notes that bounce from foe to foe | echo and bounces |
| Blunder | Blunderbone | a shotgun for bones | hits split, force |

The second dozen are the odd ones (`game/odd.blood`). They are meant to be silly to look at and in earnest to play: each has its ten steps and its last form like the others.

## Gifts (order of `game.Gift`, icons follow the weapons)

Might (Black Blood: damage), Frenzy (haste), Twins (Twin Souls: more of everything), Swell (size), Splinter (hits split), Ricochet (bounces), Volatile (Volatile Blood: the slain explode), Thirst (heals from damage), Cruelty (critical), Eye (Hunter's Eye: homing and speed), Heart (Iron Heart: life, armour), Stride (Swift Boots), Lodestone (reach and learning), Catalyst (marks stronger, reactions greater), Thorns (Bone Thorns: whoever touches you is hurt), Spite (harder the less life you have), Rage (Red Mist: harder the more of them there are), Luck (Rabbit's Foot: finds and all chances), Kin (Blood Kin: hunters close by have a share of all your lessons), Screw (Loose Screw: a hit sets off a weapon, any weapon), Spiral (Spiral Power: harder with every level risen), Grip (Iron Grip: hits hold), Clock (Stopped Clock: every ten seconds time stands still for the dead), Nine (Nine Lives: the last blow is not the last)

## Fusing

There are 48 things, so 1128 pairs, and chains of any length. No list says what comes of them; four rules do (`game/fuse.blood`):

1. **Everything goes on doing what it did.** Whoever fuses loses nothing.
2. **Where one hits, the next goes off.** A weapon goes off right there with a bit less than half its strength (`LINK`), and what it hits sets off the one behind it. A gift does what it stands for: Volatile explodes, Twins and Clock let it all happen again, Grip holds them, every ninth hit counts for nine. What stands for the hunter and not for the hit, like a moment in which nothing hurts, rests for seconds that no haste makes shorter (`Gift.steady`). A chain of gifts alone hangs on every weapon there is.
3. **The first six things that are joined to a chain make the weapons in it a little stronger and larger**, each by 2% and 3% (`STRONGER`, `LARGER`, `COUNTED`).
4. **A chain takes one place.** What is freed takes something new, which can be fused as well.

Three things keep it from running away: a link needs its rest before it goes off again, what goes off by itself is weaker, and after the sixth nothing more is added to strength and size. It was 3% without end and 6% up to the twelfth once: everything in one chain hit half as hard again, covered three times the ground, and three nights in four were won by it. The name is worked out as well: a "Piano-Dropping Goose" is still short, from eight links on it is "Heaven-Piercing", and from ten on "Super Galaxy". The bench has up to three ideas, other ones in every house, for whoever does not know where to begin; the key 1, 2 or 3 is enough. A chain can be taken apart again as far as there is room.

## Safe houses

Six times a night at most (`HOURS` in `game/house.blood`), between the bosses, a lamp is lit near every group of hunters. In its light nothing dead can enter, nobody is hurt and nobody hits; an arrow says where it is.

- **It waits** 45 seconds for the first step inside, and from then on it lasts **thirty seconds**. Whoever is alone, or all inside together, stops the night with it. No boss comes while one is open.
- **The bench.** Up to three times two things can be fused, then it is too hot. That counts for all houses that are open at once: whoever runs over to the lamp of others finds no cold bench there.
- **The table.** Whatever one has, single or fused, can be laid down, and anybody in the house can take it. Levels add up, and what goes beyond the tenth is strength for good. What nobody wanted goes back to its owner when the lamp goes out. Nobody can give away their last weapon, nor more than three tenths of what they have learnt: a latecomer is given seven tenths (`CAUGHT_UP`), so nobody gains by laying everything down and coming back as somebody new. What a latecomer was given stays with them altogether. Whoever is full lays something down first and then takes: if nobody takes theirs, it comes home as strength, because six places are six.
- **It is a rest:** wounds close, and when it is over the dead are thrown back and one has two and a half seconds.

Bots alone in the night, the same 40 nights each: with nothing fused they won 22% in the graveyard and 12% at the carnival, with one pair in every house 42% and 38%, with whatever they could 40% and 40%. So it is well worth fusing, and not worth fusing everything just because one can. Other nights give other numbers, easily ten points more or less: compare only what was played with the same seeds. Three of them together won 10 of 12.

## Bonds (order of `game.Bond` and of the seals)

| Bond | Of | What happens |
|---|---|---|
| Tesla Crown | Storm + Skulls | every storm also leaps from each skull |
| Bone Halo | Fang + Skulls | every skull throws a dagger too |
| Gaze of the Dead | Ray + Skulls | every skull casts a thin ray |
| Phoenix | Ravens + Pyre | ravens leave fire where they strike |
| Old Norse God (`Thunderbirds`) | Ravens + Storm | a raven's strike calls lightning, and every ninth raven that finds its prey brings the hammer: one great bolt |
| Winter Toll | Bell + Rime | the bell's ring freezes and throws ice |
| Hellfume | Miasma + Pyre | what burns in the miasma explodes |
| Thousand Cuts | Reaper + Fang | every sweep flings daggers |
| Doom Knell | Reaper + Bell | the reaped toll a small bell |
| Lightning Rod | Stake + Storm | stakes call lightning into the staked |
| Frost Graves | Graves + Rime | graves burst into ice |
| Gravemist | Graves + Miasma | graves leave poison clouds |
| Wild Hunt | Ravens + Stake | a stake that hits calls the whole flock: they leave their rest, dive on the staked and strike twice as many foes from there |
| Prism | Ray + Splinter | the ray splits at the first foe |
| Serpent | Ray + Eye | the ray bends from foe to foe |
| Knife Storm | Fang + Twins | every fifth throw goes all around |
| Crimson Harvest | Reaper + Thirst | reaped foes heal and widen the next sweep |
| Corpsefire | Pyre + Volatile | exploding dead leave fire |
| Carrion | Ravens + Volatile | ravens explode when they strike |
| Executioner | Stake + Cruelty | stakes slay the weakened outright |
| Plague | Miasma + Volatile | the venom of the slain leaps on |
| Pinball | Skulls + Ricochet | skulls knock bouncing bones out of foes |
| Quickening | Bell + Frenzy | every toll hastens all other weapons |
| Wildfire | Pyre + Catalyst | fire spreads from foe to foe |
| Undertow | Graves + Lodestone | graves pull the dead in before they burst |

## Upgrades you can feel

Every level of a weapon is a step of its own (`game/weapons.blood`): more **damage**, more **distance** (how far daggers fly, how wide the scythe and the bell reach, how far the storm and the ravens strike), one more dagger, less rest. The card says which, in numbers: "+20 distance, now 190".

The ravens strike more foes in one hunt as they rise: 2 at first, 7 at level 9, 14 at level 10. That is what lets them keep up with a crowd; against a single foe they are among the best from the start, so they do not get more damage for it.

## The dead

Thirteen kinds in the graveyard and fourteen at the carnival (see there), each with its own **health**, speed, harm and habit (`game/kinds.blood`); later in the night all have more.

| Kind | Health | |
|---|---|---|
| Shambler, Bride | 10, 15 | the crowd |
| Runner | 12 | twice as fast |
| Crawler | 26 | low and slow, comes in packs |
| Spitter | 22 | keeps its distance and spits acid |
| Wraith | 32 | walks through graves and trees |
| Howler | 46 | hastens those around it |
| Bloater | 58 | bursts into poison |
| Knight | 62 | armour takes four off every blow |
| Brute | 150 | hardly to be pushed back |
| Digger, Choir, Countess | 2400, 14000, 60000 | the bosses, at 5, 10 and 15 minutes; more for every further hunter. A fight takes about half a minute |

Now and then one comes as an elite: larger, glowing, seven times the health, and it leaves a chest.

## One world for everyone

All who have the page open and want to go to the same place are there together on the same night. There are no rooms to choose and no limit: whoever opens the page watches at once, and walks in with one click.

- **Together.** Every hunter draws a crowd of their own. Spilt blood (experience) goes to all who stand near, so nobody has to race for it, and those behind the others learn faster. Where hunters stand together, the dead that come are stronger. In the first minutes it is the other way round: there they share one crowd, and the dead hit less hard, because nobody has a build yet and the night does not wait for whoever reads their cards. By minute 6.5 the full rule holds. Whoever is alone is spared a little all night: nobody can lift them up.
- **Late?** Whoever comes in the middle of a night gets levels to choose at once, or lets fate choose.
- **Choosing.** The night goes on while you choose. For four seconds, which a bar above the cards counts down, nothing can harm you and the dead do not come for you: they turn to somebody else close by or stray about. It ends with the four seconds or with the last card, whichever comes first. Several cards in a row share the same four seconds, so nobody can hide behind saved levels; the next level begins new ones. For latecomers they begin with the first weapon. If everyone in the world is choosing or has paused, the world waits: alone it plays like a single-player game.
- **Fallen.** Stand beside a fallen friend for three seconds and they rise; after twenty seconds they rise by themselves beside someone who still stands. The night is lost only when all have fallen.
- **Calling out.** With others near there are five buttons, or Q E R F and T (`game/squad.blood`). *To me*: a banner, and who stands by it strikes faster and is hurt less. *That one*: the strongest foe about is hurt more by everybody. *Run*: all are faster for three seconds and a half. *Help*: whoever comes first heals both. Ten seconds of breath between two of them. Those far away see an arrow.
- **The tower.** T climbs on the shoulders of the nearest one, or on top of whoever is there already. The lowest walks, all shoot, and every further hunter makes all of them 12% stronger, up to eight. When one falls, those above stand on the ground again.
- **A night** lasts fifteen minutes. Slay the countess of the blood moon and the sun rises. Then the road goes on to the carnival, or the next night begins among graves, for all. Either way everybody begins at level one.

## The Red Carnival

The second place (`game/carnival.blood`, `web/fair.blood`). The graveyard is slow, dark and lonely: a crowd closes in, and one thins it out. The carnival is a **show**: loud, coloured, quick, and everybody who works there has a trick of their own. What one learns in the graveyard is to stay away from what is near; what one learns here is to **see it coming and step aside**.

**How one gets there.** By winning. Until a graveyard has been won the carnival is locked: its door on the title says so, and no end of a night offers it. Whoever was out there when the sun rose is asked at once. From then on the door stays open (it is kept in the browser, like the achievements), and one may also begin there.

**Everybody begins at level one there**, whoever has just won the graveyard as well. It was different at first: one went on with everything one had, or began with 40 levels to choose at the gate, and then there was nothing but cards for a minute, and nothing left to grow into. Now the carnival runs on the scale of the graveyard: fifteen minutes, bosses at five, ten and fifteen, the same strength and as many of the dead in the same minute, the same blood for a level. What makes it harder is who works there.

**Both places at once** (`wire/grounds.blood`). Since not everybody may go everywhere, several nights can go on at the same time. Everybody who wants to go to the same place is out there together; whoever wants something else than the rest at the end of a night does not vote, but simply goes, and nobody has to wait for them. Those who have just won the graveyard see the show from its first act on, even if others are in the middle of theirs. The title says for each place who is there, and shows the hunters of the one it points at. If friends are only at the carnival and one may go there, it points there by itself.

**The show** has twelve acts of 75 seconds. Each has a title, stars and a colour of its own, a playbill says so, and rockets go up. Its stars are more than three times as frequent as usual and enter every twenty-four seconds in formation: clowns all around, acrobats from both sides at once, balloons as a wall, horses in a rank that is already running. After the twelfth act the ringmaster comes, and with him the show ends.

**The ground** moves. Every fifth row of plots is a promenade that rolls, one to the east and the next to the west, at about half the pace of a walk. It carries hunters, the dead and spilt blood alike: with it one is quick, against it slow. Between them stand tents, stalls and posts with strings of bulbs.

| Kind | Health | |
|---|---|---|
| Clown | 13 | the crowd; trips over his own shoes |
| Acrobat | 11 | cartwheels in zigzag, hard to aim at |
| Balloon | 8 | drifts over everything; bursts, hurts, and takes the next balloon along, and the next |
| Mime | 20 | walks only while you do. Stand still and he stands still, and waits |
| Jack | 28 | hops, all of them on two beats |
| Horse | 54 | rears, then gallops straight ahead: a lane on the ground says where |
| Juggler | 30 | keeps away; three clubs fly out and come back |
| Pyramid | 48 | three on each other's shoulders, and three are left when it falls |
| Fire Eater | 52 | takes a deep breath, then a cone of fire that follows slowly |
| Man on Stilts | 44 | walks over everything, stops beside you and falls on you, full length |
| Strongman | 190 | throws whoever stands next to him at you |
| Clown Car | 3000 | act 5. Revs, shoots off, overshoots, brakes, and everybody gets out; then pies |
| Big Wheel | 17 000 | act 9. Came off its axle: rolls over everything, stands, and throws its bulbs about in spirals and rings with a way out |
| Ringmaster | 62 000 | after act 12. The whip, rings of fire to jump through, in his hat and out of it behind you, and every act once more. At half his life the audience wants to see the car again |

Whatever hits hard is shown first, for about half a second, on the ground: a lane, a cone, the shadow of whoever is thrown. What is thrown is slow and bright. That is why it may hurt so much.

**Houses** there are caravans, between two promenades, and open at the same hours. **The ball** is only in the graveyard.

**How hard it is.** Bots alone in the night win less often there than in the graveyard as long as they fuse nothing, and about as often once they do (the numbers are under "Safe houses"), at the same level in the same minute. It is lost anywhere from the fourth act to the last number, most often in the eleventh act.

## What nobody expects

Everything in this game teaches one thing: the dead come for you, and you walk away from them. So twice a night, for 24 seconds, they do not (`game/ball.blood`). **Do not tell people about it.** The README is silent, the achievement is a secret, and it is worth most to whoever has no idea.

- **When.** First between 95 and 125 seconds into the night, when one has just understood how the game goes, then once more between 430 and 500 seconds. Never with a boss about, nor in the 28 seconds before one comes, nor while somebody there is choosing cards.
- **What happens.** The music runs down as if somebody had pulled the plug, the dead stop in the middle of a step, the weapons rest. Two seconds of nothing. Then a single one of them, in a light of its own, begins to tap a foot. The others join in and look for their places, more come out of the ground until there are rows, every row of one kind, a ball of mirrors comes down, and all of them dance: sixteen figures of two beats, left, right, up or down.
- **What one does.** There is nothing but the way one walks, and now that is the dance: walk where they go. An arrow says which way, a smaller one what comes next, and it is generous: a quarter of a second of delay is allowed for, eight of thirty steps are enough, a diagonal counts for both its ways. Every right figure bursts some of them into coloured paper, more the longer the row, each a note higher.
- **What it is worth.** Eight of sixteen, and all of them burst at the last note. Twelve leave a coffin and the achievement "Danse Macabre". All sixteen give back one's whole life and make one fast for twenty seconds. Nothing at all happens to whoever just stands there and watches: nobody can be hurt, and levels wait until it is over.
- **Together** it is one ball for everyone close by, and what the best of them dances counts for all. Whoever runs away takes it along; whoever is far off notices nothing.
- **It does not make the night harder.** Nobody comes to be slain meanwhile, but the night grows older, so everybody gets the blood they would have missed. Bots, which only ever hit a figure by chance, won 37% of 720 nights with it and 40% of 720 without; that much is chance.

## Achievements

226 of them in eleven chapters: the night, the dead, bosses, the carnival, weapons, abilities, bonds, fusions, finds, together, secrets. The book opens from the title, the pause and the end of a night; left and right turn its leaves. What comes during a night is announced at the lower left, one after the other, each with the sound `feat`, and listed again at the end. What comes while the book or the end is open is only heard, once for all.

- **What they ask for** stands in one list (`game/feats.blood`): so much in all nights together, so much in one night, something at its last level, a bond awake. What the book says is worked out from that, so it cannot promise anything else. The numbers were measured with bots: a won night has about 12 000 slain, 60 levels, 3 bonds and 14 coffins.
- **Who waits further into the night** is hinted at. Until one has seen a boss, the book shows its outline before a red moon and says when something comes, not what, with the time held out so far as the way there (`Goal.omen`, `Feat.road`). After that it counts how much of its life was gone at best, and the end of a lost night says how close one was. At the carnival the way there is counted in acts.
- **Fourteen secrets** have no name, no picture and no measure until they are found, only a riddle (`Goal.riddle`). With bots: "The Last Word", "The Last Drop" and "Cut Short" come in about one night of ten, "Spring Tide" in one of two; standing still and walking away nobody does by accident. Three of them only the page can know: the clock on the wall, the name, the open book.
- **The server counts** (`game/tally.blood`), the browser remembers: there are no accounts, so whoever clears the browser's storage begins anew. A page that is loaded again in the middle of a night counts nothing twice.
- **Only what one has done oneself.** Time passes only with a weapon in hand. A boss belongs to all who were out there for a minute, a dawn to all who were for five. The levels a latecomer is given do not count as risen.
- Whoever changes what an achievement asks for makes a new one of it: it is kept under that name (`Goal.key`).

## The Combo-Dex

What goes together, and what of it one has found so far (`game/dex.blood`, `web/dex.blood`). A button on the pause opens it; left and right turn its three leaves.

- **Bonds**, all 25, with what each does and which two it takes. Those that are awake tonight stand first, then those of which one holds a half, the nearest first, with the levels both have reached.
- **Fusions:** a shelf with all 48 things. Picking one says what it does behind another, what has come of it so far under which name, and which of the 47 others have not been tried; what one has with one tonight is lit. Below stands the longest chain one ever had, whoever made it. In a chain it is the last weapon before it that sets something off, so that is the pair that counts, and each pair counts once, whichever of the two is in front.
- **Reactions**, three of them, and how often each has happened.

That makes 25 + 1128 + 3 = 1156. Nothing in it is hidden: what has not been found is only dark. It is kept with the achievements in the browser, as words like `goose>piano`; bonds and reactions are read from what the achievements know already, so whoever played before finds theirs there. What had been fused before there was a dex nobody wrote down.

## Pictures

Pixel art, drawn as letters in `art/*.blood` in one palette (`art/palette.blood`), what there is and how large in `art/index.blood`. The world is shown at 1 pixel to a unit, about 270 units high, then enlarged by a whole number without smoothing. The pixels of every picture stay that large, but what moves does so by quarters of them, or it would jerk. The ground trembles only as much as the strongest thing that bursts, never as the sum of all.

- Night in a graveyard, or at a fair: there colours are loud, stripes are red and white, yellow and blue, and the light changes with the act. Light comes from the hunter's lantern, fire and spells: pictures are drawn in plain daylight colours, the game darkens them.
- Dark outline (`0`, or a very dark tone of the thing itself) around everything that moves, so that it stands out from the ground. The ground itself is quiet and dark: low contrast, no outlines.
- Light from the upper left. Three or four tones to a material, hue shifting to cold in the shade and to warm in the light. No dithering in small things, no single stray pixels, no blurry in-between tones, no "pillow" shading that follows the outline.
- Silhouette first: every foe is known by its shape at a glance, in a crowd, at three times its size.
- Glowing letters (`! @ # % & *`) only for what really shines: eyes, flames, spells.
- Heads and hands a little too large. Exaggerate the pose.
