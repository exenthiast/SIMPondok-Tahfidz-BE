# 🧪 Automated Testing (Feature & Integration Tests)

Repositori ini menerapkan pengujian otomatis komprehensif pada level **Feature Testing** (Laravel PHPUnit/Pest) dan **API Contract Testing** (Postman / Newman CLI).

---

## 1. Laravel Feature Tests (Backend Integration)

Suite pengujian fitur berada di backend Laravel (`tests/Feature/`) yang menguji integritas bisnis, otorisasi RBAC Sanctum, dan transaksi database:

```bash
# Menjalankan seluruh test suite
php artisan test

# Menjalankan test spesifik Setoran Hafalan
php artisan test --filter SetoranHafalanTest

# Menjalankan test presensi santri & sesi halaqah
php artisan test --filter UstadzPresensiSantriTest
```

### Coverage Suites Utama:
* `AuthLoginTest`: Uji skenario login sukses/gagal, validasi role response payload, dan format token Sanctum.
* `SetoranHafalanTest`: Uji validasi input ustadz, pencegahan input santri yang bukan binaannya (403 Forbidden), serta pencatatan relasi ke `master_surat`.
* `UstadzPresensiSantriTest`: Uji buka/tutup sesi halaqah, presensi santri per individu, serta fitur massal *tandai semua hadir*.
* `SantriRiwayatHafalanTest`: Uji filter tanggal, filter status (`lancar`, `kurang_lancar`, `mengulang`), dan search surat.
* `AdminLaporanPresensiTest`: Uji agregasi data rekap presensi pondok untuk admin.

---

## 2. API Contract & Collection Testing (Newman CLI)

Pengujian kontrak API via Postman Collection yang dapat dijalankan pada continuous integration:

```bash
# Menjalankan collection via Newman
npx newman run ../../api/postman_collection.json \
  --env-var "baseUrl=http://localhost:8000/api/v1" \
  --reporters cli,json \
  --reporter-json-export ./test-report.json
```
