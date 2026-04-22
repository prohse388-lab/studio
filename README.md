# HSE Guardian - Safety Performance Report Professional

Sistem pelaporan performa kesehatan dan keselamatan kerja profesional berbasis NextJS dan Firebase.

## Estimasi Biaya & Kuota Infrastruktur (Firebase)

Aplikasi ini menggunakan **Firebase Spark Plan**, yang memungkinkan operasional **Rp 0,- (Gratis)** selama dalam batas kuota berikut:

### 1. Batas Kuota Gratis (Spark Plan)
*   **Firestore (Database):**
    *   Penyimpanan: **1 GB** (Cukup untuk jutaan baris data teks laporan).
    *   Baca (Reads): **50.000 per hari** (Cukup untuk akses harian ratusan karyawan).
    *   Tulis (Writes): **20.000 per hari** (Sangat luas untuk upload massal bulanan).
*   **Authentication (Login):**
    *   Batas: **50.000 Pengguna Aktif per bulan**.
*   **Hosting (Web):**
    *   Penyimpanan: **10 GB**.
    *   Transfer Data: **360 MB per hari**.

### 2. Skalabilitas (Blaze Plan - Pay As You Go)
Jika perusahaan Anda berkembang melampaui batas di atas, Anda dapat beralih ke Blaze Plan. Biayanya sangat murah karena hanya membayar yang digunakan:
*   Tambahan Penyimpanan: ~$0.18 per GB/bulan.
*   Tambahan Baca: ~$0.06 per 100.000 data.
*   Tambahan Tulis: ~$0.18 per 100.000 data.

## Fitur Utama Terpasang
- **Dashboard Admin Dinamis**: Statistik real-time, grafik rata-rata SAP, dan tren BMI.
- **Manajemen Data Master**: Input 38+ indikator HSE dengan filter per departemen.
- **Sistem Verifikasi (Conteng)**: Admin mengontrol akses pendaftaran NIK karyawan.
- **Rapor HSE Profesional**: Pratinjau otomatis dengan pewarnaan dinamis (Tercapai = Hijau, Tidak Tercapai = Merah).
- **Ekspor PDF & Template Excel**: Memudahkan distribusi laporan fisik.
- **Tanda Tangan Digital Persisten**: Link tanda tangan tersimpan secara global untuk validasi laporan.

## Keamanan Data
Data disimpan secara aman di Google Cloud (Firebase Firestore) dengan aturan keamanan (Security Rules) yang membatasi akses hanya untuk pengguna terverifikasi dan administrator yang sah.
