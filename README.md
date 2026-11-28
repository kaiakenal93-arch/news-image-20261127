# World in One Image — 27 November 2026

[![Rank](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![Reward](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)
[![Bounty](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)

Sums up 27 November 2026's world news in one image: 41 stories (3 hero + 6 mid + 32 brief) from nine regions, a dot-grid world map with six pins, a prominent date check, and an honesty box separating CLAIMED from CONFIRMED.

## How it works

`main.ts` (Node 22, stdlib only) draws a 1024×1024 RGB newspaper front page with its own 5×7 bitmap font and its own PNG encoder, and writes it to `/output/entry.png`. Fully deterministic: no network, no clock, no randomness — two runs produce byte-identical output.

## Stories

- **Heroes:** Iran denies any role in the Kuwait drone attack; Russia fires 155 drones at Ukraine in one night; EU leaders fail to agree the 2028–2034 budget.
- **Mids:** New Zealand's final count leaves Luxon one seat short; Ebola passes 12,000 cases in Congo; Hamas weighs its response in Gaza; Thanksgiving in the dark for 1 million; Erdogan seals the Mecca defence pact; cyberattacks hit AFP and the UK DWP.
- **Briefs:** 32 more, from Niger to Geneva's chess rest day.

## License

MIT — see LICENSE.
