# simakinput

Extension untuk Microsoft Edge dan Google Chrome yang mengisi formulir **SIMAK SD** (<https://simak.bidangsdmjl.id>) dari data aplikasi [NIDATA](https://nidata.permadi.dev) versi Windows.

Extension ini hanya mengisi kolom. Tombol **Simpan** selalu ditekan pengguna.

## Pasang

1. Buka `edge://extensions` (Edge) atau `chrome://extensions` (Chrome), lalu aktifkan **Developer mode**.
2. Klik **Load unpacked** dan pilih folder ini.
3. Sematkan ikonnya di toolbar.

## Cara pakai

1. Buka NIDATA, lalu periksa isinya di menu **Isi SIMAK**.
2. Login ke SIMAK dan buka formulir yang sama. Untuk data yang berupa daftar, klik Tambah atau Edit dulu.
3. Klik ikon simakinput, lalu **Isi formulir**.
4. Periksa isinya, lalu tekan Simpan di SIMAK.

## Cara kerja

- NIDATA mengirim pasangan nama kolom dan nilainya lewat `http://127.0.0.1:47615/simak`, jadi data tidak keluar dari komputer.
- Nama baris (agama, umur, barang) dicocokkan dulu. Kalau susunan formulir SIMAK berubah, tidak ada kolom yang diisi.
- Kolom yang sudah berisi nilai lain tidak ditimpa kecuali diminta. Formulir untuk bulan atau tahun lain ditolak.
- File dan foto tidak bisa diisi extension.

## Rilis

`pwsh ./pack.ps1` membuat `dist/simakinput-<versi>.zip`. Unggah ke rilis GitHub dengan nama `simakinput.zip`, karena tautan unduh di NIDATA memakai nama itu.

`key` di `manifest.json` membuat ID extension selalu sama. NIDATA hanya melayani ID itu karena datanya memuat biodata guru, jadi `key` jangan diubah atau dihapus.
