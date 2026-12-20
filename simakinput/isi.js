// Dijalankan di halaman SIMAK lewat chrome.scripting. Harus berdiri sendiri (tanpa variabel luar).
// Hanya mengisi kolom; tidak pernah menekan Simpan.
// eslint-disable-next-line no-unused-vars
function isiFormulir(isian, timpa) {
  const nama = Object.keys(isian);
  // Formulir saringan (GET) bisa punya nama kolom yang sama, jadi hanya formulir simpan yang dilihat.
  const semua = [...document.forms].filter((f) => f.method === 'post').flatMap((f) => [...f.elements]);
  const kolom = (n) => semua.find((e) => e.name === n);
  if (!nama.some(kolom)) return { galat: 'Formulirnya tidak ditemukan di halaman ini. Muat ulang halaman SIMAK, lalu coba lagi.' };
  // Nama orang dibandingkan tanpa gelar, karena penulisannya sering beda antara SIMAK dan NIDATA.
  const polos = (s) => s.toLowerCase().replace(/^(drs?|dra|hj?)\.?\s/, '').split(',')[0].replace(/\bs\.?\s?pd.*$/, '').replace(/[^a-z0-9]/g, '');

  // Kolom tersembunyi memuat nama baris (agama, umur, barang). Kalau urutannya berubah, jangan mengisi apa pun.
  for (const n of nama) {
    const e = kolom(n);
    if (e && e.type === 'hidden' && n !== 'tahun' && e.value.trim() !== isian[n]) {
      return { galat: 'Susunan formulir SIMAK berubah: "' + e.value + '" seharusnya "' + isian[n] + '". Tidak ada yang diisi.' };
    }
  }
  // Formulir untuk bulan atau tahun lain tidak boleh tertimpa.
  for (const n of ['month', 'year', 'tahun', 'academic_year']) {
    const e = kolom(n);
    if (isian[n] && e && e.value && e.value !== isian[n]) {
      return { galat: 'Formulir ini untuk bulan atau tahun yang berbeda dengan NIDATA. Samakan dulu bulan atau tahunnya.' };
    }
  }

  const hasil = { terisi: 0, sama: 0, berbeda: [], hilang: [], ditolak: [] };
  const label = (e, n) => (e.labels && e.labels[0] ? e.labels[0].textContent : (e.closest('div') && e.closest('div').querySelector('label') || {}).textContent || n).trim().replace(/\s+/g, ' ').slice(0, 40);
  for (const n of nama) {
    const e = kolom(n);
    if (!e) { hasil.hilang.push(n); continue; }
    if (e.type === 'hidden') continue;
    const lama = e.value.trim();
    let baru = isian[n];
    if (e.tagName === 'SELECT' && ![...e.options].some((o) => o.value === baru)) {
      const o = [...e.options].find((x) => x.value && polos(x.textContent) === polos(baru));
      if (o) baru = o.value;
    }
    const samaAngka = e.type === 'number' && lama !== '' && Number(lama) === Number(baru);
    if (lama === baru || samaAngka) { hasil.sama++; continue; }
    const kosong = lama === '' || (e.type === 'number' && Number(lama) === 0);
    if (!kosong && !timpa) { hasil.berbeda.push(/\[/.test(n) ? n : label(e, n)); e.style.outline = '2px solid #d97706'; continue; }
    e.value = baru;
    if (e.value !== baru) { e.value = lama; hasil.ditolak.push(label(e, n)); continue; }
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    e.style.outline = '2px solid #0f766e';
    hasil.terisi++;
  }
  return hasil;
}
