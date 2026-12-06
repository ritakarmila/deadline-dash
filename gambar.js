/*
 * GAMBAR.JS
 * Mengatur semua gambar game:
 * - latar kamar saat pembuka
 * - jalan dan suasana kampus
 * - mahasiswa dan monster
 * - rintangan serta tampilan skor
 *
 * File ini hanya mengurus tampilan. Aturan permainan ada di game.js.
 */

/* =====================================================
   GAMBAR — semua yang tampil di layar:
   alat bantu → jalan & kota → mahasiswa → monster → rintangan → kamar
   ===================================================== */

const layar = document.getElementById('layar');
const g = layar.getContext('2d');

const LEBAR = 360, TINGGI = 640;
const CAKRAWALA = 215;     // posisi y ujung jalan di kejauhan (horizon)
const Y_LARI = 490;        // posisi y kaki mahasiswa
const LEBAR_JALUR = 90;    // lebar satu jalur di dekat layar
const PI = Math.PI;
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/* layar HP beresolusi tinggi → kanvas diperbesar supaya gambar tajam */
const kerapatan = Math.min(window.devicePixelRatio || 1, 2);
layar.width = LEBAR * kerapatan;
layar.height = TINGGI * kerapatan;


/* ===== 1. ALAT BANTU ===== */

const acak = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // acak tetap
const campur = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);                                       // warna a→b
const rgb = (w, terang = 1, alpha = 1) =>
  `rgba(${Math.min(255, w[0] * terang | 0)},${Math.min(255, w[1] * terang | 0)},${Math.min(255, w[2] * terang | 0)},${alpha})`;

function lingkaran(x, y, r, warna) {
  g.fillStyle = warna; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill();
}
function elips(x, y, rx, ry, warna, tepi) {
  g.fillStyle = warna; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); g.fill();
  if (tepi) { g.strokeStyle = tepi; g.lineWidth = 3; g.stroke(); }
}
function kotak(x, y, l, t, warna) {
  g.fillStyle = warna; g.fillRect(x, y, l, t);
}
function kotakBulat(x, y, l, t, r, warna) {
  r = Math.min(r, l / 2, t / 2);
  g.fillStyle = warna; g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + l, y, x + l, y + t, r); g.arcTo(x + l, y + t, x, y + t, r);
  g.arcTo(x, y + t, x, y, r);         g.arcTo(x, y, x + l, y, r);
  g.closePath(); g.fill();
}
function poligon(titik, warna, tepi) {
  g.fillStyle = warna; g.beginPath();
  titik.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath(); g.fill();
  if (tepi) { g.strokeStyle = tepi; g.lineWidth = 3; g.stroke(); }
}
function garis(x1, y1, x2, y2, tebal, warna) {
  g.strokeStyle = warna; g.lineWidth = tebal; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function teks(isi, x, y, ukuran, warna, rata = 'center') {
  if (ukuran < 6) return;
  g.font = `bold ${ukuran}px ${FONT}`; g.textAlign = rata; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = ukuran / 5; g.strokeStyle = 'rgba(0,0,0,.45)';
  g.strokeText(isi, x, y);
  g.fillStyle = warna; g.fillText(isi, x, y);
}
function gradien(y1, y2, warna1, warna2) {
  const gr = g.createLinearGradient(0, y1, 0, y2);
  gr.addColorStop(0, warna1); gr.addColorStop(1, warna2);
  return gr;
}


/* ===== 2. PERSPEKTIF JALAN =====
   z = jarak ke depan (0 = posisi mahasiswa, makin besar makin jauh)
   skala = ukuran benda (1 = dekat, mendekati 0 = jauh di ujung jalan)   */

const skalaDariJarak = z => 1 / (1 + z * 0.1);
const titikX = (samping, skala) => LEBAR / 2 + samping * LEBAR_JALUR * skala;       // samping: 0 = tengah jalan
const titikY = (naik, skala) => CAKRAWALA + (Y_LARI - CAKRAWALA) * skala - naik * skala;

function proyeksi(jalur, z) {      // jalur 0, 1, 2 → posisi di layar
  const skala = skalaDariJarak(z);
  return { x: titikX(jalur - 1, skala), y: titikY(0, skala), skala };
}


/* ===== 3. EMPAT JALAN (tema warna tiap jalan) ===== */

const JALAN = [
  { nama: 'Jalan Pahlawan', langitAtas: [70, 40, 110],  langitBawah: [255, 150, 70],  gedung: [150, 90, 80],   aspal: [70, 64, 88],
    bintang: 0.1, benda: [255, 220, 150], hiasan: 'bendera', siluet: 'tugu',     warnaLampu: [255, 200, 120] },
  { nama: 'Jalan Pasopati', langitAtas: [10, 16, 50],   langitBawah: [50, 90, 170],   gedung: [60, 86, 150],   aspal: [48, 54, 84],
    bintang: 0.8, benda: [235, 240, 255], hiasan: 'lampu',   siluet: 'jembatan', warnaLampu: [140, 190, 255] },
  { nama: 'Jalan Pasteur',  langitAtas: [34, 14, 66],   langitBawah: [205, 80, 150],  gedung: [130, 66, 130],  aspal: [60, 48, 84],
    bintang: 0.5, benda: [255, 200, 230], hiasan: 'pohon',   siluet: 'gunung',   warnaLampu: [255, 170, 210] },
  { nama: 'Jalan Cimahi',   langitAtas: [8, 36, 48],    langitBawah: [80, 180, 160],  gedung: [60, 116, 116],  aspal: [48, 62, 74],
    bintang: 0.6, benda: [230, 255, 240], hiasan: 'lampu',   siluet: 'pabrik',   warnaLampu: [255, 230, 140] },
];


/* ===== 4. LATAR: langit, jalan, gedung, hiasan pinggir jalan ===== */

function gambarLangit(s) {
  g.fillStyle = gradien(0, CAKRAWALA + 5, rgb(s.langitAtas), rgb(s.langitBawah));
  g.fillRect(0, 0, LEBAR, CAKRAWALA + 5);
  for (let i = 0; i < 28; i++) {                           // bintang berkedip
    const kedip = 0.5 + 0.5 * Math.sin(waktu * 0.05 + i);
    kotak(acak(i) * LEBAR, acak(i + 50) * (CAKRAWALA - 70), 1.8, 1.8, `rgba(255,255,255,${s.bintang * kedip})`);
  }
  lingkaran(270, CAKRAWALA - 75, 44, rgb(s.benda, 1, 0.12));   // bulan / matahari
  lingkaran(270, CAKRAWALA - 75, 26, rgb(s.benda, 1, 0.95));
}

function gambarSiluet(s) {                                 // gambar samar di ujung jalan
  const w = rgb(s.gedung, 0.45), y = CAKRAWALA + 4;
  if (s.siluet === 'tugu') {
    poligon([[0, y], [60, y - 30], [140, y - 14], [220, y - 34], [360, y - 10], [360, y]], w);
    kotak(238, y - 110, 12, 110, w);
    poligon([[234, y - 110], [244, y - 134], [254, y - 110]], w);
  } else if (s.siluet === 'jembatan') {
    g.strokeStyle = w; g.lineWidth = 5; g.beginPath(); g.arc(180, y + 60, 150, PI * 1.12, PI * 1.88); g.stroke();
    kotak(0, y - 8, LEBAR, 6, w);
    for (let x = 50; x <= 310; x += 20) {
      const yBusur = y + 60 - Math.sqrt(150 * 150 - (x - 180) * (x - 180));
      garis(x, yBusur, x, y - 8, 1.5, w);
    }
  } else if (s.siluet === 'gunung') {
    poligon([[-20, y], [90, y - 80], [200, y]], w);
    poligon([[120, y], [240, y - 110], [380, y]], w);
  } else {
    kotak(20, y - 40, 60, 40, w);  kotak(50, y - 82, 12, 42, w);
    kotak(100, y - 30, 80, 30, w); kotak(130, y - 92, 12, 62, w);
    kotak(230, y - 50, 70, 50, w); kotak(300, y - 72, 12, 72, w);
    for (let k = 0; k < 3; k++) lingkaran(60 + k * 8, y - 92 - k * 14, 8 + k * 3, 'rgba(255,255,255,.12)');
  }
}

/* pita di tanah dari posisi samping "kiri" sampai "kanan" (satuan lebar jalur) */
function pita(kiri, kanan, warna, skalaAwal = 0, skalaAkhir = 1.6) {
  poligon([
    [titikX(kiri, skalaAwal), titikY(0, skalaAwal)], [titikX(kanan, skalaAwal), titikY(0, skalaAwal)],
    [titikX(kanan, skalaAkhir), titikY(0, skalaAkhir)], [titikX(kiri, skalaAkhir), titikY(0, skalaAkhir)],
  ], warna);
}

function gambarJalan(s, jarak, jalurSorot) {
  g.fillStyle = rgb(s.aspal, 0.7);
  g.fillRect(0, CAKRAWALA, LEBAR, TINGGI - CAKRAWALA);                     // tanah
  pita(-2.3, -1.5, rgb(s.aspal, 1.6)); pita(1.5, 2.3, rgb(s.aspal, 1.6));  // trotoar
  pita(-1.56, -1.5, '#e2e8f0');        pita(1.5, 1.56, '#e2e8f0');         // bibir trotoar
  const warnaAspal = gradien(CAKRAWALA, TINGGI, rgb(s.aspal, 1.3), rgb(s.aspal, 0.85));
  pita(-1.5, 1.5, warnaAspal);                                             // aspal

  const geser = jarak % 12;                                                // pita gelap bergerak → terasa melaju
  for (let k = 0; k < 8; k++) {
    const z0 = Math.max(0, k * 12 - geser), z1 = k * 12 - geser + 6;
    if (z1 > 0) pita(-1.5, 1.5, 'rgba(0,0,0,.07)', skalaDariJarak(z1), skalaDariJarak(z0));
  }
  pita(jalurSorot - 0.5, jalurSorot + 0.5, 'rgba(255,255,255,.07)');       // sorotan jalur pemain
  pita(-1.47, -1.42, 'rgba(255,255,255,.8)'); pita(1.42, 1.47, 'rgba(255,255,255,.8)');   // marka tepi

  const geserMarka = jarak % 10;                                           // garis putus-putus pemisah jalur
  for (const samping of [-0.5, 0.5]) {
    for (let k = 0; k < 9; k++) {
      const z0 = Math.max(0, k * 10 - geserMarka), z1 = k * 10 - geserMarka + 4;
      if (z1 > 0) pita(samping - 0.03, samping + 0.03, '#f1f5f9', skalaDariJarak(z1), skalaDariJarak(z0));
    }
  }
}

const JARAK_GEDUNG = 18, PANJANG_GEDUNG = 16;

function gambarGedung(s, sisi, n, jarak) {               // sisi: -1 kiri, +1 kanan
  const awal = n * JARAK_GEDUNG - jarak;
  const zDekat = Math.max(awal, 0.4), zJauh = awal + PANJANG_GEDUNG;
  if (zJauh <= 0.4) return;
  const sd = skalaDariJarak(zDekat), sj = skalaDariJarak(zJauh);
  const tinggi = 140 + acak(n * 3 + sisi) * 220;
  const terang = 0.75 + acak(n * 5 + sisi) * 0.5;
  const dalam = 2.3, luar = 3.8;
  const X = (samping, skala) => titikX(sisi * samping, skala);

  poligon([[X(dalam, sd), titikY(0, sd)], [X(dalam, sj), titikY(0, sj)],                   // sisi menghadap jalan
           [X(dalam, sj), titikY(tinggi, sj)], [X(dalam, sd), titikY(tinggi, sd)]], rgb(s.gedung, terang * 0.7));
  if (awal > 0.4)                                                                          // muka depan gedung
    poligon([[X(dalam, sd), titikY(0, sd)], [X(luar, sd), titikY(0, sd)],
             [X(luar, sd), titikY(tinggi, sd)], [X(dalam, sd), titikY(tinggi, sd)]], rgb(s.gedung, terang));

  for (let kolom = 0; kolom < 3; kolom++) {                                                // jendela
    const u0 = 0.1 + kolom * 0.3, u1 = u0 + 0.18;
    const sa = skalaDariJarak(zDekat + (zJauh - zDekat) * u0), sb = skalaDariJarak(zDekat + (zJauh - zDekat) * u1);
    for (let h = 40; h < tinggi - 30; h += 48) {
      const nyala = acak(n * 31 + kolom * 7 + h + sisi * 3) > 0.45;
      poligon([[X(dalam, sa), titikY(h, sa)], [X(dalam, sb), titikY(h, sb)],
               [X(dalam, sb), titikY(h + 26, sb)], [X(dalam, sa), titikY(h + 26, sa)]],
              nyala ? 'rgba(255,225,140,.9)' : 'rgba(0,0,0,.28)');
    }
  }
}

function gambarHiasan(s, sisi, z) {                      // lampu / bendera / pohon di trotoar
  const skala = skalaDariJarak(z), x = titikX(sisi * 1.9, skala), y = titikY(0, skala);
  if (s.hiasan === 'pohon') {
    kotak(x - 4 * skala, y - 55 * skala, 8 * skala, 55 * skala, '#5b3a1e');
    lingkaran(x, y - 78 * skala, 27 * skala, '#14532d');
    lingkaran(x - 15 * skala, y - 64 * skala, 19 * skala, '#166534');
    lingkaran(x + 15 * skala, y - 64 * skala, 19 * skala, '#166534');
    lingkaran(x - 6 * skala, y - 88 * skala, 12 * skala, '#16a34a');
  } else if (s.hiasan === 'bendera') {
    garis(x, y, x, y - 135 * skala, 3 * skala, '#e2e8f0');
    const gelombang = Math.sin(waktu * 0.12 + z * 0.3) * 4 * skala, arah = -sisi * 32 * skala;
    poligon([[x, y - 135 * skala], [x + arah, y - 135 * skala + gelombang], [x + arah, y - 121 * skala + gelombang], [x, y - 121 * skala]], '#ef4444');
    poligon([[x, y - 121 * skala], [x + arah, y - 121 * skala + gelombang], [x + arah, y - 107 * skala + gelombang], [x, y - 107 * skala]], '#f8fafc');
  } else {
    const kepalaX = x - sisi * 20 * skala;
    garis(x, y, x, y - 128 * skala, 4 * skala, '#94a3b8');
    garis(x, y - 128 * skala, kepalaX, y - 132 * skala, 3 * skala, '#94a3b8');
    lingkaran(kepalaX, y - 132 * skala, 15 * skala, rgb(s.warnaLampu, 1, 0.3));
    lingkaran(kepalaX, y - 132 * skala, 5 * skala, '#fffbe6');
  }
}

function gambarLatar(s, jarak, jalurSorot) {
  gambarLangit(s);
  gambarSiluet(s);
  gambarJalan(s, jarak, jalurSorot);
  const nAkhir = Math.floor((jarak + 90) / JARAK_GEDUNG);
  const nAwal = Math.floor((jarak - PANJANG_GEDUNG) / JARAK_GEDUNG) + 1;
  for (let n = nAkhir; n >= nAwal; n--) { gambarGedung(s, -1, n, jarak); gambarGedung(s, 1, n, jarak); }
  const kAwal = Math.ceil(jarak / 14);
  for (let k = kAwal + 7; k >= kAwal; k--) {
    const z = k * 14 - jarak;
    if (z > 0.3) { gambarHiasan(s, -1, z); gambarHiasan(s, 1, z); }
  }
}

function gambarKabut(s) {                                // kabut tipis di kejauhan → benda muncul perlahan
  g.fillStyle = gradien(CAKRAWALA - 30, CAKRAWALA + 110, rgb(s.langitBawah, 1, 0.95), rgb(s.langitBawah, 1, 0));
  g.fillRect(0, CAKRAWALA - 30, LEBAR, 140);
}


/* ===== 5. MAHASISWA (tampak dari belakang) =====
   titik (0,0) = telapak kaki, naik = y negatif.  gaya: 'lari' | 'lompat' | 'merunduk' */

function mahasiswa(x, y, ukuran, fase, gaya) {
  g.save(); g.translate(x, y); g.scale(ukuran, ukuran);
  if (gaya === 'merunduk') g.scale(1.12, 0.55);
  const diUdara = gaya === 'lompat';

  for (const sisi of [-1, 1]) {                                          // kaki
    const ayun = Math.sin(fase + (sisi > 0 ? PI : 0));
    const kakiX = sisi * (diUdara ? 11 : 9);
    const kakiY = diUdara ? -14 - (sisi > 0 ? 12 : 0) : -Math.max(0, ayun) * 20;
    garis(sisi * 8, -50, kakiX, kakiY - 6, 13, '#1e3a8a');
    elips(kakiX, kakiY - 4, 10, 6, '#f8fafc');
    elips(kakiX, kakiY - 1, 10, 3, '#475569');
  }

  g.translate(0, diUdara ? 0 : -Math.abs(Math.sin(fase)) * 3);          // badan naik-turun saat lari

  for (const sisi of [-1, 1]) {                                          // lengan
    const ayun = Math.sin(fase + (sisi > 0 ? 0 : PI));
    const tanganX = sisi * (diUdara ? 34 : 30), tanganY = diUdara ? -128 : -66 + ayun * 12;
    garis(sisi * 23, -92, tanganX, tanganY, 10, '#c2410c');
    lingkaran(tanganX, tanganY, 5.5, '#f2c9a0');
  }

  kotakBulat(-23, -100, 46, 58, 12, '#ea580c');                          // hoodie
  kotakBulat(-23, -100, 46, 12, 6, '#fb923c');
  kotakBulat(-18, -92, 36, 46, 9, '#1d4ed8');                            // ransel laptop
  kotakBulat(-14, -62, 28, 13, 5, '#2563eb');
  teks('</>', 0, -78, 10, '#bfdbfe');

  kotak(-5, -106, 10, 8, '#e0b48a');                                     // leher
  lingkaran(-15, -114, 3.5, '#f2c9a0'); lingkaran(15, -114, 3.5, '#f2c9a0');
  lingkaran(0, -116, 15, '#2b1b12');                                     // rambut
  elips(-5, -123, 7, 4, 'rgba(255,255,255,.14)');
  g.strokeStyle = '#64748b'; g.lineWidth = 3.5; g.lineCap = 'round';     // headphone
  g.beginPath(); g.arc(0, -116, 17, PI * 1.02, PI * 1.98); g.stroke();
  kotakBulat(-21, -121, 7, 13, 3, '#334155'); kotakBulat(14, -121, 7, 13, 3, '#334155');
  g.restore();
}


/* ===== 6. MONSTER DEADLINE =====
   titik (0,0) = dasar tubuh.  tampak: 'belakang' (mengejar) | 'depan' (muncul dari layar) */

function monster(x, y, ukuran, fase, tampak) {
  g.save(); g.translate(x, y); g.scale(ukuran, ukuran);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const napas = Math.sin(fase) * 6;
  const depan = tampak === 'depan';

  for (const sisi of [-1, 1]) {                                          // lengan + cakar
    const ayun = Math.sin(fase + (sisi > 0 ? PI : 0)) * 16;
    const tx = sisi * (depan ? 125 : 116), ty = depan ? -178 + napas * sisi : -168 + ayun;
    garis(sisi * 66, -96, tx, ty, 40, '#2e1065');
    garis(sisi * 66, -96, tx, ty, 32, '#5b21b6');
    lingkaran(tx, ty, 21, '#5b21b6');
    for (const k of [-1, 0, 1]) poligon([[tx + k * 11 - 5, ty - 14], [tx + k * 13, ty - 44], [tx + k * 11 + 5, ty - 14]], '#fef3c7');
  }

  const badan = g.createRadialGradient(-25, -100, 10, 0, -70, 115);      // badan
  badan.addColorStop(0, '#8b5cf6'); badan.addColorStop(1, '#4c1d95');
  elips(0, -70, 92, 78, badan, '#2e1065');
  if (depan) elips(0, -58, 52, 46, '#a78bfa');
  kotakBulat(-58, -46, 116, 28, 6, '#dc2626');                           // label DEADLINE
  teks('DEADLINE', 0, -32, 17, '#fff');

  g.translate(0, -100);                                                  // kepala (menoleh ke kamera)
  g.rotate(depan ? 0 : -0.1 + Math.sin(fase * 0.5) * 0.04);
  g.translate(0, 100);

  for (const sisi of [-1, 1]) poligon([[sisi * 34, -186], [sisi * 70, -262], [sisi * 12, -196]], '#fde68a', '#92400e');   // tanduk
  const kepala = g.createRadialGradient(-20, -160, 10, 0, -135, 90);
  kepala.addColorStop(0, '#a78bfa'); kepala.addColorStop(1, '#6d28d9');
  elips(0, -135, 80, 68, kepala, '#2e1065');

  for (const sisi of [-1, 1]) {                                          // mata marah
    elips(sisi * 30, -140, 19, 23, '#fff', '#1e1b4b');
    lingkaran(sisi * 30, -134, 17, 'rgba(255,0,0,.25)');
    lingkaran(sisi * 30, -134, 10, '#dc2626');
    lingkaran(sisi * 30, -134, 4, '#000');
    lingkaran(sisi * 34, -140, 3, '#fff');
    garis(sisi * 56, -172, sisi * 10, -152, 8, '#1e1b4b');
  }

  const buka = 14 + Math.abs(napas) * 1.5;                               // mulut bertaring
  elips(0, -100, 44, buka, '#1e0b36');
  elips(0, -100 + buka * 0.45, 20, 6, '#ef4444');
  for (let k = -3; k <= 3; k++) poligon([[k * 11 - 5, -100 - buka + 2], [k * 11 + 5, -100 - buka + 2], [k * 11, -100 - buka + 17]], '#fff');
  for (const sisi of [-1, 1]) poligon([[sisi * 24 - 5, -100 + buka - 2], [sisi * 24 + 5, -100 + buka - 2], [sisi * 24, -100 + buka - 20]], '#fff');
  g.restore();
}


/* ===== 7. RINTANGAN =====
   angkot → pindah jalur | penghalang TUGAS → lompat | gerbang REVISI → merunduk | kopi → ambil | papan → nama jalan */

function gambarPapanJalan(r) {
  const p = proyeksi(1, r.z), s = p.skala;
  const kiri = p.x - 1.8 * LEBAR_JALUR * s, kanan = p.x + 1.8 * LEBAR_JALUR * s;
  g.globalAlpha = Math.max(0, Math.min(1, (r.z + 3) / 3));               // memudar saat lewat di atas kepala
  kotak(kiri - 3 * s, p.y - 244 * s, 6 * s, 244 * s, '#94a3b8');
  kotak(kanan - 3 * s, p.y - 244 * s, 6 * s, 244 * s, '#94a3b8');
  kotakBulat(kiri - 6 * s, p.y - 246 * s, kanan - kiri + 12 * s, 58 * s, 6 * s, '#15803d');
  g.strokeStyle = '#fff'; g.lineWidth = 2.5 * s; g.strokeRect(kiri, p.y - 240 * s, kanan - kiri, 48 * s);
  teks(r.nama, p.x, p.y - 216 * s, 22 * s, '#fff');
  g.globalAlpha = 1;
}

function gambarRintangan(r) {
  if (r.jenis === 'papan') return gambarPapanJalan(r);
  const p = proyeksi(r.jalur, r.z), s = p.skala, x = p.x, y = p.y;
  const K = (a, b, l, t, rad, warna) => kotakBulat(x + a * s, y + b * s, l * s, t * s, rad * s, warna);   // kotak relatif ke rintangan
  elips(x, y, 46 * s, 9 * s, 'rgba(0,0,0,.35)');

  if (r.jenis === 'angkot') {
    K(-34, -14, 16, 14, 3, '#111827'); K(18, -14, 16, 14, 3, '#111827');           // ban
    K(-40, -102, 80, 92, 9, '#16a34a');                                            // bodi hijau
    K(-40, -102, 80, 10, 6, '#4ade80');                                            // atap
    K(-32, -116, 64, 15, 3, '#92400e'); K(-32, -110, 64, 2, 0, '#fde68a');         // barang di atap
    K(-31, -90, 62, 36, 5, '#0f172a');                                             // kaca belakang
    poligon([[x - 20 * s, y - 90 * s], [x - 6 * s, y - 90 * s], [x - 22 * s, y - 54 * s], [x - 31 * s, y - 54 * s]], 'rgba(255,255,255,.12)');
    K(-40, -50, 80, 11, 0, '#facc15'); teks('CIMAHI', x, y - 44.5 * s, 8 * s, '#713f12');
    K(-38, -36, 11, 14, 3, '#ef4444'); K(27, -36, 11, 14, 3, '#ef4444');           // lampu rem
    K(-17, -30, 34, 13, 2, '#f8fafc'); teks('D 1945 AB', x, y - 23.5 * s, 7 * s, '#1e293b');
    K(-42, -17, 84, 7, 3, '#475569');                                              // bumper
  } else if (r.jenis === 'penghalang') {                                           // RENDAH → LONCAT (kuning-hitam + panah hijau ke atas)
    K(-42, -34, 7, 34, 2, '#64748b'); K(35, -34, 7, 34, 2, '#64748b');
    for (let i = 0; i < 8; i++) K(-46 + i * 11.5, -52, 11.5, 24, 0, i % 2 ? '#111827' : '#facc15');
    K(-22, -48, 44, 16, 3, '#fff'); teks('TUGAS', x, y - 40 * s, 11 * s, '#111827');
    poligon([[x - 11 * s, y - 62 * s], [x + 11 * s, y - 62 * s], [x, y - 80 * s]], '#22c55e', '#14532d');
  } else if (r.jenis === 'gerbang') {                                              // TINGGI → MERUNDUK (spanduk ungu + panah biru ke bawah)
    K(-47, -142, 6, 142, 2, '#64748b'); K(41, -142, 6, 142, 2, '#64748b');
    K(-46, -142, 92, 52, 4, '#6d28d9');
    for (let i = 0; i < 8; i++) K(-46 + i * 11.5, -97, 11.5, 7, 0, i % 2 ? '#111827' : '#facc15');
    teks('REVISI', x, y - 122 * s, 14 * s, '#fff');
    for (const sisi of [-1, 1]) poligon([[x + sisi * 32 * s - 8 * s, y - 118 * s], [x + sisi * 32 * s + 8 * s, y - 118 * s], [x + sisi * 32 * s, y - 106 * s]], '#38bdf8');
  } else {                                                                         // kopi
    const naik = Math.sin(waktu * 0.1 + r.id * 9) * 4 * s;
    lingkaran(x, y - 38 * s + naik, 30 * s, 'rgba(255,200,60,.28)');
    poligon([[x - 12 * s, y - 52 * s + naik], [x + 12 * s, y - 52 * s + naik], [x + 9 * s, y - 22 * s + naik], [x - 9 * s, y - 22 * s + naik]], '#f8fafc');
    kotak(x - 11 * s, y - 44 * s + naik, 22 * s, 12 * s, '#92400e');
    kotakBulat(x - 14 * s, y - 57 * s + naik, 28 * s, 7 * s, 3 * s, '#78350f');
    g.strokeStyle = '#f8fafc'; g.lineWidth = 3 * s; g.beginPath(); g.arc(x + 13 * s, y - 38 * s + naik, 6 * s, -1.5, 1.5); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2 * s;
    g.beginPath(); g.moveTo(x - 4 * s, y - 62 * s + naik); g.quadraticCurveTo(x - 9 * s, y - 70 * s + naik, x - 4 * s, y - 78 * s + naik); g.stroke();
  }
}


/* ===== 8. KAMAR (adegan awal: lagi ngoding) ===== */

function gambarKursi() {
  kotak(12, 335, 10, 76, '#475569');                       // sandaran
  kotak(14, 406, 64, 10, '#475569');                       // dudukan
  kotak(40, 416, 8, 50, '#334155');
  kotak(24, 464, 44, 6, '#334155');
}

function gambarMahasiswaDuduk(x, y) {                      // tampak samping, mengetik
  const ketik = Math.sin(waktu * 0.9) * 4;
  garis(x - 30, y - 78, x + 30, y - 78, 15, '#1e3a8a');   // paha
  garis(x + 30, y - 78, x + 30, y - 14, 15, '#1e3a8a');   // betis
  kotakBulat(x + 22, y - 14, 38, 14, 5, '#f8fafc');       // sepatu
  kotakBulat(x - 46, y - 152, 40, 80, 13, '#ea580c');     // hoodie
  kotakBulat(x - 46, y - 152, 40, 14, 7, '#fb923c');
  lingkaran(x - 22, y - 172, 16, '#f2c9a0');              // kepala
  g.fillStyle = '#2b1b12'; g.beginPath(); g.arc(x - 24, y - 175, 17, PI * 0.9, PI * 2.0); g.fill();   // rambut (atas & belakang)
  lingkaran(x - 8, y - 171, 5, 'rgba(255,255,255,.7)'); lingkaran(x - 7, y - 171, 2, '#1e293b');     // kacamata + mata
  garis(x - 26, y - 160, x - 18, y - 160, 2, '#b45309');                                              // mulut
  g.strokeStyle = '#64748b'; g.lineWidth = 3; g.beginPath(); g.arc(x - 24, y - 175, 18, PI * 1.0, PI * 1.9); g.stroke();   // headphone
  kotakBulat(x - 32, y - 176, 8, 14, 3, '#334155');
  garis(x - 26, y - 136, x + 22, y - 104 + ketik, 11, '#c2410c');          // lengan atas
  garis(x + 22, y - 104 + ketik, x + 88, y - 96 - ketik, 10, '#ea580c');   // lengan bawah
  lingkaran(x + 90, y - 96 - ketik, 6, '#f2c9a0');
}

function gambarKamar() {
  const kaget = status === 'kaget';
  g.fillStyle = gradien(0, 470, '#2a2450', '#3d3466'); g.fillRect(0, 0, LEBAR, 470);              // dinding
  g.fillStyle = gradien(470, TINGGI, '#4a3b3a', '#2a211f'); g.fillRect(0, 470, LEBAR, TINGGI - 470);   // lantai
  kotak(0, 462, LEBAR, 9, '#1f1a3a');
  for (let i = 1; i < 6; i++) garis(0, 470 + i * 30, LEBAR, 470 + i * 30, 1, 'rgba(0,0,0,.15)');

  g.fillStyle = gradien(60, 194, '#0b1030', '#1e2a5e'); g.fillRect(24, 60, 104, 134);              // jendela malam
  for (let i = 0; i < 8; i++) kotak(30 + acak(i) * 92, 66 + acak(i + 9) * 60, 2, 2, '#fff');
  lingkaran(100, 92, 12, '#fef9c3');
  for (let i = 0; i < 7; i++) {
    const tinggi = 20 + acak(i + 30) * 40;
    kotak(24 + i * 15, 194 - tinggi, 13, tinggi, '#0a0e24');
    if (acak(i + 60) > 0.4) kotak(28 + i * 15, 194 - tinggi + 8, 3, 3, '#fde68a');
  }
  g.strokeStyle = '#6b5b95'; g.lineWidth = 6; g.strokeRect(24, 60, 104, 134);
  garis(76, 60, 76, 194, 3, '#6b5b95'); garis(24, 127, 128, 127, 3, '#6b5b95');

  lingkaran(300, 100, 36, '#cbd5e1'); lingkaran(300, 100, 31, '#fff');                          // jam dinding
  for (let i = 0; i < 12; i++) {
    const sudut = i * PI / 6;
    garis(300 + Math.cos(sudut) * 25, 100 + Math.sin(sudut) * 25, 300 + Math.cos(sudut) * 29, 100 + Math.sin(sudut) * 29, 2, '#334155');
  }
  const menit = -PI / 2 + (59 / 60) * PI * 2 + (kaget ? waktuKaget * 0.35 : 0), jam = -PI / 2 + (11.98 / 12) * PI * 2;
  garis(300, 100, 300 + Math.cos(menit) * 26, 100 + Math.sin(menit) * 26, 3, '#111');
  garis(300, 100, 300 + Math.cos(jam) * 17, 100 + Math.sin(jam) * 17, 5, '#111');
  teks('23:59', 300, 148, 16, '#ff5252');

  g.save(); g.translate(190, 170); g.rotate(-0.1);                                               // kertas pengingat
  kotak(-48, -32, 96, 64, '#fde047');
  teks('KUMPUL', 0, -9, 15, '#7f1d1d'); teks('BESOK!!', 0, 13, 15, '#7f1d1d');
  lingkaran(0, -32, 4, '#dc2626'); g.restore();

  const cahaya = g.createRadialGradient(215, 305, 10, 215, 305, 170);                            // cahaya monitor
  cahaya.addColorStop(0, 'rgba(96,165,250,.28)'); cahaya.addColorStop(1, 'rgba(96,165,250,0)');
  g.fillStyle = cahaya; g.fillRect(40, 140, 320, 330);

  kotak(112, 380, 248, 10, '#a0713f'); kotak(112, 380, 248, 3, '#c08a52');                       // meja
  kotak(120, 390, 232, 80, '#6b4423'); kotak(236, 392, 2, 78, '#4a2f17');
  kotakBulat(170, 420, 40, 6, 3, '#c08a52'); kotakBulat(266, 420, 40, 6, 3, '#c08a52');

  kotak(205, 354, 20, 26, '#475569');                                                            // monitor
  kotakBulat(140, 256, 150, 102, 6, '#1e293b');
  kotak(146, 262, 138, 90, '#0b1220');
  const warnaKode = ['#4ade80', '#60a5fa', '#f472b6', '#fbbf24'];
  for (let i = 0; i < 8; i++) {
    const panjang = 18 + ((i * 53 + Math.floor(waktu / 6) * 17) % 80);
    kotak(152 + (i % 3) * 10, 270 + i * 10.5, panjang, 4, warnaKode[(i + Math.floor(waktu / 12)) % 4]);
  }
  if (Math.floor(waktu / 20) % 2 === 0) kotak(152, 270 + 8 * 10.5, 6, 4, '#fff');
  kotakBulat(148, 369, 96, 11, 3, '#334155');                                                    // keyboard

  kotakBulat(300, 355, 22, 25, 4, '#f8fafc'); kotak(322, 362, 7, 10, '#e5e7eb');                 // gelas kopi
  if (!kaget) {
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(308, 348); g.quadraticCurveTo(302, 338, 308, 328); g.stroke();
  }

  garis(338, 378, 322, 330, 4, '#94a3b8'); garis(322, 330, 306, 300, 4, '#94a3b8');              // lampu meja
  poligon([[296, 296], [320, 292], [330, 302], [300, 308]], '#facc15');
  poligon([[300, 308], [330, 302], [352, 380], [262, 380]], 'rgba(255,225,140,.1)');
  kotakBulat(326, 376, 24, 5, 2, '#475569');

  gambarKursi();
  if (kaget) mahasiswa(70, 470 - Math.abs(Math.sin(waktuKaget * 0.3)) * 40, 1.4, waktu * 0.5, 'lompat');
  else gambarMahasiswaDuduk(64, 470);
}
