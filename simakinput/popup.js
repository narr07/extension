const NIDATA_URL = 'http://127.0.0.1:47615/simak';
const $ = (id) => document.getElementById(id);
let tab, data, jenis, bagian;

/** Halaman SIMAK yang bisa diisi; namanya sama dengan id menu di NIDATA. */
const FORMULIR = { 'reports': 'kegiatan', 'monthly-reports': 'siswa', 'teachers': 'guru', 'graduations': 'lulusan', 'inclusive-students': 'inklusif', 'ats': 'ats', 'komite': 'komite' };
const HALAMAN = { '/pbd': 'rapor', '/pkks': 'pkks', '/profile': 'profil', '/ksp': 'ksp', '/eds': 'eds', '/eds/instrumen': 'angket' };
function kenali(path) {
  const m = path.match(/^\/([a-z-]+)\/(create|\d+\/edit)$/);
  return m ? FORMULIR[m[1]] : HALAMAN[path];
}

function tampilHasil(teks, galat) {
  $('hasil').textContent = teks;
  $('hasil').className = galat ? 'galat' : '';
  $('hasil').hidden = false;
}

async function diHalaman(func, args = []) {
  const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args });
  return r.result;
}

async function mulai() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  for (const a of document.querySelectorAll('nav a')) a.addEventListener('click', (e) => { e.preventDefault(); chrome.tabs.create({ url: a.href }); window.close(); });
  try {
    const r = await fetch(NIDATA_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ versi: chrome.runtime.getManifest().version }), signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    data = (await r.json()).data;
  } catch {
    $('status').textContent = 'NIDATA tidak terhubung. Buka aplikasi NIDATA versi Windows terbaru di komputer ini, lalu klik ikon ini lagi.';
    return;
  }
  if (!data || !data.halaman) {
    $('status').textContent = 'Data sekolah di NIDATA masih kosong. Isi Profil Sekolah atau impor data Dapodik dulu.';
    return;
  }
  $('status').textContent = 'Data dari NIDATA: ' + data.sekolah + '.';
  let url;
  try { url = new URL(tab.url); } catch { url = null; }
  jenis = url && url.origin === 'https://simak.bidangsdmjl.id' ? kenali(url.pathname.replace(/\/$/, '')) : undefined;
  if (!jenis) { $('menu').hidden = false; return; }

  bagian = data.halaman[jenis];
  $('judul').textContent = bagian.judul;
  $('ket').textContent = bagian.ket;
  if (!bagian.entri.length) { $('status').textContent = 'Belum ada entri untuk halaman ini di NIDATA. Tambahkan dulu di menu Isi SIMAK.'; return; }
  if (bagian.entri.length > 1 || bagian.entri[0].nama) {
    bagian.entri.forEach((g, i) => $('entri').add(new Option(g.nama, i)));
    // Di halaman Edit, pilih entri yang sama berdasarkan NIP lalu nama.
    const ada = await diHalaman(() => {
      const isi = (n) => [...document.forms].filter((f) => f.method === 'post').flatMap((f) => [...f.elements]).find((e) => e.name === n)?.value ?? '';
      return { nip: isi('nip').replace(/\D/g, ''), nama: isi('name') || isi('nama') || isi('title') };
    });
    const polos = (s) => s.toLowerCase().replace(/^(drs?|dra|hj?)\.?\s/, '').split(',')[0].replace(/\bs\.?\s?pd.*$/, '').replace(/[^a-z0-9]/g, '');
    let i = bagian.entri.findIndex((g) => ada.nip && g.isian.nip === ada.nip);
    if (i < 0 && ada.nama) i = bagian.entri.findIndex((g) => polos(g.nama) === polos(ada.nama));
    if (i < 0) { $('entri').prepend(new Option('Pilih', '')); $('entri').value = ''; $('entri').required = true; }
    else $('entri').value = String(i);
    $('barisEntri').hidden = false;
  }
  for (const c of bagian.catatan || []) $('catatan').append(Object.assign(document.createElement('li'), { textContent: c }));
  $('catatan').hidden = !$('catatan').childElementCount;
  $('kerja').hidden = false;
}

$('kerja').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('isi').disabled = true;
  try {
    const isian = bagian.entri[$('entri').value || 0].isian;
    // Nama baris tetap terkirim walau nilainya belum ada, jadi yang dihitung hanya kolom yang punya nilai.
    if (!Object.keys(isian).some((n) => !/^(tahun|academic_year)$|\[(age_label|religion_name|name|item_name|reason_name)\]$/.test(n))) {
      tampilHasil('Halaman ini belum diisi di NIDATA. Lengkapi dulu di menu Isi SIMAK.', true);
      return;
    }
    const h = await diHalaman(isiFormulir, [isian, $('timpa').checked]);
    if (h.galat) { tampilHasil(h.galat, true); return; }
    const baris = [h.terisi + ' kolom diisi, ' + h.sama + ' sudah sama.'];
    if (h.berbeda.length) baris.push(h.berbeda.length + ' kolom berbeda dan tidak diubah (garis oranye): ' + h.berbeda.slice(0, 5).join(', ') + (h.berbeda.length > 5 ? ', …' : '') + '.');
    if (h.ditolak.length) baris.push('Tidak diterima formulir, isi sendiri: ' + h.ditolak.join(', ') + '.');
    if (h.hilang.length) baris.push(h.hilang.length + ' kolom tidak ada di formulir ini.');
    baris.push('Periksa isinya, lalu tekan Simpan di SIMAK.');
    tampilHasil(baris.join('\n'));
  } catch (e) {
    tampilHasil('Gagal mengisi: ' + (e.message || e), true);
  } finally { $('isi').disabled = false; }
});

mulai();
