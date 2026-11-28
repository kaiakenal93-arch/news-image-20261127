// World in One Image v2 — "Friday 27 November 2026"
// Fresh build: own 5x7 bitmap font, own PNG encoder, own layout and scenes.
// Node 22 stdlib only. Writes /output/entry.png, 1024x1024, deterministic.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
type RGB = [number, number, number];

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

// ---------- 5x7 bitmap font (own design) ----------
// Each glyph: 7 rows, 5 bits (bit 4 = leftmost column).
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 21, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 19, 21, 25, 17, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31], "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [14, 16, 16, 30, 17, 17, 14], "7": [31, 1, 2, 2, 4, 4, 4],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 1, 14],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 12, 8], ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 12, 8], "'": [4, 4, 4, 0, 0, 0, 0],
  "-": [0, 0, 0, 14, 0, 0, 0], "/": [1, 1, 2, 2, 4, 8, 16],
  "%": [25, 26, 2, 4, 8, 19, 19], "+": [0, 4, 4, 14, 4, 4, 0],
  $: [4, 15, 21, 14, 10, 30, 4], "\u20AC": [14, 16, 30, 16, 30, 16, 14],
  "\u2022": [0, 0, 14, 14, 14, 0, 0], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4], "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8], "&": [12, 17, 20, 8, 21, 18, 13],
  "=": [0, 0, 14, 0, 14, 0, 0],
};

let truncations = 0;
function textW(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawGlyph(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const g = FONT[ch];
  if (!g) { truncations++; return; }
  for (let r = 0; r < 7; r++) {
    const row = g[r];
    for (let col = 0; col < 5; col++) {
      if (row & (1 << (4 - col))) rect(x + col * scale, y + r * scale, scale, scale, c);
    }
  }
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): number {
  let cx = x;
  for (const ch of s) { drawGlyph(cx, y, ch, scale, c); cx += 6 * scale; }
  return cx - x;
}
function centered(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(Math.round(cx - textW(s, scale) / 2), y, s, scale, c);
}
// Draw pre-wrapped lines; count a truncation if a line is too wide or too many lines.
function drawLines(x: number, y: number, lines: string[], scale: number, c: RGB, maxW: number, lineH: number, maxLines: number): void {
  if (lines.length > maxLines) truncations++;
  const n = Math.min(lines.length, maxLines);
  for (let i = 0; i < n; i++) {
    if (textW(lines[i], scale) > maxW) truncations++;
    drawText(x, y + i * lineH, lines[i], scale, c);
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

// ---------- story data ----------
// badge colours
const BADGE: Record<string, RGB> = {
  OFFICIAL: BLUE, REPORTED: GREEN, CLAIM: AMBER, "ON RECORD": MGREY,
};
interface Story {
  n: number; place: string; head: string[]; body: string[]; src: string; badge: string; why?: string;
}
const HEROES: Story[] = [
  { n: 1, place: "GULF OF OMAN", head: ["US DISABLES SHIP", "IN IRAN BLOCKADE"],
    body: ["CENTCOM: JET HIT STERN OF", "PACIFIC ARCHER; CREW SAFE"], src: "CENTCOM", badge: "OFFICIAL",
    why: "THE BLOCKADE NOW BITES" },
  { n: 2, place: "CHINA", head: ["CHINA STOCKS LEAP", "4.2%"],
    body: ["CSI 300 +4%, KOSPI +4.34%;", "BEST DAY IN TWO YEARS"], src: "REUTERS", badge: "REPORTED",
    why: "STATE CASH BEHIND THE RALLY" },
  { n: 3, place: "WELLINGTON", head: ["NZ HUNG AT 65-65", "ONE SEAT SHORT"],
    body: ["FINAL COUNT: 65-65;", "OPPORTUNITY DECIDES"], src: "ELECTORAL COMM.", badge: "OFFICIAL",
    why: "7 SEATS HOLD THE BALANCE" },
];
const MIDS: Story[] = [
  { n: 4, place: "BERLIN", head: ["BUNDESTAG PASSES", "€556BN"], body: ["317-260; RECORD", "DEFENCE"],
    src: "REUTERS", badge: "OFFICIAL" },
  { n: 5, place: "MOMBASA", head: ["CULT LEADER", "GUILTY"], body: ["123 DEATHS;", "MOMBASA"],
    src: "REUTERS", badge: "OFFICIAL" },
  { n: 6, place: "PARIS • LONDON", head: ["CYBER HITS AFP,", "DWP"], body: ["BENEFITS OFFLINE", "AFP DARK"],
    src: "AP", badge: "REPORTED" },
  { n: 7, place: "TOKYO", head: ["MALININ: 114.81!"], body: ["WORLD RECORD,", "TOKYO"],
    src: "REUTERS", badge: "OFFICIAL" },
  { n: 8, place: "MECCA", head: ["MECCA PACT", "SEALED"], body: ["TURKEY, SAUDI,", "PAKISTAN"],
    src: "AP", badge: "REPORTED" },
  { n: 9, place: "GAZA", head: ["HAMAS CHIEF'S", "SON LIVES"], body: ["DAWN STRIKE;", "FAMILY SAFE"],
    src: "REUTERS", badge: "REPORTED" },
  { n: 10, place: "UGANDA", head: ["FIRST MRNA EBOLA", "TRIAL"], body: ["UGANDA; 224", "VOLUNTEERS"],
    src: "REUTERS", badge: "OFFICIAL" },
  { n: 11, place: "UKRAINE", head: ["155 DRONES IN", "ONE NIGHT"], body: ["110 DOWNED;", "1 KILLED"],
    src: "AP", badge: "REPORTED" },
  { n: 12, place: "NEW YORK", head: ["WALL ST RALLIES", "+1.60%"], body: ["7,297.49; +5.6%", "BEST SINCE APRIL"],
    src: "AP", badge: "REPORTED" },
  { n: 13, place: "NEW DELHI", head: ["INDIA HOUSE +50%", "SEATS TO 850"], body: ["543 TO 850; 33%", "WOMEN'S QUOTA"],
    src: "REUTERS", badge: "OFFICIAL" },
];
interface Brief { n: number; src: string; badge: string; text: string; region: string; }
const BRIEFS: Brief[] = [
  { n: 14, src: "AP", badge: "REPORTED", text: "14 AP 26 TURTLES IN A CASE", region: "EUROPE" },
  { n: 15, src: "RTR", badge: "REPORTED", text: "15 RTR KYIV OFFERS TRUCE", region: "EUROPE" },
  { n: 16, src: "AP", badge: "CLAIM", text: "16 AP LASER DOWNS DRONE", region: "EUROPE" },
  { n: 17, src: "RTR", badge: "REPORTED", text: "17 RTR ZELENSKYY WARNS", region: "EUROPE" },
  { n: 18, src: "AP", badge: "REPORTED", text: "18 AP ESTONIA SENDS JETS", region: "EUROPE" },
  { n: 19, src: "RTR", badge: "REPORTED", text: "19 RTR PUTIN SHOWS ZIRCON", region: "EUROPE" },
  { n: 20, src: "AP", badge: "REPORTED", text: "20 AP NORSE AIRLINE FAILS", region: "EUROPE" },
  { n: 21, src: "AP", badge: "REPORTED", text: "21 AP MARQUEZ QUITS MOTOGP", region: "EUROPE" },
  { n: 22, src: "AP", badge: "REPORTED", text: "22 AP ALLIES REJECT TARIFF", region: "N. AMERICA" },
  { n: 23, src: "AP", badge: "REPORTED", text: "23 AP TRUMP PROBES GDP", region: "N. AMERICA" },
  { n: 24, src: "RTR", badge: "REPORTED", text: "24 RTR BLACK FRIDAY $13BN", region: "N. AMERICA" },
  { n: 25, src: "AP", badge: "REPORTED", text: "25 AP QUEBEC BILL UPHELD", region: "N. AMERICA" },
  { n: 26, src: "RTR", badge: "REPORTED", text: "26 RTR OPENAI COUNTER-SUES", region: "N. AMERICA" },
  { n: 27, src: "AP", badge: "REPORTED", text: "27 AP MEXICO PROTESTS DEA", region: "N. AMERICA" },
  { n: 28, src: "UNI", badge: "REPORTED", text: "28 UNI AMAZON STRIKES: 20", region: "N. AMERICA" },
  { n: 29, src: "AP", badge: "REPORTED", text: "29 AP JAZAN REFINERY SHUT", region: "M. EAST" },
  { n: 30, src: "RTR", badge: "REPORTED", text: "30 RTR MSF CLINIC HIT: 2", region: "M. EAST" },
  { n: 31, src: "AP", badge: "REPORTED", text: "31 AP NIGER: 13 KILLED", region: "AFRICA" },
  { n: 32, src: "RTR", badge: "REPORTED", text: "32 RTR BISSAU VOTE DELAYED", region: "AFRICA" },
  { n: 33, src: "AP", badge: "REPORTED", text: "33 AP RETURN TO KHARTOUM", region: "AFRICA" },
  { n: 34, src: "RTR", badge: "CLAIM", text: "34 RTR N KOREA HALTS AID", region: "ASIA" },
  { n: 35, src: "RTR", badge: "REPORTED", text: "35 RTR CHINA-MEXICO TALKS", region: "ASIA" },
  { n: 36, src: "AP", badge: "REPORTED", text: "36 AP BOGOR MINERS LOST", region: "ASIA" },
  { n: 37, src: "AP", badge: "REPORTED", text: "37 AP DEEPEST ERUPTION", region: "ASIA" },
  { n: 38, src: "RTR", badge: "REPORTED", text: "38 RTR BRAZIL BANK CHIEF", region: "LATIN AM" },
  { n: 39, src: "AJ", badge: "REPORTED", text: "39 AJ ECUADOR FLOODS: 34", region: "LATIN AM" },
];
const NUMBERS: [string, string][] = [
  ["65/130", "NZ SEATS"], ["+4.2%", "CHINA STOCKS"], ["155", "DRONES"],
  ["123", "CULT DEATHS"], ["114.81", "MALININ"], ["\u20AC556BN", "BUDGET"],
  ["15", "SHIPS HIT"],
];
const CHIPS: [string, number][] = [
  ["EUROPE", 5], ["E. EUROPE", 6], ["EAST ASIA", 4], ["SOUTH ASIA", 1],
  ["SE ASIA", 1], ["AFRICA", 5], ["M. EAST", 5], ["N. AMERICA", 8],
  ["LATIN AM", 2], ["OCEANIA", 2],
];

// ---------- scenes ----------
// Each scene draws art into (x, y, w, h); layout adds place strip + number badge.
function sceneArcher(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, Math.round(h * 0.42), [20, 50, 74]);
  rect(x, y + Math.round(h * 0.42), w, Math.round(h * 0.30), [29, 78, 107]);
  rect(x, y + Math.round(h * 0.72), w, h - Math.round(h * 0.72), [46, 110, 142]);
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
  // star-burst at stern
  const bx = s.rx(0.78), by = s.ry(0.56);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    line(bx, by, Math.round(bx + 14 * Math.cos(a)), Math.round(by + 14 * Math.sin(a)), GOLD);
  }
  disc(bx, by, 3, GOLD);
  // distant second ship on the horizon + sun + wave lines
  rect(s.rx(0.84), s.ry(0.30), s.rw(0.12), s.rh(0.06), [16, 42, 60]);
  rect(s.rx(0.87), s.ry(0.26), s.rw(0.04), s.rh(0.04), [16, 42, 60]);
  disc(s.rx(0.12), s.ry(0.12), 6, [240, 200, 120]);
  line(s.rx(0.02), s.ry(0.80), s.rx(0.30), s.ry(0.80), [180, 210, 225]);
  line(s.rx(0.55), s.ry(0.88), s.rx(0.85), s.ry(0.88), [180, 210, 225]);
  line(s.rx(0.20), s.ry(0.95), s.rx(0.55), s.ry(0.95), [180, 210, 225]);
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
  // rising chart line
  const pts = [[0.05, 0.78], [0.20, 0.70], [0.35, 0.72], [0.50, 0.55], [0.65, 0.48], [0.80, 0.30], [0.95, 0.18]];
  for (let i = 0; i + 1 < pts.length; i++) {
    line(s.rx(pts[i][0]), s.ry(pts[i][1]), s.rx(pts[i + 1][0]), s.ry(pts[i + 1][1]), [46, 204, 113]);
    line(s.rx(pts[i][0]), s.ry(pts[i][1]) + 1, s.rx(pts[i + 1][0]), s.ry(pts[i + 1][1]) + 1, [46, 204, 113]);
  }
  for (const p of pts) disc(s.rx(p[0]), s.ry(p[1]), 2, [46, 204, 113]);
  drawText(s.rx(0.55), s.ry(0.06), "+4.2%", 3, GOLD);
  // second (Shanghai) line in red + candlesticks + stars
  const pts2 = [[0.05, 0.85], [0.25, 0.80], [0.45, 0.78], [0.65, 0.66], [0.85, 0.52], [0.95, 0.44]];
  for (let i = 0; i + 1 < pts2.length; i++) {
    line(s.rx(pts2[i][0]), s.ry(pts2[i][1]), s.rx(pts2[i + 1][0]), s.ry(pts2[i + 1][1]), [231, 76, 60]);
  }
  for (let i = 0; i < 4; i++) {
    const cxp = s.rx(0.18 + i * 0.18), cyp = s.ry(0.62 - i * 0.10);
    rect(cxp - 2, cyp - 6, 4, 12, i % 2 ? [46, 204, 113] : [231, 76, 60]);
    line(cxp, cyp - 9, cxp, cyp + 9, i % 2 ? [46, 204, 113] : [231, 76, 60]);
  }
  for (const st of [[0.10, 0.06], [0.25, 0.04], [0.88, 0.05]] as const) disc(s.rx(st[0]), s.ry(st[1]), 1, WHITE);
}
function sceneWallSt(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [20, 38, 63]);
  // skyline silhouettes
  const blds = [0.25, 0.45, 0.35, 0.60, 0.50, 0.40];
  for (let i = 0; i < 6; i++) {
    const bw = w / 6;
    rect(Math.round(x + i * bw + 1), Math.round(y + h * (1 - blds[i]) * 0.80), Math.round(bw - 2), Math.round(h * blds[i] * 0.80), [12, 24, 38]);
  }
  // rising chart line
  const pts = [[0.05, 0.80], [0.25, 0.72], [0.45, 0.66], [0.65, 0.48], [0.85, 0.30], [0.95, 0.20]];
  for (let i = 0; i + 1 < pts.length; i++) {
    line(s.rx(pts[i][0]), s.ry(pts[i][1]), s.rx(pts[i + 1][0]), s.ry(pts[i + 1][1]), [46, 204, 113]);
    line(s.rx(pts[i][0]), s.ry(pts[i][1]) + 1, s.rx(pts[i + 1][0]), s.ry(pts[i + 1][1]) + 1, [46, 204, 113]);
  }
  // candlesticks along the rise + gold arrowhead at the end
  for (let i = 0; i < 3; i++) {
    const cxp = s.rx(0.22 + i * 0.24), cyp = s.ry(0.66 - i * 0.14);
    rect(cxp - 2, cyp - 5, 4, 10, [46, 204, 113]);
  }
  tri(s.rx(0.95), s.ry(0.20), s.rx(0.88), s.ry(0.16), s.rx(0.88), s.ry(0.26), GOLD);
  drawText(s.rx(0.06), s.ry(0.06), "NYSE", 2, GOLD);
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
  drawText(s.rx(0.62), s.ry(0.05), "65/130", 2, NAVY);
  // inner arc of seats (opposition) + side totals + centre aisle
  const r2 = Math.round(h * 0.55);
  for (let a = 0; a <= Math.PI; a += 0.05) {
    const px3 = Math.round(cx + r2 * Math.cos(a));
    const py3 = Math.round(cy - r2 * Math.sin(a));
    disc(px3, py3, 3, a < Math.PI / 2 ? [120, 140, 160] : [200, 200, 195]);
  }
  drawText(s.rx(0.06), s.ry(0.05), "65", 2, NAVY);
  drawText(s.rx(0.86), s.ry(0.05), "65", 2, [120, 120, 120]);
  line(s.rx(0.50), s.ry(0.30), s.rx(0.50), s.ry(0.98), INK);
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
  drawText(s.rx(0.60), s.ry(0.02), "\u20AC556BN", 2, NAVY);
  // flagpole + German flag on the roof peak
  line(s.rx(0.50), s.ry(0.02), s.rx(0.50), s.ry(0.10), INK);
  rect(s.rx(0.50), s.ry(0.02), s.rw(0.08), s.rh(0.02), BLACK);
  rect(s.rx(0.50), s.ry(0.04), s.rw(0.08), s.rh(0.02), RED);
  rect(s.rx(0.50), s.ry(0.06), s.rw(0.08), s.rh(0.02), GOLD);
  // windows between the columns
  for (let i = 0; i < 4; i++) rect(s.rx(0.285 + i * 0.12), s.ry(0.55), s.rw(0.03), s.rh(0.10), [160, 190, 220]);
  // steps at the base
  rect(s.rx(0.14), s.ry(0.80), s.rw(0.72), s.rh(0.02), [200, 200, 195]);
  rect(s.rx(0.18), s.ry(0.82), s.rw(0.64), s.rh(0.02), [200, 200, 195]);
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
  drawText(s.rx(0.60), s.ry(0.32), "123", 3, RED);
  // gavel below the verdict + court columns + floor line
  rect(s.rx(0.62), s.ry(0.78), s.rw(0.16), s.rh(0.06), [90, 60, 40]);
  line(s.rx(0.70), s.ry(0.84), s.rx(0.80), s.ry(0.94), [90, 60, 40]);
  rect(s.rx(0.02), s.ry(0.10), s.rw(0.05), s.rh(0.75), [200, 195, 180]);
  rect(s.rx(0.93), s.ry(0.10), s.rw(0.05), s.rh(0.75), [200, 195, 180]);
  line(s.rx(0.05), s.ry(0.91), s.rx(0.95), s.ry(0.91), INK);
}
function sceneCyber(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [26, 26, 26]);
  rect(s.rx(0.08), s.ry(0.14), s.rw(0.84), s.rh(0.60), [42, 42, 42]);
  // glitch lines
  line(s.rx(0.10), s.ry(0.22), s.rx(0.90), s.ry(0.18), RED);
  line(s.rx(0.10), s.ry(0.66), s.rx(0.90), s.ry(0.62), [46, 204, 113]);
  // padlock
  const lx = s.rx(0.42), ly = s.ry(0.30), lw = s.rw(0.16), lh = s.rh(0.22);
  rect(lx, ly, lw, lh, GOLD);
  disc(Math.round(lx + lw / 2), Math.round(ly + lh / 2), 2, DARK);
  line(lx + 2, ly, lx + 2, ly - 5, GOLD);
  line(lx + lw - 2, ly, lx + lw - 2, ly - 5, GOLD);
  line(lx + 2, ly - 5, lx + lw - 2, ly - 5, GOLD);
  drawText(s.rx(0.24), s.ry(0.62), "OFFLINE", 2, RED);
  // warning triangle + binary digits + second small screen
  tri(s.rx(0.10), s.ry(0.06), s.rx(0.16), s.ry(0.06), s.rx(0.13), s.ry(0.13), GOLD);
  drawText(s.rx(0.125), s.ry(0.075), "!", 1, DARK);
  drawText(s.rx(0.70), s.ry(0.10), "01", 1, [46, 204, 113]);
  drawText(s.rx(0.82), s.ry(0.30), "10", 1, [46, 204, 113]);
  drawText(s.rx(0.08), s.ry(0.80), "01", 1, [46, 204, 113]);
  rect(s.rx(0.70), s.ry(0.76), s.rw(0.22), s.rh(0.16), [42, 42, 42]);
  line(s.rx(0.72), s.ry(0.80), s.rx(0.88), s.ry(0.80), RED);
  line(s.rx(0.72), s.ry(0.86), s.rx(0.84), s.ry(0.86), [46, 204, 113]);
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
  drawText(s.rx(0.09), s.ry(0.12), "114.81", 2, WHITE);
  // second skater behind + skate trails + bunting along the top
  disc(s.rx(0.72), s.ry(0.42), 3, [100, 120, 150]);
  line(s.rx(0.72), s.ry(0.45), s.rx(0.76), s.ry(0.60), [100, 120, 150]);
  line(s.rx(0.76), s.ry(0.60), s.rx(0.84), s.ry(0.72), [100, 120, 150]);
  line(s.rx(0.76), s.ry(0.60), s.rx(0.68), s.ry(0.72), [100, 120, 150]);
  line(s.rx(0.10), s.ry(0.80), s.rx(0.40), s.ry(0.70), [160, 190, 210]);
  line(s.rx(0.55), s.ry(0.85), s.rx(0.90), s.ry(0.75), [160, 190, 210]);
  for (let i = 0; i < 6; i++) tri(s.rx(0.08 + i * 0.15), s.ry(0.02), s.rx(0.14 + i * 0.15), s.ry(0.02), s.rx(0.11 + i * 0.15), s.ry(0.08), i % 2 ? RED : BLUE);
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
  // crescent moon top-left + minarets + stars
  disc(s.rx(0.08), s.ry(0.10), 4, GOLD);
  disc(s.rx(0.10), s.ry(0.09), 3, [30, 107, 74]);
  rect(s.rx(0.04), s.ry(0.30), s.rw(0.05), s.rh(0.45), [20, 80, 55]);
  tri(s.rx(0.03), s.ry(0.30), s.rx(0.10), s.ry(0.30), s.rx(0.065), s.ry(0.22), [20, 80, 55]);
  rect(s.rx(0.91), s.ry(0.30), s.rw(0.05), s.rh(0.45), [20, 80, 55]);
  tri(s.rx(0.90), s.ry(0.30), s.rx(0.97), s.ry(0.30), s.rx(0.935), s.ry(0.22), [20, 80, 55]);
  for (const st of [[0.50, 0.05], [0.80, 0.06], [0.20, 0.08]] as const) disc(s.rx(st[0]), s.ry(st[1]), 1, GOLD);
}
function sceneIndia(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [235, 225, 200]);
  // sandstone parliament facade with dome + finial
  rect(s.rx(0.15), s.ry(0.40), s.rw(0.70), s.rh(0.45), [200, 160, 120]);
  disc(s.rx(0.50), s.ry(0.40), Math.round(w * 0.07), [180, 140, 100]);
  rect(s.rx(0.48), s.ry(0.08), s.rw(0.04), s.rh(0.06), [180, 140, 100]);
  for (let i = 0; i < 5; i++) rect(s.rx(0.21 + i * 0.12), s.ry(0.48), s.rw(0.04), s.rh(0.30), WHITE);
  // Indian flag top-left
  line(s.rx(0.08), s.ry(0.08), s.rx(0.08), s.ry(0.30), INK);
  rect(s.rx(0.08), s.ry(0.08), s.rw(0.10), s.rh(0.03), [255, 153, 51]);
  rect(s.rx(0.08), s.ry(0.11), s.rw(0.10), s.rh(0.03), WHITE);
  rect(s.rx(0.08), s.ry(0.14), s.rw(0.10), s.rh(0.03), [19, 136, 8]);
  disc(s.rx(0.13), s.ry(0.125), 2, NAVY);
  // "+50%" label top-right + steps
  drawText(s.rx(0.72), s.ry(0.06), "+50%", 2, RED);
  rect(s.rx(0.12), s.ry(0.85), s.rw(0.76), s.rh(0.03), [180, 140, 100]);
  rect(s.rx(0.16), s.ry(0.88), s.rw(0.68), s.rh(0.03), [180, 140, 100]);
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
  // sun top-left + dove top-centre + lit windows on the skyline
  disc(s.rx(0.10), s.ry(0.12), 5, GOLD);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    line(s.rx(0.10), s.ry(0.12), Math.round(s.rx(0.10) + 6 * Math.cos(a)), Math.round(s.ry(0.12) + 6 * Math.sin(a)), GOLD);
  }
  disc(s.rx(0.60), s.ry(0.08), 3, WHITE);
  tri(s.rx(0.56), s.ry(0.08), s.rx(0.64), s.ry(0.08), s.rx(0.60), s.ry(0.14), WHITE);
  line(s.rx(0.60), s.ry(0.08), s.rx(0.68), s.ry(0.04), WHITE);
  for (let i = 0; i < 6; i += 2) rect(Math.round(x + i * (w / 6) + 4), Math.round(y + h * 0.70), 3, 4, GOLD);
}
function sceneEbola(x: number, y: number, w: number, h: number): void {
  const s = S(x, y, w, h);
  rect(x, y, w, h, [239, 239, 239]);
  // vial
  const vx = s.rx(0.14), vy = s.ry(0.18), vw = s.rw(0.16), vh = s.rh(0.55);
  rect(vx, vy, vw, vh, [190, 220, 230]);
  rect(vx, vy + Math.round(vh * 0.45), vw, vh - Math.round(vh * 0.45), TEAL);
  rect(vx - 2, vy - 6, vw + 4, 6, DARK);
  rect(vx + 2, vy + Math.round(vh * 0.2), vw - 4, 3, WHITE);
  drawText(s.rx(0.36), s.ry(0.30), "MRNA", 2, TEAL);
  // rough Uganda outline
  poly([[s.rx(0.68), s.ry(0.30)], [s.rx(0.82), s.ry(0.26)], [s.rx(0.92), s.ry(0.38)],
    [s.rx(0.88), s.ry(0.58)], [s.rx(0.74), s.ry(0.66)], [s.rx(0.64), s.ry(0.48)]], GREEN);
  // second vial below the MRNA label + red cross badge top-right
  const vx2 = s.rx(0.36), vy2 = s.ry(0.60), vw2 = s.rw(0.12), vh2 = s.rh(0.30);
  rect(vx2, vy2, vw2, vh2, [190, 220, 230]);
  rect(vx2, vy2 + Math.round(vh2 * 0.5), vw2, vh2 - Math.round(vh2 * 0.5), TEAL);
  rect(vx2 - 2, vy2 - 5, vw2 + 4, 5, DARK);
  rect(s.rx(0.86), s.ry(0.08), s.rw(0.10), s.rh(0.05), RED);
  rect(s.rx(0.885), s.ry(0.055), s.rw(0.05), s.rh(0.10), RED);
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
  // "155" label top-right; bursts are placed left/below so no ray crosses it
  drawText(s.rx(0.70), s.ry(0.06), "155", 3, GOLD);
  // searchlight beams + houses on the ground + more stars
  line(s.rx(0.10), s.ry(0.95), s.rx(0.30), s.ry(0.30), [200, 200, 180]);
  line(s.rx(0.90), s.ry(0.95), s.rx(0.66), s.ry(0.32), [200, 200, 180]);
  rect(s.rx(0.05), s.ry(0.85), s.rw(0.10), s.rh(0.10), [40, 50, 70]);
  tri(s.rx(0.04), s.ry(0.85), s.rx(0.10), s.ry(0.78), s.rx(0.16), s.ry(0.85), [40, 50, 70]);
  rect(s.rx(0.85), s.ry(0.85), s.rw(0.10), s.rh(0.10), [40, 50, 70]);
  tri(s.rx(0.84), s.ry(0.85), s.rx(0.90), s.ry(0.78), s.rx(0.96), s.ry(0.85), [40, 50, 70]);
  for (const st of [[0.05, 0.45], [0.95, 0.55], [0.60, 0.85], [0.20, 0.75]] as const) disc(s.rx(st[0]), s.ry(st[1]), 1, WHITE);
}
const SCENES: ((x: number, y: number, w: number, h: number) => void)[] = [
  sceneArcher, sceneChina, sceneNZ, sceneBundestag, sceneMackenzie,
  sceneCyber, sceneMalinin, sceneMecca, sceneGaza, sceneEbola, sceneDrones,
  sceneWallSt, sceneIndia,
];

// ---------- world map ----------
const CONTINENTS: number[][][] = [
  // North America
  [[8, 30], [60, 18], [95, 28], [105, 45], [88, 70], [70, 95], [45, 80], [20, 55], [8, 40]],
  // Greenland
  [[95, 10], [112, 12], [115, 24], [100, 26]],
  // South America
  [[95, 105], [120, 100], [135, 120], [125, 155], [110, 175], [100, 150], [92, 125]],
  // Europe
  [[155, 30], [175, 22], [190, 30], [185, 45], [170, 55], [158, 45]],
  // Africa
  [[155, 60], [185, 58], [200, 75], [195, 105], [180, 135], [165, 120], [152, 90], [150, 70]],
  // Asia
  [[195, 25], [250, 15], [310, 25], [325, 45], [300, 70], [270, 85], [240, 75], [210, 60], [195, 40]],
  // Australia
  [[275, 130], [310, 128], [320, 145], [300, 160], [278, 152]],
  // SE Asia islands
  [[255, 105], [272, 102], [275, 118], [258, 120]],
];
const PINS: [number, number][] = [
  [220, 68], [276, 62], [166, 46], [318, 138], [180, 32], [206, 102],
  [156, 30], [292, 58], [203, 78], [96, 53], [192, 58], [188, 88], [198, 44],
];
function drawMap(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [191, 217, 232]);
  for (const cont of CONTINENTS) {
    poly(cont.map((p) => [x + Math.round((p[0] / 330) * w), y + Math.round((p[1] / 190) * h)]), [143, 169, 143]);
  }
  for (let i = 0; i < PINS.length; i++) {
    const px2 = x + Math.round((PINS[i][0] / 330) * w);
    const py2 = y + Math.round((PINS[i][1] / 190) * h);
    disc(px2, py2, 7, RED);
    disc(px2, py2, 7, WHITE); // placeholder replaced below
    disc(px2, py2, 6, RED);
    const ns = String(i + 1);
    drawText(px2 - Math.round(textW(ns, 1) / 2), py2 - 3, ns, 1, WHITE);
  }
}

// ---------- layout ----------
function badgeSquare(x: number, y: number, size: number, badge: string): void {
  rect(x, y, size, size, BADGE[badge] ?? MGREY);
  rect(x, y, size, 1, INK); rect(x, y + size - 1, size, 1, INK);
  rect(x, y, 1, size, INK); rect(x + size - 1, y, 1, size, INK);
}
function storyCell(x: number, y: number, w: number, isHero: boolean, st: Story): void {
  const sceneH = isHero ? 88 : 50;
  const stripH = isHero ? 12 : 10;
  // scene art + border
  rect(x, y, w, sceneH, INK);
  SCENES[st.n - 1](x + 1, y + 1, w - 2, sceneH - 2);
  // place strip
  rect(x, y + sceneH - stripH, w, stripH, DARK);
  const pw = textW(st.place, 1);
  if (pw > w - 8) truncations++;
  drawText(x + 4, y + sceneH - stripH + 2, st.place, 1, WHITE);
  // number badge
  const br = isHero ? 9 : 8;
  disc(x + 12, y + 12, br, RED);
  disc(x + 12, y + 12, br - 1, RED);
  const ns = String(st.n);
  drawText(x + 12 - Math.round(textW(ns, 1) / 2), y + 12 - 3, ns, 1, WHITE);
  // headline + body
  const hy = y + sceneH + 4;
  const headScale = isHero ? 3 : 2;
  const headLH = isHero ? 23 : 15;
  const bodyScale = 2;
  const bodyLH = 15;
  drawLines(x, hy, st.head, headScale, INK, w, headLH, 2);
  const by = hy + headLH * 2 + (isHero ? 4 : 3);
  drawLines(x, by, st.body, bodyScale, INK, w, bodyLH, 2);
  // hero takeaway line in red
  let sy = by + bodyLH * 2 + 4;
  if (isHero && st.why) {
    drawText(x, by + bodyLH * 2 + 2, st.why, 2, RED);
    sy = by + bodyLH * 2 + 18;
  }
  // source line: badge square + source + badge word
  const sq = isHero ? 10 : 8;
  badgeSquare(x, sy, sq, st.badge);
  if (isHero) {
    drawText(x + sq + 4, sy - 1, st.src + " \u2022 " + st.badge, 2, INK);
  } else {
    drawText(x + sq + 4, sy, st.src, 1, INK);
  }
}

function main(): void {
  rect(0, 0, W, H, PAPER);
  // masthead: bigger date + ticker + UTC strip
  centered(W / 2, 3, "FRIDAY 27 NOVEMBER 2026", 5, INK);
  centered(W / 2, 40, "THE WORLD IN ONE DAY - 39 STORIES, 10 REGIONS", 2, RED);
  line(8, 54, W - 8, 54, INK);
  // ticker band of top stories
  rect(8, 56, 1008, 16, RED);
  centered(W / 2, 58, "TOP STORIES: PACIFIC ARCHER \u2022 CHINA STOCKS \u2022 NZ COALITION \u2022 WALL ST RALLY", 2, WHITE);
  // UTC strip: 5 verified times only
  rect(8, 72, 1008, 18, SAND);
  centered(W / 2, 74, "FRIDAY IN UTC: 01:00 NZ \u2022 04:00 CHINA \u2022 07:30 INDIA \u2022 08:34 UK \u2022 18:00 WALL ST", 2, INK);
  // dark numbers panel: 7 numbers
  rect(8, 92, 1008, 40, DARK);
  for (let i = 0; i < NUMBERS.length; i++) {
    const cx = 8 + i * 144 + 72;
    centered(cx, 94, NUMBERS[i][0], 3, GOLD);
    centered(cx, 116, NUMBERS[i][1], 2, WHITE);
    if (i > 0) line(8 + i * 144, 94, 8 + i * 144, 130, MGREY);
  }
  // region chips (scale 1, one row of 10)
  let chipW = 0;
  for (const ch of CHIPS) chipW += textW(ch[0] + " " + ch[1], 1) + 10;
  chipW += (CHIPS.length - 1) * 6;
  let cx2 = Math.round((W - chipW) / 2);
  for (const ch of CHIPS) {
    const label = ch[0] + " " + ch[1];
    const cw = textW(label, 1) + 10;
    rect(cx2, 134, cw, 14, PAPER);
    rect(cx2, 134, cw, 1, INK); rect(cx2, 147, cw, 1, INK);
    rect(cx2, 134, 1, 14, INK); rect(cx2 + cw - 1, 134, 1, 14, INK);
    drawText(cx2 + 5, 137, label, 1, INK);
    cx2 += cw + 6;
  }
  line(8, 150, W - 8, 150, INK);
  // heroes
  for (let i = 0; i < 3; i++) {
    storyCell(8 + i * 338, 154, 330, true, HEROES[i]);
  }
  // mids, 2 rows of 5
  for (let i = 0; i < 10; i++) {
    const row = Math.floor(i / 5), col = i % 5;
    storyCell(9 + col * 203, 359 + row * 132, 193, false, MIDS[i]);
  }
  // briefs grouped by region + map section
  line(8, 624, W - 8, 624, INK);
  drawText(8, 628, "ALSO ON FRIDAY 27 NOVEMBER - 26 MORE STORIES", 2, RED);
  const colRegions = [["EUROPE", "N. AMERICA"], ["M. EAST", "AFRICA", "ASIA", "LATIN AM"]];
  for (let c = 0; c < 2; c++) {
    const bx = 8 + c * 335;
    let by = 646;
    for (const region of colRegions[c]) {
      drawText(bx, by, region, 2, RED);
      by += 15;
      for (const b of BRIEFS) {
        if (b.region !== region) continue;
        badgeSquare(bx, by + 2, 9, b.badge);
        if (textW(b.text, 2) > 313) truncations++;
        drawText(bx + 13, by, b.text, 2, INK);
        by += 15;
      }
    }
  }
  // map panel
  rect(678, 646, 330, 255, PAPER);
  rect(678, 646, 330, 1, INK); rect(678, 900, 330, 1, INK);
  rect(678, 646, 1, 255, INK); rect(1007, 646, 1, 255, INK);
  drawText(688, 650, "WHERE IT HAPPENED", 2, RED);
  drawMap(688, 668, 310, 181);
  drawText(688, 868, "PINS 1-13 = PICTURED STORIES", 2, INK);
  // bottom box: date check + honesty + badge legend
  rect(8, 905, 1008, 119, PAPER);
  rect(8, 905, 1008, 1, INK); rect(8, 1023, 1008, 1, INK);
  rect(8, 905, 1, 119, INK); rect(1015, 905, 1, 119, INK);
  drawText(16, 907, "DATE CHECK - FRI 27 NOV 2026", 2, RED);
  const dateLines = [
    "EVERY STORY HERE HAPPENED OR WAS FIRST REPORTED ON FRIDAY 27 NOVEMBER 2026.",
    "LEFT OUT: KUWAIT STRIKE \u2022 DE COS \u2022 DEPARDIEU \u2022 CAIRO TANKER \u2022 EU BUDGET \u2022",
    "US STORM \u2022 BOK HIKE \u2022 IBIZA TANKER \u2022 KIM NUKES \u2022 HORMUZ MINES \u2022 VENEZUELA",
    "REPEAL - ALL THU 26 NOV \u2022 MACY'S PARADE DELAY, WED 25 NOV",
    "NOT YET HAPPENED: TAIWAN VOTE SAT 28 \u2022 VICTORIA VOTE SAT 28 \u2022 SPAIN VOTE SUN 29",
    "CLAIMED: UKRAINE LASER \u2022 N KOREA AID HALT \u2022 CONFIRMED: ALL OTHERS WIRE-REPORTED",
  ];
  for (let i = 0; i < dateLines.length; i++) {
    if (textW(dateLines[i], 2) > 992) truncations++;
    drawText(16, 922 + i * 14, dateLines[i], 2, INK);
  }
  // badge legend
  let lx = 16;
  const ly = 1008;
  lx += drawText(lx, ly, "BADGES:", 2, INK) + 8;
  for (const name of ["OFFICIAL", "REPORTED", "CLAIM", "ON RECORD"]) {
    badgeSquare(lx, ly + 2, 9, name);
    lx += 13;
    lx += drawText(lx, ly, name, 2, INK) + 12;
  }
  // write output
  const png = encodePNG();
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.png", png);
  console.log("STORIES: " + (HEROES.length + MIDS.length + BRIEFS.length));
  console.log("TRUNCATIONS: " + truncations);
  console.log("BYTES: " + png.length);
}

main();
