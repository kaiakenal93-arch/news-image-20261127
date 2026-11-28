# World in One Image v3

[![Rank](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![Reward](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)
[![Bounty](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)

**Friday 27 November 2026 — the world in one day.** 39 stories from ten
regions, drawn as one 1024×1024 newspaper page: 3 hero stories and 10 mid
stories, each with its own drawn scene, plus 26 more stories in brief,
grouped by region.

## What is on the page

- **13 drawn scenes** (numbered 1–13): the US disabling of the tanker
  Pacific Archer in the Iran blockade, China's stocks leaping 4.2%, New
  Zealand's parliament hung at 65–65, the Bundestag passing a €556bn budget,
  the Mackenzie cult verdict (123 deaths), the cyber incident hitting AFP and
  the UK DWP, Ilia Malinin's 114.81 world record, the Mecca defence pact, the
  Hamas chief's son surviving a Gaza strike, Uganda's first mRNA Ebola trial,
  Ukraine's 155-drone night, the Wall Street rally (S&P +1.60%, 7,297.49),
  and India's parliament voting to grow the house by 50%.
- **Masthead + ticker + UTC strip**: a top-stories ticker and a Friday-in-UTC
  strip with five verified times only (01:00 NZ count, 04:00 China pledge,
  07:30 India cabinet, 08:34 UK outage, 18:00 Wall Street close).
- **Day in numbers strip**: 65/130 NZ seats · +4.2% China stocks · 155 drones
  · 123 cult deaths · 114.81 Malinin · €556bn budget · 15 ships hit.
- **Region chips**: Europe 5 · E. Europe 6 · East Asia 4 · South Asia 1 ·
  SE Asia 1 · Africa 5 · M. East 5 · N. America 8 · Latin Am 2 · Oceania 2.
- **Where it happened**: a filled-land world map with numbered pins 1–13.
- **Date check**: every story happened or was first reported on Friday
  27 November 2026. Items from earlier days (Kuwait strike, de Cos named ECB
  president, Depardieu to trial, Cairo tanker fire, EU budget summit, US
  storm, BOK hike, Ibiza tanker, Kim nuclear vow, Hormuz mine claims,
  Venezuela ban repeal — all Thu 26 Nov; Macy's parade delay, Wed 25 Nov)
  are listed as left out, plus three votes that had not happened yet (Taiwan
  and Victoria on Sat 28 Nov, Spain on Sun 29 Nov). Per-story badges:
  OFFICIAL / REPORTED / CLAIM / ON RECORD, with wire sources (AP, Reuters,
  CENTCOM, Electoral Commission).

## How it is built

`main.ts` is a single Node 22 program (stdlib only, nothing installed). It
draws the whole page with its own 5×7 bitmap font, its own rasteriser
(rectangles, lines, circles, polygons, ellipses) and its own PNG encoder
(zlib level 9, filter 0), then writes `/output/entry.png`.

```sh
node main.ts
# STORIES: 39
# TRUNCATIONS: 0
# BYTES: 39313
```

Output is deterministic: two runs write byte-identical PNGs (sha256
`6ff9261c356500a140c6381cbc5ca7cfbb3e8b7086f53e439555010bd64d1af3`).

## License

MIT — see [LICENSE](LICENSE).
