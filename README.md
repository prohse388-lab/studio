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

### 2. Kalkulasi Simulasi Pemakaian (Kapasitas Gratis)
Untuk memberi gambaran seberapa besar kuota 50.000 reads/hari:
*   Jika Anda memiliki **500 Karyawan**.
*   Setiap karyawan melihat rapor **2 kali sehari** (Total 1.000 kunjungan).
*   Admin melakukan update data **100 kali sehari**.
*   **Total Pemakaian:** ~3.000 Reads & 100 Writes.
*   **Sisa Kuota:** Anda masih memiliki **47.000 Reads** yang tidak terpakai hari itu. 
*   *Kesimpulan: Aplikasi ini sangat aman di paket gratis untuk perusahaan menengah.*

### 3. Skalabilitas (Blaze Plan - Pay As You Go)
Jika perusahaan Anda berkembang melampaui batas di atas, Anda dapat beralih ke Blaze Plan. Biayanya sangat murah karena hanya membayar yang digunakan:
*   Tambahan Penyimpanan: ~$0.18 per GB/bulan.
*   Tambahan Baca: ~$0.06 per 100.000 data.
*   Tambahan Tulis: ~$0.18 per 100.000 data.

## Fitur Utama Terpasang
- **Dashboard Admin Dinamis**: Statistik real-time per kategori (Staf, Non Staf, HSE) dan filter departemen.
- **Visualisasi Tren**: Grafik rata-rata SAP dan tren BMI bulanan.
- **Sistem Verifikasi Berlapis**: Pendaftaran NIK wajib dan sistem "Conteng" (Verifikasi) manual oleh Admin.
- **Rapor HSE Otomatis**: Pewarnaan dinamis (TERCAPAI = Hijau, TIDAK TERCAPAI = Merah) berdasarkan angka pencapaian.
- **Keamanan Data**: Akses dibatasi ketat melalui Firestore Security Rules.
- **Tanda Tangan & Logo**: Persistensi gambar tanda tangan digital dan logo instansi di seluruh akun.

## Keamanan Data
Data disimpan secara aman di Google Cloud (Firebase Firestore) dengan aturan keamanan (Security Rules) yang membatasi akses hanya untuk pengguna terverifikasi dan administrator yang sah.