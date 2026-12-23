# Alur setoran dan Kartu Hafalan IQRA

[Beranda](../README.md) · [Arsitektur](architecture.md) · [Kontrak API](../api/openapi.yaml)

Kedua diagram mengikuti backend Laravel. [Simulasi lokal](../README.md#simulasi-tanpa-akun) memperagakan alur tersebut dengan data fiktif di browser.

## 1. Pencatatan setoran hafalan

Ustadz memilih santri binaan, surat, rentang ayat, dan status hafalan. Laravel memvalidasi isian sebelum memanggil controller. Service kemudian memastikan Ustadz aktif dan berhak mencatat setoran santri tersebut.

```mermaid
sequenceDiagram
    autonumber
    actor U as Ustadz
    participant API as Laravel API
    participant C as UstadzSetoranHafalanController
    participant S as SetoranHafalanService
    participant DB as PostgreSQL

    U->>API: POST /api/v1/ustadz/setoran-hafalan
    API->>API: Periksa token, Gate, dan Form Request
    alt Rentang ayat tidak valid
        API-->>U: 422 dan pesan validasi
    else Isian valid
        API->>C: store
        C->>S: storeSetoran
        S->>DB: Periksa hubungan binaan untuk Ustadz aktif
        alt Santri di luar binaan
            S-->>C: Akses ditolak
            C-->>U: 403 Forbidden
        else Santri binaan
            S->>DB: Simpan dalam transaksi dan muat relasi
            DB-->>S: Setoran tersimpan
            S-->>C: Data setoran
            C-->>U: 201 Created dengan SetoranHafalanResource
        end
    end
```

## 2. Unduh Kartu Hafalan

Backend mengambil profil Santri dari akun yang masuk. Ringkasan JSON dan PDF memakai sumber data yang sama. Riwayat dalam kartu diurutkan dari setoran terlama, lalu berdasarkan ID untuk setoran pada tanggal yang sama.

```mermaid
sequenceDiagram
    autonumber
    actor Santri
    participant API as Laravel API
    participant C as SantriSetoranHafalanController
    participant S as SetoranHafalanService
    participant DB as PostgreSQL
    participant PDF as DomPDF

    Santri->>API: GET /api/v1/santri/kartu-hafalan/unduh
    API->>API: Periksa token, Gate, dan batas unduhan
    API->>C: unduhKartuHafalan
    C->>S: generateKartuHafalanPdf untuk Santri yang masuk
    S->>S: getKartuHafalanData
    S->>DB: Ambil profil dan riwayat dengan surat serta Ustadz
    DB-->>S: Data Santri dan setoran
    S->>S: Hitung jumlah setoran per status
    S->>PDF: Siapkan templat Blade ukuran A4
    PDF-->>S: Dokumen PDF
    S-->>C: Dokumen siap dikirim
    alt Parameter preview atau stream aktif
        C-->>Santri: 200 application/pdf untuk pratinjau
    else Unduhan biasa
        C-->>Santri: 200 application/pdf sebagai lampiran
    end
```
