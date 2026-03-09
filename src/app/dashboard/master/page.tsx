'use client';

import { useState, useRef } from 'react';
import { 
  collection, 
  query,
  orderBy,
  doc
} from 'firebase/firestore';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Loader2, 
  FileText, 
  ShieldCheck,
  Download,
  User,
  Activity,
  AlertTriangle,
  Lightbulb,
  Target,
  TrendingUp,
  FileUp,
  FileSpreadsheet,
  Scale,
  Dumbbell,
  Cigarette,
  HeartPulse,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
  useDoc,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking
} from '@/firebase';

interface EmployeeSafety {
  id?: string;
  nik: string;
  nama: string;
  dept: string;
  jabatan: string;
  // Lagging - Absen Sakit
  absenTarget: string;
  absenAktual: string;
  absenAchieve: string;
  // Lagging - Injury/Property Damage
  injuryTarget: string;
  injuryAktual: string;
  injuryAchieve: string;
  // Leading Safety - SAP
  sapTarget: string;
  sapAktual: string;
  sapAchieve: string;
  // Leading Safety - P5M
  p5mTarget: string;
  p5mAktual: string;
  p5mAchieve: string;
  // Leading Safety - Coaching
  coachingTarget: string;
  coachingAktual: string;
  coachingAchieve: string;
  // Leading Safety - Pelanggaran
  pelanggaranTarget: string;
  pelanggaranAktual: string;
  pelanggaranAchieve: string;
  
  // Leading Health - Body Mass
  bmiTarget: string;
  bmiAktual: string;
  bmiAchieve: string;
  // Leading Health - Olah Raga
  sportTarget: string;
  sportAktual: string;
  sportAchieve: string;
  // Leading Health - Merokok
  smokeTarget: string;
  smokeAktual: string;
  smokeAchieve: string;

  // Safety Concern - Catatan Kejadian
  catatanKejadian: string;
  catatanAchieve: string;
  catatanKeterangan: string;
  
  // Rekomendasi Pengembangan
  devPelatihan: string;
  devCoaching: string;

  bulan: string;
  tahun: string;
}

const EXCEL_HEADERS = [
  "NIK", "Nama", "Departemen", "Jabatan",
  "Absen Target", "Absen Aktual", "Absen Achieve",
  "Injury Target", "Injury Aktual", "Injury Achieve",
  "SAP Target", "SAP Aktual", "SAP Achieve",
  "P5M Target", "P5M Aktual", "P5M Achieve",
  "Coaching Target", "Coaching Aktual", "Coaching Achieve",
  "Pelanggaran Target", "Pelanggaran Aktual", "Pelanggaran Achieve",
  "BMI Target", "BMI Aktual", "BMI Achieve",
  "Sport Target", "Sport Aktual", "Sport Achieve",
  "Smoke Target", "Smoke Aktual", "Smoke Achieve",
  "Kejadian", "Achieve Kejadian", "Keterangan Kejadian",
  "Pelatihan", "Coaching Dev",
  "Bulan", "Tahun"
];

export default function MasterDataPage() {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const reportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [selectedReport, setSelectedReport] = useState<EmployeeSafety | null>(null);
  
  const [formData, setFormData] = useState<EmployeeSafety>({
    nik: '', nama: '', dept: '', jabatan: '', 
    absenTarget: '0', absenAktual: '0', absenAchieve: '100%',
    injuryTarget: '0', injuryAktual: '0', injuryAchieve: '100%',
    sapTarget: '0', sapAktual: '0', sapAchieve: '100%',
    p5mTarget: '0', p5mAktual: '0', p5mAchieve: '100%',
    coachingTarget: '0', coachingAktual: '0', coachingAchieve: '100%',
    pelanggaranTarget: '0', pelanggaranAktual: '0', pelanggaranAchieve: '100%',
    bmiTarget: 'Normal', bmiAktual: 'Normal', bmiAchieve: '100%',
    sportTarget: '12', sportAktual: '12', sportAchieve: '100%',
    smokeTarget: 'Tidak', smokeAktual: 'Tidak', smokeAchieve: '100%',
    catatanKejadian: '', catatanAchieve: '', catatanKeterangan: '',
    devPelatihan: '', devCoaching: '',
    bulan: '', tahun: ''
  });

  const employeesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'employees'), orderBy('nik', 'asc'));
  }, [db, user]);

  const { data: employeesData, isLoading: isDataLoading } = useCollection<EmployeeSafety>(employeesQuery);

  const settingsRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'company_profile', 'profile');
  }, [db, user]);
  const { data: settingsData } = useDoc(settingsRef);

  const handleSave = () => {
    if (formData.id) {
      updateDocumentNonBlocking(doc(db, 'employees', formData.id), { ...formData });
      toast({ title: "Berhasil", description: "Data berhasil diperbarui." });
    } else {
      addDocumentNonBlocking(collection(db, 'employees'), { ...formData });
      toast({ title: "Berhasil", description: "Data baru telah ditambahkan." });
    }
    setIsAddOpen(false);
    resetForm();
  };

  const handleDelete = (id?: string) => {
    if (!id) {
      toast({ title: "Gagal", description: "ID data tidak ditemukan.", variant: "destructive" });
      return;
    }
    
    const confirmDelete = window.confirm('Apakah Anda yakin ingin menghapus data ini secara permanen?');
    if (confirmDelete) {
      deleteDocumentNonBlocking(doc(db, 'employees', id));
      toast({ title: "Terhapus", description: "Data telah berhasil dihapus dari sistem." });
    }
  };

  const handleDeleteAll = () => {
    if (!employeesData || employeesData.length === 0) {
      toast({ title: "Informasi", description: "Tidak ada data untuk dihapus." });
      return;
    }

    const confirmDelete = window.confirm('PERINGATAN: Apakah Anda yakin ingin menghapus SELURUH data karyawan yang tampil di tabel ini? Tindakan ini tidak dapat dibatalkan.');
    if (confirmDelete) {
      const doubleConfirm = window.confirm('Konfirmasi Terakhir: Hapus permanen semua data?');
      if (doubleConfirm) {
        employeesData.forEach((item) => {
          if (item.id) {
            deleteDocumentNonBlocking(doc(db, 'employees', item.id));
          }
        });
        toast({ title: "Berhasil", description: "Seluruh data sedang diproses untuk dihapus." });
      }
    }
  };

  const resetForm = () => {
    setFormData({
      nik: '', nama: '', dept: '', jabatan: '', 
      absenTarget: '0', absenAktual: '0', absenAchieve: '100%',
      injuryTarget: '0', injuryAktual: '0', injuryAchieve: '100%',
      sapTarget: '0', sapAktual: '0', sapAchieve: '100%',
      p5mTarget: '0', p5mAktual: '0', p5mAchieve: '100%',
      coachingTarget: '0', coachingAktual: '0', coachingAchieve: '100%',
      pelanggaranTarget: '0', pelanggaranAktual: '0', pelanggaranAchieve: '100%',
      bmiTarget: 'Normal', bmiAktual: 'Normal', bmiAchieve: '100%',
      sportTarget: '12', sportAktual: '12', sportAchieve: '100%',
      smokeTarget: 'Tidak', smokeAktual: 'Tidak', smokeAchieve: '100%',
      catatanKejadian: '', catatanAchieve: '', catatanKeterangan: '',
      devPelatihan: '', devCoaching: '',
      bulan: '', tahun: ''
    });
  };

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
        backgroundColor: '#ffffff',
        windowWidth: 794, 
        windowHeight: 1123,
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Rapor_Safety_Health_${selectedReport.nik}_${selectedReport.bulan}_${selectedReport.tahun}.pdf`);
      
      toast({
        title: "Berhasil",
        description: "Rapor berhasil diunduh sebagai PDF.",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Gagal",
        description: "Gagal membuat file PDF.",
        variant: "destructive"
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const data = [
      EXCEL_HEADERS,
      ["12345", "Budi Santoso", "Produksi", "Operator", "0", "0", "100%", "0", "0", "100%", "5", "5", "100%", "4", "4", "100%", "2", "2", "100%", "0", "0", "100%", "Normal", "Normal", "100%", "12", "12", "100%", "Tidak", "Tidak", "100%", "Patuh Prosedur", "100%", "Bagus", "Safety Awareness", "Behavior Based Safety", "Januari", "2024"]
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template_Safety_Health");
    XLSX.writeFile(wb, "Template_Impor_HSE.xlsx");
    
    toast({
      title: "Berhasil",
      description: "Template Excel telah diunduh.",
    });
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const XLSX = await import('xlsx');
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];

        const rows = data.slice(1);
        
        let count = 0;
        rows.forEach((row) => {
          if (row.length === 0 || !row[0]) return;
          
          const mappedData: EmployeeSafety = {
            nik: String(row[0] || ''),
            nama: String(row[1] || ''),
            dept: String(row[2] || ''),
            jabatan: String(row[3] || ''),
            absenTarget: String(row[4] || '0'),
            absenAktual: String(row[5] || '0'),
            absenAchieve: String(row[6] || '100%'),
            injuryTarget: String(row[7] || '0'),
            injuryAktual: String(row[8] || '0'),
            injuryAchieve: String(row[9] || '100%'),
            sapTarget: String(row[10] || '0'),
            sapAktual: String(row[11] || '0'),
            sapAchieve: String(row[12] || '100%'),
            p5mTarget: String(row[13] || '0'),
            p5mAktual: String(row[14] || '0'),
            p5mAchieve: String(row[15] || '100%'),
            coachingTarget: String(row[16] || '0'),
            coachingAktual: String(row[17] || '0'),
            coachingAchieve: String(row[18] || '100%'),
            pelanggaranTarget: String(row[19] || '0'),
            pelanggaranAktual: String(row[20] || '0'),
            pelanggaranAchieve: String(row[21] || '100%'),
            bmiTarget: String(row[22] || 'Normal'),
            bmiAktual: String(row[23] || 'Normal'),
            bmiAchieve: String(row[24] || '100%'),
            sportTarget: String(row[25] || '12'),
            sportAktual: String(row[26] || '12'),
            sportAchieve: String(row[27] || '100%'),
            smokeTarget: String(row[28] || 'Tidak'),
            smokeAktual: String(row[29] || 'Tidak'),
            smokeAchieve: String(row[30] || '100%'),
            catatanKejadian: String(row[31] || ''),
            catatanAchieve: String(row[32] || ''),
            catatanKeterangan: String(row[33] || ''),
            devPelatihan: String(row[34] || ''),
            devCoaching: String(row[35] || ''),
            bulan: String(row[36] || ''),
            tahun: String(row[37] || '')
          };
          
          addDocumentNonBlocking(collection(db, 'employees'), mappedData);
          count++;
        });

        toast({
          title: "Impor Berhasil",
          description: `${count} data karyawan berhasil diimpor.`,
        });
      } catch (err) {
        console.error(err);
        toast({
          title: "Gagal Impor",
          description: "Terjadi kesalahan saat membaca file Excel.",
          variant: "destructive"
        });
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  const filteredData = (employeesData || []).filter(item => 
    item.nama.toLowerCase().includes(search.toLowerCase()) || 
    item.nik.includes(search)
  );

  return (
    <div className="space-y-6">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".xlsx, .xls" 
        onChange={handleImportExcel}
      />

      <div className="bg-white rounded-2xl shadow-sm border p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold font-headline text-primary uppercase tracking-tight">Manajemen Data HSE</h1>
          <p className="text-sm text-muted-foreground italic">Kelola indikator keselamatan dan kesehatan individu secara terpadu.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Cari NIK atau Nama..." 
              className="pl-10 w-[240px] rounded-xl" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              className="rounded-xl border-green-600 text-green-700 hover:bg-green-50 shadow-sm"
              onClick={handleDownloadTemplate}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" /> Template
            </Button>
            
            <Button 
              variant="outline" 
              className="rounded-xl shadow-sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
            >
              {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileUp className="h-4 w-4 mr-2" />}
              Impor
            </Button>

            <Button 
              variant="destructive" 
              className="rounded-xl font-bold shadow-sm"
              onClick={handleDeleteAll}
              disabled={isDataLoading || filteredData.length === 0}
            >
              <Trash2 className="h-4 w-4 mr-2" /> Hapus Semua
            </Button>

            <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="rounded-xl shadow-lg shadow-primary/20 font-bold">
                  <Plus className="h-4 w-4 mr-2" /> Tambah Data
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black uppercase tracking-tight">{formData.id ? 'Edit Rapor HSE' : 'Input Rapor HSE Baru'}</DialogTitle>
                  <DialogDescription>Masukkan detail performa K3L karyawan untuk periode terpilih.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-4">
                  {/* Section 1: Personal */}
                  <div className="space-y-4 md:col-span-12 border-b pb-6">
                    <h3 className="font-black text-primary flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs">1</span>
                      Personal Data
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2"><Label className="text-xs font-bold uppercase text-muted-foreground">NIK</Label><Input className="rounded-xl" value={formData.nik || ''} onChange={e => setFormData({...formData, nik: e.target.value})} /></div>
                      <div className="space-y-2"><Label className="text-xs font-bold uppercase text-muted-foreground">Nama</Label><Input className="rounded-xl" value={formData.nama || ''} onChange={e => setFormData({...formData, nama: e.target.value})} /></div>
                      <div className="space-y-2"><Label className="text-xs font-bold uppercase text-muted-foreground">Departemen</Label><Input className="rounded-xl" value={formData.dept || ''} onChange={e => setFormData({...formData, dept: e.target.value})} /></div>
                      <div className="space-y-2"><Label className="text-xs font-bold uppercase text-muted-foreground">Jabatan</Label><Input className="rounded-xl" value={formData.jabatan || ''} onChange={e => setFormData({...formData, jabatan: e.target.value})} /></div>
                    </div>
                  </div>

                  {/* Section 2: Lagging */}
                  <div className="md:col-span-12">
                     <h3 className="font-black text-accent flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs">2</span>
                      Lagging Indicator
                    </h3>
                  </div>

                  <div className="space-y-4 md:col-span-6 border rounded-2xl p-4 shadow-sm bg-accent/5 border-accent/10">
                    <h4 className="font-black text-xs uppercase text-accent/80 border-b border-accent/10 pb-2">Absen Sakit</h4>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Target</Label><Input className="rounded-lg h-9" value={formData.absenTarget || ''} onChange={e => setFormData({...formData, absenTarget: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Aktual</Label><Input className="rounded-lg h-9" value={formData.absenAktual || ''} onChange={e => setFormData({...formData, absenAktual: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Achieve</Label><Input className="rounded-lg h-9" value={formData.absenAchieve || ''} onChange={e => setFormData({...formData, absenAchieve: e.target.value})} /></div>
                    </div>
                  </div>

                  <div className="space-y-4 md:col-span-6 border rounded-2xl p-4 shadow-sm bg-accent/5 border-accent/10">
                    <h4 className="font-black text-xs uppercase text-accent/80 border-b border-accent/10 pb-2">Injury / Property Damage</h4>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Target</Label><Input className="rounded-lg h-9" value={formData.injuryTarget || ''} onChange={e => setFormData({...formData, injuryTarget: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Aktual</Label><Input className="rounded-lg h-9" value={formData.injuryAktual || ''} onChange={e => setFormData({...formData, injuryAktual: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Achieve</Label><Input className="rounded-lg h-9" value={formData.injuryAchieve || ''} onChange={e => setFormData({...formData, injuryAchieve: e.target.value})} /></div>
                    </div>
                  </div>

                  {/* Section 3: Leading Safety */}
                  <div className="md:col-span-12 pt-4">
                     <h3 className="font-black text-green-700 flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-xs">3</span>
                      Leading Safety
                    </h3>
                  </div>

                  <div className="md:col-span-12 grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                      { label: 'SAP', fields: ['sapTarget', 'sapAktual', 'sapAchieve'] },
                      { label: 'Mentor P5M', fields: ['p5mTarget', 'p5mAktual', 'p5mAchieve'] },
                      { label: 'Coaching Anak Asuh', fields: ['coachingTarget', 'coachingAktual', 'coachingAchieve'] },
                      { label: 'Pelanggaran', fields: ['pelanggaranTarget', 'pelanggaranAktual', 'pelanggaranAchieve'] }
                    ].map((sec, idx) => (
                      <div key={idx} className="space-y-4 border rounded-2xl p-4 bg-green-50/50 border-green-100 shadow-sm">
                        <h4 className="font-black text-xs text-green-800 border-b border-green-100 pb-2 uppercase">{sec.label}</h4>
                        <div className="space-y-3 pt-2">
                          {sec.fields.map(f => (
                            <div key={f} className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-green-700/60">{f.includes('Target') ? 'Target' : f.includes('Aktual') ? 'Aktual' : 'Achieve'}</Label>
                              <Input className="rounded-lg h-9" value={(formData as any)[f] || ''} onChange={e => setFormData({...formData, [f]: e.target.value})} />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Section 4: Leading Health */}
                  <div className="md:col-span-12 pt-4">
                     <h3 className="font-black text-blue-700 flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold">4</span>
                      Leading Health
                    </h3>
                  </div>

                  <div className="md:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { label: 'Body Mass', fields: ['bmiTarget', 'bmiAktual', 'bmiAchieve'] },
                      { label: 'Olah Raga', fields: ['sportTarget', 'sportAktual', 'sportAchieve'] },
                      { label: 'Merokok', fields: ['smokeTarget', 'smokeAktual', 'smokeAchieve'] }
                    ].map((sec, idx) => (
                      <div key={idx} className="space-y-4 border rounded-2xl p-4 bg-blue-50/50 border-blue-100 shadow-sm">
                        <h4 className="font-black text-xs text-blue-800 border-b border-blue-100 pb-2 uppercase">{sec.label}</h4>
                        <div className="space-y-3 pt-2">
                          {sec.fields.map(f => (
                            <div key={f} className="space-y-1">
                              <Label className="text-[10px] uppercase font-bold text-blue-700/60">{f.includes('Target') ? 'Target' : f.includes('Aktual') ? 'Aktual' : 'Achieve'}</Label>
                              <Input className="rounded-lg h-9" value={(formData as any)[f] || ''} onChange={e => setFormData({...formData, [f]: e.target.value})} />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Section 5: Safety Concern */}
                  <div className="md:col-span-6 pt-4">
                     <h3 className="font-black text-red-700 flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-xs">5</span>
                      Safety Concern
                    </h3>
                    <div className="space-y-4 border rounded-2xl p-4 bg-red-50/50 mt-4 border-red-100">
                      <h4 className="font-black text-xs text-red-800 border-b border-red-100 pb-2 uppercase">Catatan Kejadian</h4>
                      <div className="grid grid-cols-1 gap-3 pt-2">
                        <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Kejadian</Label><Input className="rounded-lg h-9" value={formData.catatanKejadian || ''} onChange={e => setFormData({...formData, catatanKejadian: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Achieve</Label><Input className="rounded-lg h-9" value={formData.catatanAchieve || ''} onChange={e => setFormData({...formData, catatanAchieve: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase font-bold">Keterangan</Label><Input className="rounded-lg h-9" value={formData.catatanKeterangan || ''} onChange={e => setFormData({...formData, catatanKeterangan: e.target.value})} /></div>
                      </div>
                    </div>
                  </div>

                  {/* Section 6: Rekomendasi */}
                  <div className="md:col-span-6 pt-4">
                     <h3 className="font-black text-indigo-700 flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs">6</span>
                      Rekomendasi
                    </h3>
                    <div className="grid grid-cols-1 gap-4 mt-4 p-4 border rounded-2xl bg-indigo-50/30 border-indigo-100">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase text-indigo-800/70">Pelatihan</Label>
                        <Input className="rounded-xl" value={formData.devPelatihan || ''} onChange={e => setFormData({...formData, devPelatihan: e.target.value})} placeholder="e.g. Training K3" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase text-indigo-800/70">Coaching</Label>
                        <Input className="rounded-xl" value={formData.devCoaching || ''} onChange={e => setFormData({...formData, devCoaching: e.target.value})} placeholder="e.g. Coaching Leadership" />
                      </div>
                    </div>
                  </div>

                  {/* Section 7: Waktu */}
                  <div className="space-y-4 md:col-span-12 pt-6 border-t mt-4">
                    <h3 className="font-black text-gray-700 flex items-center gap-2 text-base uppercase">
                      <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold">7</span>
                      Waktu Laporan
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase">Bulan</Label>
                        <Input className="rounded-xl" value={formData.bulan || ''} onChange={e => setFormData({...formData, bulan: e.target.value})} placeholder="e.g. Januari" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold uppercase">Tahun</Label>
                        <Input className="rounded-xl" value={formData.tahun || ''} onChange={e => setFormData({...formData, tahun: e.target.value})} placeholder="2024" />
                      </div>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" className="rounded-xl" onClick={() => setIsAddOpen(false)}>Batal</Button>
                  <Button className="rounded-xl font-bold px-8" onClick={handleSave}>Simpan Data</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-[4500px]">
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-b">
                <TableHead colSpan={4} className="text-center font-black text-primary border-r bg-primary/5 h-10 uppercase text-[10px]">Personal Data</TableHead>
                <TableHead colSpan={6} className="text-center font-black text-accent border-r bg-accent/5 h-10 uppercase text-[10px]">Lagging Indicator</TableHead>
                <TableHead colSpan={12} className="text-center font-black text-green-700 border-r bg-green-50 h-10 uppercase text-[10px]">Leading Safety</TableHead>
                <TableHead colSpan={9} className="text-center font-black text-blue-700 border-r bg-blue-50 h-10 uppercase text-[10px]">Leading Health</TableHead>
                <TableHead colSpan={3} className="text-center font-black text-red-700 border-r bg-red-50 h-10 uppercase text-[10px]">Safety Concern</TableHead>
                <TableHead colSpan={2} className="text-center font-black text-indigo-700 border-r bg-indigo-50 h-10 uppercase text-[10px]">Rekomendasi</TableHead>
                <TableHead colSpan={2} className="text-center font-black text-gray-600 border-r bg-gray-100 h-10 uppercase text-[10px]">Waktu</TableHead>
                <TableHead className="bg-muted/30 w-[120px]"></TableHead>
              </TableRow>
              
              <TableRow className="hover:bg-transparent border-b text-[9px] uppercase font-black tracking-widest">
                <TableHead colSpan={4} className="border-r"></TableHead>
                <TableHead colSpan={3} className="text-center border-r text-accent/80">Absen Sakit</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-accent/80">Injury / Property</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">SAP</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">P5M</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">Coaching</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">Pelanggaran</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-blue-700">Body Mass</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-blue-700">Olah Raga</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-blue-700">Merokok</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-red-700">Kejadian</TableHead>
                <TableHead colSpan={2} className="text-center border-r text-indigo-700">Detail</TableHead>
                <TableHead colSpan={2} className="text-center border-r text-gray-600"></TableHead>
                <TableHead></TableHead>
              </TableRow>

              <TableRow className="text-[9px] uppercase tracking-wider font-bold">
                <TableHead className="w-[80px]">NIK</TableHead>
                <TableHead className="w-[150px]">Nama</TableHead>
                <TableHead className="w-[100px]">Dept</TableHead>
                <TableHead className="w-[120px] border-r">Jabatan</TableHead>
                {/* Lagging */}
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                {/* Leading Safety */}
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                {/* Leading Health */}
                <TableHead className="w-[60px] text-center">Tgt</TableHead><TableHead className="w-[60px] text-center">Akt</TableHead><TableHead className="w-[60px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[60px] text-center">Tgt</TableHead><TableHead className="w-[60px] text-center">Akt</TableHead><TableHead className="w-[60px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[60px] text-center">Tgt</TableHead><TableHead className="w-[60px] text-center">Akt</TableHead><TableHead className="w-[60px] text-center border-r">Ach</TableHead>
                {/* Concerns */}
                <TableHead className="w-[100px] text-center">Kejadian</TableHead><TableHead className="w-[80px] text-center">Achieve</TableHead><TableHead className="w-[150px] text-center border-r">Keterangan</TableHead>
                <TableHead className="w-[150px] border-r">Pelatihan</TableHead><TableHead className="w-[150px] border-r">Coaching</TableHead>
                <TableHead className="w-[100px] border-r text-center">Bulan</TableHead><TableHead className="w-[80px] border-r text-center">Tahun</TableHead>
                <TableHead className="text-right pr-6">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isDataLoading ? (
                <TableRow><TableCell colSpan={42} className="h-32 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow><TableCell colSpan={42} className="h-32 text-center text-muted-foreground italic">Tidak ada data ditemukan.</TableCell></TableRow>
              ) : (
                filteredData.map((item) => (
                  <TableRow key={item.id} className="group hover:bg-muted/20 text-[11px] transition-colors">
                    <TableCell className="font-black text-primary">{item.nik}</TableCell>
                    <TableCell className="font-bold">{item.nama}</TableCell>
                    <TableCell className="text-gray-600 font-medium">{item.dept}</TableCell>
                    <TableCell className="text-muted-foreground border-r">{item.jabatan}</TableCell>
                    {/* Lagging */}
                    <TableCell className="text-center">{item.absenTarget}</TableCell><TableCell className="text-center">{item.absenAktual}</TableCell><TableCell className="text-center border-r font-black text-blue-600">{item.absenAchieve}</TableCell>
                    <TableCell className="text-center">{item.injuryTarget}</TableCell><TableCell className="text-center">{item.injuryAktual}</TableCell><TableCell className="text-center border-r font-black text-red-600">{item.injuryAchieve}</TableCell>
                    {/* Safety */}
                    <TableCell className="text-center">{item.sapTarget}</TableCell><TableCell className="text-center">{item.sapAktual}</TableCell><TableCell className="text-center border-r font-black text-green-700">{item.sapAchieve}</TableCell>
                    <TableCell className="text-center">{item.p5mTarget}</TableCell><TableCell className="text-center">{item.p5mAktual}</TableCell><TableCell className="text-center border-r font-black text-green-700">{item.p5mAchieve}</TableCell>
                    <TableCell className="text-center">{item.coachingTarget}</TableCell><TableCell className="text-center">{item.coachingAktual}</TableCell><TableCell className="text-center border-r font-black text-green-700">{item.coachingAchieve}</TableCell>
                    <TableCell className="text-center">{item.pelanggaranTarget}</TableCell><TableCell className="text-center">{item.pelanggaranAktual}</TableCell><TableCell className="text-center border-r font-black text-green-700">{item.pelanggaranAchieve}</TableCell>
                    {/* Health */}
                    <TableCell className="text-center">{item.bmiTarget}</TableCell><TableCell className="text-center">{item.bmiAktual}</TableCell><TableCell className="text-center border-r font-black text-blue-700">{item.bmiAchieve}</TableCell>
                    <TableCell className="text-center">{item.sportTarget}</TableCell><TableCell className="text-center">{item.sportAktual}</TableCell><TableCell className="text-center border-r font-black text-blue-700">{item.sportAchieve}</TableCell>
                    <TableCell className="text-center">{item.smokeTarget}</TableCell><TableCell className="text-center">{item.smokeAktual}</TableCell><TableCell className="text-center border-r font-black text-blue-700">{item.smokeAchieve}</TableCell>
                    {/* Misc */}
                    <TableCell className="text-center">{item.catatanKejadian || '-'}</TableCell><TableCell className="text-center">{item.catatanAchieve || '-'}</TableCell><TableCell className="text-center border-r">{item.catatanKeterangan || '-'}</TableCell>
                    <TableCell className="border-r italic">{item.devPelatihan || '-'}</TableCell><TableCell className="border-r italic">{item.devCoaching || '-'}</TableCell>
                    <TableCell className="border-r text-center">{item.bulan || '-'}</TableCell><TableCell className="border-r text-center font-black">{item.tahun || '-'}</TableCell>
                    <TableCell className="text-right pr-4">
                      <div className="flex justify-end space-x-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-primary hover:bg-primary/10 rounded-lg" 
                          onClick={() => { setSelectedReport(item); setIsReportOpen(true); }}
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 rounded-lg" onClick={() => { setFormData(item); setIsAddOpen(true); }}><Edit2 className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 rounded-lg" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent className="max-w-[850px] max-h-[95vh] overflow-auto p-0 border-none bg-transparent shadow-none">
          <DialogHeader className="sr-only">
            <DialogTitle>Pratinjau Rapor HSE Terpadu</DialogTitle>
            <DialogDescription>Template laporan performa kesehatan dan keselamatan kerja.</DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center bg-transparent">
            <div 
              ref={reportRef} 
              className="bg-white p-6 mx-auto w-[210mm] min-h-[297mm] shadow-2xl border-[4px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col"
              style={{ boxSizing: 'border-box' }}
            >
              {/* Header */}
              <div className="flex items-start justify-between border-b-4 border-primary pb-3 mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg overflow-hidden shrink-0">
                    {settingsData?.companyLogoUrl ? (
                      <img src={settingsData.companyLogoUrl} alt="Logo" className="w-full h-full object-cover" />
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
                  <p className="text-[11px] font-black uppercase text-muted-foreground italic">Periode: {selectedReport?.bulan} {selectedReport?.tahun}</p>
                </div>
              </div>

              {/* Personal */}
              <section className="mb-4">
                <h2 className="bg-primary/5 text-primary border-l-4 border-primary px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
                  <User className="w-4 h-4" /> DATA PERSONAL KARYAWAN
                </h2>
                <div className="grid grid-cols-2 gap-x-12 gap-y-1.5 px-6">
                  {[
                    { label: 'NIK', value: selectedReport?.nik },
                    { label: 'Departemen', value: selectedReport?.dept },
                    { label: 'Nama Lengkap', value: selectedReport?.nama },
                    { label: 'Jabatan', value: selectedReport?.jabatan }
                  ].map((d, i) => (
                    <div key={i} className="flex justify-between border-b border-dashed border-gray-200 py-1">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">{d.label}</span>
                      <span className="text-[11px] font-black">{d.value}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* KPI - Lagging & Safety */}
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
                            <TableHead className="text-center h-8 py-0">Target</TableHead>
                            <TableHead className="text-center h-8 py-0">Aktual</TableHead>
                            <TableHead className="text-center bg-accent/10 h-8 py-0">Ach</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody className="text-[10px] font-bold">
                          <TableRow className="h-8">
                            <TableCell className="text-left py-0 h-8">Absensi Sakit</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.absenTarget}</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.absenAktual}</TableCell>
                            <TableCell className="bg-accent/5 text-blue-600 py-0 h-8">{selectedReport?.absenAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-8">
                            <TableCell className="text-left py-0 h-8">Injury/Damage</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.injuryTarget}</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.injuryAktual}</TableCell>
                            <TableCell className="bg-accent/5 text-red-600 py-0 h-8">{selectedReport?.injuryAchieve}</TableCell>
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
                            <TableHead className="text-center h-8 py-0">Target</TableHead>
                            <TableHead className="text-center h-8 py-0">Aktual</TableHead>
                            <TableHead className="text-center bg-green-100/50 h-8 py-0">Ach</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody className="text-[10px] font-bold">
                          <TableRow className="h-8">
                            <TableCell className="text-left py-0 h-8">SAP</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.sapTarget}</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.sapAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport?.sapAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-8">
                            <TableCell className="text-left py-0 h-8">Mentor P5M</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.p5mTarget}</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.p5mAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport?.p5mAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-8">
                            <TableCell className="text-left py-0 h-8">Coaching Anak Asuh</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.coachingTarget}</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.coachingAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport?.coachingAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-8">
                            <TableCell className="text-left py-0 h-8">Pelanggaran</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.pelanggaranTarget}</TableCell>
                            <TableCell className="py-0 h-8">{selectedReport?.pelanggaranAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-8">{selectedReport?.pelanggaranAchieve}</TableCell>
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
                        <TableCell className="py-0 h-8">{selectedReport?.bmiTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport?.bmiAktual}</TableCell>
                        <TableCell className="bg-blue-50/50 text-blue-700 py-0 h-8 font-black">{selectedReport?.bmiAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8 flex items-center gap-2">
                          <Dumbbell className="w-3 h-3 text-blue-500" /> Olah Raga (Sesi)
                        </TableCell>
                        <TableCell className="py-0 h-8">{selectedReport?.sportTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport?.sportAktual}</TableCell>
                        <TableCell className="bg-blue-50/50 text-blue-700 py-0 h-8 font-black">{selectedReport?.sportAchieve}</TableCell>
                      </TableRow>
                      <TableRow className="h-8">
                        <TableCell className="text-left py-0 h-8 flex items-center gap-2">
                          <Cigarette className="w-3 h-3 text-blue-500" /> Bebas Rokok
                        </TableCell>
                        <TableCell className="py-0 h-8">{selectedReport?.smokeTarget}</TableCell>
                        <TableCell className="py-0 h-8">{selectedReport?.smokeAktual}</TableCell>
                        <TableCell className="bg-blue-50/50 text-blue-700 py-0 h-8 font-black">{selectedReport?.smokeAchieve}</TableCell>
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
                    <div className="min-h-[45px] text-[11px] italic font-bold leading-relaxed text-red-800/80">{selectedReport?.catatanKejadian || 'Periode ini nihil kejadian menonjol.'}</div>
                  </div>
                  <div className="col-span-4 text-right border-l pl-4 border-red-200">
                    <p className="text-[10px] font-black uppercase text-red-900 mb-1">Status Performa</p>
                    <div className="text-2xl font-black text-red-700 leading-none">{selectedReport?.catatanAchieve || '-'}</div>
                    <div className="mt-2">
                      <p className="text-[9px] font-bold text-red-900/40 uppercase">Analisis</p>
                      <p className="text-[10px] font-black truncate text-red-900">{selectedReport?.catatanKeterangan || '-'}</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Rekomendasi */}
              <section className="mb-4">
                <h2 className="bg-indigo-50 text-indigo-700 border-l-4 border-indigo-700 px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4" /> PROGRAM PENGEMBANGAN
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border border-indigo-100 bg-indigo-50/5 rounded-xl shadow-sm">
                    <p className="text-[10px] font-black uppercase text-indigo-900 mb-1">Focus Pelatihan</p>
                    <p className="text-[11px] font-bold text-indigo-800">{selectedReport?.devPelatihan || '-'}</p>
                  </div>
                  <div className="p-4 border border-indigo-100 bg-indigo-50/5 rounded-xl shadow-sm">
                    <p className="text-[10px] font-black uppercase text-indigo-900 mb-1">Sesi Coaching</p>
                    <p className="text-[11px] font-bold text-indigo-800">{selectedReport?.devCoaching || '-'}</p>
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
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-1">PJO / Project Manager</p>
                </div>
              </div>
              
              <div className="text-center mt-2 border-t pt-2 opacity-40">
                 <p className="text-[9px] font-black text-muted-foreground italic tracking-tight">E-Report generated automatically by HSE Guardian System | Print Date: {new Date().toLocaleDateString('id-ID')}</p>
              </div>
            </div>
          </div>
          
          <div className="mt-8 flex justify-center gap-6 pb-12">
            <Button variant="outline" size="lg" className="bg-white rounded-2xl shadow-md hover:bg-gray-50 px-10 font-bold" onClick={() => setIsReportOpen(false)}>
              Batal
            </Button>
            <Button 
              size="lg" 
              className="rounded-2xl shadow-xl shadow-primary/30 px-12 font-black uppercase tracking-widest" 
              onClick={handleDownloadPDF}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <Loader2 className="w-5 h-5 mr-3 animate-spin" />
              ) : (
                <Download className="w-5 h-5 mr-3" />
              )}
              {isDownloading ? "MEMPROSES..." : "UNDUH PDF"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
