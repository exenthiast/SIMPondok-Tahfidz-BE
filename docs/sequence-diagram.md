# Alur setoran dan Kartu Hafalan IQRA

Kedua diagram menelusuri permintaan dari aplikasi web hingga penyimpanan di PostgreSQL atau penerbitan PDF.

---

## 1. Pencatatan setoran hafalan

Ustadz memilih santri binaan, surat, rentang ayat, dan status hafalan. Jika rentang ayat tidak valid, Laravel mengembalikan HTTP 422 sebelum service menyimpan setoran.

```mermaid
sequenceDiagram
    autonumber
    actor Ustadz
    participant App as Aplikasi web
    participant Route as Sanctum Auth Middleware
    participant Ctrl as SetoranHafalanController
    participant Svc as SetoranHafalanService
    participant DB as PostgreSQL

    Ustadz->>App: Pilih Santri Binaan & Isi Form Setoran
    App->>Route: POST /api/v1/ustadz/setoran-hafalan (Bearer Token)
    Route->>Route: Verifikasi Token & Role ('ustadz')
    Route->>Ctrl: store(StoreSetoranHafalanRequest $request)

    Note over Ctrl: Validasi Form Request (surat_id, ayat_mulai, status, dll)
    Ctrl->>Svc: storeSetoran(Ustadz $ustadz, array $data)

    Note over Svc: 1. Cek Ustadz->status == 'aktif'<br/>2. Cek Santri->ustadz_id == Ustadz->id (Santri Binaan)

    alt Santri Bukan Binaan Ustadz
        Svc-->>Ctrl: Throw HttpException 403 (Forbidden)
        Ctrl-->>App: 403 Forbidden (Bukan santri binaan)
    else Santri Valid
        Svc->>DB: BEGIN Transaction
        Svc->>DB: INSERT INTO setoran_hafalan (...)
        Svc->>DB: SELECT * FROM setoran_hafalan with ('santri.kelas', 'surat')
        Svc->>DB: COMMIT Transaction
        Svc-->>Ctrl: SetoranHafalan Model
        Ctrl-->>App: 201 Created (SetoranHafalanResource)
        App-->>Ustadz: Tampilkan Notifikasi Sukses
    end
```

---

## 2. Unduh Kartu Hafalan santri

Santri mengunduh kartu berisi ringkasan dan riwayat setorannya sendiri.

```mermaid
sequenceDiagram
    autonumber
    actor Santri
    participant App as Web/Mobile App
    participant Route as Sanctum Auth
    participant Ctrl as SantriDashboardController
    participant Svc as SetoranHafalanService
    participant PDF as DomPDF Wrapper
    participant DB as PostgreSQL

    Santri->>App: Klik "Unduh Kartu Hafalan (PDF)"
    App->>Route: GET /api/v1/santri/kartu-hafalan/unduh
    Route->>Ctrl: unduhKartuHafalan(Request $request)
    Ctrl->>Svc: getKartuHafalanData(Santri $santri)

    Svc->>DB: SELECT * FROM setoran_hafalan WHERE santri_id = :id (Eager load surat & ustadz)
    Svc-->>Ctrl: Data Ringkasan Statistik & Riwayat

    Ctrl->>PDF: Load Blade View ('pdf.kartu-hafalan', $data)
    PDF->>PDF: Render HTML to PDF Binary Stream
    PDF-->>Ctrl: Stream PDF Response
    Ctrl-->>App: 200 OK (Content-Type: application/pdf)
    App-->>Santri: Browser Otomatis Mengunduh File PDF
```
