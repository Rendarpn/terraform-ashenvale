# TERRAFORM — Ashenvale

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Rendarpn/terraform-ashenvale/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Rendarpn/terraform-ashenvale/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Turn the dead world **Ashenvale** green in 30 days. A space exploration game
for [make.fun's best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## The game

Land the seed-ship **SS Verdant** on the red desert of Ashenvale. Scan its six
surface zones, work six Charter contracts, fit terraform tech, trade at the
Verdant Dome, and watch the world change from red to green: microbes take
hold, the North Ice Cap melts, the First Grove is planted, the River Channels
open, the First Dome rises, and the Verdant Colony is founded.

- **12 live systems:** terraform gauges (Atmos / Water / Temp / Biomass),
  Power, Credits, Seed Vault (4 kinds), 6 Charter contracts, crew + morale
  (Dara Kline, Mina Sorel, Joss Marek), a zone map (6 zones, alive / dead /
  melting), Terraform Log, a 6-tech upgrade tree, Charter Trade (BUY/SELL),
  population, discoveries, and the Day clock with its 30-day deadline.
- **One verb: TERRAFORM.** Score = Biomass + Atmos x50 + Water x50 +
  Population x20 + Jobs x1,000 + Crew. A finished run scores **21,231** and
  ranks **MASTER TERRAFORMER**.

## Play

Serve `game/` locally and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Click a zone on the map to **SCAN** it, then **WORK** the active Charter
contract. Buy Charter seed stock in the Seed Vault, fit upgrades and trade in
the TECH & TRADE view. Keys: `1-6` select a zone, `S` scan, `Enter` work the
active contract, `T` switch views. No network, no build step, no libraries.

## Screenshots

`1-cover.jpg` (Day 1, landing), `2-first-green.jpg` (Day 6, first green),
`3-half-green.jpg` (Day 12, half the world green), `4-results.jpg` (Day 18,
ASHENVALE LIVES). Each is a real render of the game itself, taken with
`?shot=1..4`.

## Build

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library.

## License

MIT
