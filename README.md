# Ember Clash — Twin Forge Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Tayuya69/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Tayuya69/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the [best-two-player-fighting-game-20261129-1200 bounty](https://make.fun/competitions/best-two-player-fighting-game-20261129-1200). Two smiths settle it in the forge: **Bram the Ember Smith** (hammer, slow and heavy) against **Nyx the Gale Dancer** (twin blades, fast and light). Best of three rounds, first to two round wins takes the forge.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No build step, no network — all art is drawn in code and all sound is synthesized with WebAudio.

- **Player 1 — Bram:** A/D move · W jump · S block · F light · G heavy · H ember bolt (projectile)
- **Player 2 — Nyx:** ←/→ move · ↑ jump · ↓ block · , light · . heavy · / gale slash (projectile)
- Click or press Enter to start, and again for a rematch. M mutes.

Light attacks are fast with short reach, heavy attacks hit harder with longer reach and knockback, and the special throws a projectile across the stage. Blocking soaks a hit for 1 chip damage. Hits freeze the action for a beat, throw sparks, and build your special meter. A round ends by K.O. or when the 60-second timer runs out — the fighter with more health takes it.

## Layout

- `game/` — the playable game as static files (`index.html` + `src/`: config, input, fighters, world, render, audio, shots, main)
- `screenshots/` — four renders of the game's own code: title, mid-fight hit, special projectile, K.O. winner
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `shots.json` — the screenshot scenes (`?shot=start|play|special|end`)

## License

MIT — see [LICENSE](LICENSE).
