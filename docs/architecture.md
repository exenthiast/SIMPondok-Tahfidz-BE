# Arsitektur backend IQRA

[Beranda](../README.md) · [Kontrak API](../api/openapi.yaml) · [Skema data](db-schema.dbml) · [Diagram urutan](sequence-diagram.md)

## Siapa yang boleh mengakses data?

Laravel Sanctum mengenali pengguna dari token Bearer. Gate membatasi rute berdasarkan peran. Untuk setoran, service juga memeriksa hubungan Ustadz dengan santri yang dipilih.

| Peran | Operasi | Batas akses |
| --- | --- | --- |
| Admin | Kelola akun, peran, kelas, dan santri. Lihat rekap presensi pondok. | Modul administrasi dan pelaporan. |
| Ustadz | Buka atau tutup sesi halaqah dan catat presensi harian. | Sesi kelas binaan. |
| Ustadz | Catat setoran hafalan. | Ustadz aktif dan santri binaannya. |
| Santri | Lihat riwayat setoran dan unduh Kartu Hafalan. | Data milik santri yang sedang masuk. |

## Bagaimana satu setoran diproses?

Misalnya, pembimbing mencatat surat Maryam ayat 1–20 untuk seorang santri. Nomor surat berguna untuk pencarian, sedangkan permintaan simpan memakai ID dari master surat.

1. **Form Request** memvalidasi kolom masukan dan batas ayat berdasarkan surat yang dipilih. Untuk Maryam, akhir rentang 99 akan menghasilkan HTTP `422` karena surat ini memiliki 98 ayat.
2. **Controller** meneruskan data yang lolos validasi beserta profil Ustadz ke service.
3. **Service** memeriksa status pembimbing dan kepemilikan binaan. Jika santri berada di luar binaan, permintaan berhenti dengan HTTP `403`. Jika valid, service menyimpan setoran dalam transaksi.
4. **Eloquent** memuat relasi yang diperlukan, termasuk surat dan santri. Pemuatan relasi di awal mengurangi kueri berulang saat menampilkan daftar.
5. **API Resource** menyusun respons JSON. Aplikasi menerima HTTP `201` beserta data setoran baru.

[Cuplikan implementasi awal](../snippets/SetoranHafalanService.php) · [Contoh respons Postman](../api/postman_collection.json)

## Bagaimana data tetap konsisten?

| Aturan | Mekanisme |
| --- | --- |
| Semua setoran mengacu ke daftar 114 surat yang sama. | Foreign key dari `setoran_hafalan.surat_id` ke `master_surat.id`. |
| Satu kelas memiliki paling banyak satu sesi per hari. | Indeks unik `sesi_halaqah(kelas_id, tanggal)`. |
| Satu santri memiliki paling banyak satu presensi per sesi. | Indeks unik `presensi_santri(santri_id, sesi_halaqah_id)`. |
| Presensi massal santri dan presensi Ustadz harus tersimpan bersama. | Transaksi database membatalkan kedua perubahan jika terjadi kegagalan. |

## Bagaimana Kartu Hafalan dibuat?

Server mengambil profil santri dari sesi autentikasi, memuat riwayat beserta surat dan pembimbing, lalu menghitung jumlah setoran per status. Endpoint pratinjau mengembalikan data dalam JSON. Untuk unduhan, DomPDF merender templat Blade dan server mengirim dokumen dengan tipe `application/pdf`.
