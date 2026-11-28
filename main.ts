// World in One Image v4 — "Friday 27 November 2026"
// Newspaper rebuild of v2: the 5x7 bitmap font is replaced by real
// anti-aliased type (font.ts: pre-rendered DejaVu/Liberation glyph atlases),
// and the page is re-laid out as a newspaper — top bar, serif masthead,
// red subtitle, region chips, UTC strip, 3 heroes + numbers panel, 10 mids,
// 27 briefs by region + locator map, red date-check box, HOW SURE footer.
// Stories: v2's verified set, with NZ promoted to hero 3 (EU budget moved to
// the date check), storm replaced by the Wall St rally, India added.
// Node 22 stdlib only. Writes /output/entry.png, 1024x1024, deterministic.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { drawText as fDraw, measure as fMeasure, wrap as fWrap } from "./font.ts";
import type { Face, RGB } from "./font.ts";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER: RGB = [246, 241, 229];
const INK: RGB = [25, 25, 25];
const RED: RGB = [179, 39, 30];
const NAVY: RGB = [29, 53, 87];
const TEAL: RGB = [30, 107, 90];
const GOLD: RGB = [201, 162, 39];
const SKY: RGB = [127, 179, 213];
const SEA: RGB = [46, 110, 142];
const SAND: RGB = [232, 220, 195];
const GREY: RGB = [107, 107, 107];
const WHITE: RGB = [255, 255, 255];
const BLACK: RGB = [16, 16, 16];
const DARK: RGB = [32, 32, 36];
const GREEN: RGB = [46, 125, 50];
const AMBER: RGB = [178, 106, 0];
const BLUE: RGB = [29, 78, 137];
const LGREY: RGB = [210, 210, 205];
const MGREY: RGB = [150, 150, 145];
const STRIP: RGB = [26, 26, 30];

// ---------- canvas ----------
const buf = new Uint8Array(W * H * 3);
function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w));
  const y1 = Math.min(H, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
    }
  }
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let xx = -dx; xx <= dx; xx++) px(cx + xx, cy + dy, c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  poly([[x0, y0], [x1, y1], [x2, y2]], c);
}
function poly(pts: number[][], c: RGB): void {
  let minY = Infinity, maxY = -Infinity;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) px(x, y, c);
    }
  }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const dx = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
    for (let xx = -dx; xx <= dx; xx++) px(cx + xx, cy + dy, c);
  }
}
// fraction helpers bound to a rect
function S(x: number, y: number, w: number, h: number) {
  return {
    rx: (f: number) => Math.round(x + f * w),
    ry: (f: number) => Math.round(y + f * h),
    rw: (f: number) => Math.round(f * w),
    rh: (f: number) => Math.round(f * h),
  };
}

// ---------- real type (font.ts) ----------
// y is the BASELINE. Returns width drawn; missing glyphs count as truncations.
let truncations = 0;
function T(x: number, y: number, text: string, face: Face, pxSize: number, c: RGB): number {
  const r = fDraw(buf, W, H, Math.round(x), Math.round(y), text, face, pxSize, c);
  truncations += r.missing;
  return r.w;
}
function TC(cx: number, y: number, text: string, face: Face, pxSize: number, c: RGB): number {
  const w = fMeasure(text, face, pxSize);
  return T(Math.round(cx - w / 2), y, text, face, pxSize, c);
}
function MW(text: string, face: Face, pxSize: number): number {
  return fMeasure(text, face, pxSize);
}
// Draw pre-wrapped lines (already wrapped by fWrap); count a truncation if
// a line is too wide or there are too many lines.
function TL(x: number, y: number, lines: string[], face: Face, pxSize: number, c: RGB, maxW: number, lineH: number, maxLines: number): void {
  if (lines.length > maxLines) truncations++;
  const n = Math.min(lines.length, maxLines);
  for (let i = 0; i < n; i++) {
    if (MW(lines[i], face, pxSize) > maxW) truncations++;
    T(x, y + i * lineH, lines[i], face, pxSize, c);
  }
}

// ---------- PNG encoder ----------
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let cc = n;
  for (let k = 0; k < 8; k++) cc = cc & 1 ? 0xedb88320 ^ (cc >>> 1) : cc >>> 1;
  CRC_TABLE[n] = cc;
}
function crc32(d: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = CRC_TABLE[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcIn = new Uint8Array(4 + data.length);
  crcIn.set(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc32(crcIn));
  return out;
}
function encodePNG(): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

// ---------- data ----------
// All facts verified in v2/v3 research. Headlines/body are the page text;
// the WHY line is the "why it matters" takeaway on heroes.
type Story = {
  n: number; place: string; kicker: string; head: string; body: string;
  why?: string; src: string; badge: string;
};
const HEROES: Story[] = [
  {
    n: 1, place: "GULF OF OMAN", kicker: "BLOCKADE",
    head: "US disables ship in Iran blockade",
    body: "A US jet hit the stern of the Palau-flagged Pacific Archer; propulsion disabled, crew unharmed.",
    why: "WHY IT MATTERS: the 15th ship disabled; 158 turned back.",
    src: "CENTCOM", badge: "OFFICIAL",
  },
  {
    n: 2, place: "CHINA", kicker: "MARKETS",
    head: "China stocks leap 4.2%",
    body: "The CSI 300 rose 4.2%, its best day since October 2024, after Beijing pledged support for the market.",
    why: "WHY IT MATTERS: the rally spread to Seoul and Tokyo.",
    src: "REUTERS", badge: "REPORTED",
  },
  {
    n: 3, place: "WELLINGTON", kicker: "ELECTION",
    head: "New Zealand hung at 65–65",
    body: "The final count left the coalition one seat short of a majority; seven seats hold the balance of power.",
    why: "WHY IT MATTERS: seven seats decide who governs.",
    src: "ELECTORAL COMMISSION", badge: "OFFICIAL",
  },
];
const MIDS: Story[] = [
  {
    n: 4, place: "BERLIN", kicker: "BUDGET",
    head: "Bundestag passes €556bn budget",
    body: "Merz's coalition won 317–260 in a record vote.",
    src: "REUTERS", badge: "OFFICIAL",
  },
  {
    n: 5, place: "MOMBASA", kicker: "TRIAL",
    head: "Cult leader guilty of 123 deaths",
    body: "Mackenzie convicted over the Shakahola mass deaths.",
    src: "REUTERS", badge: "OFFICIAL",
  },
  {
    n: 6, place: "PARIS · LONDON", kicker: "CYBER",
    head: "Cyberattack hits AFP and DWP",
    body: "AFP went dark; Britain's benefits system went offline.",
    src: "AP", badge: "REPORTED",
  },
  {
    n: 7, place: "TOKYO", kicker: "SKATING",
    head: "Malinin: world record 114.81",
    body: "The American beat Chen's mark at the NHK Trophy.",
    src: "REUTERS", badge: "OFFICIAL",
  },
  {
    n: 8, place: "MECCA", kicker: "DEFENCE",
    head: "Mecca pact sealed by three nations",
    body: "Turkey, Saudi and Pakistan signed a defence pact.",
    src: "AP", badge: "REPORTED",
  },
  {
    n: 9, place: "GAZA", kicker: "STRIKE",
    head: "Hamas chief's son survives strike",
    body: "A dawn strike hit the family home; the son was unharmed.",
    src: "REUTERS", badge: "REPORTED",
  },
  {
    n: 10, place: "UGANDA", kicker: "HEALTH",
    head: "First mRNA Ebola trial begins",
    body: "Uganda enrolled 224 volunteers in the first trial.",
    src: "REUTERS", badge: "OFFICIAL",
  },
  {
    n: 11, place: "UKRAINE", kicker: "WAR",
    head: "155 drones in a single night",
    body: "Ukraine downed 110 of them; one person was killed.",
    src: "AP", badge: "REPORTED",
  },
  {
    n: 12, place: "NEW YORK", kicker: "MARKETS",
    head: "Wall Street rallies to a record",
    body: "S&P 500 up 1.6% to 7,297.49, best week since April.",
    src: "AP", badge: "REPORTED",
  },
  {
    n: 13, place: "NEW DELHI", kicker: "POLITICS",
    head: "Parliament to grow to 850 seats",
    body: "Cabinet approved delimitation; a third of seats go to women.",
    src: "REUTERS", badge: "REPORTED",
  },
];
// Briefs, numbered 14–40, ordered by region (EUROPE, E. EUROPE, EAST ASIA,
// SE ASIA, AFRICA, M. EAST, N. AMERICA, LATIN AM, OCEANIA, WORLD).
const BRIEFS: { n: number; text: string }[] = [
  { n: 14, text: "Spain votes Sunday" },
  { n: 15, text: "26 turtles in a case" },
  { n: 16, text: "Estonia sends jets" },
  { n: 17, text: "Norse airline fails" },
  { n: 18, text: "Marquez quits MotoGP" },
  { n: 19, text: "Kyiv offers truce" },
  { n: 20, text: "Laser downs drone (claim)" },
  { n: 21, text: "Zelenskyy warns" },
  { n: 22, text: "Putin shows Zircon" },
  { n: 23, text: "N Korea halts aid (claim)" },
  { n: 24, text: "Bogor miners lost" },
  { n: 25, text: "Niger: 13 killed" },
  { n: 26, text: "Bissau vote delayed" },
  { n: 27, text: "Return to Khartoum" },
  { n: 28, text: "Jazan refinery shut" },
  { n: 29, text: "MSF clinic hit, 2 killed" },
  { n: 30, text: "Allies reject tariff" },
  { n: 31, text: "Trump probes GDP" },
  { n: 32, text: "Black Friday: $9.7bn" },
  { n: 33, text: "Quebec bill upheld" },
  { n: 34, text: "OpenAI counter-sues" },
  { n: 35, text: "Mexico protests DEA" },
  { n: 36, text: "Brazil bank chief" },
  { n: 37, text: "Ecuador floods kill 34" },
  { n: 38, text: "Deepest eruption" },
  { n: 39, text: "China-Mexico talks" },
  { n: 40, text: "Amazon strikes, 20 countries" },
];
// Numbers panel: figure + label. (7,297.49 lives in the Wall St mid body.)
const NUMBERS: [string, string][] = [
  ["65/130", "NZ SEATS"],
  ["+4.2%", "CHINA STOCKS"],
  ["155", "DRONES"],
  ["123", "CULT DEATHS"],
  ["114.81", "MALININ"],
  ["€556bn", "GERMAN BUDGET"],
];
// Region chips: region + story count, sums to 40.
const CHIPS: [string, number][] = [
  ["EUROPE", 7], ["E. EUROPE", 5], ["EAST ASIA", 3], ["SOUTH ASIA", 1],
  ["SE ASIA", 1], ["AFRICA", 5], ["M. EAST", 5], ["N. AMERICA", 6],
  ["LATIN AM", 3], ["OCEANIA", 2], ["WORLD", 2],
];
// UTC strip: all six times verified from primary sources (see V4-NOTES.md).
// 11:30 (not 11:35) — ISU schedule, men SP ends 20:30 JST = 11:30 UTC.
// 04:00 China pledge substitutes the unverifiable 17:22 ship-strike time.
const UTC_STRIP = "01:00 NZ COUNT · 04:00 CHINA PLEDGE · 07:00 SHANGHAI CLOSE · 08:34 UK OUTAGE · 11:30 MALININ RECORD · 18:00 WALL ST CLOSE";

// ---------- scenes ----------
// Each scene draws art into (x, y, w, h); layout adds the place strip and
// the number badge. In-scene labels use the real font (baseline = top + size).
function sceneArcher(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, Math.round(h * 0.42), [20, 50, 74]);
  rect(x, y + Math.round(h * 0.42), w, Math.round(h * 0.30), [29, 78, 107]);
  rect(x, y + Math.round(h * 0.72), w, h - Math.round(h * 0.72), [46, 110, 142]);
  // distant second ship on the horizon
  rect(s.rx(0.80), s.ry(0.44), s.rw(0.14), s.rh(0.06), [16, 42, 60]);
  rect(s.rx(0.84), s.ry(0.40), s.rw(0.05), s.rh(0.04), [16, 42, 60]);
  // jet + contrail
  line(s.rx(0.60), s.ry(0.16), s.rx(0.95), s.ry(0.10), WHITE);
  tri(s.rx(0.62), s.ry(0.14), s.rx(0.70), s.ry(0.18), s.rx(0.62), s.ry(0.22), [200, 205, 210]);
  rect(s.rx(0.66), s.ry(0.155), s.rw(0.05), s.rh(0.03), [200, 205, 210]);
  // ship hull
  rect(s.rx(0.08), s.ry(0.55), s.rw(0.62), s.rh(0.16), [16, 42, 60]);
  tri(s.rx(0.70), s.ry(0.55), s.rx(0.80), s.ry(0.63), s.rx(0.70), s.ry(0.71), [16, 42, 60]);
  rect(s.rx(0.12), s.ry(0.46), s.rw(0.10), s.rh(0.09), [16, 42, 60]); // bridge
  rect(s.rx(0.26), s.ry(0.42), s.rw(0.08), s.rh(0.13), [90, 60, 50]); // containers
  rect(s.rx(0.36), s.ry(0.42), s.rw(0.08), s.rh(0.13), [60, 90, 60]);
  rect(s.rx(0.46), s.ry(0.42), s.rw(0.08), s.rh(0.13), [90, 80, 40]);
  // wake
  line(s.rx(0.08), s.ry(0.72), s.rx(0.01), s.ry(0.86), WHITE);
  line(s.rx(0.10), s.ry(0.72), s.rx(0.04), s.ry(0.92), WHITE);
  line(s.rx(0.30), s.ry(0.72), s.rx(0.24), s.ry(0.90), WHITE);
  // star-burst at stern
  const bx = s.rx(0.78), by = s.ry(0.56);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    line(bx, by, Math.round(bx + 14 * Math.cos(a)), Math.round(by + 14 * Math.sin(a)), GOLD);
  }
  disc(bx, by, 3, GOLD);
}
function sceneChina(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [20, 38, 63]);
  // skyline silhouettes
  const blds = [0.10, 0.30, 0.55, 0.35, 0.70, 0.45, 0.85, 0.60, 0.25, 0.75];
  for (let i = 0; i < 10; i++) {
    const bw = w / 10;
    rect(Math.round(x + i * bw + 1), Math.round(y + h * (1 - blds[i]) * 0.75), Math.round(bw - 2), Math.round(h * blds[i] * 0.75), [12, 24, 38]);
  }
  // rising chart line (CSI 300) + second line (Kospi)
  const pts = [[0.05, 0.78], [0.20, 0.70], [0.35, 0.72], [0.50, 0.55], [0.65, 0.48], [0.80, 0.30], [0.95, 0.18]];
  for (let i = 0; i + 1 < pts.length; i++) {
    line(s.rx(pts[i][0]), s.ry(pts[i][1]), s.rx(pts[i + 1][0]), s.ry(pts[i + 1][1]), [46, 204, 113]);
    line(s.rx(pts[i][0]), s.ry(pts[i][1]) + 1, s.rx(pts[i + 1][0]), s.ry(pts[i + 1][1]) + 1, [46, 204, 113]);
  }
  for (const p of pts) disc(s.rx(p[0]), s.ry(p[1]), 2, [46, 204, 113]);
  const pts2 = [[0.05, 0.86], [0.25, 0.82], [0.45, 0.76], [0.65, 0.66], [0.85, 0.52], [0.95, 0.46]];
  for (let i = 0; i + 1 < pts2.length; i++) {
    line(s.rx(pts2[i][0]), s.ry(pts2[i][1]), s.rx(pts2[i + 1][0]), s.ry(pts2[i + 1][1]), [240, 240, 240]);
  }
  T(s.rx(0.52), s.ry(0.06) + 20, "+4.2%", "serif", 20, GOLD);
}
function sceneNZ(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [239, 231, 211]);
  const cx = s.rx(0.5), cy = s.ry(1.02), r = Math.round(h * 0.75);
  // hemicycle arc: left half dark, right half light
  for (let a = 0; a <= Math.PI; a += 0.02) {
    const px2 = Math.round(cx + r * Math.cos(a));
    const py2 = Math.round(cy - r * Math.sin(a));
    disc(px2, py2, 4, a < Math.PI / 2 ? NAVY : LGREY);
  }
  line(cx, cy - r - 4, cx, cy - r + 4, INK);
  // ballot box, bottom left
  rect(s.rx(0.04), s.ry(0.78), s.rw(0.14), s.rh(0.14), NAVY);
  rect(s.rx(0.06), s.ry(0.74), s.rw(0.10), s.rh(0.04), WHITE);
  // 7 deciding seats: seven gold dots under the arc
  for (let i = 0; i < 7; i++) disc(s.rx(0.30 + i * 0.065), s.ry(0.90), 3, GOLD);
  T(s.rx(0.62), s.ry(0.05) + 18, "65/130", "serif", 18, NAVY);
}
function sceneBundestag(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, SAND);
  // building facade
  rect(s.rx(0.18), s.ry(0.30), s.rw(0.64), s.rh(0.50), NAVY);
  tri(s.rx(0.14), s.ry(0.30), s.rx(0.50), s.ry(0.10), s.rx(0.86), s.ry(0.30), NAVY);
  for (let i = 0; i < 5; i++) rect(s.rx(0.22 + i * 0.12), s.ry(0.34), s.rw(0.05), s.rh(0.42), WHITE);
  // vote bars
  rect(s.rx(0.08), s.ry(0.84), s.rw(0.50), s.rh(0.10), GREEN);
  rect(s.rx(0.58), s.ry(0.84), s.rw(0.34), s.rh(0.10), RED);
  rect(s.rx(0.58), s.ry(0.00), s.rw(0.42), s.rh(0.32), SAND);
  T(s.rx(0.60), s.ry(0.02) + 14, "€556bn", "serif", 14, NAVY);
}
function sceneMackenzie(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [240, 234, 216]);
  // scales of justice
  const cx = s.rx(0.30);
  line(cx, s.ry(0.18), cx, s.ry(0.85), INK);
  line(s.rx(0.14), s.ry(0.28), s.rx(0.46), s.ry(0.28), INK);
  line(s.rx(0.14), s.ry(0.28), s.rx(0.10), s.ry(0.52), INK);
  line(s.rx(0.14), s.ry(0.28), s.rx(0.18), s.ry(0.52), INK);
  tri(s.rx(0.08), s.ry(0.52), s.rx(0.20), s.ry(0.52), s.rx(0.14), s.ry(0.62), INK);
  line(s.rx(0.46), s.ry(0.28), s.rx(0.42), s.ry(0.52), INK);
  line(s.rx(0.46), s.ry(0.28), s.rx(0.50), s.ry(0.52), INK);
  tri(s.rx(0.40), s.ry(0.52), s.rx(0.52), s.ry(0.52), s.rx(0.46), s.ry(0.62), INK);
  rect(s.rx(0.24), s.ry(0.85), s.rw(0.12), s.rh(0.06), INK);
  T(s.rx(0.58), s.ry(0.32) + 22, "123", "serif", 22, RED);
}
function sceneCyber(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [26, 26, 26]);
  // main terminal window
  rect(s.rx(0.06), s.ry(0.10), s.rw(0.58), s.rh(0.62), [42, 42, 42]);
  rect(s.rx(0.06), s.ry(0.10), s.rw(0.58), s.rh(0.10), [60, 60, 60]);
  // code lines inside the window
  for (let i = 0; i < 5; i++) {
    line(s.rx(0.10), s.ry(0.26 + i * 0.09), s.rx(0.30 + (i % 3) * 0.10), s.ry(0.26 + i * 0.09), [46, 204, 113]);
  }
  // glitch lines
  line(s.rx(0.08), s.ry(0.18), s.rx(0.62), s.ry(0.14), RED);
  line(s.rx(0.08), s.ry(0.66), s.rx(0.62), s.ry(0.62), [46, 204, 113]);
  // second, smaller window (DWP) bottom right
  rect(s.rx(0.68), s.ry(0.52), s.rw(0.26), s.rh(0.30), [42, 42, 42]);
  rect(s.rx(0.68), s.ry(0.52), s.rw(0.26), s.rh(0.08), [60, 60, 60]);
  line(s.rx(0.71), s.ry(0.66), s.rx(0.91), s.ry(0.66), RED);
  line(s.rx(0.71), s.ry(0.74), s.rx(0.84), s.ry(0.74), [46, 204, 113]);
  // warning triangle top right
  tri(s.rx(0.74), s.ry(0.34), s.rx(0.88), s.ry(0.34), s.rx(0.81), s.ry(0.14), GOLD);
  rect(s.rx(0.80), s.ry(0.20), s.rw(0.02), s.rh(0.08), DARK);
  disc(s.rx(0.81), s.ry(0.31), 2, DARK);
  // padlock
  const lx = s.rx(0.30), ly = s.ry(0.78), lw = s.rw(0.14), lh = s.rh(0.14);
  rect(lx, ly, lw, lh, GOLD);
  disc(Math.round(lx + lw / 2), Math.round(ly + lh / 2), 2, DARK);
  line(lx + 2, ly, lx + 2, ly - 5, GOLD);
  line(lx + lw - 2, ly, lx + lw - 2, ly - 5, GOLD);
  line(lx + 2, ly - 5, lx + lw - 2, ly - 5, GOLD);
  T(s.rx(0.48), s.ry(0.80) + 13, "OFFLINE", "sansbold", 13, RED);
}
function sceneMalinin(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [214, 234, 248]);
  ellipse(s.rx(0.5), s.ry(0.55), s.rw(0.42), s.rh(0.32), WHITE);
  // skater silhouette: head + leaning body + leg
  disc(s.rx(0.46), s.ry(0.30), 4, NAVY);
  line(s.rx(0.46), s.ry(0.34), s.rx(0.52), s.ry(0.55), NAVY);
  line(s.rx(0.52), s.ry(0.55), s.rx(0.62), s.ry(0.72), NAVY);
  line(s.rx(0.52), s.ry(0.55), s.rx(0.40), s.ry(0.72), NAVY);
  line(s.rx(0.48), s.ry(0.42), s.rx(0.60), s.ry(0.36), NAVY);
  // scoreboard
  rect(s.rx(0.06), s.ry(0.08), s.rw(0.40), s.rh(0.24), DARK);
  T(s.rx(0.09), s.ry(0.12) + 12, "114.81", "sansbold", 12, WHITE);
}
function sceneMecca(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [30, 107, 74]);
  // three flags
  const flags: RGB[] = [[0, 122, 61], [179, 39, 30], [0, 122, 61]];
  for (let i = 0; i < 3; i++) {
    const fx = s.rx(0.16 + i * 0.26);
    rect(fx, s.ry(0.14), s.rw(0.18), s.rh(0.30), flags[i]);
    rect(fx, s.ry(0.14), s.rw(0.18), s.rh(0.10), WHITE);
    line(fx + 2, s.ry(0.14), fx + 2, s.ry(0.62), INK);
  }
  // shield
  poly([[s.rx(0.38), s.ry(0.55)], [s.rx(0.62), s.ry(0.55)], [s.rx(0.62), s.ry(0.72)],
    [s.rx(0.50), s.ry(0.88)], [s.rx(0.38), s.ry(0.72)]], GOLD);
  disc(s.rx(0.50), s.ry(0.66), 3, [30, 107, 74]);
  // gold ribbon under the shield
  rect(s.rx(0.36), s.ry(0.92), s.rw(0.28), s.rh(0.05), GOLD);
}
function sceneGaza(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [232, 168, 124]);
  rect(x, y + Math.round(h * 0.55), w, h - Math.round(h * 0.55), [180, 120, 90]);
  // skyline silhouette
  const blds = [0.35, 0.55, 0.42, 0.62, 0.48, 0.38];
  for (let i = 0; i < 6; i++) {
    const bw = w / 6;
    rect(Math.round(x + i * bw + 1), Math.round(y + h * (1 - blds[i]) * 0.85), Math.round(bw - 2), Math.round(h * blds[i] * 0.85), [60, 45, 40]);
  }
  // shield outline with check
  poly([[s.rx(0.72), s.ry(0.12)], [s.rx(0.90), s.ry(0.12)], [s.rx(0.90), s.ry(0.34)],
    [s.rx(0.81), s.ry(0.50)], [s.rx(0.72), s.ry(0.34)]], WHITE);
  poly([[s.rx(0.75), s.ry(0.16)], [s.rx(0.87), s.ry(0.16)], [s.rx(0.87), s.ry(0.32)],
    [s.rx(0.81), s.ry(0.44)], [s.rx(0.75), s.ry(0.32)]], [232, 168, 124]);
  line(s.rx(0.76), s.ry(0.28), s.rx(0.80), s.ry(0.34), WHITE);
  line(s.rx(0.80), s.ry(0.34), s.rx(0.87), s.ry(0.20), WHITE);
}
function sceneEbola(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [239, 239, 239]);
  // second vial, behind
  const vx2 = s.rx(0.06), vy2 = s.ry(0.26), vw2 = s.rw(0.12), vh2 = s.rh(0.42);
  rect(vx2, vy2, vw2, vh2, [200, 225, 235]);
  rect(vx2, vy2 + Math.round(vh2 * 0.5), vw2, vh2 - Math.round(vh2 * 0.5), TEAL);
  // main vial
  const vx = s.rx(0.20), vy = s.ry(0.16), vw = s.rw(0.16), vh = s.rh(0.58);
  rect(vx, vy, vw, vh, [190, 220, 230]);
  rect(vx, vy + Math.round(vh * 0.45), vw, vh - Math.round(vh * 0.45), TEAL);
  rect(vx - 2, vy - 6, vw + 4, 6, DARK);
  rect(vx + 2, vy + Math.round(vh * 0.2), vw - 4, 3, WHITE);
  // syringe, diagonal
  line(s.rx(0.52), s.ry(0.80), s.rx(0.86), s.ry(0.30), INK);
  rect(s.rx(0.50), s.ry(0.76), s.rw(0.10), s.rh(0.08), TEAL);
  line(s.rx(0.86), s.ry(0.30), s.rx(0.94), s.ry(0.18), INK);
  // rough Uganda outline
  poly([[s.rx(0.68), s.ry(0.30)], [s.rx(0.82), s.ry(0.26)], [s.rx(0.92), s.ry(0.38)],
    [s.rx(0.88), s.ry(0.58)], [s.rx(0.74), s.ry(0.66)], [s.rx(0.64), s.ry(0.48)]], GREEN);
  T(s.rx(0.40), s.ry(0.30) + 14, "mRNA", "sansbold", 14, TEAL);
  // 224 volunteers badge
  rect(s.rx(0.40), s.ry(0.52), s.rw(0.22), s.rh(0.22), RED);
  T(s.rx(0.44), s.ry(0.56) + 12, "224", "sansbold", 12, WHITE);
}
function sceneDrones(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [16, 24, 40]);
  // stars
  const stars: [number, number][] = [[0.08, 0.12], [0.22, 0.08], [0.38, 0.16], [0.55, 0.08], [0.72, 0.14], [0.88, 0.10], [0.95, 0.30], [0.12, 0.30], [0.30, 0.28]];
  for (const st of stars) disc(s.rx(st[0]), s.ry(st[1]), 1, WHITE);
  // drone: X frame + rotors + body
  const cx = s.rx(0.42), cy = s.ry(0.55), r = s.rw(0.16);
  line(cx - r, cy - r, cx + r, cy + r, [160, 165, 170]);
  line(cx - r, cy + r, cx + r, cy - r, [160, 165, 170]);
  disc(cx - r, cy - r, 3, [200, 205, 210]);
  disc(cx + r, cy - r, 3, [200, 205, 210]);
  disc(cx - r, cy + r, 3, [200, 205, 210]);
  disc(cx + r, cy + r, 3, [200, 205, 210]);
  rect(cx - 8, cy - 4, 16, 8, [200, 205, 210]);
  // defense bursts (kept clear of the "155" label at top right)
  for (const b of [[0.62, 0.18], [0.86, 0.62]] as const) {
    const bx = s.rx(b[0]), by = s.ry(b[1]);
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      line(bx, by, Math.round(bx + 9 * Math.cos(a)), Math.round(by + 9 * Math.sin(a)), GOLD);
    }
    disc(bx, by, 2, GOLD);
  }
  T(s.rx(0.68), s.ry(0.06) + 16, "155", "serif", 16, GOLD);
}
function sceneWallSt(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [16, 24, 40]);
  // grid
  for (let i = 1; i < 4; i++) line(x, s.ry(i * 0.25), x + w, s.ry(i * 0.25), [40, 52, 70]);
  // candlesticks, rising
  const candles: [number, number, number, boolean][] = [
    [0.08, 0.78, 0.10, false], [0.20, 0.72, 0.09, true], [0.32, 0.66, 0.10, true],
    [0.44, 0.62, 0.09, false], [0.56, 0.52, 0.11, true], [0.68, 0.42, 0.10, true],
    [0.80, 0.30, 0.11, true], [0.90, 0.20, 0.09, true],
  ];
  for (const [fx, fy, fh, up] of candles) {
    const cw = Math.max(4, s.rw(0.06));
    const cx0 = s.rx(fx);
    const top = s.ry(fy - fh);
    const bot = s.ry(fy);
    line(cx0, top - 4, cx0, bot + 4, up ? [46, 204, 113] : [231, 76, 60]);
    rect(cx0 - Math.floor(cw / 2), top, cw, bot - top, up ? [46, 204, 113] : [231, 76, 60]);
  }
  // gold trend arrow
  line(s.rx(0.06), s.ry(0.80), s.rx(0.92), s.ry(0.16), GOLD);
  line(s.rx(0.92), s.ry(0.16), s.rx(0.80), s.ry(0.16), GOLD);
  line(s.rx(0.92), s.ry(0.16), s.rx(0.92), s.ry(0.28), GOLD);
  T(s.rx(0.06), s.ry(0.06) + 13, "+1.6%", "sansbold", 13, [46, 204, 113]);
}
function sceneIndia(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, SAND);
  // flag on top
  rect(s.rx(0.46), s.ry(0.06), s.rw(0.08), s.rh(0.04), [255, 153, 51]);
  rect(s.rx(0.46), s.ry(0.10), s.rw(0.08), s.rh(0.04), WHITE);
  rect(s.rx(0.46), s.ry(0.14), s.rw(0.08), s.rh(0.04), [19, 136, 8]);
  line(s.rx(0.50), s.ry(0.06), s.rx(0.50), s.ry(0.22), INK);
  // triangular parliament facade (new building)
  tri(s.rx(0.16), s.ry(0.62), s.rx(0.50), s.ry(0.22), s.rx(0.84), s.ry(0.62), NAVY);
  rect(s.rx(0.16), s.ry(0.62), s.rw(0.68), s.rh(0.22), NAVY);
  for (let i = 0; i < 6; i++) rect(s.rx(0.22 + i * 0.10), s.ry(0.64), s.rw(0.04), s.rh(0.16), WHITE);
  // steps
  rect(s.rx(0.28), s.ry(0.84), s.rw(0.44), s.rh(0.05), [120, 120, 115]);
  rect(s.rx(0.22), s.ry(0.89), s.rw(0.56), s.rh(0.05), [100, 100, 95]);
  T(s.rx(0.06), s.ry(0.06) + 13, "543-850", "sansbold", 13, NAVY);
}
const SCENES: ((x: number, y: number, w: number, h: number) => void)[] = [
  sceneArcher, sceneChina, sceneNZ, sceneBundestag, sceneMackenzie,
  sceneCyber, sceneMalinin, sceneMecca, sceneGaza, sceneEbola,
  sceneDrones, sceneWallSt, sceneIndia,
];

// ---------- world map ----------
// Pins reordered to v4 story numbers (1–13); pin 13 is New Delhi.
const CONTINENTS: number[][][] = [
  [[8, 30], [60, 18], [95, 28], [105, 45], [88, 70], [70, 95], [45, 80], [20, 55], [8, 40]],
  [[95, 10], [112, 12], [115, 24], [100, 26]],
  [[95, 105], [120, 100], [135, 120], [125, 155], [110, 175], [100, 150], [92, 125]],
  [[155, 30], [175, 22], [190, 30], [185, 45], [170, 55], [158, 45]],
  [[155, 60], [185, 58], [200, 75], [195, 105], [180, 135], [165, 120], [152, 90], [150, 70]],
  [[195, 25], [250, 15], [310, 25], [325, 45], [300, 70], [270, 85], [240, 75], [210, 60], [195, 40]],
  [[275, 130], [310, 128], [320, 145], [300, 160], [278, 152]],
  [[255, 105], [272, 102], [275, 118], [258, 120]],
];
const PINS: [number, number][] = [
  [220, 68], [276, 62], [318, 138], [180, 32], [206, 102],
  [156, 30], [292, 58], [203, 78], [192, 58], [188, 88],
  [198, 44], [96, 53], [232, 72],
];
function drawMap(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [191, 217, 232]);
  for (const cont of CONTINENTS) {
    poly(cont.map((p) => [x + Math.round((p[0] / 330) * w), y + Math.round((p[1] / 190) * h)]), [143, 169, 143]);
  }
  for (let i = 0; i < PINS.length; i++) {
    const px2 = x + Math.round((PINS[i][0] / 330) * w);
    const py2 = y + Math.round((PINS[i][1] / 190) * h);
    disc(px2, py2, 5, RED);
    const ns = String(i + 1);
    TC(px2, py2 + 3, ns, "sansbold", 9, WHITE);
  }
}

// ---------- layout ----------
const BADGE: Record<string, RGB> = {
  OFFICIAL: BLUE, REPORTED: GREEN, CLAIM: AMBER, "ON RECORD": MGREY,
};
function badgeSquare(x: number, y: number, size: number, badge: string): void {
  rect(x, y, size, size, BADGE[badge] ?? MGREY);
}
function placeStrip(x: number, y: number, w: number, h: number, place: string, pxSize: number): void {
  rect(x, y, w, h, DARK);
  T(x + 5, y + h - 3, place, "sansbold", pxSize, WHITE);
}
function numberBadge(cx: number, cy: number, r: number, n: number, pxSize: number): void {
  disc(cx, cy, r, RED);
  TC(cx, cy + Math.round(pxSize * 0.36), String(n), "sansbold", pxSize, WHITE);
}
function heroCell(x: number, y: number, w: number, st: Story): void {
  const sceneH = 132;
  rect(x, y, w, sceneH, INK);
  SCENES[st.n - 1](x + 1, y + 1, w - 2, sceneH - 2);
  placeStrip(x + 1, y + sceneH - 12, w - 2, 12, st.place, 10);
  numberBadge(x + 13, y + 13, 9, st.n, 11);
  // kicker
  T(x, y + sceneH + 16, st.kicker, "sansbold", 11, RED);
  // headline, 2 lines serif bold 26
  const headLines = fWrap(st.head, "serif", 26, w);
  TL(x, y + sceneH + 42, headLines, "serif", 26, INK, w, 30, 2);
  // body, up to 3 lines sans 13
  const bodyLines = fWrap(st.body, "sans", 13, w);
  TL(x, y + sceneH + 92, bodyLines, "sans", 13, INK, w, 16, 3);
  // WHY line, up to 2 lines sansbold 12 red
  if (st.why) {
    const whyLines = fWrap(st.why, "sansbold", 12, w);
    TL(x, y + sceneH + 140, whyLines, "sansbold", 12, RED, w, 15, 2);
  }
  // source
  badgeSquare(x, y + sceneH + 164, 9, st.badge);
  T(x + 13, y + sceneH + 172, st.src + " · " + st.badge, "sans", 11, GREY);
}
function midCell(x: number, y: number, w: number, st: Story): void {
  const sceneH = 72;
  rect(x, y, w, sceneH, INK);
  SCENES[st.n - 1](x + 1, y + 1, w - 2, sceneH - 2);
  placeStrip(x + 1, y + sceneH - 10, w - 2, 10, st.place, 9);
  numberBadge(x + 11, y + 11, 8, st.n, 10);
  // headline, 2 lines serif bold 17
  const headLines = fWrap(st.head, "serif", 17, w);
  TL(x, y + sceneH + 18, headLines, "serif", 17, INK, w, 20, 2);
  // body, up to 2 lines sans 12
  const bodyLines = fWrap(st.body, "sans", 12, w);
  TL(x, y + sceneH + 58, bodyLines, "sans", 12, INK, w, 14, 2);
  // source
  badgeSquare(x, y + sceneH + 84, 8, st.badge);
  T(x + 12, y + sceneH + 91, st.src + " · " + st.badge, "sans", 10, GREY);
}
function numbersPanel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, STRIP);
  T(x + 12, y + 24, "THE DAY IN NUMBERS", "sansbold", 13, WHITE);
  line(x + 12, y + 32, x + w - 12, y + 32, [90, 90, 100]);
  for (let i = 0; i < NUMBERS.length; i++) {
    const ny = y + 62 + i * 44;
    T(x + 12, ny, NUMBERS[i][0], "serif", 26, WHITE);
    T(x + 12, ny + 16, NUMBERS[i][1], "sans", 11, LGREY);
    if (i > 0) line(x + 12, ny - 14, x + w - 12, ny - 14, [60, 60, 70]);
  }
}

function main(): void {
  rect(0, 0, W, H, PAPER);
  // top bar
  rect(0, 0, W, 20, STRIP);
  T(12, 15, "THE DAY'S NEWS, WORLDWIDE", "sansbold", 12, WHITE);
  const rb = "40 STORIES · 11 REGIONS · 19 FIELDS";
  T(W - 12 - MW(rb, "sansbold", 12), 15, rb, "sansbold", 12, WHITE);
  // masthead
  T((W - MW("Friday 27 November 2026", "masthead", 84)) / 2, 104, "Friday 27 November 2026", "masthead", 84, NAVY);
  // subtitle
  TC(W / 2, 132, "US says it disabled a blockade runner · Chinese shares soar · New Zealand's coalition falls a seat short", "serif", 17, RED);
  line(12, 142, W - 12, 142, INK);
  // region chips, centred (11px so all 11 fit in 1000px)
  let chipTotal = 0;
  for (const ch of CHIPS) chipTotal += MW(ch[0] + " " + ch[1], "sansbold", 11) + 12;
  chipTotal += (CHIPS.length - 1) * 5;
  if (chipTotal > 1000) truncations++;
  let cx = Math.round((W - chipTotal) / 2);
  for (const ch of CHIPS) {
    const label = ch[0] + " " + ch[1];
    const cw = MW(label, "sansbold", 11) + 12;
    rect(cx, 148, cw, 18, PAPER);
    rect(cx, 148, cw, 1, INK); rect(cx, 166, cw, 1, INK);
    rect(cx, 148, 1, 18, INK); rect(cx + cw - 1, 148, 1, 18, INK);
    T(cx + 6, 161, label, "sansbold", 11, INK);
    cx += cw + 5;
  }
  // UTC strip
  rect(12, 172, W - 24, 20, STRIP);
  const utcW = MW(UTC_STRIP, "sansbold", 12);
  if (utcW > W - 40) truncations++;
  TC(W / 2, 186, UTC_STRIP, "sansbold", 12, WHITE);
  // heroes + numbers panel
  const heroW = 244;
  for (let i = 0; i < 3; i++) heroCell(12 + i * (heroW + 8), 200, heroW, HEROES[i]);
  numbersPanel(12 + 3 * (heroW + 8), 200, heroW, 304);
  // mids, 2 rows of 5
  for (let i = 0; i < 10; i++) {
    const row = Math.floor(i / 5), col = i % 5;
    midCell(12 + col * 202, 514 + row * 164, 190, MIDS[i]);
  }
  // briefs header
  T(12, 852, "ALSO ON FRIDAY 27 NOVEMBER — 27 MORE STORIES, BY REGION", "serif", 15, RED);
  // briefs, 3 columns x 9 rows
  for (let i = 0; i < 27; i++) {
    const b = BRIEFS[i];
    const col = Math.floor(i / 9), row = i % 9;
    const bx = 12 + col * 229;
    const by = 872 + row * 12;
    const nw = T(bx, by, String(b.n), "sansbold", 12, RED);
    if (MW(b.text, "sans", 12) > 199) truncations++;
    T(bx + nw + 4, by, b.text, "sans", 12, INK);
  }
  // map panel
  rect(712, 848, 300, 120, PAPER);
  rect(712, 848, 300, 1, INK); rect(712, 967, 300, 1, INK);
  rect(712, 848, 1, 120, INK); rect(1011, 848, 1, 120, INK);
  T(722, 860, "WHERE IT HAPPENED", "sansbold", 11, RED);
  const pinCap = "PINS 1–13";
  T(1002 - MW(pinCap, "sans", 10), 860, pinCap, "sans", 10, GREY);
  drawMap(722, 866, 280, 100);
  // date-check box
  rect(12, 972, 1000, 40, PAPER);
  rect(12, 972, 1000, 1, RED); rect(12, 1011, 1000, 1, RED);
  rect(12, 972, 1, 40, RED); rect(1011, 972, 1, 40, RED);
  T(20, 985, "DATE CHECK — FRIDAY 27 NOVEMBER 2026", "sansbold", 12, RED);
  const d1 = "LEFT OUT — not 27 Nov: Kuwait strike · de Cos · Depardieu · Cairo tanker · EU budget · storm peak · BOK hike · Ibiza tanker · Venezuela poll ban · Macy's parade delay";
  const d2 = "NOT YET: Taiwan vote Sat 28 · Victoria vote Sat 28 · Spain vote Sun 29  |  CLAIMED: Ukraine laser · N Korea aid halt";
  if (MW(d1, "sans", 11) > 984) truncations++;
  if (MW(d2, "sans", 11) > 984) truncations++;
  T(20, 998, d1, "sans", 11, INK);
  T(20, 1010, d2, "sans", 11, INK);
  // footer: HOW SURE legend + sources
  let lx = 12;
  lx += T(lx, 1021, "HOW SURE:", "sansbold", 10, INK) + 6;
  for (const name of ["OFFICIAL", "REPORTED", "CLAIM"]) {
    badgeSquare(lx, 1013, 8, name);
    lx += 11;
    lx += T(lx, 1021, name, "sans", 10, INK) + 10;
  }
  T(lx, 1021, "· Sources: AP · Reuters · AFP · WSJ · NHK · ISU · CENTCOM", "sans", 10, GREY);
  // write output
  const png = encodePNG();
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.png", png);
  console.log("STORIES: " + (HEROES.length + MIDS.length + BRIEFS.length));
  console.log("TRUNCATIONS: " + truncations);
  console.log("BYTES: " + png.length);
}

main();
