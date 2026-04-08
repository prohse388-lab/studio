'use client';

import { useState, useRef, useMemo } from 'react';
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
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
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
  UserCheck,
  Users,
  HardHat,
  Database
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

type KategoriKaryawan = 'Staf' | 'Non Staf' | 'HSE Officer';

interface EmployeeSafety {
  id?: string;
  nik: string;
  nama: string;
  dept: string;
  jabatan: string;
  kategori: KategoriKaryawan;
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
  "NIK", "Nama", "Departemen", "Jabatan", "Kategori",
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
  const [activeTab, setActiveTab] = useState<KategoriKaryawan>('Staf');
  
  const [formData, setFormData] = useState<EmployeeSafety>({
    nik: '', nama: '', dept: '', jabatan: '', kategori: 'Staf',
    absenTarget: '0', absenAktual: '0', absenAchieve: '100%',
    injuryTarget: '0', injuryAktual: '0', injuryAchieve: '100%',
    sapTarget: '0', sapAktual: '0', sapAchieve: '100%',
    p5mTarget: '0', p5mAktual: '0', p5mAchieve: '100%',
    coachingTarget: '0', coachingAktual: '0', coachingAchieve: '100%',
    pelanggaranTarget: '0', pelanggaranAktual: '0', pelanggaranAchieve: '100%',
    bmiTarget: 'Normal', bmiAktual: '22', bmiAchieve: '100%',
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
      addDocumentNonBlocking(collection(db, 'employees'), { ...formData, kategori: activeTab });
      toast({ title: "Berhasil", description: `Data baru telah ditambahkan ke kategori ${activeTab}.` });
    }
    setIsAddOpen(false);
    resetForm();
  };

  const handleDelete = (id?: string) => {
    if (!id) return;
    const confirmDelete = window.confirm('Hapus data ini secara permanen?');
    if (confirmDelete) {
      deleteDocumentNonBlocking(doc(db, 'employees', id));
      toast({ title: "Terhapus", description: "Data telah dihapus." });
    }
  };

  const handleDeleteAllCategory = () => {
    const dataToDelete = filteredByCategory;
    if (dataToDelete.length === 0) {
      toast({ title: "Kosong", description: `Tidak ada data di kategori ${activeTab} untuk dihapus.` });
      return;
    }

    const confirmDelete = window.confirm(`PERINGATAN: Anda akan menghapus SELURUH data (${dataToDelete.length}) pada kategori ${activeTab}. Lanjutkan?`);
    if (confirmDelete) {
      dataToDelete.forEach(item => {
        if (item.id) deleteDocumentNonBlocking(doc(db, 'employees', item.id));
      });
      toast({ title: "Proses Hapus", description: `Menghapus seluruh data kategori ${activeTab}.` });
    }
  };

  const resetForm = () => {
    setFormData({
      nik: '', nama: '', dept: '', jabatan: '', kategori: activeTab,
      absenTarget: '0', absenAktual: '0', absenAchieve: '100%',
      injuryTarget: '0', injuryAktual: '0', injuryAchieve: '100%',
      sapTarget: '0', sapAktual: '0', sapAchieve: '100%',
      p5mTarget: '0', p5mAktual: '0', p5mAchieve: '100%',
      coachingTarget: '0', coachingAktual: '0', coachingAchieve: '100%',
      pelanggaranTarget: '0', pelanggaranAktual: '0', pelanggaranAchieve: '100%',
      bmiTarget: 'Normal', bmiAktual: '22', bmiAchieve: '100%',
      sportTarget: '12', sportAktual: '12', sportAchieve: '100%',
      smokeTarget: 'Tidak', smokeAktual: 'Tidak', smokeAchieve: '100%',
      catatanKejadian: '', catatanAchieve: '', catatanKeterangan: '',
      devPelatihan: '', devCoaching: '',
      bulan: '', tahun: ''
    });
  };

  const filteredByCategory = useMemo(() => {
    return (employeesData || []).filter(item => (item.kategori || 'Staf') === activeTab);
  }, [employeesData, activeTab]);

  const filteredData = useMemo(() => {
    return filteredByCategory.filter(item => 
      item.nama.toLowerCase().includes(search.toLowerCase()) || 
      item.nik.includes(search)
    );
  }, [filteredByCategory, search]);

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
      pdf.save(`Rapor_HSE_${selectedReport.nik}_${selectedReport.bulan}.pdf`);
      toast({ title: "Berhasil", description: "PDF berhasil diunduh." });
    } catch (error) {
      toast({ title: "Gagal", description: "Gagal membuat PDF.", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const data = [
      EXCEL_HEADERS,
      ["12345", "Budi Santoso", "Produksi", "Operator", "Staf", "0", "0", "100%", "0", "0", "100%", "5", "5", "100%", "4", "4", "100%", "2", "2", "100%", "0", "0", "100%", "Normal", "22", "100%", "12", "12", "100%", "Tidak", "Tidak", "100%", "Nihil", "100%", "-", "-", "-", "Januari", "2024"]
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, "Template_HSE_Guardian.xlsx");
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
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
        const rows = data.slice(1);
        let count = 0;
        rows.forEach((row) => {
          if (!row[0]) return;
          const mapped: EmployeeSafety = {
            nik: String(row[0] || ''),
            nama: String(row[1] || ''),
            dept: String(row[2] || ''),
            jabatan: String(row[3] || ''),
            kategori: (row[4] as KategoriKaryawan) || 'Staf',
            absenTarget: String(row[5] || '0'),
            absenAktual: String(row[6] || '0'),
            absenAchieve: String(row[7] || '100%'),
            injuryTarget: String(row[8] || '0'),
            injuryAktual: String(row[9] || '0'),
            injuryAchieve: String(row[10] || '100%'),
            sapTarget: String(row[11] || '0'),
            sapAktual: String(row[12] || '0'),
            sapAchieve: String(row[13] || '100%'),
            p5mTarget: String(row[14] || '0'),
            p5mAktual: String(row[15] || '0'),
            p5mAchieve: String(row[16] || '100%'),
            coachingTarget: String(row[17] || '0'),
            coachingAktual: String(row[18] || '0'),
            coachingAchieve: String(row[19] || '100%'),
            pelanggaranTarget: String(row[20] || '0'),
            pelanggaranAktual: String(row[21] || '0'),
            pelanggaranAchieve: String(row[22] || '100%'),
            bmiTarget: String(row[23] || 'Normal'),
            bmiAktual: String(row[24] || '22'),
            bmiAchieve: String(row[25] || '100%'),
            sportTarget: String(row[26] || '12'),
            sportAktual: String(row[27] || '12'),
            sportAchieve: String(row[28] || '100%'),
            smokeTarget: String(row[29] || 'Tidak'),
            smokeAktual: String(row[30] || 'Tidak'),
            smokeAchieve: String(row[31] || '100%'),
            catatanKejadian: String(row[32] || ''),
            catatanAchieve: String(row[33] || ''),
            catatanKeterangan: String(row[34] || ''),
            devPelatihan: String(row[35] || ''),
            devCoaching: String(row[36] || ''),
            bulan: String(row[37] || ''),
            tahun: String(row[38] || '')
          };
          addDocumentNonBlocking(collection(db, 'employees'), mapped);
          count++;
        });
        toast({ title: "Impor Berhasil", description: `${count} data berhasil diimpor.` });
      } catch (err) {
        toast({ title: "Gagal", description: "File tidak valid.", variant: "destructive" });
      } finally {
        setIsImporting(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6">
      <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx" onChange={handleImportExcel} />

      <div className="bg-white rounded-2xl shadow-sm border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black font-headline text-primary uppercase tracking-tight flex items-center gap-2">
            <Database className="h-6 w-6" /> Manajemen Data HSE
          </h1>
          <p className="text-sm text-muted-foreground italic font-medium">Kelola indikator keselamatan berdasarkan kategori peran karyawan.</p>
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
          <Button variant="outline" className="rounded-xl" onClick={handleDownloadTemplate}>
            <FileSpreadsheet className="h-4 w-4 mr-2" /> Template
          </Button>
          <Button variant="outline" className="rounded-xl" onClick={() => fileInputRef.current?.click()} disabled={isImporting}>
            {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileUp className="h-4 w-4 mr-2" />} Impor
          </Button>
          <Button variant="destructive" className="rounded-xl font-bold" onClick={handleDeleteAllCategory}>
            <Trash2 className="h-4 w-4 mr-2" /> Hapus Tab Ini
          </Button>
          <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="rounded-xl shadow-lg shadow-primary/20 font-bold">
                <Plus className="h-4 w-4 mr-2" /> Tambah Data {activeTab}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-black uppercase tracking-tight">Input Rapor HSE: {activeTab}</DialogTitle>
                <DialogDescription>Masukkan detail performa K3L untuk kategori {activeTab}.</DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-4">
                {/* Personal Section */}
                <div className="md:col-span-12 border-b pb-6">
                  <h3 className="font-black text-primary flex items-center gap-2 text-base uppercase mb-4">
                    <User className="h-4 w-4" /> Personal Data
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">NIK</Label><Input className="rounded-xl" value={formData.nik || ''} onChange={e => setFormData({...formData, nik: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">Nama</Label><Input className="rounded-xl" value={formData.nama || ''} onChange={e => setFormData({...formData, nama: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">Dept</Label><Input className="rounded-xl" value={formData.dept || ''} onChange={e => setFormData({...formData, dept: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">Jabatan</Label><Input className="rounded-xl" value={formData.jabatan || ''} onChange={e => setFormData({...formData, jabatan: e.target.value})} /></div>
                  </div>
                </div>

                {/* Lagging Section */}
                <div className="md:col-span-6 space-y-4 border rounded-2xl p-4 bg-accent/5 border-accent/10">
                  <h3 className="font-black text-accent flex items-center gap-2 text-xs uppercase border-b pb-2">
                    <Activity className="h-4 w-4" /> Lagging: Absen Sakit
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Target</Label><Input value={formData.absenTarget || ''} onChange={e => setFormData({...formData, absenTarget: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Aktual</Label><Input value={formData.absenAktual || ''} onChange={e => setFormData({...formData, absenAktual: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Achieve</Label><Input value={formData.absenAchieve || ''} onChange={e => setFormData({...formData, absenAchieve: e.target.value})} /></div>
                  </div>
                </div>

                <div className="md:col-span-6 space-y-4 border rounded-2xl p-4 bg-accent/5 border-accent/10">
                  <h3 className="font-black text-accent flex items-center gap-2 text-xs uppercase border-b pb-2">
                    <AlertTriangle className="h-4 w-4" /> Lagging: Injury/Damage
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Target</Label><Input value={formData.injuryTarget || ''} onChange={e => setFormData({...formData, injuryTarget: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Aktual</Label><Input value={formData.injuryAktual || ''} onChange={e => setFormData({...formData, injuryAktual: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Achieve</Label><Input value={formData.injuryAchieve || ''} onChange={e => setFormData({...formData, injuryAchieve: e.target.value})} /></div>
                  </div>
                </div>

                {/* Leading Safety Section */}
                <div className="md:col-span-12 pt-4">
                  <h3 className="font-black text-green-700 flex items-center gap-2 text-base uppercase mb-4">
                    <ShieldCheck className="h-4 w-4" /> Leading Safety
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {[
                      { label: 'SAP', fields: ['sapTarget', 'sapAktual', 'sapAchieve'] },
                      { label: 'P5M', fields: ['p5mTarget', 'p5mAktual', 'p5mAchieve'] },
                      { label: 'Coaching', fields: ['coachingTarget', 'coachingAktual', 'coachingAchieve'] },
                      { label: 'Pelanggaran', fields: ['pelanggaranTarget', 'pelanggaranAktual', 'pelanggaranAchieve'] }
                    ].map((sec, i) => (
                      <div key={i} className="border rounded-2xl p-4 bg-green-50/30 border-green-100">
                        <Label className="text-[11px] font-black uppercase text-green-800 mb-2 block">{sec.label}</Label>
                        <div className="space-y-2">
                          {sec.fields.map(f => (
                            <Input key={f} placeholder={f} className="h-8 text-xs" value={(formData as any)[f] || ''} onChange={e => setFormData({...formData, [f]: e.target.value})} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Leading Health Section */}
                <div className="md:col-span-12 pt-4">
                  <h3 className="font-black text-blue-700 flex items-center gap-2 text-base uppercase mb-4">
                    <HeartPulse className="h-4 w-4" /> Leading Health
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { label: 'Body Mass', fields: ['bmiTarget', 'bmiAktual', 'bmiAchieve'] },
                      { label: 'Olah Raga', fields: ['sportTarget', 'sportAktual', 'sportAchieve'] },
                      { label: 'Merokok', fields: ['smokeTarget', 'smokeAktual', 'smokeAchieve'] }
                    ].map((sec, i) => (
                      <div key={i} className="border rounded-2xl p-4 bg-blue-50/30 border-blue-100">
                        <Label className="text-[11px] font-black uppercase text-blue-800 mb-2 block">{sec.label}</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {sec.fields.map(f => (
                            <Input key={f} placeholder={f} className="h-8 text-xs" value={(formData as any)[f] || ''} onChange={e => setFormData({...formData, [f]: e.target.value})} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Safety Concern Section */}
                <div className="md:col-span-12 pt-4">
                  <h3 className="font-black text-red-700 flex items-center gap-2 text-base uppercase mb-4">
                    <AlertTriangle className="h-4 w-4" /> Safety Concern
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-2xl bg-red-50/20 border-red-100">
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Kejadian</Label><Input value={formData.catatanKejadian || ''} onChange={e => setFormData({...formData, catatanKejadian: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Achieve</Label><Input value={formData.catatanAchieve || ''} onChange={e => setFormData({...formData, catatanAchieve: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-[10px] font-bold">Keterangan</Label><Input value={formData.catatanKeterangan || ''} onChange={e => setFormData({...formData, catatanKeterangan: e.target.value})} /></div>
                  </div>
                </div>

                {/* Time Section */}
                <div className="md:col-span-12 pt-6 border-t mt-4 flex gap-4">
                  <div className="flex-1 space-y-2">
                    <Label className="text-xs font-bold">Bulan Pelaporan</Label>
                    <Input placeholder="e.g. Januari" value={formData.bulan || ''} onChange={e => setFormData({...formData, bulan: e.target.value})} />
                  </div>
                  <div className="flex-1 space-y-2">
                    <Label className="text-xs font-bold">Tahun Pelaporan</Label>
                    <Input placeholder="2024" value={formData.tahun || ''} onChange={e => setFormData({...formData, tahun: e.target.value})} />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Batal</Button>
                <Button className="font-bold px-10" onClick={handleSave}>Simpan Data {activeTab}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as KategoriKaryawan)} className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-14 bg-muted/50 p-1.5 rounded-2xl mb-6">
          <TabsTrigger value="Staf" className="rounded-xl font-black uppercase text-xs tracking-widest flex items-center gap-2">
            <Users className="h-4 w-4" /> Kategori Staf
          </TabsTrigger>
          <TabsTrigger value="Non Staf" className="rounded-xl font-black uppercase text-xs tracking-widest flex items-center gap-2">
            <HardHat className="h-4 w-4" /> Kategori Non Staf
          </TabsTrigger>
          <TabsTrigger value="HSE Officer" className="rounded-xl font-black uppercase text-xs tracking-widest flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> HSE Officer
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="min-w-[4000px]">
              <TableHeader className="bg-muted/30">
                <TableRow className="text-[10px] font-black uppercase border-b bg-muted/10">
                  <TableHead colSpan={4} className="text-center border-r text-primary">Info Karyawan</TableHead>
                  <TableHead colSpan={6} className="text-center border-r text-accent">Lagging Indicators</TableHead>
                  <TableHead colSpan={12} className="text-center border-r text-green-700">Leading Safety</TableHead>
                  <TableHead colSpan={9} className="text-center border-r text-blue-700">Leading Health</TableHead>
                  <TableHead colSpan={3} className="text-center border-r text-red-700">Concern</TableHead>
                  <TableHead colSpan={2} className="text-center border-r text-indigo-700">Waktu</TableHead>
                  <TableHead></TableHead>
                </TableRow>
                <TableRow className="text-[9px] font-bold uppercase">
                  <TableHead className="w-[100px]">NIK</TableHead>
                  <TableHead className="w-[200px]">Nama</TableHead>
                  <TableHead className="w-[120px]">Dept</TableHead>
                  <TableHead className="w-[150px] border-r">Jabatan</TableHead>
                  {/* Lagging */}
                  <TableHead colSpan={3} className="text-center border-r">Absen Sakit (T/A/%)</TableHead>
                  <TableHead colSpan={3} className="text-center border-r">Injury/Damage (T/A/%)</TableHead>
                  {/* Safety */}
                  <TableHead colSpan={3} className="text-center border-r">SAP</TableHead>
                  <TableHead colSpan={3} className="text-center border-r">P5M</TableHead>
                  <TableHead colSpan={3} className="text-center border-r">Coaching</TableHead>
                  <TableHead colSpan={3} className="text-center border-r">Pelanggaran</TableHead>
                  {/* Health */}
                  <TableHead colSpan={3} className="text-center border-r">Body Mass</TableHead>
                  <TableHead colSpan={3} className="text-center border-r">Olah Raga</TableHead>
                  <TableHead colSpan={3} className="text-center border-r">Merokok</TableHead>
                  {/* Concern */}
                  <TableHead className="w-[150px]">Kejadian</TableHead>
                  <TableHead className="w-[100px]">Achieve</TableHead>
                  <TableHead className="w-[200px] border-r">Keterangan</TableHead>
                  {/* Time */}
                  <TableHead className="w-[100px]">Bulan</TableHead>
                  <TableHead className="w-[100px] border-r">Tahun</TableHead>
                  <TableHead className="text-right pr-6">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isDataLoading ? (
                  <TableRow><TableCell colSpan={42} className="h-32 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : filteredData.length === 0 ? (
                  <TableRow><TableCell colSpan={42} className="h-32 text-center text-muted-foreground italic">Belum ada data untuk kategori {activeTab}.</TableCell></TableRow>
                ) : (
                  filteredData.map((item) => (
                    <TableRow key={item.id} className="text-[11px] group hover:bg-muted/10 transition-colors">
                      <TableCell className="font-black text-primary">{item.nik}</TableCell>
                      <TableCell className="font-bold">{item.nama}</TableCell>
                      <TableCell>{item.dept}</TableCell>
                      <TableCell className="border-r italic">{item.jabatan}</TableCell>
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
                      {/* Concern */}
                      <TableCell>{item.catatanKejadian || '-'}</TableCell>
                      <TableCell className="text-center font-bold">{item.catatanAchieve || '-'}</TableCell>
                      <TableCell className="border-r italic text-[10px]">{item.catatanKeterangan || '-'}</TableCell>
                      {/* Time */}
                      <TableCell className="text-center font-bold">{item.bulan}</TableCell>
                      <TableCell className="text-center font-black border-r">{item.tahun}</TableCell>
                      <TableCell className="text-right pr-4">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setSelectedReport(item); setIsReportOpen(true); }}><FileText className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => { setFormData(item); setIsAddOpen(true); }}><Edit2 className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Report Preview Dialog */}
      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent className="max-w-[850px] max-h-[95vh] overflow-auto p-0 border-none bg-transparent shadow-none">
          <div className="sr-only">
            <DialogHeader>
              <DialogTitle>Pratinjau Rapor HSE</DialogTitle>
              <DialogDescription>Tampilan dokumen rapor kinerja HSE karyawan</DialogDescription>
            </DialogHeader>
          </div>
          <div className="flex flex-col items-center p-6">
            <div 
              ref={reportRef} 
              className="bg-white p-8 mx-auto w-[210mm] min-h-[297mm] shadow-2xl border-[4px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col"
              style={{ boxSizing: 'border-box' }}
            >
              <div className="flex items-start justify-between border-b-4 border-primary pb-3 mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shrink-0">
                    <ShieldCheck className="w-10 h-10" />
                  </div>
                  <div>
                    <h1 className="text-xl font-black uppercase tracking-tight text-primary leading-tight">{settingsData?.companyName || 'HSE GUARDIAN'}</h1>
                    <p className="text-[10px] font-black text-muted-foreground uppercase italic tracking-widest">HSE Performance Report - Category: {selectedReport?.kategori}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="bg-primary text-white px-4 py-1.5 rounded-lg font-black text-xs uppercase tracking-widest mb-1 shadow-md">RAPOR KINERJA HSE</div>
                  <p className="text-[11px] font-black uppercase text-muted-foreground italic">Periode: {selectedReport?.bulan} {selectedReport?.tahun}</p>
                </div>
              </div>

              <section className="mb-6">
                <h2 className="bg-primary/5 text-primary border-l-4 border-primary px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <User className="w-4 h-4" /> DATA PERSONAL KARYAWAN
                </h2>
                <div className="grid grid-cols-2 gap-x-12 gap-y-2 px-6">
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">NIK</span><span className="text-[11px] font-black">{selectedReport?.nik}</span></div>
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Departemen</span><span className="text-[11px] font-black">{selectedReport?.dept}</span></div>
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Nama</span><span className="text-[11px] font-black">{selectedReport?.nama}</span></div>
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Jabatan</span><span className="text-[11px] font-black">{selectedReport?.jabatan}</span></div>
                </div>
              </section>

              <section className="mb-6 grid grid-cols-2 gap-6">
                <div>
                  <h3 className="text-[10px] font-black uppercase text-accent mb-2 tracking-widest flex items-center gap-1.5"><Target className="w-3 h-3" /> Lagging Indicators</h3>
                  <div className="border rounded-xl overflow-hidden shadow-sm">
                    <Table className="text-[10px]">
                      <TableHeader className="bg-accent/5"><TableRow className="h-8"><TableHead className="py-0 h-8">Kategori</TableHead><TableHead className="text-center py-0 h-8">Target</TableHead><TableHead className="text-center py-0 h-8">Aktual</TableHead><TableHead className="text-center py-0 h-8 bg-accent/10">Ach</TableHead></TableRow></TableHeader>
                      <TableBody className="font-bold">
                        <TableRow className="h-8"><TableCell className="py-0 h-8">Absensi Sakit</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.absenTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.absenAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-accent/5 text-blue-600">{selectedReport?.absenAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="py-0 h-8">Injury/Damage</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.injuryTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.injuryAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-accent/5 text-red-600">{selectedReport?.injuryAchieve}</TableCell></TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </div>
                <div>
                  <h3 className="text-[10px] font-black uppercase text-green-700 mb-2 tracking-widest flex items-center gap-1.5"><TrendingUp className="w-3 h-3" /> Leading Safety</h3>
                  <div className="border rounded-xl overflow-hidden shadow-sm">
                    <Table className="text-[10px]">
                      <TableHeader className="bg-green-50"><TableRow className="h-8"><TableHead className="py-0 h-8">Aktivitas</TableHead><TableHead className="text-center py-0 h-8">Target</TableHead><TableHead className="text-center py-0 h-8">Aktual</TableHead><TableHead className="text-center py-0 h-8 bg-green-100/50">Ach</TableHead></TableRow></TableHeader>
                      <TableBody className="font-bold">
                        <TableRow className="h-8"><TableCell className="py-0 h-8">SAP</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.sapTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.sapAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-green-700">{selectedReport?.sapAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="py-0 h-8">P5M</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.p5mTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.p5mAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-green-700">{selectedReport?.p5mAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="py-0 h-8">Coaching Anak Asuh</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.coachingTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.coachingAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-green-700">{selectedReport?.coachingAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="py-0 h-8">Pelanggaran</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.pelanggaranTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.pelanggaranAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-green-700">{selectedReport?.pelanggaranAchieve}</TableCell></TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </section>

              <section className="mb-6">
                <h2 className="bg-blue-50 text-blue-700 border-l-4 border-blue-700 px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <HeartPulse className="w-4 h-4" /> LEADING HEALTH INDICATOR
                </h2>
                <div className="border rounded-xl overflow-hidden shadow-sm">
                  <Table className="text-center text-[10px]">
                    <TableHeader className="bg-blue-100/30"><TableRow className="h-8"><TableHead className="py-0 h-8">Kategori Kesehatan</TableHead><TableHead className="text-center py-0 h-8">Target</TableHead><TableHead className="text-center py-0 h-8">Aktual</TableHead><TableHead className="text-center py-0 h-8 bg-blue-100/50">Achievement</TableHead></TableRow></TableHeader>
                    <TableBody className="font-bold">
                      <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4 flex items-center gap-2"><Scale className="w-3 h-3 text-blue-500" /> Body Mass Index (BMI)</TableCell><TableCell className="py-0 h-8">{selectedReport?.bmiTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.bmiAktual}</TableCell><TableCell className="bg-blue-50 text-blue-700 py-0 h-8">{selectedReport?.bmiAchieve}</TableCell></TableRow>
                      <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4 flex items-center gap-2"><Dumbbell className="w-3 h-3 text-blue-500" /> Olah Raga (Sesi)</TableCell><TableCell className="py-0 h-8">{selectedReport?.sportTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.sportAktual}</TableCell><TableCell className="bg-blue-50 text-blue-700 py-0 h-8">{selectedReport?.sportAchieve}</TableCell></TableRow>
                      <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4 flex items-center gap-2"><Cigarette className="w-3 h-3 text-blue-500" /> Bebas Rokok</TableCell><TableCell className="py-0 h-8">{selectedReport?.smokeTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.smokeAktual}</TableCell><TableCell className="bg-blue-50 text-blue-700 py-0 h-8">{selectedReport?.smokeAchieve}</TableCell></TableRow>
                    </TableBody>
                  </Table>
                </div>
              </section>

              <section className="mb-6">
                <h2 className="bg-red-50 text-red-700 border-l-4 border-red-700 px-3 py-1 font-black text-[11px] uppercase tracking-wider mb-3 flex items-center gap-2">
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

              <div className="mt-auto pt-8 border-t-2 grid grid-cols-3 gap-6 text-center">
                <div><p className="text-[10px] font-black uppercase mb-12 italic">Disusun Oleh:</p><p className="text-[11px] font-black underline">HSE Officer</p></div>
                <div><p className="text-[10px] font-black uppercase mb-12 italic">Diketahui:</p><p className="text-[11px] font-black underline">HSE Supervisor</p></div>
                <div><p className="text-[10px] font-black uppercase mb-12 italic">Disetujui:</p><p className="text-[11px] font-black underline">Project Manager</p></div>
              </div>
            </div>
            <div className="mt-6 flex gap-4">
              <Button variant="outline" size="lg" className="bg-white" onClick={() => setIsReportOpen(false)}>Batal</Button>
              <Button size="lg" onClick={handleDownloadPDF} disabled={isDownloading}>
                {isDownloading ? <Loader2 className="animate-spin mr-2" /> : <Download className="mr-2" />} Unduh PDF
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
