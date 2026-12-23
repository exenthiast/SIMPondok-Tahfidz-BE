<h1 align="center">
  <img src="docs/iqra.svg" alt="IQRA · Sistem Informasi Tahfidz" width="100%">
</h1>

<p align="center">
  IQRA membantu SMP Islam Ngadirejo, Temanggung, mengelola presensi halaqah dan setoran hafalan.<br>
  Santri dapat meninjau catatan pembimbing dan mengunduh Kartu Hafalan dalam format PDF.
</p>

<p align="center">
  <a href="https://iqratech.my.id/login"><strong>Buka IQRA ↗</strong></a> ·
  <a href="#kontribusi-saya">Kontribusi saya</a> ·
  <a href="#simulasi-tanpa-akun">Simulasi tanpa akun</a> ·
  <a href="#arsitektur">Arsitektur</a> ·
  <a href="#rest-api">REST API</a> ·
  <a href="#pengujian">Pengujian</a>
</p>

**Portofolio backend · [Alfiz Desta](https://github.com/exenthiast)**

Tim kami mengembangkan IQRA untuk tiga peran. Admin mengelola data kelas dan laporan presensi. Ustadz mencatat kehadiran dan menilai hafalan santri binaan. Santri melihat riwayatnya sendiri.

Kode Laravel dikelola di repositori privat tim. Di sini saya mendokumentasikan keputusan teknis, kontrak API, dan hasil pengujian. Pengunjung dapat mencoba alur setoran dengan data fiktif melalui [simulasi lokal](#simulasi-tanpa-akun).

<details>
<summary><strong>Lihat halaman masuk aplikasi sekolah</strong></summary>

[![Halaman masuk SI-Tahfidz di iqratech.my.id](docs/login.png)](https://iqratech.my.id/login)

[Halaman masuk IQRA](https://iqratech.my.id/login) menampilkan nama **SI-Tahfidz** pada 23 Desember 2026. Akses ke dasbor memerlukan akun sekolah.

</details>

## Kontribusi saya

Saya mengembangkan backend Laravel dan mengelola repositori GitHub sejak implementasi API hingga perbaikan setelah uji penerimaan pengguna (UAT). Saya bekerja bersama Ahsani (PM), Lambang (UI/UX), Abel dan Dhiya (frontend), serta Arsa (database, server, dan deployment).

| Masalah | Keputusan teknis |
| --- | --- |
| Pencarian harus menerima nama dan nomor surat di PostgreSQL. | Cocokkan nama tanpa membedakan kapitalisasi. Tambahkan kondisi pada kolom bilangan bulat hanya jika pengguna mengetik angka. |
| Presensi santri dan pembimbing bisa berbeda jika satu penulisan gagal. | Simpan presensi keduanya dalam satu transaksi, termasuk saat Ustadz memilih **Tandai Semua Hadir**. |
| Santri perlu mengakses riwayatnya sendiri. | Ambil identitas dari akun yang masuk untuk pencarian, paginasi, ringkasan, dan unduhan PDF. |
| Tim perlu mengulang UAT tanpa kehilangan perubahan penguji. | Gunakan identitas dan tanggal acuan tetap. Jika identitas berbenturan, batalkan seluruh transaksi. [Baca studi kasus seeder staging](docs/case-studies/safe-staging-uat.md). |

## Simulasi tanpa akun

Simulasi ini dibuat khusus untuk portofolio dan berjalan sepenuhnya di browser. Formulir dan riwayat di bawah menggunakan data fiktif yang terpisah dari aplikasi sekolah.

Unduh repositori lewat **Code → Download ZIP**, ekstrak, lalu buka [`demo/index.html`](demo/index.html) di browser. Muat ulang halaman untuk mengembalikan data awal.

[![Demo IQRA dengan formulir setoran dan riwayat hafalan santri](docs/demo.png)](docs/demo.png)

[Tampilan ponsel](docs/demo-mobile.png) · [Kode demo](demo/)

1. **Catat setoran.** Gunakan isian awal Maryam ayat 1–20, tambahkan catatan, lalu pilih **Simpan setoran**. Buka entri terbaru untuk membaca catatannya.
2. **Periksa respons.** Pilih **Lihat API** untuk membandingkan JSON setoran berhasil (`201`) dengan skenario santri di luar binaan (`403`) dan ayat yang melewati batas surat (`422`).
3. **Tinjau hafalan.** Cari `Maryam` atau `19`, lalu pilih **Kartu hafalan** untuk mencetak seluruh riwayat santri terpilih atau menyimpannya sebagai PDF.

Simulasi menyatukan tampilan Ustadz dan Santri, memakai sembilan contoh surat, dan mencetak melalui browser. Pada aplikasi IQRA, Ustadz dan Santri masuk dengan akun masing-masing, master surat berisi 114 surat, dan server membuat PDF menggunakan DomPDF.

## Arsitektur

```mermaid
flowchart LR
    Web["Aplikasi web"] --> API["Laravel 13"]
    API --> Akses["Sanctum dan Gate"]
    Akses --> Validasi["Form Request"]
    Validasi --> C["Controller"]
    C --> S["Service"]
    S --> DB[("PostgreSQL")]
    S --> PDF["DomPDF"]
    C --> JSON["API Resource"]
```

Saat Ustadz mengirim setoran, **Form Request** memeriksa rentang ayat terhadap jumlah ayat surat. **Service** memeriksa status Ustadz dan hubungan binaan sebelum menyimpan setoran dalam transaksi. [Cuplikan service versi awal](snippets/SetoranHafalanService.php) memperlihatkan pemeriksaan tersebut.

[Arsitektur dan hak akses](docs/architecture.md) · [Skema data DBML](docs/db-schema.dbml) · [Diagram urutan setoran dan PDF](docs/sequence-diagram.md)

## REST API

[OpenAPI](api/openapi.yaml) memuat tujuh operasi untuk alur setoran. [Koleksi Postman](api/postman_collection.json) juga mencakup modul lain. Untuk pengujian, arahkan klien ke server Laravel lokal dengan akun uji. URL login sekolah di atas ditujukan untuk pengguna aplikasi web.

| Metode | Rute | Akses | Fungsi |
| --- | --- | --- | --- |
| POST | `/login` | Publik | Dapatkan token Sanctum. |
| GET | `/master-surat` | Token aktif | Cari surat dan batas ayatnya. |
| GET | `/ustadz/setoran-hafalan/santri-binaan` | Ustadz | Pilih santri binaan. |
| POST | `/ustadz/setoran-hafalan` | Ustadz | Simpan setoran. |
| GET | `/santri/setoran-hafalan` | Santri | Filter riwayat pribadi. |
| GET | `/santri/kartu-hafalan` | Santri | Ambil ringkasan dan riwayat dalam JSON. |
| GET | `/santri/kartu-hafalan/unduh` | Santri | Unduh PDF. |

<details>
<summary><strong>Mencoba alur dengan Postman</strong></summary>

1. Impor koleksi dan sesuaikan variabel lokal <code>base_url</code>. Nilai awalnya <code>http://localhost:8000/api/v1</code>.
2. Isi <code>username</code> dan <code>password</code> akun uji Ustadz. Jalankan <strong>Login (Sukses)</strong>. Skrip koleksi menyimpan <code>data.token</code> ke variabel <code>token</code>.
3. Ambil ID santri binaan dan ID surat dari dua rute referensi. Gunakan ID hasil pencarian untuk mengisi permintaan setoran.
4. Masuk kembali sebagai Santri yang menerima setoran. Periksa riwayat dan unduh kartu. Simpan kredensial dan token hanya di lingkungan lokal.

</details>

## Pengujian

| Lingkup | Hasil dan bukti |
| --- | --- |
| Backend privat · 23 Desember 2026 | [Pengujian ulang di SQLite in-memory](tests/integration/README.md) menghasilkan 244 tes lulus dengan 1.269 assertion. |
| Backend privat · 13 Desember 2026 | [244 tes lulus dengan 1.269 assertion pada masing-masing database](tests/integration/README.md), SQLite in-memory dan PostgreSQL 16.16. |
| Seeder staging · 13 Desember 2026 | [19 tes lulus dengan 151 assertion](docs/case-studies/safe-staging-uat.md#bukti-pengujian) di SQLite in-memory. |
| Repositori publik | [GitHub Actions](.github/workflows/ci.yml) memeriksa OpenAPI, sintaks JSON Postman, dan [perilaku simulasi](tests/demo.test.js). |

Untuk menjalankan tes demo dari direktori utama, gunakan Node.js 22 atau lebih baru.

```sh
node --test tests/demo.test.js
```

[Skrip k6](tests/load-test/k6-script.js) merupakan rancangan uji beban. Hasil pengujian fungsional di atas tidak mengukur throughput atau latensi.
