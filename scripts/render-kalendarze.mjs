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
  return I;
}

// ================================================================== duży: bogatsze pudełko (user 30.11: „w tym stylu, tylko bogatsza wersja”)

function duzy() {
  const I = new Ikona();
  const B = "#8e1230", BL = "#c21d40", BD = "#5a0a1e", BDD = "#3a0613", G = "#2b9a52", GL = "#5fd68a", GD = "#17602f", R = "#e0243f", RL = "#ff6b7d", RD = "#8a0c20",
    Y = "#ffc93c", YL = "#fff0a8", YD = "#b8761a", S = "#ffffff", SS = "#cfe6f5", H = "#1f7a3c", HL = "#3fbf68", J = "#ff3048";
  // korpus: bordowy, szerszy i wyższy niż mały
  I.rect(2, 12, 29, 29, (x, y) => (x <= 3 ? BL : x >= 28 || y >= 28 ? BD : B));
  // złota wstęga przez środek (z góry na dół) i złote obrzeże dołu
  I.rect(15, 12, 16, 29, (x) => (x === 15 ? YL : Y)); I.rect(17, 12, 17, 29, YD);
  I.rect(2, 29, 29, 29, YD); I.rect(3, 28, 28, 28, Y);
  // złote okucia z rubinami w rogach
  for (const [x, y] of [[3, 13], [27, 13], [3, 26], [27, 26]]) { I.rect(x, y, x + 1, y + 1, Y); I.set(x, y, YL); I.set(x + 1, y + 1, J); }
  // okienka: po 2×3 z każdej strony wstęgi; zielone i rubinowe na zmianę, jedno złote (Wigilia)
  for (const [x0s, strona] of [[5, 0], [19, 1]]) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x0 = x0s + c * 5, y0 = 14 + r * 4, zielone = (r + c + strona) % 2 === 0, zlote = strona === 1 && r === 2 && c === 1;
    I.rect(x0, y0, x0 + 3, y0 + 2, zlote ? Y : zielone ? G : R);
    I.set(x0, y0, zlote ? YL : zielone ? GL : RL);
    I.rect(x0 + 1, y0 + 2, x0 + 3, y0 + 2, zlote ? YD : zielone ? GD : RD);
    I.set(x0 + 3, y0 + 1, zlote ? BDD : Y);
  }
  // śnieg na wieczku (szerszy, więcej sopli)
  I.rect(1, 9, 30, 11, (x, y) => (y === 11 && hash(x, y, 4) < 0.35 ? SS : S));
  I.rect(2, 8, 29, 8, S);
  for (const [x, d] of [[3, 2], [6, 1], [9, 2], [12, 1], [19, 2], [22, 1], [25, 2], [28, 1]]) I.rect(x, 12, x, 11 + d, d > 1 ? SS : S);
  // ostrokrzew na śniegu: liście i czerwone jagody po obu stronach
  for (const [x, f] of [[4, 1], [27, -1]]) {
    I.rect(x, 9, x + f * 2, 9, H); I.set(x + f, 8, HL); I.set(x + f * 3, 10, H); I.set(x - f, 10, H);
    I.set(x + f, 10, J); I.set(x + f * 2, 10, J); I.set(x + f, 11, RD);
  }
  // duża kokarda: dwie szerokie pętle przy węźle, węzeł z rubinem, końce wstęgi rozchodzą się po śniegu
  I.ell(10.5, 4.5, 4.3, 2.9, (x, y) => (y <= 2 ? YL : y >= 6 ? YD : Y));
  I.ell(21.5, 4.5, 4.3, 2.9, (x, y) => (y <= 2 ? YL : y >= 6 ? YD : Y));
  I.rect(8, 4, 10, 4, YD); I.rect(21, 4, 23, 4, YD);                                   // wnętrze pętli
  I.rect(14, 2, 17, 6, Y); I.rect(14, 2, 17, 2, YL); I.rect(14, 3, 14, 6, YD); I.rect(17, 3, 17, 6, YD);
  I.rect(15, 3, 16, 5, J); I.set(15, 3, RL); I.set(16, 5, RD);
  I.set(13, 7, Y); I.set(12, 8, YD); I.set(18, 7, Y); I.set(19, 8, YD); I.set(14, 7, YD); I.set(17, 7, YD);
  I.obrys("#1c0410");
  return I;
}

// ================================================================== średni: zielone pudełko z czerwoną wstęgą (user 30.11)

function sredni() {
  const I = new Ikona();
  const G = "#1f8a46", GL = "#3fc46e", GD = "#125c2d", R = "#d81b34", RL = "#ff5a6e", RD = "#8a0c20", Y = "#ffc93c", YL = "#fff0a8", YD = "#b8761a",
    S = "#ffffff", SS = "#cfe6f5", W = "#f4f1ea";
  I.rect(3, 11, 28, 28, (x, y) => (x <= 4 ? GL : x >= 27 || y >= 27 ? GD : G));
  // czerwona wstęga przez środek i złote obrzeże dołu
  I.rect(15, 11, 16, 28, (x) => (x === 15 ? RL : R)); I.rect(17, 11, 17, 28, RD);
  I.rect(3, 28, 28, 28, YD); I.rect(4, 27, 27, 27, Y);
  // okienka: po 2×3 z każdej strony – złote i białe (śnieżne) na zmianę, jedno czerwone (Wigilia)
  for (const [x0s, strona] of [[5, 0], [19, 1]]) for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    const x0 = x0s + c * 5, y0 = 14 + r * 4, zlote = (r + c + strona) % 2 === 0, wigilia = strona === 0 && r === 2 && c === 0;
    I.rect(x0, y0, x0 + 3, y0 + 2, wigilia ? R : zlote ? Y : W);
    I.set(x0, y0, wigilia ? RL : zlote ? YL : S);
    I.rect(x0 + 1, y0 + 2, x0 + 3, y0 + 2, wigilia ? RD : zlote ? YD : SS);
    I.set(x0 + 3, y0 + 1, wigilia ? Y : zlote ? RD : G);
  }
  // śnieg na wieczku
  I.rect(2, 8, 29, 10, (x, y) => (y === 10 && hash(x, y, 7) < 0.35 ? SS : S));
  I.rect(3, 7, 28, 7, S);
  for (const [x, d] of [[4, 2], [8, 1], [11, 2], [20, 1], [24, 2], [27, 1]]) I.rect(x, 11, x, 10 + d, d > 1 ? SS : S);
  // czerwona kokarda ze złotym węzłem
  I.ell(10.5, 4.5, 4, 2.8, (x, y) => (y <= 2 ? RL : y >= 6 ? RD : R));
  I.ell(21.5, 4.5, 4, 2.8, (x, y) => (y <= 2 ? RL : y >= 6 ? RD : R));
  I.rect(8, 4, 10, 4, RD); I.rect(21, 4, 23, 4, RD);
  I.rect(14, 2, 17, 6, Y); I.rect(14, 2, 17, 2, YL); I.rect(14, 3, 14, 6, YD); I.rect(17, 3, 17, 6, YD);
  I.set(13, 7, R); I.set(12, 8, RD); I.set(18, 7, R); I.set(19, 8, RD); I.set(14, 7, RD); I.set(17, 7, RD);
  I.obrys("#0c2a14");
  return I;
}

// ================================================================== czek na dolarki (user 30.11)

function czek() {
  const I = new Ikona();
  const P = "#f3ecd6", PS = "#d9cfae", PD = "#b9ad86", G = "#2fae5a", GD = "#1a6b36", GL = "#7ee8a0", R = "#d81b34", RL = "#ff6b7d", Y = "#ffc93c", YD = "#b8761a", K = "#3a3226";
  // papier czeku (lekko pochylony prostokąt z zielonym paskiem i ząbkiem po lewej)
  I.rect(2, 8, 29, 23, (x, y) => (y === 8 ? "#fffaf0" : y >= 22 ? PS : P));
  I.rect(2, 8, 2, 23, PD);
  for (let y = 9; y <= 22; y += 2) I.set(3, y, PD);                                     // perforacja
  I.rect(4, 9, 29, 11, (x) => (x % 2 ? G : GD)); I.rect(4, 9, 29, 9, GL);
  // linie tekstu i kwota
  I.rect(6, 14, 15, 14, PD); I.rect(6, 17, 13, 17, PD); I.rect(6, 20, 17, 20, PD);
  // pieczęć Dravona: czerwony krąg z $
  I.ell(23.5, 18, 4.2, 4.2, (x, y) => (y <= 15 ? RL : R));
  const DOL = ["..#..", ".###.", "#.#..", ".###.", "..#.#", ".###.", "..#.."];
  DOL.forEach((row, j) => [...row].forEach((c, i) => { if (c === "#") I.set(21 + i, 14 + j, "#fff6e0"); }));
  // podpis
  I.set(7, 21, K); I.set(8, 20, K); I.set(9, 21, K); I.set(10, 20, K); I.set(11, 21, K);
  I.obrys("#2a2416");
  // złota moneta w rogu
  I.ell(6, 6, 3.2, 3.2, (x, y) => (y <= 4 ? "#fff0a8" : Y)); I.set(6, 6, YD); I.set(6, 5, YD);
  I.obrys("#2a2416");
  return I;
}

await mkdir(TEX, { recursive: true }); await mkdir(MOD, { recursive: true }); await mkdir(ITEMS, { recursive: true });
const RENDERS = join(ROOT, "public", "renders"), MANIFEST = join(ROOT, "src", "data", "renders.json");
const manifest = JSON.parse(await readFile(MANIFEST, "utf8"));
const podglad = [];
for (const [nazwa, ikona, strona] of [["kalendarz_maly", maly(), "cc-kalendarz-maly"], ["kalendarz_sredni", sredni(), "cc-kalendarz-sredni"], ["kalendarz_duzy", duzy(), "cc-kalendarz-duzy"], ["czek", czek(), null]]) {
  const raw = { raw: { width: N, height: N, channels: 4 } };
  await sharp(ikona.buf(), raw).png().toFile(join(TEX, nazwa + ".png"));
  await writeFile(join(MOD, nazwa + ".json"), JSON.stringify({ parent: "minecraft:item/generated", textures: { layer0: `dravon:item/${nazwa}` } }, null, 1));
  await writeFile(join(ITEMS, nazwa + ".json"), JSON.stringify({ model: { type: "minecraft:model", model: "dravon:item/" + nazwa } }, null, 1));
  const duza = await sharp(ikona.buf(), raw).resize(512, 512, { kernel: "nearest" }).png().toBuffer();
  podglad.push(duza);
  if (!strona) continue;
  await writeFile(join(RENDERS, strona + ".png"), duza);
  manifest[`/renders/${strona}.png`] = createHash("sha1").update(duza).digest("hex").slice(0, 10);
}
await writeFile(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n");
if (process.argv[2]) {
  await sharp({ create: { width: 10 + podglad.length * 532, height: 532, channels: 4, background: "#2a2a2e" } })
    .composite(podglad.map((b, i) => ({ input: b, left: 10 + i * 532, top: 10 }))).png().toFile(process.argv[2]);
}
console.log("kalendarze 2D: mały, duży");
