# skyline-courier-makefun

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/lings-andreycho/skyline-courier-makefun/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/lings-andreycho/skyline-courier-makefun/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

Entry by Green Line (@andrey-cho) for
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

**Skyline Courier** is a complete offline flight game: a chase view over
green islands at dawn, a mail plane with lit instruments, eleven golden
rings to thread, a storm shelf with sideways gusts, fuel and hull to
manage, and a graded landing on the home runway. Altitude, speed and
heading tapes plus an artificial horizon stay on the HUD throughout.

## Play

Serve the folder and open the game — no build step, no network:

```sh
python3 -m http.server 8080
# then open http://localhost:8080/game/
```

- **A / D** or mouse — bank · **W / S** — climb and descend
- **Shift / Ctrl** — throttle · **Space** — boost · **B** — air brake
- **G** — landing gear · **R** — fly again after landing or crashing

## Hand-in program

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library.
Public repository, one commit, MIT license.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
