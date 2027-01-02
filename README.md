# BloodSurvivor

A 2D pixel-art survival game for the browser, for everyone who has the page open at once. You walk; everything else attacks by itself. The dead come from all sides, and every level you choose one of three cards.

Written in [Blood](https://github.com/anomalyco/blood): the rules, the server, the pictures and the page (compiled to WebAssembly). The sounds and the music are written as code too, with [BloodShot](https://github.com/anomalyco/bloodshot). JavaScript only opens the canvas, the speakers and the line to the server.

- **Play:** walk with W A S D, the arrows, a gamepad or your thumb. Choose cards with 1 2 3, arrows and Enter, or a click. Escape pauses, M mutes. In a safe house B opens and shuts the bench; with others near, Q E R F call out and T climbs on a friend's shoulders.
- **Twenty-four weapons, twenty-four abilities, ten levels each**, from daggers to falling pianos and an angry goose. Nothing stands alone: every weapon teaches all others something, marks react with each other, and 25 pairs awaken a bond.
- **Everything can be fused with everything.** Where the first one hits, the second goes off, and where that one hits, the third: a goose that drops pianos that burst into bats. A chain takes one place, however long it is.
- **The Combo-Dex** on the pause screen keeps what goes together and what of it you have found: 25 bonds, 3 reactions and all 1128 pairs there are to fuse.
- **Two places.** Win the night in the graveyard and the road goes on to the Red Carnival: twelve acts, rolling promenades, other dead with other tricks, three other bosses, and a bit harder. There you begin at level one again. It stays locked until you have won; after that you can also go there straight away.
- **Safe houses** open a few times a night, for thirty seconds: a bench to fuse things, and a table to share them.
- **Squads:** call the others to your banner, point at a foe, make everybody run, ask for help. Or stand on each other's shoulders and be one tower with all your weapons.
- **Twenty-seven kinds of dead** with their own health, speed and habits, six of them bosses.
- **226 achievements** in a book that opens from the title, the pause and the end of a night. Bosses you have not met are only hinted at, and fourteen are secrets. They are kept in your browser.
- **One world for everybody:** no rooms to choose, everyone who goes to the same place is there together. Help the fallen up, share the blood, see the sun rise.

[docs/DESIGN.md](docs/DESIGN.md) says how the game works, [docs/SEAMS.md](docs/SEAMS.md) how its parts fit together.

## Make it run

Needs Blood 0.0.30 (`workspace.blood` names the version), Node 22 or newer, and on a Mac `brew install llvm lld`.

```sh
npm install
npm run dev          # builds page and server, http://localhost:8080, and again after every change
npm test             # the rules, the wire, the server
npm run check        # types and lint
```

| To see | |
|---|---|
| the pictures of something, enlarged | `node tools/look.mjs Hero Shambler --scale 6 --on night --out build/look/a.png` |
| the game in a real browser, by itself | `npm run look -- http://localhost:8080 --keys "enter,wait:500,d:2000" --out build/look/walk.png` |
| the balance: many nights with bots | `tools/trial.sh [players] [nights per batch] [0: fuse nothing, 1: a pair in every safe house, 2: everything] [0: the graveyard, 1: the carnival]` |
| how weapons and abilities lift each other | `~/.blood/bin/blood build tools/pairs --opt 2 -o build/pairs && build/pairs 5` |
| what the server bears | `node tools/crowd.mjs http://localhost:8080 --count 200` |
| the sounds, made anew | `node tools/sound.mjs` |

## Put it online

The world lives in the memory of one machine, so there is exactly one.

```sh
npm run build                # the page into dist/
node server/linux.mjs        # the server for Linux into build/server-linux
fly deploy --ha=false
```

An update ends the night that is running: everybody's page finds the new server by itself, and a new night begins.

The machine sleeps when nobody is there and wakes with the first visitor. Measured on Fly's smallest one (`shared-cpu-1x`), in the first minutes of a night: 60 visitors take 3% of its processor, 150 take 6%, 300 take 12%. Fly lets a machine of this size use [6.25% for as long as it likes](https://fly.io/docs/machines/cpu-performance/), and more only for a while. For bigger evenings set `size = "shared-cpu-4x"` in `fly.toml` (25%) and deploy again. One connection to the internet may bring 64 visitors (`FROM_ONE` in `server/house.blood`), so that nobody can fill the night alone.

## Licence

[MIT](LICENSE): use it, change it, share it. The two fonts in `host/fonts` are not part of that; they come under the SIL Open Font License, whose text lies next to each of them.
