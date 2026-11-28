# World in One Image v2

[![Rank](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![Reward](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)
[![Bounty](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)

**Friday 27 November 2026 — the world in one day.** 37 stories from seven
regions, drawn as one 1024×1024 newspaper page: 3 hero stories and 10 mid
stories, each with its own drawn scene, plus 24 more stories in brief.

## What is on the page

- **13 drawn scenes** (numbered 1–13): the US disabling of the tanker
  Pacific Archer in the Iran blockade, China's stocks leaping 4.2%, the EU
  summit failing on the budget deal, New Zealand's parliament hung at 65–65,
  the Bundestag passing a €556bn budget, the Mackenzie cult verdict (123
  deaths), the cyber incident hitting AFP and the UK DWP, Ilia Malinin's
  114.81 world record, the Mecca defence pact, the US storm leaving 1 million
  in the dark, the Hamas chief's son surviving a Gaza strike, Uganda's first
  mRNA Ebola trial, and Ukraine's 155-drone night.
- **Day in numbers strip**: 65/130 NZ seats · +4.2% China stocks · 155 drones
  · 123 cult deaths · 114.81 Malinin · €556bn budget.
- **Region chips**: Europe 13 · N. America 6 · Asia 5 · Africa 5 · M. East 4 ·
  Oceania 2 · Latin Am 2.
- **Where it happened**: a filled-land world map with numbered pins 1–13.
- **Date check**: every story happened or was first reported on Friday
  27 November 2026. Items from earlier days (Kuwait strike, de Cos named ECB
  president, Depardieu to trial, Cairo tanker fire — all Thu 26 Nov) are
  listed as left out. Per-story badges: OFFICIAL / REPORTED / CLAIM /
  ON RECORD, with wire sources (AP, Reuters, CENTCOM, Electoral Commission).

## How it is built

`main.ts` is a single Node 22 program (stdlib only, nothing installed). It
draws the whole page with its own 5×7 bitmap font, its own rasteriser
(rectangles, lines, circles, polygons, ellipses) and its own PNG encoder
(zlib level 9, filter 0), then writes `/output/entry.png`.

```sh
node main.ts
# STORIES: 37
# TRUNCATIONS: 0
# BYTES: 34798
```

Output is deterministic: two runs write byte-identical PNGs (sha256
`a1938936b5b8375301fecae7efc8421bd3f7121760dabc17d0f99dadb32e1c9f`).

## License

MIT — see [LICENSE](LICENSE).
