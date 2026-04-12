'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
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
  Calendar,
  HeartPulse,
  Scale,
  Dumbbell,
  Cigarette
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
  const [logoError, setLogoError] = useState(false);

  const userRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: userData, isLoading: isUserLoading } = useDoc(userRef);

  const reportsQuery = useMemoFirebase(() => {
    if (!userData?.nik) return null;
    return query(collection(db, 'employees'), where('nik', '==', userData.nik));
  }, [db, userData]);
  const { data: allReports, isLoading: isEmployeeLoading } = useCollection(reportsQuery);

  const sortedReports = useMemo(() => {
    if (!allReports) return [];
    return [...allReports].sort((a, b) => {
      const yearDiff = (parseInt(b.tahun) || 0) - (parseInt(a.tahun) || 0);
      if (yearDiff !== 0) return yearDiff;
      return (MONTH_MAP[b.bulan] || 0) - (MONTH_MAP[a.bulan] || 0);
    });
  }, [allReports]);

  const selectedReport = useMemo(() => {
    if (sortedReports.length === 0) return null;
    if (!selectedPeriod) return sortedReports[0];
    return sortedReports.find(r => `${r.bulan}-${r.tahun}` === selectedPeriod) || sortedReports[0];
  }, [sortedReports, selectedPeriod]);

  const settingsRef = useMemoFirebase(() => doc(db, 'company_profile', 'profile'), [db]);
  const { data: settingsData } = useDoc(settingsRef);

  // Reset logo error when settings change
  useEffect(() => {
    setLogoError(false);
  }, [settingsData?.companyLogoUrl]);

  const handleDownloadPDF = async () => {
    if (!reportRef.current || !selectedReport) return;
    setIsDownloading(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const element = reportRef.current;
      const canvas = await html2canvas(element, { 
        scale: 2, 
        useCORS: true,
        logging: false,
        allowTaint: true
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Rapor_HSE_${selectedReport.nik}_${selectedReport.bulan}_${selectedReport.tahun}.pdf`);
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
      <Card className="max-w-md mx-auto mt-20 border-red-100 bg-red-50 rounded-3xl overflow-hidden shadow-xl">
        <CardContent className="p-10 text-center space-y-4">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto" />
          <h2 className="text-2xl font-black text-red-900 uppercase tracking-tight">NIK Belum Tertaut</h2>
          <p className="text-sm text-red-700 italic font-medium">Akun Anda belum ditautkan ke NIK Karyawan. Silakan hubungi Admin HSE untuk sinkronisasi data.</p>
        </CardContent>
      </Card>
    );
  }

  if (!selectedReport) {
    return (
      <Card className="max-w-md mx-auto mt-20 border-blue-100 bg-blue-50 rounded-3xl shadow-xl">
        <CardContent className="p-10 text-center space-y-4">
          <FileSearch className="h-16 w-16 text-blue-500 mx-auto" />
          <h2 className="text-2xl font-black text-blue-900 uppercase tracking-tight">Rapor Kosong</h2>
          <p className="text-sm text-blue-700 italic font-medium">Sistem belum menemukan data rapor untuk NIK {userData.nik} pada database.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm border relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full pointer-events-none"></div>
        <div className="relative z-10">
          <h1 className="text-2xl font-black uppercase tracking-tight font-headline text-primary">Portal Rapor HSE Saya</h1>
          <p className="text-muted-foreground italic text-sm font-medium">Transparansi performa K3L Anda setiap periode.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 relative z-10">
          <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-xl border shadow-inner">
            <Select 
              value={`${selectedReport.bulan}-${selectedReport.tahun}`} 
              onValueChange={setSelectedPeriod}
            >
              <SelectTrigger className="w-[180px] rounded-lg font-black border-none bg-transparent shadow-none">
                <SelectValue placeholder="Pilih Periode" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {sortedReports.map((report) => (
                  <SelectItem 
                    key={`${report.bulan}-${report.tahun}`} 
                    value={`${report.bulan}-${report.tahun}`}
                    className="font-bold"
                  >
                    {report.bulan} {report.tahun}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button 
            size="lg" 
            className="rounded-xl font-black shadow-lg shadow-primary/20 px-8 uppercase tracking-widest" 
            onClick={handleDownloadPDF} 
            disabled={isDownloading}
          >
            {isDownloading ? <Loader2 className="animate-spin mr-3 h-4 w-4" /> : <Download className="mr-3 h-4 w-4" />}
            Unduh PDF
          </Button>
        </div>
      </div>

      <div className="flex justify-center overflow-auto pb-10">
        <div 
          ref={reportRef} 
          className="bg-white p-6 w-[210mm] min-h-[297mm] shadow-2xl border-[4px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col shrink-0"
          style={{ boxSizing: 'border-box' }}
        >
          {/* Header Rapor */}
          <div className="flex items-start justify-between border-b-4 border-primary pb-3 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg overflow-hidden shrink-0">
                {settingsData?.companyLogoUrl && !logoError ? (
                  <img 
                    src={settingsData.companyLogoUrl} 
                    alt="Logo" 
                    className="w-full h-full object-cover" 
                    crossOrigin="anonymous"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <ShieldCheck className="w-10 h-10" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-black uppercase tracking-tight text-primary leading-tight">{settingsData?.companyName || 'HSE GUARDIAN'}</h1>
                <p className="text-[10px] font-black text-muted-foreground tracking-widest uppercase italic">Professional HSE Performance Reporting</p>
              </div>
            </div>
            <div className="text-right">
              <div className="bg-primary text-white px-4 py-1.5 rounded-lg flex items-center justify-center font-black text-xs uppercase tracking-widest mb-1 shadow-md">
                RAPOR KINERJA HSE
              </div>
              <p className="text-[11px] font-black uppercase text-muted-foreground italic">Periode: {selectedReport.bulan} {selectedReport.tahun}</p>
            </div>
          </div>

          {/* Personal */}
          <section className="mb-4">
            <h2 className="bg-primary/5 text-primary border-l-4 border-primary px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
              <User className="w-4 h-4" /> DATA PERSONAL KARYAWAN
            </h2>
            <div className="grid grid-cols-2 gap-x-12 gap-y-1.5 px-6">
              {[
                { label: 'NIK', value: selectedReport.nik },
                { label: 'Departemen', value: selectedReport.dept },
                { label: 'Nama Lengkap', value: selectedReport.nama },
                { label: 'Jabatan', value: selectedReport.jabatan }
              ].map((d, i) => (
                <div key={i} className="flex justify-between border-b border-dashed border-gray-200 py-1">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground">{d.label}</span>
                  <span className="text-[11px] font-black">{d.value}</span>
                </div>
              ))}
            </div>
          </section>

          {/* KPI */}
          <section className="mb-4">
            <h2 className="bg-accent/5 text-accent border-l-4 border-accent px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
              <Activity className="w-4 h-4" /> INDIKATOR KINERJA HSE
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="text-[10px] font-black uppercase text-accent/80 mb-1 ml-2 tracking-widest flex items-center gap-1.5">
                  <Target className="w-3 h-3" /> Lagging Indicator
                </h3>
                <div className="border rounded-xl overflow-hidden shadow-sm">
                  <Table className="text-center">
                    <TableHeader className="bg-accent/5">
                      <TableRow className="text-[9px] font-black uppercase tracking-wider h-8">
                        <TableHead className="text-left h-8 py-0">Kategori</TableHead>
                        <TableHead className="text-center h-8 py-0">Tgt</TableHead>
                        <TableHead className="text-center h-8 py-0">Akt</TableHead>
                        <TableHead className="text-center bg-accent/10 h-8 py-0">Ach</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-[10px] font-bold">
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8">Absensi Sakit</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.absenTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.absenAktual}</TableCell>
                        <TableCell className="bg-accent/5 text-blue-600 py-0 h-8">{selectedReport.absenAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8">Injury/Damage</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.injuryTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.injuryAktual}</TableCell>
                        <TableCell className="bg-accent/5 text-red-600 py-0 h-8">{selectedReport.injuryAchieve}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
              <div>
                <h3 className="text-[10px] font-black uppercase text-green-700 mb-1 ml-2 tracking-widest flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3" /> Leading Safety
                </h3>
                <div className="border rounded-xl overflow-hidden shadow-sm">
                  <Table className="text-center">
                    <TableHeader className="bg-green-50">
                      <TableRow className="text-[9px] font-black uppercase tracking-wider h-8">
                        <TableHead className="text-left h-8 py-0">Aktivitas</TableHead>
                        <TableHead className="text-center h-8 py-0">Tgt</TableHead>
                        <TableHead className="text-center h-8 py-0">Akt</TableHead>
                        <TableHead className="text-center bg-green-100/50 h-8 py-0">Ach</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-[10px] font-bold">
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8">SAP</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.sapTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.sapAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport.sapAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8">Mentor P5M</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.p5mTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.p5mAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport.p5mAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8">Coaching Anak Asuh</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.coachingTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.coachingAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport.coachingAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8">Pelanggaran</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.pelanggaranTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport.pelanggaranAktual}</TableCell>
                        <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport.pelanggaranAchieve}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </section>

          {/* Leading Health */}
          <section className="mb-4">
            <h2 className="bg-blue-50 text-blue-700 border-l-4 border-blue-700 px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
              <HeartPulse className="w-4 h-4" /> LEADING HEALTH INDICATOR
            </h2>
            <div className="border rounded-xl overflow-hidden shadow-sm">
              <Table className="text-center">
                <TableHeader className="bg-blue-100/30">
                  <TableRow className="text-[9px] font-black uppercase tracking-wider h-8">
                    <TableHead className="text-left h-8 py-0">Kategori Kesehatan</TableHead>
                    <TableHead className="text-center h-8 py-0">Target</TableHead>
                    <TableHead className="text-center h-8 py-0">Aktual</TableHead>
                    <TableHead className="text-center bg-blue-100/50 h-8 py-0">Achievement</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-[10px] font-bold">
                  <TableRow className="h-8">
                    <TableCell className="text-left py-0 h-8 flex items-center gap-2">
                      <Scale className="w-3 h-3 text-blue-500" /> Body Mass Index (BMI)
                    </TableCell>
                    <TableCell className="py-0 h-8">{selectedReport.bmiTarget}</TableCell>
                    <TableCell className="py-0 h-8">{selectedReport.bmiAktual}</TableCell>
                    <TableCell className="bg-blue-50/50 text-blue-700 py-0 h-8 font-black">{selectedReport.bmiAchieve}</TableCell>
                  </TableRow>
                  <TableRow className="h-8">
                    <TableCell className="text-left py-0 h-8 flex items-center gap-2">
                      <Dumbbell className="w-3 h-3 text-blue-500" /> Olah Raga (Sesi)
                    </TableCell>
                    <TableCell className="py-0 h-8">{selectedReport.sportTarget}</TableCell>
                    <TableCell className="py-0 h-8">{selectedReport.sportAktual}</TableCell>
                    <TableCell className="bg-blue-50/50 text-blue-700 py-0 h-8 font-black">{selectedReport.sportAchieve}</TableCell>
                  </TableRow>
                  <TableRow className="h-8">
                    <TableCell className="text-left py-0 h-8 flex items-center gap-2">
                      <Cigarette className="w-3 h-3 text-blue-500" /> Bebas Rokok
                    </TableCell>
                    <TableCell className="py-0 h-8">{selectedReport.smokeTarget}</TableCell>
                    <TableCell className="py-0 h-8">{selectedReport.smokeAktual}</TableCell>
                    <TableCell className="bg-blue-50/50 text-blue-700 py-0 h-8 font-black">{selectedReport.smokeAchieve}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Safety Concern */}
          <section className="mb-4">
            <h2 className="bg-red-50 text-red-700 border-l-4 border-red-700 px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> SAFETY CONCERN & OBSERVASI
            </h2>
            <div className="grid grid-cols-12 gap-4 bg-red-50/10 p-4 rounded-xl border border-red-100 shadow-inner">
              <div className="col-span-8">
                <p className="text-[10px] font-black uppercase text-red-900 mb-1">Catatan Kejadian Utama</p>
                <div className="min-h-[45px] text-[11px] italic font-bold leading-relaxed text-red-800/80">{selectedReport.catatanKejadian || 'Periode ini nihil kejadian menonjol.'}</div>
              </div>
              <div className="col-span-4 text-right border-l pl-4 border-red-200">
                <p className="text-[10px] font-black uppercase text-red-900 mb-1">Status Performa</p>
                <div className="text-2xl font-black text-red-700 leading-none">{selectedReport.catatanAchieve || '-'}</div>
                <div className="mt-2">
                  <p className="text-[9px] font-bold text-red-900/40 uppercase">Analisis</p>
                  <p className="text-[10px] font-black truncate text-red-900">{selectedReport.catatanKeterangan || '-'}</p>
                </div>
              </div>
            </div>
          </section>

          {/* Rekomendasi */}
          <section className="mb-4">
            <h2 className="bg-blue-50 text-blue-700 border-l-4 border-blue-700 px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
              <Lightbulb className="w-4 h-4" /> PROGRAM PENGEMBANGAN
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border border-blue-100 bg-blue-50/5 rounded-xl shadow-sm">
                <p className="text-[10px] font-black uppercase text-blue-900 mb-1">Focus Pelatihan</p>
                <p className="text-[11px] font-bold text-blue-800">{selectedReport.devPelatihan || '-'}</p>
              </div>
              <div className="p-4 border border-blue-100 bg-blue-50/5 rounded-xl shadow-sm">
                <p className="text-[10px] font-black uppercase text-blue-900 mb-1">Sesi Coaching</p>
                <p className="text-[11px] font-bold text-blue-800">{selectedReport.devCoaching || '-'}</p>
              </div>
            </div>
          </section>

          {/* Tanda Tangan */}
          <div className="mt-auto pt-6 border-t-2 border-gray-100 grid grid-cols-3 gap-6 items-end pb-4">
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-12 italic">Disusun Oleh:</p>
              <p className="text-[11px] font-black uppercase underline underline-offset-4 decoration-primary/50">Alya Sekar</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">HSE Officer</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-12 italic">Diketahui:</p>
              <p className="text-[11px] font-black uppercase underline underline-offset-4 decoration-primary/50">Prasetya Arif W</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">HSE Superintendent</p>
            </div>
            <div className="text-center">
              <p className="text-[10px] font-black uppercase text-muted-foreground mb-12 italic">Disetujui:</p>
              <p className="text-[11px] font-black uppercase underline underline-offset-4 decoration-primary/50">Syaiful Anwar</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">PJO / PM</p>
            </div>
          </div>
          
          <div className="text-center mt-2 border-t pt-2 opacity-40">
             <p className="text-[9px] font-black text-muted-foreground italic tracking-tight">E-Report generated automatically by HSE Guardian System | Print Date: {new Date().toLocaleDateString('id-ID')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
