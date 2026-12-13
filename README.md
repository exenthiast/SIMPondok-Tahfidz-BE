# SIMPondok Tahfidz — Portofolio Backend

SIMPondok Tahfidz dikembangkan untuk SMP Islam Ngadirejo, Temanggung, untuk mencatat presensi halaqah, setoran dan riwayat hafalan, serta menyediakan Kartu Hafalan dalam format PDF. Backend menggunakan Laravel, Sanctum, PostgreSQL, dan DomPDF.

## Peran saya

Saya **Alfiz Desta**. Saya menangani pengembangan backend Laravel dan pengelolaan repository GitHub sepanjang proyek, mulai dari implementasi API hingga pengujian dan perbaikan setelah UAT. Proyek ini dikerjakan oleh tim enam orang bersama Ahsani (PM), Lambang (UI/UX), Abel dan Dhiya (Frontend), serta Arsa (database, server, dan deployment).

Repository ini adalah studi kasus publik. Source aplikasi Laravel berada di repository privat proyek.

[Studi kasus seeder staging untuk UAT](docs/case-studies/safe-staging-uat.md)

## Kontribusi backend

| Pekerjaan | Keputusan teknis |
| --- | --- |
| Pencarian setoran hafalan di PostgreSQL | Pencarian teks memakai nama surat tanpa membedakan huruf besar dan kecil. Kondisi terhadap kolom nomor surat yang bertipe integer hanya ditambahkan jika input berupa angka. Feature test mencakup pencarian nama, nomor, dan hasil kosong. |
| Presensi massal santri | Presensi ustadz ikut dicatat saat menyimpan presensi santri atau menjalankan aksi **Tandai Semua Hadir**. Keduanya disimpan dalam transaksi database yang sama. |
| Riwayat setoran dan Kartu Hafalan | API mengambil riwayat santri yang sedang login, mendukung filter dan paginasi, lalu menyediakan ringkasan JSON dan berkas PDF. |

## Arsitektur dan aturan bisnis

```mermaid
flowchart LR
    Frontend["Frontend web"] --> Route["Route API Laravel"]
    Route --> Access["Sanctum dan Gate"]
    Access --> Request["Validasi Form Request"]
    Request --> Controller
    Controller --> Service
    Service --> Eloquent --> PostgreSQL
    Controller --> Resource["API Resource"]
    Service --> DomPDF
```

- API privat memakai token Bearer Sanctum dan Gate untuk Admin, Ustadz, dan Santri. Service setoran juga memeriksa bahwa santri berada dalam binaan ustadz yang mengirim request.
- Setoran terhubung ke tabel master 114 surat. Form Request memvalidasi rentang ayat terhadap jumlah ayat surat yang dipilih.
- Constraint unik kelas dan tanggal menjaga satu sesi halaqah per hari untuk setiap kelas. Constraint unik santri dan sesi menjaga satu catatan presensi per santri dalam sesi tersebut.

[Arsitektur dan matriks akses](docs/architecture.md) · [ERD](docs/db-schema.dbml) · [Diagram urutan](docs/sequence-diagram.md)

## Kontrak API

[OpenAPI](api/openapi.yaml) mendokumentasikan alur setoran dari login sampai unduh Kartu Hafalan. [Koleksi Postman](api/postman_collection.json) memuat modul API lainnya dan memakai `base_url` lokal `http://localhost:8000/api/v1`. Contoh request dapat dicoba dengan instance Laravel dan akun uji yang sesuai.

| Langkah | Request | Akses |
| --- | --- | --- |
| Masuk dan ambil token dari `data.token` | `POST /login` | Publik |
| Ambil ID surat dan ID santri binaan | `GET /master-surat` dan `GET /ustadz/setoran-hafalan/santri-binaan` | Token aktif untuk master surat, token Ustadz untuk daftar santri binaan |
| Catat setoran dengan `surat_id`, `santri_id`, rentang ayat, dan status | `POST /ustadz/setoran-hafalan` | Ustadz |
| Baca riwayat pribadi dan pratinjau Kartu Hafalan | `GET /santri/setoran-hafalan` dan `GET /santri/kartu-hafalan` | Santri |
| Unduh Kartu Hafalan dalam format PDF | `GET /santri/kartu-hafalan/unduh` | Santri |

[Cuplikan service setoran](snippets/SetoranHafalanService.php) memperlihatkan pemeriksaan santri binaan, transaksi penyimpanan, dan persiapan data PDF dari versi awal backend.

## Hasil pengujian

**244 tes lulus dengan 1.269 assertion pada masing-masing database**, SQLite in-memory dan PostgreSQL 16.16. Suite mencakup login, hak akses, validasi setoran, pencarian surat, presensi massal, serta unduh PDF.

[Lingkungan dan perintah pengujian](tests/integration/README.md) · [Workflow validasi dokumen API](.github/workflows/ci.yml)

[@exenthiast di GitHub](https://github.com/exenthiast)
