/*
 * GAME.JS
 * Mengatur cara game dimainkan:
 * - tombol keyboard dan gerakan sentuh
 * - pindah jalur, lompat, dan merunduk
 * - kemunculan rintangan dan tabrakan
 * - skor, nyawa, rekor, serta pergantian adegan
 *
 * File ini memakai fungsi gambar dari gambar.js dan suara dari suara.js.
 */

/* =====================================================
   GAME — aturan main: input, gerakan, tabrakan, alur permainan
   Alur: intro (ngoding) → kaget (monster muncul) → main (lari) → kalah
   ===================================================== */

const PANJANG_JALAN = 1200;        // jarak dunia per jalan (± 300 m)
const NYAWA = 3;
const KECEPATAN_AWAL = 0.35;      // awal santai
const KECEPATAN_MAKS = 1.3;       // paling cepat
const KUNCI_REKOR = 'rekorDeadlineDash';

/* ----- data permainan ----- */
let status = 'intro';
let waktu = 0;                     // hitungan frame (untuk animasi)
let waktuKaget = 0, waktuKalah = 0;
let getar = 0, redup = 0;          // efek layar bergetar & transisi gelap
let rekor = bacaRekor();

let jalurTujuan, jalurMahasiswa, jalurMonster;     // nomor jalur 0-1-2 (jalurMahasiswa mengikuti jalurTujuan dengan halus)
let tinggiLompat, lajuLompat, sisaMerunduk;
let jumlahTabrakan, kebal, jumlahKopi, skor;
let kecepatan, jarak, jedaRintangan, daftarRintangan;
let kedekatanMonster;              // 0 = jauh, 1 = menangkap
let nomorJalan, jalanLama, peralihan, sisaSpanduk, papanBerikut;
let suasana;

function bacaRekor() {
  try { return Number(localStorage.getItem(KUNCI_REKOR)) || 0; } catch (e) { return 0; }
}
function simpanRekor() {
  try { localStorage.setItem(KUNCI_REKOR, rekor); } catch (e) { /* abaikan */ }
}

function aturUlang() {
  jalurTujuan = jalurMahasiswa = jalurMonster = 1;
  tinggiLompat = lajuLompat = sisaMerunduk = 0;
  jumlahTabrakan = kebal = jumlahKopi = skor = 0;
  kecepatan = KECEPATAN_AWAL; jarak = 0; jedaRintangan = 30;
  kedekatanMonster = 0;
  nomorJalan = jalanLama = 0; peralihan = 1; sisaSpanduk = 150; papanBerikut = 0;
  daftarRintangan = [{ jenis: 'papan', jalur: 1, z: 45, nama: JALAN[0].nama }];
  suasana = hitungSuasana();
}
aturUlang();

function mulaiLari() {
  aturUlang();
  status = 'main';
}


/* ===== INPUT: keyboard & sentuh ===== */

function aksi(arah) {
  nyalakanAudio();
  if (status === 'intro') { status = 'kaget'; waktuKaget = 0; getar = 18; efek('auman'); return; }
  if (status === 'kalah') {
    if (waktu - waktuKalah > 40) { mulaiLari(); aturMusik('kejar'); redup = 15; }
    return;
  }
  if (status !== 'main') return;

  if (arah === 'kiri' && jalurTujuan > 0) { jalurTujuan--; efek('pindah'); }
  if (arah === 'kanan' && jalurTujuan < 2) { jalurTujuan++; efek('pindah'); }
  if (arah === 'atas' && tinggiLompat === 0) {
    lajuLompat = 16; // kekuatan awal lompatan
    sisaMerunduk = 0;
    efek('lompat');
  }
  if (arah === 'bawah') {
    if (tinggiLompat > 0) lajuLompat = -16;        // turun cepat saat di udara
    else { sisaMerunduk = 40; efek('merunduk'); }
  }
}

const TOMBOL = { arrowleft: 'kiri', a: 'kiri', arrowright: 'kanan', d: 'kanan',
                 arrowup: 'atas', w: 'atas', ' ': 'atas', enter: 'atas', arrowdown: 'bawah', s: 'bawah' };
document.addEventListener('keydown', e => {
  const arah = TOMBOL[e.key.toLowerCase()];
  if (arah) { e.preventDefault(); aksi(arah); }
});

let awalX = 0, awalY = 0, sudahGeser = true;
layar.addEventListener('pointerdown', e => { awalX = e.clientX; awalY = e.clientY; sudahGeser = false; });
layar.addEventListener('pointermove', e => {          // geseran langsung terbaca saat jari bergerak
  if (sudahGeser) return;
  const dx = e.clientX - awalX, dy = e.clientY - awalY;
  if (Math.hypot(dx, dy) < 28) return;
  sudahGeser = true;
  if (Math.abs(dx) > Math.abs(dy)) aksi(dx < 0 ? 'kiri' : 'kanan');
  else aksi(dy < 0 ? 'atas' : 'bawah');
});
layar.addEventListener('pointerup', e => {            // ketukan biasa: kiri/kanan layar
  if (sudahGeser) return;
  sudahGeser = true;
  const kotakLayar = layar.getBoundingClientRect();
  aksi(e.clientX - kotakLayar.left < kotakLayar.width / 2 ? 'kiri' : 'kanan');
});
layar.addEventListener('contextmenu', e => e.preventDefault());


/* ===== LOGIKA PERMAINAN ===== */

function munculkanRintangan() {
  const undi = Math.random(), z = 70;
  const jalurAcak = () => Math.floor(Math.random() * 3);
  const tambah = (jenis, jalur) => daftarRintangan.push({ jenis, jalur, z, id: Math.random() });

  if (undi < 0.16) {
    tambah('kopi', jalurAcak());
  } else if (undi < 0.55) {                                  // angkot menutup 1-2 jalur
    const a = jalurAcak();
    tambah('angkot', a);
    if (Math.random() < 0.5) tambah('angkot', (a + 1 + Math.floor(Math.random() * 2)) % 3);
  } else if (undi < 0.8) {                                   // penghalang TUGAS → lompat
    if (Math.random() < 0.6) [0, 1, 2].forEach(j => tambah('penghalang', j));
    else tambah('penghalang', jalurAcak());
  } else {                                                   // gerbang REVISI → merunduk
    [0, 1, 2].forEach(j => tambah('gerbang', j));
  }
}

function hitungSuasana() {                                   // campuran warna jalan lama → jalan baru
  const a = JALAN[jalanLama], b = JALAN[nomorJalan];
  return {
    ...b,
    langitAtas: campur(a.langitAtas, b.langitAtas, peralihan),
    langitBawah: campur(a.langitBawah, b.langitBawah, peralihan),
    gedung: campur(a.gedung, b.gedung, peralihan),
    aspal: campur(a.aspal, b.aspal, peralihan),
    benda: campur(a.benda, b.benda, peralihan),
    warnaLampu: campur(a.warnaLampu, b.warnaLampu, peralihan),
    bintang: a.bintang + (b.bintang - a.bintang) * peralihan,
  };
}

function perbaruiJalan() {
  const nomorBaru = Math.floor(jarak / PANJANG_JALAN) % JALAN.length;
  if (nomorBaru !== nomorJalan) { jalanLama = nomorJalan; nomorJalan = nomorBaru; peralihan = 0; sisaSpanduk = 150; }
  if (peralihan < 1) peralihan = Math.min(1, peralihan + 1 / 90);
  if (sisaSpanduk > 0) sisaSpanduk--;

  const batasBerikut = (Math.floor(jarak / PANJANG_JALAN) + 1) * PANJANG_JALAN;
  if (papanBerikut !== batasBerikut && batasBerikut - jarak <= 70) {       // papan nama jalan muncul dari kejauhan
    papanBerikut = batasBerikut;
    const jalanBerikut = JALAN[(Math.floor(jarak / PANJANG_JALAN) + 1) % JALAN.length];
    daftarRintangan.push({ jenis: 'papan', jalur: 1, z: batasBerikut - jarak, nama: jalanBerikut.nama });
  }
  suasana = hitungSuasana();
}

function cekTabrakan() {
  for (const r of daftarRintangan) {
    if (r.jenis === 'papan' || r.selesai) continue;
    if (r.z > 1.5 || r.z < -1.5 || Math.abs(jalurMahasiswa - r.jalur) > 0.55) continue;

    if (r.jenis === 'kopi') {
      r.selesai = true; jumlahKopi++; jumlahTabrakan = Math.max(0, jumlahTabrakan - 1); efek('kopi');
    } else if (kebal === 0) {
      const kena = r.jenis === 'angkot'
        || (r.jenis === 'penghalang' && tinggiLompat < 46)
        || (r.jenis === 'gerbang' && !(sisaMerunduk > 0 && tinggiLompat === 0));
      if (kena) { r.selesai = true; jumlahTabrakan++; kebal = 70; getar = 14; efek('tabrak'); }
    }
  }
}

function perbaruiLari() {
  kecepatan = Math.min(KECEPATAN_MAKS, KECEPATAN_AWAL + skor * 0.0008);   // makin tinggi skor, makin cepat
  jarak += kecepatan;
  skor = Math.floor(jarak / 4);
  tempoKejar = 120 + (kecepatan - KECEPATAN_AWAL) * 45;

  jedaRintangan -= kecepatan;
  if (jedaRintangan <= 0) { munculkanRintangan(); jedaRintangan = Math.max(15, 24 - jarak * 0.002) + Math.random() * 8; }

  jalurMahasiswa += (jalurTujuan - jalurMahasiswa) * 0.25;
  jalurMonster += (jalurMahasiswa - jalurMonster) * 0.07;

  if (tinggiLompat > 0 || lajuLompat > 0) {                  // lompat: naik lalu jatuh karena gravitasi
    tinggiLompat += lajuLompat;
    lajuLompat -= 0.75; // gravitasi lebih ringan agar lompatan lebih lama
    if (tinggiLompat <= 0) { tinggiLompat = 0; lajuLompat = 0; }
  }
  if (sisaMerunduk > 0) sisaMerunduk--;
  if (kebal > 0) kebal--;

  for (const r of daftarRintangan) r.z -= kecepatan;
  cekTabrakan();
  daftarRintangan = daftarRintangan.filter(r => r.z > -4 && !r.selesai);
  perbaruiJalan();

  kedekatanMonster += (jumlahTabrakan / NYAWA - kedekatanMonster) * 0.06;
  if (jumlahTabrakan >= NYAWA) {
    status = 'kalah'; waktuKalah = waktu; getar = 20;
    if (skor > rekor) { rekor = skor; simpanRekor(); }
    aturMusik('diam'); efek('kalah');
  }
}

/* satu langkah permainan (dijalankan 60 kali per detik, di HP 120Hz pun sama) */
function langkahPermainan() {
  waktu++;
  if (status === 'main') perbaruiLari();
  if (status === 'kalah') kedekatanMonster += (1 - kedekatanMonster) * 0.1;
  if (status === 'kaget') {
    waktuKaget++;
    if (waktuKaget < 60) getar = Math.max(getar, 8);
    if (waktuKaget === 40) aturMusik('kejar');
    if (waktuKaget >= 100) { mulaiLari(); redup = 25; }
  }
  getar *= 0.9; if (getar < 0.5) getar = 0;
  if (redup > 0) redup--;
}


/* ===== TAMPILAN TIAP ADEGAN ===== */

function gambarLari() {
  const jalurSorot = jalurTujuan - 1;
  gambarLatar(suasana, jarak, jalurSorot);

  daftarRintangan.sort((a, b) => b.z - a.z);
  for (const r of daftarRintangan) if (r.z >= 0) gambarRintangan(r);   // rintangan di depan mahasiswa
  gambarKabut(suasana);

  const x = titikX(jalurMahasiswa - 1, 1);
  elips(x, Y_LARI, 24 - tinggiLompat * 0.1, 6, 'rgba(0,0,0,.4)');
  const berkedip = kebal > 0 && Math.floor(waktu / 4) % 2 === 0;
  const gaya = tinggiLompat > 0 ? 'lompat' : sisaMerunduk > 0 ? 'merunduk' : 'lari';
  if (!berkedip) mahasiswa(x, Y_LARI - tinggiLompat, 0.8, waktu * 0.35, gaya);

  for (const r of daftarRintangan) if (r.z < 0) gambarRintangan(r);    // rintangan yang baru lewat

  const monsterX = LEBAR / 2 + (jalurMonster - 1) * LEBAR_JALUR * 1.3;
  const monsterY = 685 - kedekatanMonster * 130 + Math.abs(Math.sin(waktu * 0.3)) * 6;
  monster(monsterX, monsterY, 0.75, waktu * 0.3, 'belakang');

  if (kedekatanMonster > 0.2) {                                        // pinggiran merah saat bahaya
    g.fillStyle = gradien(TINGGI - 220, TINGGI, 'rgba(220,38,38,0)', `rgba(220,38,38,${kedekatanMonster * 0.45})`);
    g.fillRect(0, TINGGI - 220, LEBAR, 220);
  }
  gambarPapanSkor();
}

function gambarPapanSkor() {
  kotakBulat(8, 8, 140, 66, 12, 'rgba(0,0,0,.5)');
  teks('Jarak ' + skor + ' m', 18, 24, 15, '#fff', 'left');
  teks('☕ x' + jumlahKopi, 18, 43, 13, '#fde68a', 'left');
  teks('❤️'.repeat(Math.max(0, NYAWA - jumlahTabrakan)) + '🖤'.repeat(Math.min(NYAWA, jumlahTabrakan)), 18, 61, 13, '#fff', 'left');

  if (sisaSpanduk > 0) {                                               // nama jalan muncul sebentar
    g.globalAlpha = Math.min(1, sisaSpanduk / 15, (150 - sisaSpanduk) / 15 + 0.01);
    kotakBulat(LEBAR / 2 - 112, 86, 224, 40, 10, '#15803d');
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(LEBAR / 2 - 107, 91, 214, 30);
    teks(JALAN[nomorJalan].nama, LEBAR / 2, 106, 18, '#fff');
    g.globalAlpha = 1;
  }
}

function gambarKaget() {
  gambarKamar();
  g.fillStyle = `rgba(220,38,38,${0.15 + 0.25 * Math.abs(Math.sin(waktuKaget * 0.4))})`;
  g.fillRect(0, 0, LEBAR, TINGGI);
  const naik = Math.min(1, waktuKaget / 50);
  monster(LEBAR / 2 + 40, TINGGI + 240 - naik * 290, 1.5, waktu * 0.3, 'depan');
  if (waktuKaget > 5) teks('HAH?!', 110, 250, 26, '#fff');
  if (waktuKaget > 15) teks('DEADLINE!!!', LEBAR / 2 + (Math.random() - 0.5) * 6, 120, 40, '#ef4444');
  if (waktuKaget > 60) teks('LARI!!!', LEBAR / 2, 200, 38, '#fde047');
  if (waktuKaget > 80) { g.fillStyle = `rgba(0,0,0,${(waktuKaget - 80) / 20})`; g.fillRect(0, 0, LEBAR, TINGGI); }
}

function gambarIntro() {
  gambarKamar();
  teks('DEADLINE DASH', LEBAR / 2, 36, 34, '#ffc83d');
  teks('Besok dikumpul... dia masih ngoding', LEBAR / 2, 66, 13, '#cbd5e1');
  const denyut = 1 + 0.04 * Math.sin(waktu * 0.12);
  g.save(); g.translate(LEBAR / 2, 560); g.scale(denyut, denyut);
  kotakBulat(-95, -28, 190, 56, 28, '#ffc83d');
  teks('▶  PLAY', 0, 2, 26, '#1b1a2e');
  g.restore();
  teks('ketuk / klik / tekan spasi', LEBAR / 2, 606, 12, '#cbd5e1');
}

function gambarKalah() {
  g.fillStyle = 'rgba(20,18,40,.78)'; g.fillRect(0, 0, LEBAR, TINGGI);
  teks('Tertangkap Deadline!', LEBAR / 2, 190, 28, '#ff6b6b');
  teks('Jarak: ' + skor + ' m', LEBAR / 2, 245, 22, '#fff');
  teks('Rekor: ' + rekor + ' m', LEBAR / 2, 280, 17, '#ffc83d');
  if (waktu - waktuKalah > 40) teks('Ketuk layar untuk lari lagi', LEBAR / 2, 345, 16, '#fff');
}


/* ===== PUTARAN UTAMA ===== */

function gambarSemua() {
  g.setTransform(kerapatan, 0, 0, kerapatan, 0, 0);
  g.save();
  if (getar > 0) g.translate((Math.random() - 0.5) * getar, (Math.random() - 0.5) * getar);
  if (status === 'intro') gambarIntro();
  else if (status === 'kaget') gambarKaget();
  else gambarLari();
  g.restore();

  if (redup > 0) { g.fillStyle = `rgba(0,0,0,${redup / 25})`; g.fillRect(0, 0, LEBAR, TINGGI); }
  if (status === 'kalah') gambarKalah();
}

const DETIK_PER_LANGKAH = 1000 / 60;
let waktuTerakhir = 0, sisaWaktu = 0;

function putaran(sekarang) {
  sisaWaktu += Math.min(sekarang - waktuTerakhir, 100);
  waktuTerakhir = sekarang;
  while (sisaWaktu >= DETIK_PER_LANGKAH) { langkahPermainan(); sisaWaktu -= DETIK_PER_LANGKAH; }
  gambarSemua();
  requestAnimationFrame(putaran);
}
requestAnimationFrame(putaran);
