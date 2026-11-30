/**
 * Kalendarze adwentowe (user 30.11: mały za 50 zł i duży za 100 zł, „custom tekstura, ładne, różne od siebie”):
 *   dravon:kalendarz_maly – czerwone pudełko-prezent: 24 okienka (czerwone i zielone na zmianę, złote numery
 *                          w rozsypanej kolejności), śnieg na wieczku, złota kokarda;
 *   dravon:kalendarz_duzy – zamek Vampira: ciemna fasada z 24 świecącymi oknami, dwie wieże ze stożkowymi dachami,
 *                          schodkowy dach w śniegu, złota gwiazda na szczycie.
 * Modele z prostopadłościanów (jak w Blockbenchu), tekstura 256×256 na model. Rendery na stronę: scene.js → cc-kalendarz-*.
 *
 *   node scripts/render-kalendarze.mjs [podgląd.png]
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const PACK = join(import.meta.dirname, "..", "minecraft", "DravonPack", "assets", "dravon");
const TEX = join(PACK, "textures", "item"), MOD = join(PACK, "models", "item"), ITEMS = join(PACK, "items");
const N = 256, U = N / 16;                                       // 1 jednostka uv = 16 px

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function hash(x, y, s = 1) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

/** Płótno z prostymi pędzlami i atlasem prostokątów (każda ściana dostaje własny kawałek tekstury). */
class Plotno {
  constructor() { this.buf = Buffer.alloc(N * N * 4); this.ax = 0; this.ay = 0; this.rowH = 0; }
  px(x, y, c, a = 255) { if (x < 0 || y < 0 || x >= N || y >= N) return; this.buf.set([...c, a], (y * N + x) * 4); }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, typeof c === "function" ? c(i, j) : c); }
  /** Miejsce w atlasie w×h px → [x, y]. */
  miejsce(w, h) {
    if (this.ax + w > N) { this.ax = 0; this.ay += this.rowH + 1; this.rowH = 0; }
    const at = [this.ax, this.ay];
    this.ax += w + 1; this.rowH = Math.max(this.rowH, h);
    if (this.ay + h > N) throw new Error("atlas pełny");
    return at;
  }
}

// cyfry 3×5
const CYFRY = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];
function liczba(p, cx, cy, n, c, s = 2, cien = null) {
  const d = String(n), w = d.length * 3 * s + (d.length - 1) * s, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - 2.5 * s);
  [...d].forEach((ch, k) => {
    const g = CYFRY[+ch];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === "1") {
      if (cien) p.rect(x0 + k * 4 * s + i * s + 1, y0 + j * s + 1, s, s, cien);
      p.rect(x0 + k * 4 * s + i * s, y0 + j * s, s, s, c);
    }
  });
}
/** Rozsypane numery okienek (jak w prawdziwych kalendarzach) – stała kolejność. */
const NUMERY = [7, 19, 2, 13, 22, 10, 16, 4, 24, 11, 1, 20, 9, 14, 6, 21, 3, 17, 23, 12, 5, 18, 8, 15];

/** Element modelu z teksturą ścian: faces = { south: [x, y, w, h] (px atlasu) … }. */
const el = (from, to, faces, rot) => {
  const f = {};
  for (const [k, r] of Object.entries(faces)) f[k] = { uv: r.flip ? [(r[0] + r[2]) / U, r[1] / U, r[0] / U, (r[1] + r[3]) / U] : [r[0] / U, r[1] / U, (r[0] + r[2]) / U, (r[1] + r[3]) / U], texture: "#t" };
  return rot ? { from, to, rotation: rot, faces: f } : { from, to, faces: f };
};

/** Ściana w atlasie: rozmiar w jednostkach modelu × gęstość (px na jednostkę), malowana funkcją. */
function sciana(p, wu, hu, gest, maluj) {
  const w = Math.max(1, Math.round(wu * gest)), h = Math.max(1, Math.round(hu * gest));
  const [x, y] = p.miejsce(w, h);
  maluj(x, y, w, h);
  return [x, y, w, h];
}

// ================================================================== mały: pudełko-prezent

function maly() {
  const p = new Plotno();
  const R = rgb("#c8102e"), RD = rgb("#7c0a1c"), RL = rgb("#ff4d63"), G = rgb("#1e7a43"), GD = rgb("#0f4626"), Z = rgb("#ffc93c"), ZD = rgb("#b8761a"), ZL = rgb("#fff0a8"),
    B = rgb("#ffffff"), BS = rgb("#cfe6f5"), K = rgb("#3a0610");
  const czerwien = (x, y, w, h) => p.rect(x, y, w, h, (i, j) => mixc(R, RD, (j / h) * 0.35 + (hash(x + i, y + j) < 0.08 ? 0.15 : 0)));
  // przód 14×12 – 8 px na jednostkę: złota rama, 24 okienka 6×4
  const front = sciana(p, 14, 12, 8, (x, y, w, h) => {
    czerwien(x, y, w, h);
    p.rect(x, y, w, 3, Z); p.rect(x, y + h - 3, w, 3, ZD); p.rect(x, y, 3, h, Z); p.rect(x + w - 3, y, 3, h, ZD);
    p.rect(x + 3, y + 3, w - 6, 1, ZL);
    const ix = x + 5, iy = y + 5, cw = (w - 10) / 6, ch = (h - 10) / 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const k = r * 6 + c, x0 = Math.round(ix + c * cw), y0 = Math.round(iy + r * ch), x1 = Math.round(ix + (c + 1) * cw) - 2, y1 = Math.round(iy + (r + 1) * ch) - 2;
      const zielone = (r + c) % 2 === 1, f = zielone ? G : rgb("#a50d26"), fd = zielone ? GD : RD;
      p.rect(x0, y0, x1 - x0, y1 - y0, K);                                                   // cień szczeliny
      p.rect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2, (i, j) => mixc(f, fd, j / (y1 - y0)));
      p.rect(x0 + 1, y0 + 1, x1 - x0 - 2, 1, mixc(f, B, 0.35));                             // blik u góry
      p.px(x1 - 3, Math.round((y0 + y1) / 2), Z); p.px(x1 - 3, Math.round((y0 + y1) / 2) + 1, ZD); // gałka
      liczba(p, (x0 + x1) / 2 - 1, (y0 + y1) / 2, NUMERY[k], NUMERY[k] === 24 ? ZL : Z, 2, K);
    }
  });
  const tyl = sciana(p, 14, 12, 4, (x, y, w, h) => { czerwien(x, y, w, h); p.rect(x, y, w, 1, Z); p.rect(x, y + h - 1, w, 1, ZD); p.rect(x + Math.floor(w / 2) - 1, y, 3, h, Z); });
  const bok = sciana(p, 6, 12, 4, (x, y, w, h) => { czerwien(x, y, w, h); p.rect(x, y, w, 1, Z); p.rect(x, y + h - 1, w, 1, ZD); p.rect(x + Math.floor(w / 2) - 1, y, 2, h, Z); p.rect(x + Math.floor(w / 2) - 1, y, 1, h, ZL); });
  const spod = sciana(p, 14, 6, 4, (x, y, w, h) => p.rect(x, y, w, h, RD));
  // śnieg: wierzch biały, boki z soplami
  const sniegGora = sciana(p, 14.5, 6.5, 4, (x, y, w, h) => p.rect(x, y, w, h, (i, j) => hash(x + i, y + j, 3) < 0.15 ? BS : B));
  const sniegBok = (wu) => sciana(p, wu, 1.5, 8, (x, y, w, h) => {
    for (let i = 0; i < w; i++) { const d = 4 + Math.floor(hash(i, 7) * 6) + (i % 9 === 0 ? 3 : 0); for (let j = 0; j < Math.min(h, d); j++) p.px(x + i, y + j, j > d - 2 ? BS : B); }
  });
  const sniegF = sniegBok(14.5), sniegS = sniegBok(6.5);
  // kokarda: złote pętle z ciemniejszym brzegiem
  const wst = (wu, hu) => sciana(p, wu, hu, 6, (x, y, w, h) => { p.rect(x, y, w, h, (i, j) => mixc(Z, ZD, j / h * 0.6)); p.rect(x, y, w, 1, ZL); p.rect(x, y, 1, h, ZL); p.rect(x + w - 1, y, 1, h, ZD); });
  const wPetla = wst(3.5, 2.5), wPetlaB = wst(2, 2.5), wPetlaG = wst(3.5, 2), wWezel = wst(2, 1.5), wWezelB = wst(2.4, 1.5), wWst = wst(1.2, 6.5), wWstF = wst(1.2, 12);
  const elements = [
    el([1, 0, 5], [15, 12, 11], { south: front, north: { ...tyl, flip: true }, east: bok, west: bok, up: sniegGora, down: spod }),
    el([0.75, 12, 4.75], [15.25, 12.75, 11.25], { up: sniegGora, south: sniegF, north: sniegF, east: sniegS, west: sniegS, down: spod }),
    el([0.75, 10.5, 4.74], [15.25, 12, 4.75], { south: sniegF }),                         // sople na przodzie
    // wstążka przez wieczko i boki (nie zasłania okienek)
    el([7.4, 12.75, 4.9], [8.6, 13, 11.1], { up: wWst, south: wWst, north: wWst }),
    el([4, 13, 7.2], [7.5, 15.5, 8.8], { south: wPetla, north: wPetla, east: wPetlaB, west: wPetlaB, up: wPetlaG, down: wPetlaG }, { angle: 22.5, axis: "z", origin: [7.5, 13, 8] }),
    el([8.5, 13, 7.2], [12, 15.5, 8.8], { south: wPetla, north: wPetla, east: wPetlaB, west: wPetlaB, up: wPetlaG, down: wPetlaG }, { angle: -22.5, axis: "z", origin: [8.5, 13, 8] }),
    el([7, 12.75, 6.8], [9, 14.25, 9.2], { south: wWezel, north: wWezel, east: wWezelB, west: wWezelB, up: wWezel, down: wWezel }),
    el([15, 1, 7.4], [15.25, 11, 8.6], { east: wWstF }), el([0.75, 1, 7.4], [1, 11, 8.6], { west: wWstF }),
  ];
  return { p, model: model("kalendarz_maly", elements, { gui: { rotation: [22, -28, 0], translation: [0, -0.6, 0], scale: [0.78, 0.78, 0.78] } }) };
}

// ================================================================== duży: zamek Vampira

function duzy() {
  const p = new Plotno();
  const S = rgb("#2a1530"), SD = rgb("#140a18"), SL = rgb("#4a2a52"), Z = rgb("#ffc93c"), ZD = rgb("#b8761a"), ZL = rgb("#fff0a8"), O = rgb("#ffb13d"), OL = rgb("#fff1b8"),
    RD = rgb("#ff4258"), DA = rgb("#5a0d1c"), DAL = rgb("#8a1a2c"), B = rgb("#ffffff"), BS = rgb("#cfe6f5"), K = rgb("#0a0508");
  /** Mur z cegieł (ciemny fiolet). */
  const mur = (x, y, w, h, s = 4) => p.rect(x, y, w, h, (i, j) => {
    const row = Math.floor(j / s), off = row % 2 ? s : 0, edge = j % s === s - 1 || (i + off) % (s * 2) === 0;
    return edge ? SD : mixc(S, SL, hash(Math.floor((i + off) / (s * 2)), row, 5) * 0.45);
  });
  const okno = (x0, y0, w, h, n, lukowe = true) => {
    p.rect(x0 - 1, y0 - 1, w + 2, h + 2, Z);
    p.rect(x0, y0, w, h, (i, j) => mixc(OL, O, Math.min(1, j / h * 1.4)));
    if (lukowe) { p.px(x0, y0, Z); p.px(x0 + w - 1, y0, Z); }
    p.rect(x0, y0 + Math.floor(h / 2), w, 1, ZD);                                     // szczebel
    if (n) liczba(p, x0 + w / 2 - 1, y0 + h / 2 + 3, n, rgb("#4a0a14"), 1);
  };
  const front = sciana(p, 12, 13, 10, (x, y, w, h) => {
    mur(x, y, w, h);
    p.rect(x, y, w, 2, Z); p.rect(x, y + h - 2, w, 2, ZD);
    const cw = (w - 8) / 6, ch = (h - 30) / 4;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const k = r * 6 + c, x0 = Math.round(x + 4 + c * cw + 3), y0 = Math.round(y + 5 + r * ch + 2);
      if (NUMERY[k] === 24) {                                                          // Wigilia – krwawe okno z dużym numerem
        const ww = Math.round(cw) - 6, wh = Math.round(ch) - 6;
        p.rect(x0 - 2, y0 - 2, ww + 4, wh + 4, ZL); p.rect(x0 - 1, y0 - 1, ww + 2, wh + 2, Z);
        p.rect(x0, y0, ww, wh, (i, j) => mixc(RD, DA, j / wh));
        liczba(p, x0 + ww / 2 - 1, y0 + wh / 2 + 1, 24, ZL, 1);
        continue;
      }
      okno(x0, y0, Math.round(cw) - 6, Math.round(ch) - 6, NUMERY[k]);
    }
    // brama na dole: łuk, czerwone drzwi, złoty numer 24
    const bw = 26, bh = 22, bx = x + Math.round(w / 2 - bw / 2), by = y + h - bh - 2;
    p.rect(bx - 2, by - 2, bw + 4, bh + 2, Z);
    p.rect(bx, by, bw, bh, (i, j) => (i === Math.floor(bw / 2) ? DA : mixc(DAL, DA, j / bh)));
    for (let i = 0; i < 4; i++) { p.rect(bx, by + i, 4 - i, 1, Z); p.rect(bx + bw - 4 + i, by + i, 4 - i, 1, Z); }
    for (const kx of [bx + bw / 2 - 4, bx + bw / 2 + 3]) { p.rect(kx, by + bh / 2, 2, 3, Z); p.px(kx, by + bh / 2 + 3, ZD); }   // kołatki
    // druga linia okien obok bramy (dni 24 brak – brama)
  });
  const murS = (wu, hu, g = 6) => sciana(p, wu, hu, g, (x, y, w, h) => { mur(x, y, w, h, 3); p.rect(x, y, w, 1, Z); });
  const tyl = murS(12, 13, 4), bok = murS(6, 13, 4), spod = sciana(p, 12, 6, 2, (x, y, w, h) => p.rect(x, y, w, h, SD));
  // wieże: mur + jedno wysokie okno na froncie
  const wiezaF = sciana(p, 3, 15, 8, (x, y, w, h) => { mur(x, y, w, h, 3); p.rect(x, y + h - 1, w, 1, ZD); okno(x + 7, y + 22, 10, 26, null); okno(x + 7, y + 64, 10, 18, null); });
  const wiezaB = murS(4, 15, 4), wiezaT = murS(3, 15, 4);
  // dachy: czerwone dachówki ze śniegiem na górze
  const dach = (wu, hu, g = 6) => sciana(p, wu, hu, g, (x, y, w, h) => p.rect(x, y, w, h, (i, j) => {
    if (j < Math.max(2, Math.round(h * 0.35)) - (hash(i, 2, x) < 0.3 ? 1 : 0)) return hash(x + i, y + j, 9) < 0.15 ? BS : B;
    return (j + (Math.floor(i / 3) % 2)) % 3 === 0 ? DA : mixc(DAL, DA, j / h);
  }));
  const dachGora = sciana(p, 13, 7, 4, (x, y, w, h) => p.rect(x, y, w, h, (i, j) => hash(x + i, y + j, 3) < 0.15 ? BS : B));
  const d1 = dach(13, 1.5), d1b = dach(7, 1.5), d2 = dach(9, 1.5), d2b = dach(4, 1.5), d3 = dach(5, 1.5), d3b = dach(2, 1.5);
  const t1 = dach(4, 1.5), t1b = dach(5, 1.5), t2 = dach(2, 1.5), t2b = dach(3, 1.5), t3 = dach(1, 1.5);
  const zloto = sciana(p, 2, 2, 8, (x, y, w, h) => { p.rect(x, y, w, h, (i, j) => mixc(ZL, Z, (i + j) / (w + h))); p.rect(x, y + h - 1, w, 1, ZD); });
  const flaga = sciana(p, 2, 1.5, 8, (x, y, w, h) => p.rect(x, y, w, h, (i, j) => mixc(RD, DA, i / w)));
  const maszt = sciana(p, 0.25, 2, 8, (x, y, w, h) => p.rect(x, y, w, h, ZD));
  const roof = (from, to, side, top) => el(from, to, { south: side, north: side, east: top, west: top, up: dachGora, down: spod });
  const wieza = (x0) => [
    el([x0, 0, 5.5], [x0 + 3, 15, 9.5], { south: wiezaF, north: { ...wiezaT, flip: true }, east: wiezaB, west: wiezaB, down: spod, up: dachGora }),
    roof([x0 - 0.5, 15, 5], [x0 + 3.5, 16.5, 10], t1b, t1b),
    roof([x0 + 0.25, 16.5, 6], [x0 + 2.75, 18, 9], t2b, t2b),
    roof([x0 + 1, 18, 7], [x0 + 2, 19.5, 8], t3, t3),
    el([x0 + 1.4, 19.5, 7.4], [x0 + 1.6, 21.5, 7.6], { south: maszt, north: maszt, east: maszt, west: maszt }),
    el([x0 + 1.6, 20.2, 7.45], [x0 + 3.4, 21.4, 7.55], { south: flaga, north: { ...flaga, flip: true } }),
  ];
  const elements = [
    el([2, 0, 5], [14, 13, 11], { south: front, north: { ...tyl, flip: true }, east: bok, west: bok, down: spod, up: dachGora }),
    roof([1.5, 13, 4.5], [14.5, 14.5, 11.5], d1, d1b),
    roof([3.5, 14.5, 5.5], [12.5, 16, 10.5], d2, d2b),
    roof([5.5, 16, 6.5], [10.5, 17.5, 9.5], d3, d3b),
    // gwiazda: środek + cztery ramiona
    el([7.25, 17.5, 7.5], [8.75, 19, 8.5], { south: zloto, north: zloto, east: zloto, west: zloto, up: zloto, down: zloto }),
    el([7.6, 19, 7.6], [8.4, 20.2, 8.4], { south: zloto, north: zloto, east: zloto, west: zloto, up: zloto }),
    el([6.3, 17.9, 7.6], [9.7, 18.6, 8.4], { south: zloto, north: zloto, east: zloto, west: zloto, up: zloto, down: zloto }),
    el([7.6, 17.5, 7.6], [8.4, 18, 8.4], { south: zloto, north: zloto, east: zloto, west: zloto }, { angle: 45, axis: "z", origin: [8, 18.25, 8] }),
    ...wieza(-1.5), ...wieza(14.5),
  ];
  return { p, model: model("kalendarz_duzy", elements, { gui: { rotation: [20, -26, 0], translation: [0, -1.4, 0], scale: [0.6, 0.6, 0.6] } }) };
}

function model(nazwa, elements, { gui }) {
  return {
    credit: "Dravon.pl – scripts/render-kalendarze.mjs",
    texture_size: [N, N],
    textures: { t: `dravon:item/${nazwa}`, particle: `dravon:item/${nazwa}` },
    elements,
    display: {
      gui,
      ground: { translation: [0, 2, 0], scale: [0.4, 0.4, 0.4] },
      fixed: { rotation: [0, 180, 0], scale: [0.7, 0.7, 0.7] },
      head: { translation: [0, 10, 0], scale: [0.8, 0.8, 0.8] },
      thirdperson_righthand: { rotation: [10, -30, 0], translation: [0, 2.5, 1.5], scale: [0.4, 0.4, 0.4] },
      thirdperson_lefthand: { rotation: [10, -30, 0], translation: [0, 2.5, 1.5], scale: [0.4, 0.4, 0.4] },
      firstperson_righthand: { rotation: [0, -25, 0], translation: [1.5, 2.5, -1], scale: [0.45, 0.45, 0.45] },
      firstperson_lefthand: { rotation: [0, -25, 0], translation: [1.5, 2.5, -1], scale: [0.45, 0.45, 0.45] },
    },
  };
}

await mkdir(TEX, { recursive: true }); await mkdir(MOD, { recursive: true }); await mkdir(ITEMS, { recursive: true });
for (const [nazwa, { p, model: m }] of [["kalendarz_maly", maly()], ["kalendarz_duzy", duzy()]]) {
  await sharp(p.buf, { raw: { width: N, height: N, channels: 4 } }).png().toFile(join(TEX, nazwa + ".png"));
  await writeFile(join(MOD, nazwa + ".json"), JSON.stringify(m, null, 1));
  await writeFile(join(ITEMS, nazwa + ".json"), JSON.stringify({ model: { type: "minecraft:model", model: "dravon:item/" + nazwa } }, null, 1));
}
console.log("kalendarze: mały, duży");
