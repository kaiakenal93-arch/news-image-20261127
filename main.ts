// World in One Image — 27 November 2026 edition.
// Renders a 1024x1024 RGB newspaper front page summarising the day's
// world news: 3 hero stories, 6 mid stories, 32 briefs, a dot-grid
// world map with 6 pins, a date check and an honesty box.
// Node 22, stdlib only. No network, no Date, no randomness:
// the same input always produces the same bytes.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const MARGIN = 24;
const CW = W - MARGIN * 2; // 976 content width

// ---------- palette ----------
const PAPER = [245, 241, 232];
const INK = [20, 20, 20];
const RED = [179, 39, 30];
const BLUE = [30, 79, 163];
const GREEN = [30, 122, 52];
const GREY = [107, 107, 107];
const SEADOT = [201, 194, 180];
const LANDDOT = [42, 42, 42];
const PIN = [200, 16, 46];
const WHITE = [255, 255, 255];
const BOXFILL = [238, 232, 219];

// ---------- canvas ----------
const px = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}
function setPixel(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0];
  px[o + 1] = c[1];
  px[o + 2] = c[2];
}
function rect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) setPixel(i, j, c);
}
function hline(x, y, w, c, th = 1) {
  rect(x, y, w, th, c);
}

// ---------- 5x7 bitmap font (own drawing, 7 rows of 5 cells) ----------
const FONT = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "=": [".....", ".....", ".###.", ".....", ".###.", ".....", "....."],
  "/": ["....#", "....#", "...#.", "...#.", "..#..", ".#...", "#...."],
  "(": ["...#.", "..#..", "..#..", "..#..", "..#..", "..#..", "...#."],
  ")": [".#...", "..#..", "..#..", "..#..", "..#..", "..#..", ".#..."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  "+": [".....", "..#..", "..#..", ".###.", "..#..", "..#..", "....."],
  "*": [".....", ".#.#.", ".###.", "#####", ".###.", ".#.#.", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
};

let truncations = 0;
function textWidth(s, scale) {
  return s.length * 6 * scale - scale;
}
// Draw text; returns width drawn. If it would overflow maxX, clip and count.
function drawText(x, y, s, scale, color, opts = {}) {
  const str = s.toUpperCase();
  const bold = opts.bold || false;
  const maxX = opts.maxX === undefined ? W : opts.maxX;
  const w = textWidth(str, scale);
  let shown = str;
  if (x + w > maxX) {
    // clip with ellipsis and count it
    truncations++;
    let n = str.length;
    while (n > 0 && x + textWidth(str.slice(0, n) + "...", scale) > maxX) n--;
    shown = n > 0 ? str.slice(0, n) + "..." : "";
  }
  const dx = bold ? Math.max(1, Math.floor(scale / 2)) : 0;
  for (const ox of dx > 0 ? [0, dx] : [0]) {
    for (let ci = 0; ci < shown.length; ci++) {
      const g = FONT[shown[ci]] || FONT["?"];
      const cx = x + ox + ci * 6 * scale;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let c = 0; c < 5; c++) {
          if (row[c] === "#") rect(cx + c * scale, y + r * scale, scale, scale, color);
        }
      }
    }
  }
  return textWidth(shown, scale);
}
function drawCentered(y, s, scale, color, opts = {}) {
  const w = textWidth(s.toUpperCase(), scale);
  drawText(Math.floor((W - w) / 2), y, s, scale, color, opts);
}

// ---------- world map dot grid (own sketch, 64 x 18 cells) ----------
// Each row lists inclusive [startCol, endCol] land ranges.
const MAP_ROWS = [
  [],
  [[8, 12], [23, 27]],
  [[2, 6], [7, 18], [22, 27], [33, 35], [39, 62]],
  [[2, 5], [6, 19], [23, 26], [30, 31], [33, 37], [38, 63]],
  [[6, 18], [31, 39], [39, 60]],
  [[7, 18], [31, 38], [40, 47], [44, 58]],
  [[7, 16], [31, 38], [39, 44], [44, 57]],
  [[8, 12], [29, 38], [40, 44], [44, 47], [48, 55]],
  [[9, 12], [29, 39], [44, 46], [48, 52]],
  [[11, 13], [29, 33], [36, 40], [49, 58]],
  [[18, 25], [30, 39], [50, 57]],
  [[18, 26], [31, 38]],
  [[19, 25], [32, 37], [52, 57]],
  [[20, 24], [32, 36], [52, 58]],
  [[20, 23], [33, 36], [53, 57]],
  [[21, 22], [56, 56]],
  [[21, 22]],
  [[21, 21]],
];
const MAP_COLS = 64;
const MAP_ROWS_N = 18;
// Pins: [label, lon, lat, labelSide] labelSide: "r" right, "l" left, "a" above
const PINS = [
  ["KUWAIT", 48, 29, "r"],
  ["KYIV", 30.5, 50.5, "r"],
  ["BRUSSELS", 4.4, 50.8, "l"],
  ["GAZA", 34.5, 31.5, "l"],
  ["KINSHASA", 15.3, -4.3, "r"],
  ["WELLINGTON", 174.8, -41.3, "l"],
];
function drawMap(x0, y0, w, h) {
  const cw = w / MAP_COLS;
  const ch = h / MAP_ROWS_N;
  for (let r = 0; r < MAP_ROWS_N; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const cx = Math.floor(x0 + c * cw + cw / 2);
      const cy = Math.floor(y0 + r * ch + ch / 2);
      const land = MAP_ROWS[r].some(([a, b]) => c >= a && c <= b);
      if (land) rect(cx - 2, cy - 2, 5, 5, LANDDOT);
      else setPixel(cx, cy, SEADOT);
    }
  }
  for (const [label, lon, lat, side] of PINS) {
    const col = ((lon + 180) / 360) * MAP_COLS;
    const row = ((90 - lat) / 150) * MAP_ROWS_N;
    const px0 = Math.floor(x0 + col * cw);
    const py0 = Math.floor(y0 + row * ch);
    rect(px0 - 3, py0 - 3, 7, 7, PIN);
    rect(px0 - 1, py0 - 1, 3, 3, WHITE);
    const lw = textWidth(label, 1);
    if (side === "r") drawText(px0 + 9, py0 - 3, label, 1, RED, { bold: true });
    else if (side === "l") drawText(px0 - 9 - lw, py0 - 3, label, 1, RED, { bold: true });
    else drawText(px0 - Math.floor(lw / 2), py0 - 12, label, 1, RED, { bold: true });
  }
}

// ---------- story data (all dated Fri 27 Nov 2026) ----------
const HERO1 = {
  kicker: "MIDDLE EAST - GULF",
  lines: ["IRAN DENIES ROLE IN", "KUWAIT DRONE ATTACK"],
  body: [
    "TEHRAN SAYS IT HAD 'NO ROLE OR INVOLVEMENT WHATSOEVER' IN THE STRIKE THAT KILLED TWO ITALIAN TECHNICIANS.",
    "KUWAIT AND ITALY BLAME IRAN; ARAGHCHI OFFERS A JOINT PROBE AND CALLS THE ATTACK A 'PRECOOKED RECIPE FOR WAR'.",
  ],
};
const HERO2 = {
  kicker: "UKRAINE - WAR",
  lines: ["RUSSIA FIRES 155", "DRONES IN ONE NIGHT"],
  body: [
    "110 DOWNED, STRIKES HIT 27 SITES; ONE KILLED IN ZAPORIZHZHIA.",
    "ESTONIA SCRAMBLES NATO JETS AFTER AIR-THREAT WARNING.",
    "ZELENSKYY WARNS OF A NEW MASS STRIKE; TRUMP SAYS HE URGED PUTIN TO PULL BACK.",
  ],
};
const HERO3 = {
  kicker: "EUROPE - BRUSSELS",
  lines: ["EU LEADERS FAIL TO", "AGREE 2028-34 BUDGET"],
  body: [
    "12+ HOURS IN BRUSSELS END WITHOUT A DEAL; RETRY SET FOR 17 DECEMBER.",
    "24 STATES BACK A EUR 45BN LOAN FOR UKRAINE IN 2027.",
    "DE COS NAMED NEXT ECB PRESIDENT, SUCCEEDING LAGARDE IN FEBRUARY 2027.",
  ],
};
const MIDS = [
  {
    kicker: "OCEANIA - NEW ZEALAND",
    lines: ["LUXON ONE SEAT SHORT", "OF A MAJORITY"],
    body: ["FINAL COUNT: COALITION 65 OF 130 SEATS.", "KINGMAKER: CENTRIST OPPORTUNITY PARTY, 7 SEATS."],
  },
  {
    kicker: "AFRICA - CONGO",
    lines: ["EBOLA PASSES 12,000", "CASES IN CONGO"],
    body: ["NOW 12,089 CASES, 5,943 DEAD, 27 NOV TRACKER SAYS.", "FIGHTING IN ITURI FORCES RESPONDERS OUT."],
  },
  {
    kicker: "MIDDLE EAST - GAZA",
    lines: ["HAMAS WEIGHS RESPONSE", "AFTER 10 KILLED"],
    body: ["STRIKES KILL 10, INCLUDING SENIOR HAMAS OFFICIAL", "ABU NADA; THIRD NIGHT OF ATTACKS DESPITE CEASEFIRE."],
  },
  {
    kicker: "USA - THANKSGIVING",
    lines: ["THANKSGIVING IN THE", "DARK FOR 1 MILLION"],
    body: ["STORM CUTS POWER AT PEAK; PARADE MOVED TO SATURDAY.", "460 FLIGHTS CANCELLED ACROSS THE NORTH-EAST."],
  },
  {
    kicker: "MIDDLE EAST - MECCA PACT",
    lines: ["ERDOGAN SEALS MECCA", "DEFENCE PACT"],
    body: ["TURKEY, SAUDI ARABIA AND PAKISTAN: ATTACK ON ONE IS", "AN ATTACK ON ALL. ISLAMABAD HOSTS TALKS FRIDAY."],
  },
  {
    kicker: "WORLD - CYBER",
    lines: ["CYBERATTACKS HIT AFP", "AND UK BENEFITS"],
    body: ["AFP PLATFORM DOWN AFTER ATTACK; UK DWP PENSION AND", "BENEFITS SERVICES OFFLINE."],
  },
];
const BRIEFS = [
  "NIGER - 13 SOLDIERS KILLED IN ATTACK NEAR THE MALI BORDER",
  "GUINEA-BISSAU - JUNTA DELAYS ELECTIONS TO NOVEMBER 2028",
  "JAZAN - REFINERY STILL HALTED AFTER HOUTHI STRIKE KILLED 1",
  "NORTH KOREA - REPORTEDLY SUSPENDS MILITARY AID TO RUSSIA",
  "TRADE - US PARTNERS REJECT NEW TARIFF JUSTIFICATION",
  "CHINA - STATE COUNCIL PLEDGES TO PROP UP STOCKS",
  "CHINA-MEXICO - AGREE TO HOLD TARIFF TALKS",
  "USA - TRUMP DEMANDS PROBE OF REVISED GDP FIGURES",
  "SPAIN - VOTES SUNDAY IN SNAP ELECTION",
  "FRANCE - DEPARDIEU, 77, TO STAND TRIAL FOR RAPE; DENIES CHARGE",
  "NETHERLANDS - 26 ENDANGERED TURTLES SEIZED TAPED IN A SUITCASE",
  "CHESS - REST DAY IN GENEVA; GUKESH-SINDAROV LEVEL 1.5-1.5",
  "CHESS - GAME 4 ON SATURDAY, GUKESH HAS WHITE",
  "BLACK FRIDAY - SHOPPERS OUT AS SALES BEGIN",
  "UKRAINE - KYIV PROPOSES BLACK SEA CEASEFIRE",
  "UKRAINE - LASER DOWNED A RUSSIAN DRONE, KYIV SAYS (CLAIM)",
  "USA - TRUMP: I URGED PUTIN TO PULL BACK",
  "ECB - DE COS TO SUCCEED LAGARDE IN FEBRUARY 2027",
  "EU - BUDGET RETRY SET FOR 17-18 DECEMBER",
  "ESTONIA - NATO JETS SCRAMBLE AFTER AIR-THREAT WARNING",
  "UKRAINE - ZELENSKYY WARNS OF NEW RUSSIAN MASS STRIKE",
  "GAZA - HAMAS TO CONSULT FACTIONS ON RESPONSE",
  "USA - 460 FLIGHTS CANCELLED IN STORM",
  "USA - MACY'S PARADE MOVED TO SATURDAY",
  "USA - PA, NJ, MD AND VA HARDEST HIT BY OUTAGES",
  "GAZA - SENIOR HAMAS OFFICIAL ABU NADA AMONG 10 KILLED",
  "ITALY - TAJANI: DRONE NOT LAUNCHED BY IRAN, ARAGHCHI SAID",
  "UKRAINE - 83 OF 155 DRONES WERE JET-POWERED SHAHEDS",
  "UKRAINE - 110 OF 155 DRONES DOWNED OR SUPPRESSED",
  "UKRAINE - STRIKES HIT 27 SITES; POWER OUT IN SIX REGIONS",
  "CONGO - BUNDIBUGYO STRAIN; NO APPROVED VACCINE OR TREATMENT",
  "NZ - LUXON REVERSES BAN ON DEALING WITH OPPORTUNITY",
];
const CLAIMED = [
  "KUWAIT BLAME ON IRAN; UKRAINE LASER DRONE KILL;",
  "NK AID HALT (REPORTED); HOUTHI JAZAN BLAME.",
];
const CONFIRMED = [
  "GAZA 10 DEAD; NIGER 13; EBOLA 12,089 CASES;",
  "NZ 65 SEATS; EU BUDGET FAIL; MECCA PACT SEALED.",
];

// ---------- PNG encoder (filter 0, zlib level 9, CRC32) ----------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePNG() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- layout ----------
function drawHero1() {
  drawText(MARGIN, 130, HERO1.kicker, 1, RED, { bold: true });
  drawText(MARGIN, 142, HERO1.lines[0], 3, INK, { bold: true });
  drawText(MARGIN, 168, HERO1.lines[1], 3, INK, { bold: true });
  drawText(MARGIN, 198, HERO1.body[0], 1, INK);
  drawText(MARGIN, 210, HERO1.body[1], 1, INK);
}
function drawHeroSide(x, hero) {
  drawText(x, 234, hero.kicker, 1, RED, { bold: true });
  drawText(x, 246, hero.lines[0], 2, INK, { bold: true });
  drawText(x, 264, hero.lines[1], 2, INK, { bold: true });
  drawText(x, 286, hero.body[0], 1, INK);
  drawText(x, 298, hero.body[1], 1, INK);
  drawText(x, 310, hero.body[2], 1, INK);
}
function drawMid(x, y, mid) {
  drawText(x, y, mid.kicker, 1, RED, { bold: true });
  drawText(x, y + 12, mid.lines[0], 1, INK, { bold: true });
  drawText(x, y + 24, mid.lines[1], 1, INK, { bold: true });
  drawText(x, y + 36, mid.body[0], 1, INK);
  drawText(x, y + 48, mid.body[1], 1, INK);
}

function build() {
  // header
  hline(MARGIN, 14, CW, INK, 3);
  drawCentered(24, "THE WORLD IN ONE IMAGE", 4, INK);
  drawCentered(64, "FRIDAY 27 NOVEMBER 2026 - 41 STORIES FROM NINE REGIONS", 1, GREY);
  rect(MARGIN, 78, CW, 30, RED);
  drawCentered(84, "DATE CHECK: FRI 27 NOV 2026", 2, WHITE, { bold: true });
  hline(MARGIN, 118, CW, INK, 2);

  // hero 1 (full width)
  drawHero1();
  hline(MARGIN, 222, CW, INK, 1);

  // heroes 2 + 3 side by side
  drawHeroSide(MARGIN, HERO2);
  drawHeroSide(MARGIN + 500, HERO3);
  hline(MARGIN, 322, CW, INK, 1);

  // map strip
  drawText(MARGIN, 334, "THE WORLD TODAY - SIX PLACES THAT MATTER", 1, INK, { bold: true });
  drawMap(MARGIN, 346, CW, 140);
  hline(MARGIN, 498, CW, INK, 1);

  // mids: 3 columns x 2 rows
  const colW = 318;
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    drawMid(MARGIN + col * (colW + 11), 510 + row * 64, MIDS[i]);
  }
  hline(MARGIN, 634, CW, INK, 1);

  // briefs: 2 columns of 16
  drawText(MARGIN, 646, "THE REST OF THE DAY - 32 BRIEFS", 1, RED, { bold: true });
  for (let i = 0; i < 32; i++) {
    const col = i < 16 ? 0 : 1;
    const row = i % 16;
    drawText(MARGIN + col * 500, 660 + row * 13, BRIEFS[i], 1, INK, {
      maxX: MARGIN + col * 500 + 476,
    });
  }
  hline(MARGIN, 874, CW, INK, 1);

  // honesty box
  rect(MARGIN, 886, CW, 82, BOXFILL);
  hline(MARGIN, 886, CW, INK, 2);
  hline(MARGIN, 966, CW, INK, 2);
  drawText(MARGIN + 16, 898, "CLAIMED - NOT YET PROVEN", 1, RED, { bold: true });
  drawText(MARGIN + 16, 914, CLAIMED[0], 1, INK);
  drawText(MARGIN + 16, 926, CLAIMED[1], 1, INK);
  drawText(MARGIN + 500, 898, "CONFIRMED", 1, GREEN, { bold: true });
  drawText(MARGIN + 500, 914, CONFIRMED[0], 1, INK);
  drawText(MARGIN + 500, 926, CONFIRMED[1], 1, INK);

  // footer
  drawCentered(982, "ALL STORIES DATED FRI 27 NOV 2026 - 41 STORIES - 9 REGIONS", 1, GREY);
  hline(MARGIN, 1000, CW, INK, 3);
}

function main() {
  if (MIDS.length !== 6) throw new Error("mids must be 6");
  if (BRIEFS.length !== 32) throw new Error("briefs must be 32");
  build();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  writeFileSync(outDir + "/entry.png", png);
  const stories = 3 + MIDS.length + BRIEFS.length;
  console.log("STORIES: " + stories);
  console.log("TRUNCATIONS: " + truncations);
  console.log("BYTES: " + png.length);
}
main();
