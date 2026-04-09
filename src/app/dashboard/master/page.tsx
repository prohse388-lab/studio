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
  Target,
  TrendingUp,
  FileUp,
  FileSpreadsheet,
  Scale,
  Dumbbell,
  Cigarette,
  HeartPulse,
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
  // Lagging
  absenTarget: string;
  absenAktual: string;
  absenAchieve: string;
  injuryTarget: string;
  injuryAktual: string;
  injuryAchieve: string;
  // Leading Safety
  yellowCardTarget: string;
  yellowCardAktual: string;
  yellowCardAchieve: string;
  sapTarget: string;
  sapAktual: string;
  sapAchieve: string;
  p5mTarget: string;
  p5mAktual: string;
  p5mAchieve: string;
  coachingTarget: string;
  coachingAktual: string;
  coachingAchieve: string;
  pelanggaranTarget: string;
  pelanggaranAktual: string;
  pelanggaranAchieve: string;
  // Leading Health
  bmiTarget: string;
  bmiAktual: string;
  bmiAchieve: string;
  sportTarget: string;
  sportAktual: string;
  sportAchieve: string;
  smokeTarget: string;
  smokeAktual: string;
  smokeAchieve: string;
  // Concern
  catatanKejadian: string;
  catatanAchieve: string;
  catatanKeterangan: string;
  // Dev
  devPelatihan: string;
  devCoaching: string;
  bulan: string;
  tahun: string;
}

const NON_STAF_HEADERS = [
  "NIK", "Nama", "Departemen", "Jabatan", 
  "Absen Target", "Absen Aktual", "Absen Achieve",
  "Target Injury/PD", "Aktual Injury/PD", "Achieve Injury/PD",
  "Target Yellow Card", "Aktual Yellow Card", "Achieve Yellow Card",
  "Target P5M", "Aktual P5M", "Achieve P5M",
  "Aktual Coaching", "Target Coaching", "Achieve Coaching",
  "Aktual Pelanggaran", "Target Pelanggaran", "Achieve Pelanggaran",
  "Aktual BMI", "Target BMI", "Achieve BMI",
  "Aktual Sport", "Target Sport", "Achieve Sport",
  "Aktual Smoke", "Target Smoke", "Achieve Smoke",
  "Kejadian", "Achieve Kejadian", "Keterangan Kejadian",
  "Pelatihan", "Coaching Development",
  "Bulan", "Tahun"
];

const GENERAL_HEADERS = [
  "NIK", "Nama", "Departemen", "Jabatan", "Kategori",
  "Absen Target", "Absen Aktual", "Absen Achieve",
  "Injury Target", "Injury Aktual", "Injury Achieve",
  "Yellow Card Target", "Yellow Card Aktual", "Yellow Card Achieve",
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
    yellowCardTarget: '0', yellowCardAktual: '0', yellowCardAchieve: '100%',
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
    const dataToSave = { ...formData, kategori: activeTab };
    if (formData.id) {
      updateDocumentNonBlocking(doc(db, 'employees', formData.id), dataToSave);
      toast({ title: "Berhasil", description: "Data berhasil diperbarui." });
    } else {
      addDocumentNonBlocking(collection(db, 'employees'), dataToSave);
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
    const confirmDelete = window.confirm(`PERINGATAN: Hapus SELURUH data (${dataToDelete.length}) pada kategori ${activeTab}?`);
    if (confirmDelete) {
      dataToDelete.forEach(item => {
        if (item.id) deleteDocumentNonBlocking(doc(db, 'employees', item.id));
      });
      toast({ title: "Selesai", description: `Data kategori ${activeTab} telah dibersihkan.` });
    }
  };

  const resetForm = () => {
    setFormData({
      nik: '', nama: '', dept: '', jabatan: '', kategori: activeTab,
      absenTarget: '0', absenAktual: '0', absenAchieve: '100%',
      injuryTarget: '0', injuryAktual: '0', injuryAchieve: '100%',
      yellowCardTarget: '0', yellowCardAktual: '0', yellowCardAchieve: '100%',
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
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true });
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, pdf.internal.pageSize.getWidth(), pdf.internal.pageSize.getHeight());
      pdf.save(`Rapor_HSE_${selectedReport.nik}.pdf`);
    } catch (error) {
      toast({ title: "Gagal", description: "Gagal membuat PDF.", variant: "destructive" });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const headers = activeTab === 'Non Staf' ? NON_STAF_HEADERS : GENERAL_HEADERS;
    const data = [headers];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, `Template_HSE_${activeTab}.xlsx`);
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
        
        rows.forEach((row) => {
          if (!row[0]) return;
          let mapped: EmployeeSafety;
          
          if (activeTab === 'Non Staf') {
            // Mapping spesifik 38 kolom Non Staf
            mapped = {
              nik: String(row[0] || ''),
              nama: String(row[1] || ''),
              dept: String(row[2] || ''),
              jabatan: String(row[3] || ''),
              kategori: 'Non Staf',
              absenTarget: String(row[4] || '0'),
              absenAktual: String(row[5] || '0'),
              absenAchieve: String(row[6] || '100%'),
              injuryTarget: String(row[7] || '0'),
              injuryAktual: String(row[8] || '0'),
              injuryAchieve: String(row[9] || '100%'),
              yellowCardTarget: String(row[10] || '0'),
              yellowCardAktual: String(row[11] || '0'),
              yellowCardAchieve: String(row[12] || '100%'),
              p5mTarget: String(row[13] || '0'),
              p5mAktual: String(row[14] || '0'),
              p5mAchieve: String(row[15] || '100%'),
              coachingAktual: String(row[16] || '0'),
              coachingTarget: String(row[17] || '0'),
              coachingAchieve: String(row[18] || '100%'),
              pelanggaranAktual: String(row[19] || '0'),
              pelanggaranTarget: String(row[20] || '0'),
              pelanggaranAchieve: String(row[21] || '100%'),
              bmiAktual: String(row[22] || '22'),
              bmiTarget: String(row[23] || 'Normal'),
              bmiAchieve: String(row[24] || '100%'),
              sportAktual: String(row[25] || '12'),
              sportTarget: String(row[26] || '12'),
              sportAchieve: String(row[27] || '100%'),
              smokeAktual: String(row[28] || 'Tidak'),
              smokeTarget: String(row[29] || 'Tidak'),
              smokeAchieve: String(row[30] || '100%'),
              catatanKejadian: String(row[31] || ''),
              catatanAchieve: String(row[32] || ''),
              catatanKeterangan: String(row[33] || ''),
              devPelatihan: String(row[34] || ''),
              devCoaching: String(row[35] || ''),
              bulan: String(row[36] || ''),
              tahun: String(row[37] || ''),
              sapTarget: '0', sapAktual: '0', sapAchieve: '100%' // Defaults for Non Staf
            };
          } else {
            // General mapping
            mapped = {
              nik: String(row[0] || ''),
              nama: String(row[1] || ''),
              dept: String(row[2] || ''),
              jabatan: String(row[3] || ''),
              kategori: (row[4] as KategoriKaryawan) || activeTab,
              absenTarget: String(row[5] || '0'),
              absenAktual: String(row[6] || '0'),
              absenAchieve: String(row[7] || '100%'),
              injuryTarget: String(row[8] || '0'),
              injuryAktual: String(row[9] || '0'),
              injuryAchieve: String(row[10] || '100%'),
              yellowCardTarget: String(row[11] || '0'),
              yellowCardAktual: String(row[12] || '0'),
              yellowCardAchieve: String(row[13] || '100%'),
              sapTarget: String(row[14] || '0'),
              sapAktual: String(row[15] || '0'),
              sapAchieve: String(row[16] || '100%'),
              p5mTarget: String(row[17] || '0'),
              p5mAktual: String(row[18] || '0'),
              p5mAchieve: String(row[19] || '100%'),
              coachingTarget: String(row[20] || '0'),
              coachingAktual: String(row[21] || '0'),
              coachingAchieve: String(row[22] || '100%'),
              pelanggaranTarget: String(row[23] || '0'),
              pelanggaranAktual: String(row[24] || '0'),
              pelanggaranAchieve: String(row[25] || '100%'),
              bmiTarget: String(row[26] || 'Normal'),
              bmiAktual: String(row[27] || '22'),
              bmiAchieve: String(row[28] || '100%'),
              sportTarget: String(row[29] || '12'),
              sportAktual: String(row[30] || '12'),
              sportAchieve: String(row[31] || '100%'),
              smokeTarget: String(row[32] || 'Tidak'),
              smokeAktual: String(row[33] || 'Tidak'),
              smokeAchieve: String(row[34] || '100%'),
              catatanKejadian: String(row[35] || ''),
              catatanAchieve: String(row[36] || ''),
              catatanKeterangan: String(row[37] || ''),
              devPelatihan: String(row[38] || ''),
              devCoaching: String(row[39] || ''),
              bulan: String(row[40] || ''),
              tahun: String(row[41] || '')
            };
          }
          addDocumentNonBlocking(collection(db, 'employees'), mapped);
        });
        toast({ title: "Selesai", description: `Impor data Excel untuk ${activeTab} berhasil.` });
      } catch (err) {
        toast({ title: "Gagal", description: "Format file tidak valid.", variant: "destructive" });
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
            <Trash2 className="h-4 w-4 mr-2" /> Hapus Tab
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
                <div className="md:col-span-12 border-b pb-6">
                  <h3 className="font-black text-primary flex items-center gap-2 text-base uppercase mb-4">
                    <User className="h-4 w-4" /> Personal Data
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">NIK</Label><Input className="rounded-xl" value={formData.nik} onChange={e => setFormData({...formData, nik: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">Nama</Label><Input className="rounded-xl" value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">Dept</Label><Input className="rounded-xl" value={formData.dept} onChange={e => setFormData({...formData, dept: e.target.value})} /></div>
                    <div className="space-y-2"><Label className="text-xs font-bold uppercase">Jabatan</Label><Input className="rounded-xl" value={formData.jabatan} onChange={e => setFormData({...formData, jabatan: e.target.value})} /></div>
                  </div>
                </div>

                <div className="md:col-span-12">
                  <h3 className="font-black text-accent flex items-center gap-2 text-base uppercase mb-4">
                    <Activity className="h-4 w-4" /> Lagging Indicators
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="border rounded-2xl p-4 bg-accent/5 border-accent/10">
                       <Label className="text-[11px] font-black uppercase text-accent mb-2 block">Absen Sakit</Label>
                       <div className="grid grid-cols-3 gap-2">
                         <Input placeholder="Target" value={formData.absenTarget} onChange={e => setFormData({...formData, absenTarget: e.target.value})} />
                         <Input placeholder="Aktual" value={formData.absenAktual} onChange={e => setFormData({...formData, absenAktual: e.target.value})} />
                         <Input placeholder="Achieve" value={formData.absenAchieve} onChange={e => setFormData({...formData, absenAchieve: e.target.value})} />
                       </div>
                    </div>
                    <div className="border rounded-2xl p-4 bg-accent/5 border-accent/10">
                       <Label className="text-[11px] font-black uppercase text-accent mb-2 block">Injury/Property Damage</Label>
                       <div className="grid grid-cols-3 gap-2">
                         <Input placeholder="Target" value={formData.injuryTarget} onChange={e => setFormData({...formData, injuryTarget: e.target.value})} />
                         <Input placeholder="Aktual" value={formData.injuryAktual} onChange={e => setFormData({...formData, injuryAktual: e.target.value})} />
                         <Input placeholder="Achieve" value={formData.injuryAchieve} onChange={e => setFormData({...formData, injuryAchieve: e.target.value})} />
                       </div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-12 pt-4">
                  <h3 className="font-black text-green-700 flex items-center gap-2 text-base uppercase mb-4">
                    <ShieldCheck className="h-4 w-4" /> Leading Safety
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    {[
                      { label: 'Yellow Card', fields: ['yellowCardTarget', 'yellowCardAktual', 'yellowCardAchieve'] },
                      ...(activeTab !== 'Non Staf' ? [{ label: 'SAP', fields: ['sapTarget', 'sapAktual', 'sapAchieve'] }] : []),
                      { label: 'P5M', fields: ['p5mTarget', 'p5mAktual', 'p5mAchieve'] },
                      { label: 'Coaching', fields: ['coachingTarget', 'coachingAktual', 'coachingAchieve'] },
                      { label: 'Pelanggaran', fields: ['pelanggaranTarget', 'pelanggaranAktual', 'pelanggaranAchieve'] }
                    ].map((sec, i) => (
                      <div key={i} className="border rounded-2xl p-4 bg-green-50/30 border-green-100">
                        <Label className="text-[11px] font-black uppercase text-green-800 mb-2 block">{sec.label}</Label>
                        <div className="space-y-2">
                          {sec.fields.map(f => (
                            <Input key={f} placeholder={f.includes('Target') ? 'Tgt' : f.includes('Aktual') ? 'Akt' : 'Ach'} className="h-8 text-xs" value={(formData as any)[f]} onChange={e => setFormData({...formData, [f]: e.target.value})} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-12 pt-4">
                  <h3 className="font-black text-blue-700 flex items-center gap-2 text-base uppercase mb-4">
                    <HeartPulse className="h-4 w-4" /> Leading Health
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { label: 'Body Mass Index', fields: ['bmiTarget', 'bmiAktual', 'bmiAchieve'] },
                      { label: 'Olah Raga', fields: ['sportTarget', 'sportAktual', 'sportAchieve'] },
                      { label: 'Merokok', fields: ['smokeTarget', 'smokeAktual', 'smokeAchieve'] }
                    ].map((sec, i) => (
                      <div key={i} className="border rounded-2xl p-4 bg-blue-50/30 border-blue-100">
                        <Label className="text-[11px] font-black uppercase text-blue-800 mb-2 block">{sec.label}</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {sec.fields.map(f => (
                            <Input key={f} placeholder={f.includes('Target') ? 'Tgt' : f.includes('Aktual') ? 'Akt' : 'Ach'} className="h-8 text-xs" value={(formData as any)[f]} onChange={e => setFormData({...formData, [f]: e.target.value})} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="md:col-span-12 pt-4">
                  <h3 className="font-black text-red-700 flex items-center gap-2 text-base uppercase mb-4">
                    <AlertTriangle className="h-4 w-4" /> Safety Concern & Development
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 border rounded-2xl bg-red-50/20 border-red-100">
                    <div className="space-y-4">
                      <div className="space-y-1"><Label className="text-[10px] font-bold">Kejadian</Label><Input value={formData.catatanKejadian} onChange={e => setFormData({...formData, catatanKejadian: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] font-bold">Achieve</Label><Input value={formData.catatanAchieve} onChange={e => setFormData({...formData, catatanAchieve: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] font-bold">Keterangan</Label><Input value={formData.catatanKeterangan} onChange={e => setFormData({...formData, catatanKeterangan: e.target.value})} /></div>
                    </div>
                    <div className="space-y-4">
                      <div className="space-y-1"><Label className="text-[10px] font-bold">Pelatihan</Label><Input value={formData.devPelatihan} onChange={e => setFormData({...formData, devPelatihan: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] font-bold">Coaching Development</Label><Input value={formData.devCoaching} onChange={e => setFormData({...formData, devCoaching: e.target.value})} /></div>
                      <div className="flex gap-4">
                        <div className="flex-1 space-y-1"><Label className="text-[10px] font-bold">Bulan</Label><Input value={formData.bulan} onChange={e => setFormData({...formData, bulan: e.target.value})} /></div>
                        <div className="flex-1 space-y-1"><Label className="text-[10px] font-bold">Tahun</Label><Input value={formData.tahun} onChange={e => setFormData({...formData, tahun: e.target.value})} /></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Batal</Button>
                <Button className="font-bold px-10" onClick={handleSave}>Simpan Data</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as KategoriKaryawan)} className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-14 bg-muted/50 p-1.5 rounded-2xl mb-6">
          <TabsTrigger value="Staf" className="rounded-xl font-black uppercase text-xs tracking-widest flex items-center gap-2"><Users className="h-4 w-4" /> Kategori Staf</TabsTrigger>
          <TabsTrigger value="Non Staf" className="rounded-xl font-black uppercase text-xs tracking-widest flex items-center gap-2"><HardHat className="h-4 w-4" /> Kategori Non Staf</TabsTrigger>
          <TabsTrigger value="HSE Officer" className="rounded-xl font-black uppercase text-xs tracking-widest flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> HSE Officer</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto relative scrollbar-thin scrollbar-thumb-muted-foreground/20 scrollbar-track-transparent">
            <Table className="min-w-[4000px]">
              <TableHeader className="bg-muted/30">
                {activeTab === 'Non Staf' ? (
                  // HEADER KHUSUS NON STAF (38 KOLOM + AKSI)
                  <TableRow className="text-[10px] font-black uppercase border-b bg-muted/10">
                    <TableHead className="w-[120px] border-r text-center sticky left-0 z-20 bg-muted/95 backdrop-blur-sm">0. Aksi</TableHead>
                    <TableHead className="w-[100px]">1. NIK</TableHead>
                    <TableHead className="w-[200px]">2. Nama</TableHead>
                    <TableHead className="w-[150px]">3. Departemen</TableHead>
                    <TableHead className="w-[150px] border-r">4. Jabatan</TableHead>
                    <TableHead className="w-[100px] text-center">5. AbsenTarget</TableHead>
                    <TableHead className="w-[100px] text-center">6. Absen Aktual</TableHead>
                    <TableHead className="w-[100px] text-center border-r">7. Absen Achieve</TableHead>
                    <TableHead className="w-[120px] text-center">8. Target Injury/PD</TableHead>
                    <TableHead className="w-[120px] text-center">9. Aktual Injury/PD</TableHead>
                    <TableHead className="w-[120px] text-center border-r">10. Achieve Injury/PD</TableHead>
                    <TableHead className="w-[120px] text-center">11. TargetYellow Card</TableHead>
                    <TableHead className="w-[120px] text-center">12. AktualYellow Card</TableHead>
                    <TableHead className="w-[120px] text-center border-r">13. Achieve Yellow Card</TableHead>
                    <TableHead className="w-[120px] text-center">14. TargetP5M</TableHead>
                    <TableHead className="w-[120px] text-center">15. AktualP5M</TableHead>
                    <TableHead className="w-[120px] text-center border-r">16. AchieveP5M</TableHead>
                    <TableHead className="w-[120px] text-center">17. AktualCoaching</TableHead>
                    <TableHead className="w-[120px] text-center">18. TargetCoaching</TableHead>
                    <TableHead className="w-[120px] text-center border-r">19. AchieveCoaching</TableHead>
                    <TableHead className="w-[120px] text-center">20. AktualPelanggaran</TableHead>
                    <TableHead className="w-[120px] text-center">21. TargetPelanggaran</TableHead>
                    <TableHead className="w-[120px] text-center border-r">22. AchievePelanggaran</TableHead>
                    <TableHead className="w-[120px] text-center">23. AktualBMI</TableHead>
                    <TableHead className="w-[120px] text-center">24. TargetBMI</TableHead>
                    <TableHead className="w-[120px] text-center border-r">25. AchieveBMI</TableHead>
                    <TableHead className="w-[120px] text-center">26. AktualSport</TableHead>
                    <TableHead className="w-[120px] text-center">27. TargetSport</TableHead>
                    <TableHead className="w-[120px] text-center border-r">28. AchieveSport</TableHead>
                    <TableHead className="w-[120px] text-center">29. AktualSmoke</TableHead>
                    <TableHead className="w-[120px] text-center">30. TargetSmoke</TableHead>
                    <TableHead className="w-[120px] text-center border-r">31. AchieveSmoke</TableHead>
                    <TableHead className="w-[150px]">32. Kejadian</TableHead>
                    <TableHead className="w-[100px] text-center">33. AchieveKejadian</TableHead>
                    <TableHead className="w-[200px] border-r">34. Keterangan Kejadian</TableHead>
                    <TableHead className="w-[150px]">35. Pelatihan</TableHead>
                    <TableHead className="w-[150px] border-r">36. coaching Development</TableHead>
                    <TableHead className="w-[100px] text-center">37. Bulan</TableHead>
                    <TableHead className="w-[100px] text-center">38. Tahun</TableHead>
                  </TableRow>
                ) : (
                  // HEADER GENERAL (STAF & HSE)
                  <>
                    <TableRow className="text-[10px] font-black uppercase border-b bg-muted/10">
                      <TableHead className="w-[120px] border-r text-center sticky left-0 z-20 bg-muted/95 backdrop-blur-sm">Aksi</TableHead>
                      <TableHead colSpan={4} className="text-center border-r text-primary">Info Karyawan</TableHead>
                      <TableHead colSpan={6} className="text-center border-r text-accent">Lagging Indicators</TableHead>
                      <TableHead colSpan={15} className="text-center border-r text-green-700">Leading Safety</TableHead>
                      <TableHead colSpan={9} className="text-center border-r text-blue-700">Leading Health</TableHead>
                      <TableHead colSpan={3} className="text-center border-r text-red-700">Safety Concern</TableHead>
                      <TableHead colSpan={2} className="text-center text-indigo-700">Waktu</TableHead>
                    </TableRow>
                    <TableRow className="text-[9px] font-bold uppercase">
                      <TableHead className="w-[120px] border-r text-center sticky left-0 z-20 bg-muted/95 backdrop-blur-sm">Kontrol</TableHead>
                      <TableHead className="w-[100px]">NIK</TableHead>
                      <TableHead className="w-[200px]">Nama</TableHead>
                      <TableHead className="w-[120px]">Departemen</TableHead>
                      <TableHead className="w-[150px] border-r">Jabatan</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Absen Sakit (T/A/%)</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Injury/Damage (T/A/%)</TableHead>
                      <TableHead colSpan={3} className="text-center border-r bg-green-50/50">Yellow Card</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">SAP</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">P5M</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Coaching</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Pelanggaran</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Body Mass</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Olah Raga</TableHead>
                      <TableHead colSpan={3} className="text-center border-r">Merokok</TableHead>
                      <TableHead className="w-[150px]">Kejadian</TableHead>
                      <TableHead className="w-[100px]">Achieve</TableHead>
                      <TableHead className="w-[200px] border-r">Keterangan</TableHead>
                      <TableHead className="w-[100px]">Bulan</TableHead>
                      <TableHead className="w-[100px]">Tahun</TableHead>
                    </TableRow>
                  </>
                )}
              </TableHeader>
              <TableBody>
                {isDataLoading ? (
                  <TableRow><TableCell colSpan={45} className="h-32 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : filteredData.length === 0 ? (
                  <TableRow><TableCell colSpan={45} className="h-32 text-center text-muted-foreground italic">Belum ada data untuk kategori {activeTab}.</TableCell></TableRow>
                ) : (
                  filteredData.map((item) => (
                    <TableRow key={item.id} className="text-[11px] group hover:bg-muted/10 transition-colors">
                      <TableCell className="border-r text-center bg-muted/5 group-hover:bg-muted/20 sticky left-0 z-10 transition-colors backdrop-blur-sm">
                        <div className="flex justify-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-white" onClick={() => { setSelectedReport(item); setIsReportOpen(true); }}><FileText className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600 hover:bg-white" onClick={() => { setFormData(item); setIsAddOpen(true); }}><Edit2 className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600 hover:bg-white" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                      
                      {activeTab === 'Non Staf' ? (
                        // DATA KHUSUS NON STAF
                        <>
                          <TableCell className="font-black text-primary">{item.nik}</TableCell>
                          <TableCell className="font-bold">{item.nama}</TableCell>
                          <TableCell>{item.dept}</TableCell>
                          <TableCell className="border-r italic">{item.jabatan}</TableCell>
                          <TableCell className="text-center">{item.absenTarget}</TableCell>
                          <TableCell className="text-center">{item.absenAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-600">{item.absenAchieve}</TableCell>
                          <TableCell className="text-center">{item.injuryTarget}</TableCell>
                          <TableCell className="text-center">{item.injuryAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-red-600">{item.injuryAchieve}</TableCell>
                          <TableCell className="text-center">{item.yellowCardTarget}</TableCell>
                          <TableCell className="text-center">{item.yellowCardAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.yellowCardAchieve}</TableCell>
                          <TableCell className="text-center">{item.p5mTarget}</TableCell>
                          <TableCell className="text-center">{item.p5mAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.p5mAchieve}</TableCell>
                          <TableCell className="text-center">{item.coachingAktual}</TableCell>
                          <TableCell className="text-center">{item.coachingTarget}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.coachingAchieve}</TableCell>
                          <TableCell className="text-center">{item.pelanggaranAktual}</TableCell>
                          <TableCell className="text-center">{item.pelanggaranTarget}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.pelanggaranAchieve}</TableCell>
                          <TableCell className="text-center">{item.bmiAktual}</TableCell>
                          <TableCell className="text-center">{item.bmiTarget}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-700">{item.bmiAchieve}</TableCell>
                          <TableCell className="text-center">{item.sportAktual}</TableCell>
                          <TableCell className="text-center">{item.sportTarget}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-700">{item.sportAchieve}</TableCell>
                          <TableCell className="text-center">{item.smokeAktual}</TableCell>
                          <TableCell className="text-center">{item.smokeTarget}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-700">{item.smokeAchieve}</TableCell>
                          <TableCell>{item.catatanKejadian || '-'}</TableCell>
                          <TableCell className="text-center font-bold">{item.catatanAchieve || '-'}</TableCell>
                          <TableCell className="border-r italic text-[10px]">{item.catatanKeterangan || '-'}</TableCell>
                          <TableCell>{item.devPelatihan || '-'}</TableCell>
                          <TableCell className="border-r">{item.devCoaching || '-'}</TableCell>
                          <TableCell className="text-center font-bold">{item.bulan}</TableCell>
                          <TableCell className="text-center font-black">{item.tahun}</TableCell>
                        </>
                      ) : (
                        // DATA GENERAL (STAF & HSE)
                        <>
                          <TableCell className="font-black text-primary">{item.nik}</TableCell>
                          <TableCell className="font-bold">{item.nama}</TableCell>
                          <TableCell>{item.dept}</TableCell>
                          <TableCell className="border-r italic">{item.jabatan}</TableCell>
                          <TableCell className="text-center">{item.absenTarget}</TableCell>
                          <TableCell className="text-center">{item.absenAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-600">{item.absenAchieve}</TableCell>
                          <TableCell className="text-center">{item.injuryTarget}</TableCell>
                          <TableCell className="text-center">{item.injuryAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-red-600">{item.injuryAchieve}</TableCell>
                          <TableCell className="text-center bg-green-50/20">{item.yellowCardTarget}</TableCell>
                          <TableCell className="text-center bg-green-50/20">{item.yellowCardAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700 bg-green-50/20">{item.yellowCardAchieve}</TableCell>
                          <TableCell className="text-center">{item.sapTarget}</TableCell>
                          <TableCell className="text-center">{item.sapAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.sapAchieve}</TableCell>
                          <TableCell className="text-center">{item.p5mTarget}</TableCell>
                          <TableCell className="text-center">{item.p5mAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.p5mAchieve}</TableCell>
                          <TableCell className="text-center">{item.coachingTarget}</TableCell>
                          <TableCell className="text-center">{item.coachingAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.coachingAchieve}</TableCell>
                          <TableCell className="text-center">{item.pelanggaranTarget}</TableCell>
                          <TableCell className="text-center">{item.pelanggaranAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-green-700">{item.pelanggaranAchieve}</TableCell>
                          <TableCell className="text-center">{item.bmiTarget}</TableCell>
                          <TableCell className="text-center">{item.bmiAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-700">{item.bmiAchieve}</TableCell>
                          <TableCell className="text-center">{item.sportTarget}</TableCell>
                          <TableCell className="text-center">{item.sportAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-700">{item.sportAchieve}</TableCell>
                          <TableCell className="text-center">{item.smokeTarget}</TableCell>
                          <TableCell className="text-center">{item.smokeAktual}</TableCell>
                          <TableCell className="text-center border-r font-black text-blue-700">{item.smokeAchieve}</TableCell>
                          <TableCell>{item.catatanKejadian || '-'}</TableCell>
                          <TableCell className="text-center font-bold">{item.catatanAchieve || '-'}</TableCell>
                          <TableCell className="border-r italic text-[10px]">{item.catatanKeterangan || '-'}</TableCell>
                          <TableCell className="text-center font-bold">{item.bulan}</TableCell>
                          <TableCell className="text-center font-black">{item.tahun}</TableCell>
                        </>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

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
                      <TableHeader className="bg-accent/5"><TableRow className="h-8"><TableHead className="py-0 h-8">Kategori</TableHead><TableHead className="text-center py-0 h-8">Tgt</TableHead><TableHead className="text-center py-0 h-8">Akt</TableHead><TableHead className="text-center py-0 h-8 bg-accent/10">Ach</TableHead></TableRow></TableHeader>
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
                      <TableHeader className="bg-green-50"><TableRow className="h-8"><TableHead className="py-0 h-8">Aktivitas</TableHead><TableHead className="text-center py-0 h-8">Tgt</TableHead><TableHead className="text-center py-0 h-8">Akt</TableHead><TableHead className="text-center py-0 h-8 bg-green-100/50">Ach</TableHead></TableRow></TableHeader>
                      <TableBody className="font-bold">
                        <TableRow className="h-8"><TableCell className="py-0 h-8">Yellow Card</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.yellowCardTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.yellowCardAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-green-700">{selectedReport?.yellowCardAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="py-0 h-8">P5M</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.p5mTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.p5mAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-green-700">{selectedReport?.p5mAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="py-0 h-8">Pelanggaran</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.pelanggaranTarget}</TableCell><TableCell className="text-center py-0 h-8">{selectedReport?.pelanggaranAktual}</TableCell><TableCell className="text-center py-0 h-8 bg-green-50 text-red-700">{selectedReport?.pelanggaranAchieve}</TableCell></TableRow>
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
