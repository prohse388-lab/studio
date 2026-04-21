'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import { doc, collection, query, where } from 'firebase/firestore';
import { 
  ShieldCheck, 
  User, 
  Activity, 
  AlertTriangle, 
  Lightbulb, 
  Download,
  Loader2,
  FileSearch,
  AlertCircle,
  HeartPulse,
  Target
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectValue,
  SelectTrigger
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { cn } from '@/lib/utils';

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

  useEffect(() => {
    setLogoError(false);
  }, [settingsData?.companyLogoUrl]);

  const handleDownloadPDF = async () => {
    if (!reportRef.current || !selectedReport) return;
    setIsDownloading(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true, logging: false });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
      pdf.save(`Rapor_HSE_${selectedReport.nik}_${selectedReport.bulan}.pdf`);
    } catch (error) {
      toast({ title: "Gagal", description: "Gagal membuat PDF.", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  const getAchieveColor = (val: string | undefined) => {
    if (!val) return 'text-gray-400';
    const upperVal = val.toUpperCase();
    if (upperVal === 'TERCAPAI') return 'text-green-600';
    if (upperVal === 'TIDAK TERCAPAI') return 'text-red-600';
    
    const num = parseFloat(val.replace('%', ''));
    if (!isNaN(num)) {
      return num >= 100 ? 'text-green-600' : 'text-red-600';
    }
    return 'text-gray-800';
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
          <p className="text-sm text-red-700 italic font-medium">Akun Anda belum ditautkan ke NIK Karyawan. Silakan hubungi Admin HSE di Ruang Tunggu.</p>
        </CardContent>
      </Card>
    );
  }

  if (!selectedReport) {
    return (
      <Card className="max-w-md mx-auto mt-20 border-blue-100 bg-blue-50 rounded-3xl shadow-xl">
        <CardContent className="p-10 text-center space-y-4">
          <FileSearch className="h-16 w-16 text-blue-500 mx-auto" />
          <h2 className="text-2xl font-black text-blue-900 uppercase tracking-tight">Rapor Belum Ada</h2>
          <p className="text-sm text-blue-700 italic font-medium">Sistem belum menemukan data rapor untuk NIK {userData.nik}.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm border relative">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight font-headline text-primary">Rapor HSE Saya</h1>
          <p className="text-muted-foreground italic text-sm font-medium">Lihat dan unduh performa K3L Anda.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <Select value={`${selectedReport.bulan}-${selectedReport.tahun}`} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-[180px] rounded-xl font-bold">
              <SelectValue placeholder="Pilih Periode" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {sortedReports.map((r) => (
                <SelectItem key={`${r.bulan}-${r.tahun}`} value={`${r.bulan}-${r.tahun}`} className="font-bold">
                  {r.bulan} {r.tahun}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="lg" className="rounded-xl font-black shadow-lg" onClick={handleDownloadPDF} disabled={isDownloading}>
            {isDownloading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />} Unduh PDF
          </Button>
        </div>
      </div>

      <div className="flex justify-center overflow-auto pb-10">
        <div ref={reportRef} className="bg-white p-8 w-[210mm] min-h-[297mm] shadow-2xl border-[6px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col" style={{ boxSizing: 'border-box' }}>
          <div className="flex items-start justify-between border-b-4 border-primary pb-3 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg overflow-hidden shrink-0">
                {settingsData?.companyLogoUrl && !logoError ? (
                  <img src={settingsData.companyLogoUrl} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" onError={() => setLogoError(true)} />
                ) : ( <ShieldCheck className="w-10 h-10" /> )}
              </div>
              <div>
                <h1 className="text-xl font-black uppercase tracking-tight text-primary leading-tight">{settingsData?.companyName || 'HSE GUARDIAN'}</h1>
                <p className="text-[10px] font-black text-muted-foreground uppercase italic tracking-widest">Category: {selectedReport.kategori}</p>
              </div>
            </div>
            <div className="text-right">
              <div className="bg-primary text-white px-4 py-1.5 rounded-lg font-black text-xs uppercase tracking-widest mb-1 shadow-md">RAPOR KINERJA HSE</div>
              <p className="text-[11px] font-black uppercase text-muted-foreground italic">Periode: {selectedReport.bulan} {selectedReport.tahun}</p>
            </div>
          </div>

          <section className="mb-6">
            <h2 className="bg-primary/5 text-primary border-l-4 border-primary px-3 py-1 font-black text-[11px] uppercase mb-4 flex items-center gap-2"><User className="w-4 h-4" /> DATA PERSONAL</h2>
            <div className="grid grid-cols-2 gap-x-12 gap-y-2 px-6">
              <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">NIK</span><span className="text-[11px] font-black">{selectedReport.nik}</span></div>
              <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Departemen</span><span className="text-[11px] font-black">{selectedReport.dept}</span></div>
              <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Nama</span><span className="text-[11px] font-black">{selectedReport.nama}</span></div>
              <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Jabatan</span><span className="text-[11px] font-black">{selectedReport.jabatan}</span></div>
            </div>
          </section>

          <section className="mb-6 grid grid-cols-1 gap-6">
            <div>
              <h3 className="text-[10px] font-black uppercase text-accent mb-2 tracking-widest flex items-center gap-2"><Activity className="w-4 h-4" /> PERFORMANCE INDICATORS</h3>
              <div className="border rounded-xl overflow-hidden shadow-sm">
                <Table className="text-[10px] text-center">
                  <TableHeader className="bg-muted/50"><TableRow className="h-8"><TableHead className="text-left py-0 h-8 px-4">Indikator Keselamatan</TableHead><TableHead className="text-center py-0 h-8">Target</TableHead><TableHead className="text-center py-0 h-8">Aktual</TableHead><TableHead className="text-center py-0 h-8 font-black">Achieve</TableHead></TableRow></TableHeader>
                  <TableBody className="font-bold">
                    <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Absensi Sakit</TableCell><TableCell className="py-0 h-8">{selectedReport.absenTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.absenAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.absenAchieve))}>{selectedReport.absenAchieve}</TableCell></TableRow>
                    <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Injury / Damage</TableCell><TableCell className="py-0 h-8">{selectedReport.injuryTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.injuryAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.injuryAchieve))}>{selectedReport.injuryAchieve}</TableCell></TableRow>
                    
                    {selectedReport.kategori === 'Non Staf' && (
                      <>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Yellow Card</TableCell><TableCell className="py-0 h-8">{selectedReport.yellowCardTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.yellowCardAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.yellowCardAchieve))}>{selectedReport.yellowCardAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">P5M</TableCell><TableCell className="py-0 h-8">{selectedReport.p5mTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.p5mAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.p5mAchieve))}>{selectedReport.p5mAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Coaching</TableCell><TableCell className="py-0 h-8">{selectedReport.coachingTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.coachingAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.coachingAchieve))}>{selectedReport.coachingAchieve}</TableCell></TableRow>
                      </>
                    )}
                    {selectedReport.kategori === 'HSE Officer' && (
                      <>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">PK2B</TableCell><TableCell className="py-0 h-8">{selectedReport.pk2bTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.pk2bAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.pk2bAchieve))}>{selectedReport.pk2bAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Safety Talk</TableCell><TableCell className="py-0 h-8">{selectedReport.safetyTalkTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.safetyTalkAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.safetyTalkAchieve))}>{selectedReport.safetyTalkAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">RCCS</TableCell><TableCell className="py-0 h-8">{selectedReport.rccsTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.rccsAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.rccsAchieve))}>{selectedReport.rccsAchieve}</TableCell></TableRow>
                      </>
                    )}
                    {selectedReport.kategori === 'Staf' && (
                      <>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">SAP</TableCell><TableCell className="py-0 h-8">{selectedReport.sapTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.sapAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.sapAchieve))}>{selectedReport.sapAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">P5M</TableCell><TableCell className="py-0 h-8">{selectedReport.p5mTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.p5mAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.p5mAchieve))}>{selectedReport.p5mAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Coaching</TableCell><TableCell className="py-0 h-8">{selectedReport.coachingTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.coachingAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.coachingAchieve))}>{selectedReport.coachingAchieve}</TableCell></TableRow>
                      </>
                    )}
                    <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Pelanggaran</TableCell><TableCell className="py-0 h-8">{selectedReport.pelanggaranTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.pelanggaranAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.pelanggaranAchieve))}>{selectedReport.pelanggaranAchieve}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>

            <div>
              <h3 className="text-[10px] font-black uppercase text-blue-700 mb-2 tracking-widest flex items-center gap-2"><HeartPulse className="w-4 h-4" /> HEALTH INDICATORS</h3>
              <div className="border rounded-xl overflow-hidden shadow-sm">
                <Table className="text-[10px] text-center">
                  <TableHeader className="bg-blue-50/50"><TableRow className="h-8"><TableHead className="text-left py-0 h-8 px-4">Kesehatan</TableHead><TableHead className="text-center py-0 h-8">Target</TableHead><TableHead className="text-center py-0 h-8">Aktual</TableHead><TableHead className="text-center py-0 h-8 font-black">Achieve</TableHead></TableRow></TableHeader>
                  <TableBody className="font-bold">
                    <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">BMI (Body Mass Index)</TableCell><TableCell className="py-0 h-8">{selectedReport.bmiTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.bmiAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.bmiAchieve))}>{selectedReport.bmiAchieve}</TableCell></TableRow>
                    <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Olahraga (Sesi)</TableCell><TableCell className="py-0 h-8">{selectedReport.sportTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.sportAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.sportAchieve))}>{selectedReport.sportAchieve}</TableCell></TableRow>
                    <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Bebas Rokok</TableCell><TableCell className="py-0 h-8">{selectedReport.smokeTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport.smokeAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", getAchieveColor(selectedReport.smokeAchieve))}>{selectedReport.smokeAchieve}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          </section>

          <section className="mb-6">
            <h2 className="bg-red-50 text-red-700 border-l-4 border-red-700 px-3 py-1 font-black text-[11px] uppercase mb-3 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> CONCERN & OBSERVASI</h2>
            <div className="grid grid-cols-12 gap-4 bg-red-50/10 p-4 rounded-xl border border-red-100">
              <div className="col-span-8">
                <p className="text-[10px] font-black uppercase text-red-900 mb-1">Catatan Kejadian:</p>
                <p className="text-[11px] font-bold italic leading-relaxed text-red-800">{selectedReport.catatanKejadian || 'Nihil.'}</p>
                <p className="text-[10px] font-black uppercase text-red-900 mt-3 mb-1">Analisis / Keterangan:</p>
                <p className="text-[11px] font-bold italic leading-relaxed text-red-800">{selectedReport.catatanKeterangan || '-'}</p>
              </div>
              <div className="col-span-4 text-right border-l pl-4 border-red-200">
                <p className="text-[10px] font-black uppercase text-red-900 mb-1">Performa Akhir</p>
                <div className={cn("text-2xl font-black", getAchieveColor(selectedReport.catatanAchieve))}>{selectedReport.catatanAchieve || '-'}</div>
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="bg-blue-50 text-blue-700 border-l-4 border-blue-700 px-3 py-1 font-black text-[11px] uppercase mb-3 flex items-center gap-2"><Lightbulb className="w-4 h-4" /> PROGRAM PENGEMBANGAN</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 border rounded-xl bg-blue-50/20">
                <p className="text-[9px] font-black uppercase text-blue-900 mb-1 flex items-center gap-1"><Target className="w-3 h-3" /> Pelatihan</p>
                <p className="text-[11px] font-bold">{selectedReport.devPelatihan || '-'}</p>
              </div>
              <div className="p-4 border rounded-xl bg-blue-50/20">
                <p className="text-[9px] font-black uppercase text-blue-900 mb-1 flex items-center gap-1"><Target className="w-3 h-3" /> Coaching Development</p>
                <p className="text-[11px] font-bold">{selectedReport.devCoaching || '-'}</p>
              </div>
            </div>
          </section>

          <div className="mt-auto pt-8 border-t-2 grid grid-cols-3 gap-6 text-center">
            <div className="flex flex-col items-center">
              <p className="text-[10px] font-black uppercase mb-1 italic">Disusun Oleh:</p>
              <div className="h-16 flex items-center justify-center mb-1">
                {settingsData?.preparedBySignUrl && (
                  <img src={settingsData.preparedBySignUrl} alt="TTD" className="max-h-full object-contain" crossOrigin="anonymous" />
                )}
              </div>
              <p className="text-[11px] font-black underline uppercase">{settingsData?.preparedByName || '-'}</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase">{settingsData?.preparedByTitle || 'HSE Officer'}</p>
            </div>
            <div className="flex flex-col items-center">
              <p className="text-[10px] font-black uppercase mb-1 italic">Diketahui:</p>
              <div className="h-16 flex items-center justify-center mb-1">
                {settingsData?.acknowledgedBySignUrl && (
                  <img src={settingsData.acknowledgedBySignUrl} alt="TTD" className="max-h-full object-contain" crossOrigin="anonymous" />
                )}
              </div>
              <p className="text-[11px] font-black underline uppercase">{settingsData?.acknowledgedByName || '-'}</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase">{settingsData?.acknowledgedByTitle || 'HSE Superintendent'}</p>
            </div>
            <div className="flex flex-col items-center">
              <p className="text-[10px] font-black uppercase mb-1 italic">Disetujui:</p>
              <div className="h-16 flex items-center justify-center mb-1">
                {settingsData?.approvedBySignUrl && (
                  <img src={settingsData.approvedBySignUrl} alt="TTD" className="max-h-full object-contain" crossOrigin="anonymous" />
                )}
              </div>
              <p className="text-[11px] font-black underline uppercase">{settingsData?.approvedByName || '-'}</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase">{settingsData?.approvedByTitle || 'Project Manager'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}