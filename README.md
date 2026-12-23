<h1 align="center">
  <img src="docs/iqra.svg" alt="IQRA · Sistem Informasi Tahfidz" width="100%">
</h1>

<p align="center">
  Ustadz mencatat presensi halaqah dan setoran hafalan di SMP Islam Ngadirejo, Temanggung.<br>
  Santri meninjau catatan pembimbing dan mengunduh Kartu Hafalan dalam format PDF.
</p>

<p align="center">
  <a href="#coba-demo"><strong>Coba demo</strong></a> ·
  <a href="#kontribusi-saya">Kontribusi saya</a> ·
  <a href="#arsitektur">Arsitektur</a> ·
  <a href="#rest-api">REST API</a> ·
  <a href="#pengujian">Pengujian</a>
</p>

**Studi kasus backend oleh [Alfiz Desta](https://github.com/exenthiast).** Repositori publik ini berisi demo interaktif, kontrak API, dan dokumentasi keputusan teknis. Kode aplikasi Laravel disimpan di repositori privat tim.

## Coba demo

Unduh repositori lewat **Code → Download ZIP**, ekstrak, lalu buka [`demo/index.html`](demo/index.html) di browser. Demo berjalan tanpa akun, server, atau instalasi dependensi. Semua data fiktif dan kembali ke kondisi awal saat halaman dimuat ulang.

[![Demo IQRA dengan formulir setoran dan riwayat hafalan santri](docs/demo.png)](docs/demo.png)

[Tampilan ponsel](docs/demo-mobile.png) · [Kode demo](demo/)

1. **Catat setoran.** Gunakan isian awal Maryam ayat 1–20, tambahkan catatan, lalu pilih **Simpan setoran**. Buka entri terbaru untuk membaca catatannya.
2. **Periksa respons.** Pilih **Lihat API** untuk membandingkan JSON setoran berhasil (`201`) dengan skenario santri di luar binaan (`403`) dan ayat yang melewati batas surat (`422`).
3. **Tinjau hafalan.** Cari `Maryam` atau `19`, lalu pilih **Kartu hafalan** untuk mencetak seluruh riwayat santri terpilih atau menyimpannya sebagai PDF.

Demo menyatukan dua sudut pandang agar alurnya mudah dicoba. Demo memakai sembilan contoh surat dan fungsi cetak browser. Pada aplikasi IQRA, Ustadz dan Santri masuk dengan akun masing-masing, master surat berisi 114 surat, dan server membuat PDF menggunakan DomPDF.

## Kontribusi saya

Saya mengembangkan backend Laravel dan mengelola repositori GitHub sejak implementasi API hingga perbaikan setelah uji penerimaan pengguna (UAT). Saya bekerja bersama Ahsani (PM), Lambang (UI/UX), Abel dan Dhiya (frontend), serta Arsa (database, server, dan deployment).

| Masalah | Keputusan teknis |
| --- | --- |
| Pencarian harus menerima nama dan nomor surat di PostgreSQL. | Cocokkan nama tanpa membedakan kapitalisasi. Tambahkan kondisi pada kolom bilangan bulat hanya jika pengguna mengetik angka. |
| Presensi santri dan pembimbing bisa berbeda jika satu penulisan gagal. | Simpan presensi keduanya dalam satu transaksi, termasuk saat Ustadz memilih **Tandai Semua Hadir**. |
| Santri perlu mengakses riwayatnya sendiri. | Ambil identitas dari akun yang masuk untuk pencarian, paginasi, ringkasan, dan unduhan PDF. |
| Tim perlu mengulang UAT tanpa kehilangan perubahan penguji. | Gunakan identitas dan tanggal acuan tetap. Jika identitas berbenturan, batalkan seluruh transaksi. [Baca studi kasus seeder staging](docs/case-studies/safe-staging-uat.md). |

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

[OpenAPI](api/openapi.yaml) memuat tujuh operasi untuk alur setoran. [Koleksi Postman](api/postman_collection.json) juga mencakup modul lain. Untuk mengirim permintaan nyata, gunakan instance Laravel dan akun uji yang sesuai.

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
| Backend privat · 13 Desember 2026 | [244 tes lulus dengan 1.269 assertion pada masing-masing database](tests/integration/README.md), SQLite in-memory dan PostgreSQL 16.16. |
| Seeder staging · 13 Desember 2026 | [19 tes lulus dengan 151 assertion](docs/case-studies/safe-staging-uat.md#bukti-pengujian) di SQLite in-memory. |
| Repositori publik | [GitHub Actions](.github/workflows/ci.yml) memeriksa OpenAPI, sintaks JSON Postman, dan [perilaku simulasi](tests/demo.test.js). |

Untuk menjalankan tes demo dari direktori utama, gunakan Node.js 22 atau lebih baru.

```sh
node --test tests/demo.test.js
```

[Skrip k6](tests/load-test/k6-script.js) merupakan rancangan uji beban. Hasil pengujian fungsional di atas tidak mengukur throughput atau latensi.
