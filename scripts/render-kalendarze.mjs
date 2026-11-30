/**
 * Kalendarze adwentowe (user 30.11: „custom tekstura na serwerze, a nie model” – płaski przedmiot 2D jak zwój czy voucher):
 *   dravon:kalendarz_maly – czerwone pudełko-prezent: okienka czerwone i zielone na zmianę, śnieg na wieczku, złota kokarda;
 *   dravon:kalendarz_duzy – zamek Vampira: ciemna fasada ze świecącymi oknami, dwie wieże z flagami, dachy w śniegu, złota gwiazda.
 * Tekstura 32×32 (item/generated), obrys i cieniowanie jak reszta ikon paczki. Na stronę: public/renders/cc-kalendarz-*.png
 * (ta sama tekstura powiększona 16× bez wygładzania) + odcisk w src/data/renders.json.
 *
 *   node scripts/render-kalendarze.mjs [podgląd.png]
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = join(import.meta.dirname, "..");
const PACK = join(ROOT, "minecraft", "DravonPack", "assets", "dravon");
const TEX = join(PACK, "textures", "item"), MOD = join(PACK, "models", "item"), ITEMS = join(PACK, "items");
const N = 32;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function hash(x, y, s = 1) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/** Płótno 32×32: kolory jako tablice [r,g,b] (null – przezroczyste), na końcu obrys 1 px wokół rysunku. */
class Ikona {
  constructor() { this.p = Array.from({ length: N }, () => Array(N).fill(null)); }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < N && y < N && c) this.p[y][x] = typeof c === "string" ? hex(c) : c; }
  rect(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, typeof c === "function" ? c(x, y) : c); }
  /** Elipsa (środek, promienie) – piksele, których środek leży w środku. */
  ell(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) this.set(x, y, typeof c === "function" ? c(x, y) : c); }
  obrys(c) {
    const k = hex(c), add = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!this.p[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.p[y + dy]?.[x + dx] && !this.p[y + dy][x + dx].obrys)) add.push([x, y]);
    for (const [x, y] of add) { this.p[y][x] = [...k]; this.p[y][x].obrys = true; }
  }
  buf() {
    const b = Buffer.alloc(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (this.p[y][x]) b.set([...this.p[y][x].slice(0, 3), 255], (y * N + x) * 4);
    return b;
  }
}

// ================================================================== mały: pudełko-prezent

function maly() {
  const I = new Ikona();
  const R = "#d81b34", RL = "#ff4d63", RD = "#9a0f22", RDD = "#6e0a18", G = "#2b9a52", GL = "#5fd68a", GD = "#17602f", Y = "#ffc93c", YL = "#fff0a8", YD = "#b8761a", S = "#ffffff", SS = "#cfe6f5";
  // korpus pudełka: jaśniej z lewej, ciemniej z prawej i u dołu
  I.rect(4, 11, 27, 28, (x, y) => (x <= 5 ? RL : x >= 26 || y >= 27 ? RD : R));
  // złote obrzeże dołu i pionowa wstążka po bokach (bez zasłaniania okienek)
  I.rect(4, 28, 27, 28, YD); I.rect(5, 27, 26, 27, Y);
  // okienka 4×3 (4×3 px), czerwone i zielone na zmianę, złota gałka, jaśniejszy róg
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x0 = 6 + c * 5, y0 = 14 + r * 4, zielone = (r + c) % 2 === 0, zlote = r === 2 && c === 2;   // złote – Wigilia
    I.rect(x0, y0, x0 + 3, y0 + 2, zlote ? Y : zielone ? G : RDD);
    I.set(x0, y0, zlote ? YL : zielone ? GL : RD);
    I.rect(x0 + 1, y0 + 2, x0 + 3, y0 + 2, zlote ? YD : zielone ? GD : "#4f0712");
    I.set(x0 + 3, y0 + 1, zlote ? RDD : Y);
  }
  // śnieg na wieczku z soplami
  I.rect(3, 8, 28, 10, (x, y) => (y === 10 && hash(x, y) < 0.35 ? SS : S));
  I.rect(4, 7, 27, 7, S);
  for (const [x, d] of [[5, 1], [8, 2], [12, 1], [19, 2], [23, 1], [26, 2]]) I.rect(x, 11, x, 10 + d, d > 1 ? SS : S);
  // kokarda: dwie pętle, węzeł, końce na śniegu
  I.ell(11.5, 4.5, 3.6, 2.6, (x, y) => (y <= 3 ? YL : Y));
  I.ell(20.5, 4.5, 3.6, 2.6, (x, y) => (y <= 3 ? YL : Y));
  I.set(11, 5, YD); I.set(12, 5, YD); I.set(20, 5, YD); I.set(19, 5, YD);
  I.rect(15, 3, 16, 6, Y); I.set(15, 3, YL); I.rect(15, 6, 16, 6, YD);
  I.set(14, 7, Y); I.set(17, 7, Y); I.set(13, 8, YD); I.set(18, 8, YD);
  I.obrys("#2a0610");
  // błysk
  for (const [x, y, c] of [[28, 2, YL], [28, 1, S], [28, 3, S], [27, 2, S], [29, 2, S]]) if (!I.p[y][x]) I.set(x, y, c);
  return I;
}

// ================================================================== duży: zamek Vampira

function duzy() {
  const I = new Ikona();
  const K = "#2e1836", KL = "#47284f", KD = "#1c0e22", D = "#a0182e", DL = "#d0263f", DD = "#6a0c1c", O = "#ffc24a", OL = "#fff1b8", OD = "#c97a1c", Y = "#ffc93c", YL = "#fff0a8", YD = "#b8761a", S = "#ffffff", SS = "#cfe6f5", FL = "#ff4258";
  const mur = (x, y) => ((y % 3 === 0 && (x + (y % 6 === 0 ? 0 : 2)) % 4 === 0) ? KD : x <= 9 ? KL : K);
  // wieże (po bokach) i główna bryła
  I.rect(3, 12, 7, 28, (x, y) => (x === 3 ? KL : (y % 3 === 0 && x % 2 === 0) ? KD : K));
  I.rect(24, 12, 28, 28, (x, y) => (x === 28 ? KD : (y % 3 === 0 && x % 2 === 1) ? KD : K));
  I.rect(8, 12, 23, 28, mur);
  // dachy wież: stożki z dachówek, śnieg na szczycie, flagi
  for (const cx of [5, 26]) {
    for (const [y, w] of [[5, 0], [6, 0], [7, 1], [8, 1], [9, 2], [10, 2], [11, 3]]) I.rect(cx - w, y, cx + w, y, (x) => (y <= 6 ? S : x < cx ? DL : x > cx ? DD : D));
    I.set(cx, 4, S);
    I.rect(cx, 1, cx, 3, YD);
    I.rect(cx + 1, 1, cx + 2, 2, FL); I.set(cx + 2, 2, DD);
  }
  // dach głównej bryły: schodki w śniegu i złota gwiazda
  I.rect(7, 10, 24, 11, (x, y) => (y === 10 ? (hash(x, y) < 0.3 ? SS : S) : x < 12 ? DL : x > 20 ? DD : D));
  I.rect(10, 8, 21, 9, (x, y) => (y === 8 ? S : x < 13 ? DL : x > 18 ? DD : D));
  I.rect(13, 6, 18, 7, (x, y) => (y === 6 ? S : D));
  I.rect(15, 2, 16, 5, Y); I.rect(14, 3, 17, 4, Y); I.set(15, 2, YL); I.set(15, 3, YL); I.set(16, 5, YD); I.set(17, 4, YD);
  // okna: 4 kolumny × 2 rzędy w bryle, jedno krwawe (Wigilia), po dwa w wieżach
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const x0 = 10 + c * 3, y0 = 13 + r * 4, krew = r === 0 && c === 2;
    I.rect(x0, y0, x0 + 1, y0 + 2, krew ? FL : O);
    I.set(x0, y0, krew ? "#ff8a9a" : OL);
    I.rect(x0, y0 + 2, x0 + 1, y0 + 2, krew ? DD : OD);
  }
  for (const x of [5, 26]) for (const y0 of [14, 19]) { I.rect(x, y0, x, y0 + 2, O); I.set(x, y0, OL); }
  // brama: łuk ze złotą obwódką, czerwone wrota
  I.rect(14, 23, 17, 28, D); I.rect(14, 23, 14, 28, DL); I.rect(15, 22, 16, 22, D);
  I.set(13, 24, Y); I.rect(13, 25, 13, 28, YD); I.set(18, 24, Y); I.rect(18, 25, 18, 28, YD); I.set(14, 22, Y); I.set(17, 22, Y); I.rect(15, 21, 16, 21, Y);
  I.rect(15, 23, 16, 28, (x, y) => (x === 15 ? DD : D)); I.set(16, 26, Y);
  // śnieg przy ziemi
  I.rect(3, 29, 28, 29, (x) => (hash(x, 29) < 0.4 ? SS : S));
  I.obrys("#0d0610");
  for (const [x, y, c] of [[2, 2, YL], [2, 1, S], [2, 3, S], [1, 2, S], [3, 2, S]]) if (!I.p[y][x]) I.set(x, y, c);
  return I;
}

await mkdir(TEX, { recursive: true }); await mkdir(MOD, { recursive: true }); await mkdir(ITEMS, { recursive: true });
const RENDERS = join(ROOT, "public", "renders"), MANIFEST = join(ROOT, "src", "data", "renders.json");
const manifest = JSON.parse(await readFile(MANIFEST, "utf8"));
const podglad = [];
for (const [nazwa, ikona, strona] of [["kalendarz_maly", maly(), "cc-kalendarz-maly"], ["kalendarz_duzy", duzy(), "cc-kalendarz-duzy"]]) {
  const raw = { raw: { width: N, height: N, channels: 4 } };
  await sharp(ikona.buf(), raw).png().toFile(join(TEX, nazwa + ".png"));
  await writeFile(join(MOD, nazwa + ".json"), JSON.stringify({ parent: "minecraft:item/generated", textures: { layer0: `dravon:item/${nazwa}` } }, null, 1));
  await writeFile(join(ITEMS, nazwa + ".json"), JSON.stringify({ model: { type: "minecraft:model", model: "dravon:item/" + nazwa } }, null, 1));
  const duza = await sharp(ikona.buf(), raw).resize(512, 512, { kernel: "nearest" }).png().toBuffer();
  await writeFile(join(RENDERS, strona + ".png"), duza);
  manifest[`/renders/${strona}.png`] = createHash("sha1").update(duza).digest("hex").slice(0, 10);
  podglad.push(duza);
}
await writeFile(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
if (process.argv[2]) {
  await sharp({ create: { width: 1064, height: 532, channels: 4, background: "#2a2a2e" } })
    .composite(podglad.map((b, i) => ({ input: b, left: 10 + i * 532, top: 10 }))).png().toFile(process.argv[2]);
}
console.log("kalendarze 2D: mały, duży");
