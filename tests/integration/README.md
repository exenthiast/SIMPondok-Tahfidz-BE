# Hasil pengujian backend IQRA

## Verifikasi 23 Desember 2026

Seluruh **244 tes lulus dengan 1.269 assertion** saat dijalankan ulang menggunakan SQLite in-memory dan PHP 8.5.10. Isi checkout lokal sama dengan branch `dev` tim saat verifikasi. Pengujian ini berjalan di lingkungan lokal dan tidak mengakses database sekolah. Hasil PostgreSQL di bawah berasal dari pengujian 13 Desember.

## Pengujian 13 Desember 2026

Pengujian dijalankan memakai aplikasi Laravel di checkout lokal backend privat. Checkout berisi snapshot setelah perbaikan respons JSON untuk request tanpa autentikasi.

| Pemeriksaan | Lingkungan | Hasil |
| --- | --- | --- |
| Unit dan Feature | SQLite in-memory | 244 tes lulus, 1.269 assertion |
| Unit dan Feature | PostgreSQL 16.16, database uji lokal sementara | 244 tes lulus, 1.269 assertion |

Kedua suite dijalankan dengan PHP 8.5.10, Laravel 13.45.0, dan PHPUnit 12.5.35. Jalankan perintah dari root aplikasi Laravel. Untuk PostgreSQL, siapkan database uji terpisah sesuai konfigurasi pengujian.

```sh
vendor/bin/phpunit --configuration phpunit.xml --do-not-cache-result
vendor/bin/phpunit --configuration phpunit.pgsql.xml --do-not-cache-result
```

## Skenario yang dicakup

| Suite | Skenario |
| --- | --- |
| `AuthLoginTest` | Kredensial valid atau salah, validasi input, dan penerbitan token Sanctum. |
| `SetoranHafalanTest` | Pencatatan setoran, larangan menginput setoran untuk santri di luar binaan, batas ayat, dan pencarian surat berdasarkan nama atau nomor. |
| `UstadzPresensiSantriTest` | Pembatasan akses berdasarkan role dan sesi kelas, simpan presensi massal, serta penolakan penyimpanan setelah sesi ditutup. |
| `SantriRiwayatHafalanTest` | Filter riwayat, akses santri atas setoran pribadi, respons PDF, dan pembatasan unduhan. |
| `AdminLaporanPresensiTest` | Filter dan agregasi rekap presensi Admin. |

Saat memverifikasi dokumentasi, ketujuh operasi OpenAPI cocok dengan route Laravel dan request Postman. Sebanyak 13 contoh respons JSON Postman juga cocok dengan skema respons OpenAPI. Workflow repo portofolio memeriksa spesifikasi OpenAPI, sintaks JSON Postman, serta perilaku demo lokal. [Workflow publik](../../.github/workflows/ci.yml)

[Skrip k6](../load-test/k6-script.js) adalah contoh rancangan uji beban. Pengujian yang tercatat di sini mencakup fungsi aplikasi. Pengukuran throughput dan latensi memerlukan instance uji serta token Ustadz dan data setoran yang valid.
