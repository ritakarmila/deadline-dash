/*
 * SUARA.JS
 * Mengatur musik dan efek suara game.
 * Suara dibuat menggunakan fitur audio bawaan browser,
 * jadi tidak perlu menambahkan file MP3.
 */

let audio = null;            // mesin suara browser, dibuat saat layar pertama kali diketuk
let volumeUtama = null;      // pengatur volume semua suara
let suaraHidup = true;
let modeMusik = 'diam';      // 'diam' atau 'kejar'
let tempoKejar = 140;        // makin cepat lari, makin cepat musiknya
let langkahMusik = 0;        // nada ke-berapa yang sedang dimainkan
let waktuNadaBerikut = 0;
let bufferDesis = null;      // suara "sssh" dasar untuk drum & efek

const nadaKeHz = nada => 440 * Math.pow(2, (nada - 69) / 12);

/* ----- nyalakan mesin suara (harus dipicu oleh ketukan pemain) ----- */
function nyalakanAudio() {
  if (!audio) {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    volumeUtama = audio.createGain();
    volumeUtama.gain.value = suaraHidup ? 0.5 : 0;
    volumeUtama.connect(audio.destination);

    bufferDesis = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = bufferDesis.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    setInterval(jadwalkanMusik, 30);
  }
  if (audio.state === 'suspended') audio.resume();
}

/* ----- dua alat dasar: nada (bunyi) dan desis (noise) ----- */
function bunyi(frekuensi, mulai, durasi, bentuk, volume, frekuensiAkhir) {
  const osilator = audio.createOscillator();
  const pengatur = audio.createGain();
  osilator.type = bentuk;
  osilator.frequency.setValueAtTime(frekuensi, mulai);
  if (frekuensiAkhir) osilator.frequency.exponentialRampToValueAtTime(frekuensiAkhir, mulai + durasi);
  pengatur.gain.setValueAtTime(volume, mulai);
  pengatur.gain.exponentialRampToValueAtTime(0.001, mulai + durasi);
  osilator.connect(pengatur);
  pengatur.connect(volumeUtama);
  osilator.start(mulai);
  osilator.stop(mulai + durasi + 0.02);
}

function desis(mulai, durasi, volume, jenisFilter, frekuensiFilter) {
  const sumber = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const pengatur = audio.createGain();
  sumber.buffer = bufferDesis;
  filter.type = jenisFilter;
  filter.frequency.value = frekuensiFilter;
  pengatur.gain.setValueAtTime(volume, mulai);
  pengatur.gain.exponentialRampToValueAtTime(0.001, mulai + durasi);
  sumber.connect(filter);
  filter.connect(pengatur);
  pengatur.connect(volumeUtama);
  sumber.start(mulai);
  sumber.stop(mulai + durasi);
}

/* ----- alat drum ----- */
const drumBesar = t => bunyi(150, t, 0.15, 'sine', 0.9, 40);
const drumSnare = t => desis(t, 0.12, 0.4, 'bandpass', 1800);
const drumHihat = t => desis(t, 0.04, 0.18, 'highpass', 7000);

/* ----- lagu kejar-kejaran (nada A minor, 4 bar berulang) -----
   angka = nomor nada MIDI (69 = A di tengah piano) */
const AKOR = [
  { bass: 45, isi: [57, 60, 64] },   // Am
  { bass: 41, isi: [53, 57, 60] },   // F
  { bass: 48, isi: [55, 60, 64] },   // C
  { bass: 43, isi: [55, 59, 62] },   // G
];
const _ = null;   // jeda
const MELODI = [
  [69,_,_,72, _,76,_,_, 74,_,72,_, 69,_,_,_],
  [72,_,_,69, _,65,_,_, 69,_,72,_, 69,_,_,_],
  [72,_,_,76, _,79,_,_, 76,_,72,_, 67,_,_,_],
  [71,_,_,74, _,79,_,_, 74,_,71,_, 67,_,_,_],
];

function mainkanNada(t) {
  const bar = Math.floor(langkahMusik / 16) % 4;
  const k = langkahMusik % 16;            // posisi dalam bar (0-15)
  const akor = AKOR[bar];
  const melodi = MELODI[bar][k];

  if (k % 4 === 0) drumBesar(t);
  if (k === 4 || k === 12) drumSnare(t);
  if (k % 2 === 1) drumHihat(t);
  if (k % 2 === 0) bunyi(nadaKeHz(akor.bass), t, 0.12, 'sawtooth', 0.16);         // bass
  bunyi(nadaKeHz(akor.isi[k % 3] + 12), t, 0.08, 'triangle', 0.07);               // arpeggio
  if (melodi) bunyi(nadaKeHz(melodi), t, 0.2, 'square', 0.07);                    // melodi
}

/* dipanggil tiap 30 ms: menjadwalkan nada sedikit ke depan supaya ritmenya rapi */
function jadwalkanMusik() {
  if (!audio) return;
  if (modeMusik === 'diam') { waktuNadaBerikut = audio.currentTime + 0.05; return; }
  while (waktuNadaBerikut < audio.currentTime + 0.15) {
    mainkanNada(waktuNadaBerikut);
    waktuNadaBerikut += 60 / tempoKejar / 4;
    langkahMusik++;
  }
}

function aturMusik(mode) {
  modeMusik = mode;
  langkahMusik = 0;
  if (audio) waktuNadaBerikut = audio.currentTime + 0.1;
}

/* ----- efek suara ----- */
const EFEK = {
  lompat: t => bunyi(300, t, 0.18, 'square', 0.15, 700),
  merunduk: t => desis(t, 0.15, 0.25, 'bandpass', 900),
  pindah: t => bunyi(500, t, 0.06, 'triangle', 0.1, 350),
  kopi: t => { bunyi(660, t, 0.1, 'square', 0.12); bunyi(990, t + 0.08, 0.18, 'square', 0.12); },
  tabrak: t => { desis(t, 0.35, 0.7, 'lowpass', 600); bunyi(160, t, 0.35, 'sawtooth', 0.3, 40); },
  auman: t => { bunyi(90, t, 1.2, 'sawtooth', 0.4, 35); desis(t, 1.0, 0.4, 'lowpass', 400); },
  kalah: t => [440, 370, 311, 262].forEach((nada, i) => bunyi(nada, t + i * 0.18, 0.3, 'triangle', 0.25)),
};

function efek(nama) {
  if (audio) EFEK[nama](audio.currentTime);
}

/* ----- tombol 🔊 / 🔇 ----- */
const tombolSuara = document.getElementById('tombolSuara');
tombolSuara.addEventListener('click', () => {
  nyalakanAudio();
  suaraHidup = !suaraHidup;
  volumeUtama.gain.value = suaraHidup ? 0.5 : 0;
  tombolSuara.textContent = suaraHidup ? '🔊' : '🔇';
  tombolSuara.blur();   // supaya tombol spasi tidak ikut menekan tombol ini
});

/* suara berhenti kalau tab disembunyikan */
document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) audio.suspend(); else audio.resume();
});
