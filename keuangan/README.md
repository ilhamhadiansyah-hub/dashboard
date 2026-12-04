# 💰 Keuangan Keluarga — Dashboard Pencatatan Keuangan

Dashboard pencatatan keuangan rumah tangga bergaya Apple (iOS/macOS). Mudah dipakai di HP maupun laptop.
**Semua data otomatis tersimpan di Google Drive** (Google Sheets + backup harian).

## ✨ Fitur

| Menu | Isi |
|---|---|
| **Ringkasan** | Sisa uang, pemasukan, pengeluaran, rasio menabung, grafik arus kas, donut kategori, transaksi terakhir |
| **Transaksi** | Daftar per tanggal, pencarian, filter Masuk/Keluar, ketuk untuk ubah/hapus |
| **Analisa** | Insight otomatis (naik/turun vs periode lalu, kategori terbesar, hari paling boros, proyeksi akhir bulan), peringkat kategori, pola mingguan, sumber pemasukan, rekap 12 bulan |
| **Anggaran** | Batas belanja bulanan per kategori, progress bar, peringatan "hampir habis" / "lewat", saran aman belanja per hari |
| **Pengaturan** | Buka Google Sheets / folder Drive, backup sekarang, ekspor CSV |

- Tampilan **Harian / Bulanan / Tahunan**, geser periode dengan tombol ‹ ›
- Input cepat: tombol **+ Catat** (atau tombol biru bulat di HP), tombol nominal cepat (+10 rb, +25 rb…), teks terbilang
- Mode gelap otomatis mengikuti HP/laptop
- PIN opsional untuk mengunci aplikasi

## 📁 Tempat data tersimpan

```
Google Drive / Keuangan Keluarga /
 ├─ Keuangan Keluarga — Data   ← Google Sheets (tab "Transaksi" & "Anggaran")
 ├─ Backup /                    ← backup-YYYY-MM-DD.json otomatis tiap malam (30 terakhir)
 └─ Ekspor /                    ← file CSV dari menu Ekspor
```

Setiap kali menekan **Simpan**, data langsung ditulis ke Google Sheets. Tidak perlu tombol simpan lain.

## 🚀 Cara Pasang (±5 menit, gratis)

> Lakukan dengan akun Google **yang Drive-nya ingin dipakai menyimpan data** (misalnya akun istri).

1. Buka **https://script.google.com** → **New project** (Proyek baru).
2. Beri nama proyek, misalnya `Keuangan Keluarga`.
3. Di file `Code.gs`, hapus isinya lalu **tempel seluruh isi** [`Code.gs`](Code.gs).
   - (Opsional) isi PIN di baris `const APP_PIN = '';` misalnya `'1234'`.
4. Klik **＋ → HTML**, beri nama **`Index`** (tepat, tanpa `.html`), lalu tempel seluruh isi [`Index.html`](Index.html).
5. Simpan (💾). Pilih fungsi **`setup`** di toolbar → klik **▶ Run** → izinkan akses (Review permissions → pilih akun → *Advanced* → *Go to Keuangan Keluarga* → **Allow**).
   Ini membuat folder + spreadsheet di Drive dan memasang backup otomatis harian.
6. Klik **Deploy → New deployment** → ⚙️ pilih **Web app**:
   - *Execute as*: **Me**
   - *Who has access*:
     - **Only myself** → bila hanya pemilik akun yang memakai, **atau**
     - **Anyone with Google account** → bila suami & istri memakai akun berbeda (**wajib isi PIN**, karena siapa pun yang punya link dan akun Google bisa membukanya).
7. Klik **Deploy** → salin **Web app URL**.
8. Buka URL di HP → Safari: **Bagikan → Add to Home Screen** (Chrome Android: ⋮ → *Add to Home screen*). Sekarang tampil seperti aplikasi biasa. 📱

### Memperbarui kode
Setelah mengubah kode: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. URL tetap sama.

## 🧪 Coba tanpa pasang (mode demo)

Buka `Index.html` langsung di browser. Aplikasi otomatis masuk **Mode Demo** berisi data contoh, disimpan di browser
(bukan di Drive). Di menu Pengaturan ada tombol untuk mengosongkan atau mengisi ulang data contoh.

## ⚙️ Kustomisasi

- **Kategori**: ubah daftar `CATS` di bagian atas `<script>` pada `Index.html` (nama, emoji, warna).
- **Jam backup**: ubah `.atHour(23)` di `installBackupTrigger_()` pada `Code.gs`, lalu jalankan `setup` lagi.
- **Mengedit data massal**: bisa langsung di Google Sheets (jangan ubah kolom `ID` dan judul kolom).
