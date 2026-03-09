# HSE Guardian - Safety Performance Report

Sistem pelaporan performa kesehatan dan keselamatan kerja profesional berbasis NextJS dan Firebase.

## Estimasi Biaya Infrastruktur (Firebase)

Berdasarkan analisis penggunaan data HSE bulanan:

1. **Biaya Bulanan**: **Rp 0,- (Gratis)** menggunakan Firebase Spark Plan.
2. **Kapasitas**: 
   - Mampu menangani hingga puluhan ribu data karyawan tanpa biaya tambahan.
   - Mendukung akses real-time harian untuk seluruh karyawan.
3. **Batas Kuota Gratis**:
   - Menulis Data (Writes): 20.000 per hari (Sangat cukup untuk upload massal bulanan).
   - Membaca Data (Reads): 50.000 per hari (Sangat cukup untuk monitoring harian).
   - Penyimpanan (Storage): 1 GB (Mampu menampung data teks hingga bertahun-tahun).

## Fitur Utama
- Manajemen Data Master HSE (Upload Excel).
- Rapor Keselamatan & Kesehatan Individual.
- Dashboard Statistik Tren Tahunan.
- Ekspor PDF Profesional.
