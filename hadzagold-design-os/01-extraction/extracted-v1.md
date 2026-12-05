# Hadzagold: Ekstraksi Design System v1 (Trik 1)

**Sumber:** 2 screenshot profil Instagram @hadzagold (`sources/`)
**Metode:** sampling piksel langsung dari screenshot + kontras dihitung dengan rumus WCAG 2.x
**Status:** DRAFT. Ini hasil *ekstraksi* (apa yang sudah ada), belum hasil *keputusan* (apa yang seharusnya).

---

## 1. Brand DNA (yang terbaca dari feed)

| Elemen | Temuan |
|---|---|
| Positioning | "PURE GOLD PURE SYARIAH": jual beli COD logam mulia Antam sesuai syariah |
| Pembeda | **Yadan bi Yadin** (serah terima tunai di tempat), COD Jabodebek, jam buka 09.00–17.30 |
| Kepribadian | Amanah, tegas, edukatif, hangat (bukan mewah-glamor) |
| Metafora visual | **Jabat tangan** = akad dan kepercayaan; **papan tulis** = edukasi; **orang nyata dengan kaos brand** = wajah manusia di balik transaksi |

## 2. Warna (hasil sampling)

| Token | Hex | Ditemukan di | Peran semantik |
|---|---|---|---|
| `gold-500` | `#D4A017` | Logo, highlight, supergraphic "H" | **Primary / brand** |
| `brown-900` | `#4A2D0E` | Teks "PURE GOLD PURE SYARIAH" | **Text-strong / heading** |
| `cream-50` | `#FAF7EB` | Background post logo | **Surface-alt** |
| `white` | `#FFFFFF` | Background post, monogram di logo | **Surface** |
| `charcoal` | `#3D3834` | Papan tulis (fotografi) | Netral gelap (foto, bukan UI) |

### ⚠️ Audit kontras (WCAG AA = minimal 4.5:1 untuk teks normal)

| Kombinasi | Rasio | Status |
|---|---|---|
| Putih di atas gold `#D4A017` | **2.38** | ❌ GAGAL. Dipakai di logo/wordmark "HADZAGOLD" |
| Gold di atas putih (teks) | **2.38** | ❌ GAGAL. Jangan dipakai untuk teks kecil |
| Gold di atas cream | **2.21** | ❌ GAGAL |
| Brown `#4A2D0E` di atas gold | **5.28** | ✅ Lolos |
| Brown di atas cream | **11.70** | ✅ Lolos (AAA) |
| Brown di atas putih | **12.55** | ✅ Lolos (AAA) |
| Usulan `gold-700` `#8A6508` di atas putih | **5.32** | ✅ Lolos: versi gold untuk teks/link |
| Putih di atas `gold-700` | **5.32** | ✅ Lolos: untuk tombol CTA |

**Kesimpulan:** `#D4A017` sangat bagus sebagai **warna identitas** (logo, bidang besar, ikon, garis), tetapi **tidak boleh** dipakai sebagai warna teks atau tombol dengan teks putih. Untuk itu perlu shade lebih gelap (`gold-700`).
Catatan: logo boleh dikecualikan dari aturan kontras teks (WCAG mengecualikan logotype), tetapi tombol CTA tidak.

## 3. Tipografi (identifikasi visual, perlu dikonfirmasi)

| Peran | Ciri | Kandidat font |
|---|---|---|
| Display / slogan | Sans sangat tebal, **italic**, tracking rapat, huruf kapital | Montserrat Black Italic / Poppins ExtraBold Italic |
| Wordmark "HADZAGOLD" | Sans geometris bold, kapital | Montserrat Bold / Poppins Bold |
| Aksen tangan | Tulisan kapur / script ("Apa itu Yadan bi Yadin?") | Caveat / Kalam (opsional, khusus konten edukasi) |
| Body / caption | Sans regular kecil, rata kiri-kanan | Inter / Poppins Regular |

> ❓ **Pertanyaan untuk pemilik brand:** Apakah ada file font asli dari desainer logo? Jika ada, itu sumber kebenaran, bukan tebakan di atas.

## 4. Komponen yang terdeteksi

1. **Monogram "H"**: H bersudut/heksagonal dengan potongan diagonal; versi putih di atas gold dan gold di atas putih.
2. **Supergraphic H**: monogram di-crop sangat besar sebagai latar, dipotong tepi frame.
3. **Footer bar post**: logo kecil (kiri), "Kunjungi hadzagold.com" (tengah), "WhatsApp 0812-2683-8083" (kanan). Konsisten di semua post, dan ini sudah merupakan **komponen** yang baik.
4. **Eyebrow label**: teks kecil di atas judul ("Inspirasi Logo").
5. **Brush underline**: sapuan kuas gold di bawah slogan.
6. **Highlight cover**: lingkaran gold, kotak rounded putih, monogram gold.
7. **Foto + logo overlay**: foto orang nyata dengan monogram putih di tengah.

## 5. Gap / masalah yang ditemukan (bahan perbaikan di Trik 2–7)

- [ ] Kontras teks putih di atas gold (lihat audit).
- [ ] Semua highlight cover identik (Transaksi, Testimoni, SALE). Pengguna tidak bisa membedakannya. **Perlu ikon per kategori.**
- [ ] Belum ada skala tipografi dan spacing yang terdefinisi; ukuran tampak ditentukan per post.
- [ ] Belum ada warna semantik (success/error/info) untuk kebutuhan website dan kalkulator harga.
- [ ] Teks body di post sangat kecil, sehingga sulit dibaca di grid HP.
- [ ] Belum ada token motion (untuk Reels/website).

## 6. Draft token (hasil ekstraksi)

```css
:root {
  /* Brand */
  --gold-500: #D4A017;   /* identitas: logo, bidang, ikon. BUKAN teks */
  --gold-700: #8A6508;   /* usulan: teks gold, tombol, link (AA) */
  --brown-900: #4A2D0E;  /* heading & teks kuat */
  --cream-50: #FAF7EB;
  --white: #FFFFFF;

  /* Semantic (draft) */
  --color-brand: var(--gold-500);
  --color-action: var(--gold-700);
  --color-text-strong: var(--brown-900);
  --color-surface: var(--white);
  --color-surface-alt: var(--cream-50);

  /* Type (draft: menunggu konfirmasi font) */
  --font-display: "Montserrat", sans-serif; /* 900 italic */
  --font-body: "Inter", sans-serif;
}
```
