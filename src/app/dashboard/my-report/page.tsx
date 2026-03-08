'use client';

import { useState, useRef, useMemo } from 'react';
import { doc, collection, query, where } from 'firebase/firestore';
import { 
  ShieldCheck, 
  User, 
  Activity, 
  Target, 
  TrendingUp, 
  AlertTriangle, 
  Lightbulb, 
  ClipboardList,
  Download,
  Loader2,
  FileSearch,
  AlertCircle,
  Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useDoc, useMemoFirebase, useCollection } from '@/firebase';

const MONTH_MAP: Record<string, number> = {
  'Januari': 1, 'Februari': 2, 'Maret': 3, 'April': 4, 'Mei': 5, 'Juni': 6,
  'Juli': 7, 'Agustus': 8, 'September': 9, 'Oktober': 10, 'November': 11, 'Desember': 12
};

export default function MyReportPage() {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const reportRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  // 1. Ambil data User untuk dapet NIK
  const userRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: userData, isLoading: isUserLoading } = useDoc(userRef);

  // 2. Cari semua data Employee (Rapor) berdasarkan NIK
  const reportsQuery = useMemoFirebase(() => {
    if (!userData?.nik) return null;
    return query(collection(db, 'employees'), where('nik', '==', userData.nik));
  }, [db, userData]);
  const { data: allReports, isLoading: isEmployeeLoading } = useCollection(reportsQuery);

  // 3. Urutkan laporan berdasarkan waktu (Terbaru di atas)
  const sortedReports = useMemo(() => {
    if (!allReports) return [];
    return [...allReports].sort((a, b) => {
      const yearDiff = (parseInt(b.tahun) || 0) - (parseInt(a.tahun) || 0);
      if (yearDiff !== 0) return yearDiff;
      return (MONTH_MAP[b.bulan] || 0) - (MONTH_MAP[a.bulan] || 0);
    });
  }, [allReports]);

  // 4. Tentukan laporan yang sedang dipilih
  const selectedReport = useMemo(() => {
    if (sortedReports.length === 0) return null;
    if (!selectedPeriod) return sortedReports[0];
    return sortedReports.find(r => `${r.bulan}-${r.tahun}` === selectedPeriod) || sortedReports[0];
  }, [sortedReports, selectedPeriod]);

  const settingsRef = useMemoFirebase(() => doc(db, 'company_profile', 'profile'), [db]);
  const { data: settingsData } = useDoc(settingsRef);

  const handleDownloadPDF = async () => {
    if (!reportRef.current || !selectedReport) return;
    setIsDownloading(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const element = reportRef.current;
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Rapor_Safety_${selectedReport.nik}_${selectedReport.bulan}_${selectedReport.tahun}.pdf`);
      toast({ title: "Berhasil", description: "Rapor berhasil diunduh." });
    } catch (error) {
      toast({ title: "Gagal", description: "Terjadi kesalahan saat mengunduh PDF.", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  if (isUserLoading || isEmployeeLoading) {
    return <div className="flex justify-center p-20"><Loader2 className="animate-spin h-10 w-10 text-primary" /></div>;
  }

  if (!userData?.nik) {
    return (
      <Card className="max-w-md mx-auto mt-20 border-red-100 bg-red-50">
        <CardContent className="p-8 text-center space-y-4">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
          <h2 className="text-xl font-black text-red-900 uppercase">Akses Dibatasi</h2>
          <p className="text-sm text-red-700">Akun Anda belum ditautkan ke NIK Karyawan. Silakan hubungi Admin HSE untuk menautkan akun Anda.</p>
        </CardContent>
      </Card>
    );
  }

  if (!selectedReport) {
    return (
      <Card className="max-w-md mx-auto mt-20 border-blue-100 bg-blue-50">
        <CardContent className="p-8 text-center space-y-4">
          <FileSearch className="h-12 w-12 text-blue-500 mx-auto" />
          <h2 className="text-xl font-black text-blue-900 uppercase">Data Belum Tersedia</h2>
          <p className="text-sm text-blue-700">Rapor Anda (NIK: {userData.nik}) belum dimasukkan oleh Admin ke dalam sistem.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight font-headline">Rapor Performa K3 Saya</h1>
          <p className="text-muted-foreground italic text-sm">Pilih periode laporan untuk melihat detail pencapaian Anda.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-primary" />
            <Select 
              value={`${selectedReport.bulan}-${selectedReport.tahun}`} 
              onValueChange={setSelectedPeriod}
            >
              <SelectTrigger className="w-[200px] rounded-xl font-bold">
                <SelectValue placeholder="Pilih Periode" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {sortedReports.map((report) => (
                  <SelectItem 
                    key={`${report.bulan}-${report.tahun}`} 
                    value={`${report.bulan}-${report.tahun}`}
                    className="font-medium"
                  >
                    {report.bulan} {report.tahun}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button 
            size="lg" 
            className="rounded-xl font-black shadow-lg shadow-primary/20 px-6" 
            onClick={handleDownloadPDF} 
            disabled={isDownloading}
          >
            {isDownloading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />}
            Unduh PDF
          </Button>
        </div>
      </div>

      <div className="flex justify-center overflow-auto pb-10">
        <div 
          ref={reportRef} 
          className="bg-white p-5 w-[210mm] min-h-[297mm] shadow-2xl border-[4px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col shrink-0"
          style={{ boxSizing: 'border-box' }}
        >
          {/* Header Rapor */}
          <div className="flex items-start justify-between border-b-2 border-primary pb-2 mb-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-primary rounded-lg flex items-center justify-center text-white shadow-md overflow-hidden shrink-0">
                {settingsData?.companyLogoUrl ? (
                  <img src={settingsData.companyLogoUrl} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <ShieldCheck className="w-8 h-8" />
                )}
              </div>
              <div>
                <h1 className="text-lg font-black uppercase tracking-tight text-primary leading-tight">{settingsData?.companyName || 'HSE GUARDIAN'}</h1>
                <p className="text-[9px] font-bold text-muted-foreground tracking-widest uppercase">Safety Performance Report System</p>
              </div>
            </div>
            <div className="text-right">
              <div className="bg-primary text-white px-3 py-1 rounded flex items-center justify-center font-black text-[11px] uppercase tracking-wider mb-1 shadow-sm">
                RAPOR KINERJA K3
              </div>
              <p className="text-[10px] font-bold uppercase text-muted-foreground italic">Periode: {selectedReport.bulan} {selectedReport.tahun}</p>
            </div>
          </div>

          {/* Bagian: Data Personal */}
          <section className="mb-3">
            <h2 className="bg-primary/5 text-primary border-l-4 border-primary px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
              <User className="w-3.5 h-3.5" /> DATA PERSONAL KARYAWAN
            </h2>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 px-4">
              <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                <span className="text-[9px] font-bold uppercase text-muted-foreground">NIK</span>
                <span className="text-[10px] font-black">{selectedReport.nik}</span>
              </div>
              <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                <span className="text-[9px] font-bold uppercase text-muted-foreground">Departemen</span>
                <span className="text-[10px] font-black">{selectedReport.dept}</span>
              </div>
              <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                <span className="text-[9px] font-bold uppercase text-muted-foreground">Nama Lengkap</span>
                <span className="text-[10px] font-black">{selectedReport.nama}</span>
              </div>
              <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                <span className="text-[9px] font-bold uppercase text-muted-foreground">Jabatan</span>
                <span className="text-[10px] font-black">{selectedReport.jabatan}</span>
              </div>
            </div>
          </section>

          {/* Bagian: KPI */}
          <section className="mb-3">
            <h2 className="bg-accent/5 text-accent border-l-4 border-accent px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
              <Activity className="w-3.5 h-3.5" /> INDIKATOR KINERJA (KPI) SAFETY
            </h2>
            <div className="space-y-3">
              <div>
                <h3 className="text-[9px] font-black uppercase text-accent/80 mb-0.5 ml-2 tracking-widest flex items-center gap-1.5">
                  <Target className="w-2.5 h-2.5" /> Lagging Indicator
                </h3>
                <div className="border rounded-md overflow-hidden">
                  <Table className="text-center">
                    <TableHeader className="bg-accent/5">
                      <TableRow className="text-[9px] font-black uppercase tracking-wider h-7">
                        <TableHead className="text-center h-7 py-0">Kategori Indikator</TableHead>
                        <TableHead className="text-center h-7 py-0">Target</TableHead>
                        <TableHead className="text-center h-7 py-0">Aktual</TableHead>
                        <TableHead className="text-center bg-accent/10 h-7 py-0">Achieve</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-[10px] font-bold">
                      <TableRow className="h-7">
                        <TableCell className="text-left font-black py-0 h-7">Absensi Sakit (Hari)</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.absenTarget}</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.absenAktual}</TableCell>
                        <TableCell className="bg-accent/5 text-blue-600 py-0 h-7">{selectedReport.absenAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-7">
                        <TableCell className="text-left font-black py-0 h-7">Injury / Property Damage</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.injuryTarget}</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.injuryAktual}</TableCell>
                        <TableCell className="bg-accent/5 text-red-600 py-0 h-7">{selectedReport.injuryAchieve}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
              <div>
                <h3 className="text-[9px] font-black uppercase text-green-700 mb-0.5 ml-2 tracking-widest flex items-center gap-1.5">
                  <TrendingUp className="w-2.5 h-2.5" /> Leading Safety Indicator
                </h3>
                <div className="border rounded-md overflow-hidden">
                  <Table className="text-center">
                    <TableHeader className="bg-green-50">
                      <TableRow className="text-[9px] font-black uppercase tracking-wider h-7">
                        <TableHead className="text-center h-7 py-0">Aktivitas Keselamatan</TableHead>
                        <TableHead className="text-center h-7 py-0">Target</TableHead>
                        <TableHead className="text-center h-7 py-0">Aktual</TableHead>
                        <TableHead className="text-center bg-green-100/50 h-7 py-0">Achieve</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-[10px] font-bold">
                      <TableRow className="h-7">
                        <TableCell className="text-left font-black py-0 h-7">SAP</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.sapTarget}</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.sapAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport.sapAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-7">
                        <TableCell className="text-left font-black py-0 h-7">Narasumber P5M</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.p5mTarget}</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.p5mAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport.p5mAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-7">
                        <TableCell className="text-left font-black py-0 h-7">Coaching Anak Asuh</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.coachingTarget}</TableCell>
                        <TableCell className="py-0 h-7">{selectedReport.coachingAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport.coachingAchieve}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </section>

          {/* Bagian: Safety Concern */}
          <section className="mb-3">
            <h2 className="bg-red-50 text-red-700 border-l-4 border-red-700 px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5" /> SAFETY CONCERN & CATATAN KEJADIAN
            </h2>
            <div className="grid grid-cols-12 gap-3 bg-red-50/20 p-3 rounded-lg border border-red-100">
              <div className="col-span-8">
                <p className="text-[9px] font-black uppercase text-red-900 mb-0.5">Kejadian / Observasi Khusus</p>
                <div className="min-h-[40px] text-[10px] italic font-semibold leading-normal">{selectedReport.catatanKejadian || 'Tidak ada kejadian menonjol.'}</div>
              </div>
              <div className="col-span-4 text-right border-l pl-3 border-red-200">
                <p className="text-[9px] font-black uppercase text-red-900 mb-0.5">Safety Achieve</p>
                <div className="text-lg font-black text-red-700 leading-none">{selectedReport.catatanAchieve || '-'}</div>
              </div>
            </div>
          </section>

          {/* Bagian: Rekomendasi */}
          <section className="mb-3">
            <h2 className="bg-blue-50 text-blue-700 border-l-4 border-blue-700 px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
              <Lightbulb className="w-3.5 h-3.5" /> REKOMENDASI PENGEMBANGAN
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 border border-blue-100 bg-blue-50/10 rounded-lg relative overflow-hidden">
                <p className="text-[9px] font-black uppercase text-blue-900 mb-0.5">Program Pelatihan</p>
                <p className="text-[10px] font-bold leading-normal">{selectedReport.devPelatihan || '-'}</p>
              </div>
              <div className="p-3 border border-blue-100 bg-blue-50/10 rounded-lg relative overflow-hidden">
                <p className="text-[9px] font-black uppercase text-blue-900 mb-0.5">Program Coaching</p>
                <p className="text-[10px] font-bold leading-normal">{selectedReport.devCoaching || '-'}</p>
              </div>
            </div>
          </section>

          {/* Bagian: Summary Performa */}
          <section className="mb-3 flex-grow">
            <h2 className="bg-gray-100 text-gray-800 border-l-4 border-gray-800 px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
              <ClipboardList className="w-3.5 h-3.5" /> RINGKASAN PERFORMA & ANALISIS
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 border border-green-100 bg-green-50/30 rounded-lg">
                <p className="text-[9px] font-black uppercase text-green-900 mb-1.5">Strengths (Kekuatan)</p>
                <ul className="text-[9px] space-y-1 list-disc pl-4 font-medium leading-tight">
                  <li>Pencapaian {selectedReport.sapAchieve} pada program SAP.</li>
                  <li>Zero accident record untuk periode berjalan.</li>
                </ul>
              </div>
              <div className="p-3 border border-red-100 bg-red-50/30 rounded-lg">
                <p className="text-[9px] font-black uppercase text-red-900 mb-1.5">Areas for Improvement (Area Perbaikan)</p>
                <ul className="text-[9px] space-y-1 list-disc pl-4 font-medium leading-tight">
                  <li>Fokus pada {selectedReport.devPelatihan || 'pengembangan kompetensi teknik'}.</li>
                  <li>Konsistensi dalam pelaporan observasi lapangan.</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Footer Tanda Tangan */}
          <div className="mt-auto pt-3 border-t border-gray-100 grid grid-cols-3 gap-4 items-end">
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase text-muted-foreground mb-10">Dibuat Oleh:</p>
              <p className="text-[10px] font-black uppercase underline decoration-1 underline-offset-2">Alya Sekar</p>
              <p className="text-[8px] font-bold text-muted-foreground uppercase">HSE Officer</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase text-muted-foreground mb-10">Diketahui:</p>
              <p className="text-[10px] font-black uppercase underline decoration-1 underline-offset-2">Prasetya Arif W</p>
              <p className="text-[8px] font-bold text-muted-foreground uppercase">HSE Superintendent</p>
            </div>
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase text-muted-foreground mb-10">Disetujui Oleh:</p>
              <p className="text-[10px] font-black uppercase underline decoration-1 underline-offset-2">Syaiful Anwar</p>
              <p className="text-[8px] font-bold text-muted-foreground uppercase">PJO</p>
            </div>
          </div>
          
          <div className="text-center mt-2 border-t pt-1.5 opacity-30">
             <p className="text-[8px] font-bold text-muted-foreground italic">Dicetak secara sistem pada: {new Date().toLocaleDateString('id-ID')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
