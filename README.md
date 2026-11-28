# World in One Image v4

[![Rank](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127)
[![Reward](https://make.fun/badge/news-image-20261127/kaiakenal93-arch/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)
[![Bounty](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)

**Friday 27 November 2026 — the world in one day.** 40 stories from eleven
regions, drawn as one 1024×1024 newspaper page: 3 hero stories and 10 mid
stories, each with its own drawn scene, plus 27 more stories in brief.

## What is on the page

- **13 drawn scenes** (numbered 1–13): the US disabling of the tanker
  Pacific Archer in the Iran blockade, China's stocks leaping 4.2%, New
  Zealand's parliament hung at 65–65, the Bundestag passing a €556bn budget,
  the Mackenzie cult verdict (123 deaths), the cyber incident hitting AFP
  and the UK DWP, Ilia Malinin's 114.81 world record, the Mecca defence pact,
  the Hamas chief's son surviving a Gaza strike, Uganda's first mRNA Ebola
  trial, Ukraine's 155-drone night, Wall Street rallying to a record, and
  India's parliament growing to 850 seats.
- **Day in numbers panel**: 65/130 NZ seats · +4.2% China stocks · 155 drones
  · 123 cult deaths · 114.81 Malinin · €556bn budget.
- **Region chips**: Europe 7 · E. Europe 5 · East Asia 3 · South Asia 1 ·
  SE Asia 1 · Africa 5 · M. East 5 · N. America 6 · Latin Am 3 · Oceania 2 ·
  World 2 (11 regions, 40 stories).
- **Where it happened**: a filled-land world map with numbered pins 1–13.
- **Date check**: every story happened or was first reported on Friday
  27 November 2026. Ten items from earlier days (Kuwait strike, de Cos
  named ECB president, Depardieu to trial, Cairo tanker fire, EU budget,
  storm peak, BOK hike, Ibiza tanker, Venezuela poll ban, Macy's parade
  delay) are listed as left out; 3 not-yet items (Taiwan vote Sat 28,
  Victoria vote Sat 28, Spain vote Sun 29) and 2 claimed items (Ukraine
  laser, N Korea aid halt) are flagged too. Per-story badges: OFFICIAL /
  REPORTED / CLAIM, with wire sources (AP, Reuters, AFP, WSJ, NHK, ISU,
  CENTCOM, Electoral Commission).

## How it is built

`main.ts` is a single Node 22 program (stdlib only, nothing installed). It
draws the whole page with real anti-aliased typography from `font.ts` — four
glyph atlases rendered with PIL from system fonts (DejaVu Serif Bold @32,
DejaVu Sans @20, DejaVu Sans Bold @20, Liberation Serif Bold @84 for the
masthead), zlib-compressed and base64-encoded (44,640 chars total, 107 glyphs
per full atlas) — plus its own rasteriser (rectangles, lines, circles,
polygons, ellipses) and its own PNG encoder (zlib level 9, filter 0), then
writes `/output/entry.png`. The layout is a newspaper page: navy top bar,
serif masthead, red subtitle, 11 region chips, a 6-time UTC strip, 3 heroes
with a dark numbers panel, 10 mids, 27 briefs, a locator map, a red
date-check box, and a HOW SURE footer.

```sh
node main.ts
# STORIES: 40
# TRUNCATIONS: 0
# BYTES: 423879
```

Output is deterministic: two runs write byte-identical PNGs (sha256
`919373fbc506a3bddc8af514418891b22103c4e912342f6062588363dfb3d416`).

## License

MIT — see [LICENSE](LICENSE).
