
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
  ClipboardList,
  Target,
  TrendingUp,
  FileUp,
  FileSpreadsheet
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

  const handleDelete = (id: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
    deleteDocumentNonBlocking(doc(db, 'employees', id));
    toast({ title: "Terhapus", description: "Data telah dihapus." });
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
      pdf.save(`Rapor_Safety_${selectedReport.nik}_${selectedReport.bulan}_${selectedReport.tahun}.pdf`);
      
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
      ["12345", "Budi Santoso", "Produksi", "Operator", "0", "0", "100%", "0", "0", "100%", "5", "5", "100%", "4", "4", "100%", "2", "2", "100%", "0", "0", "100%", "Patuh Prosedur", "100%", "Bagus", "Safety Awareness", "Behavior Based Safety", "Januari", "2024"]
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template_Safety");
    XLSX.writeFile(wb, "Template_Impor_Safety.xlsx");
    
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

        // Hapus header
        const rows = data.slice(1);
        
        let count = 0;
        rows.forEach((row) => {
          if (row.length === 0 || !row[0]) return; // Skip baris kosong
          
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
            catatanKejadian: String(row[22] || ''),
            catatanAchieve: String(row[23] || ''),
            catatanKeterangan: String(row[24] || ''),
            devPelatihan: String(row[25] || ''),
            devCoaching: String(row[26] || ''),
            bulan: String(row[27] || ''),
            tahun: String(row[28] || '')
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
      {/* Hidden file input for Excel import */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".xlsx, .xls" 
        onChange={handleImportExcel}
      />

      {/* Search and Action Bar */}
      <div className="bg-white rounded-2xl shadow-sm border p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold font-headline">Manajemen Data Safety</h1>
          <p className="text-sm text-muted-foreground">Kelola profil dan indikator keselamatan kerja individu</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Cari NIK atau Nama..." 
              className="pl-10 w-[240px]" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              className="rounded-xl border-green-600 text-green-700 hover:bg-green-50"
              onClick={handleDownloadTemplate}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" /> Template
            </Button>
            
            <Button 
              variant="outline" 
              className="rounded-xl"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
            >
              {isImporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileUp className="h-4 w-4 mr-2" />}
              Impor
            </Button>

            <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="rounded-xl shadow-lg shadow-primary/20">
                  <Plus className="h-4 w-4 mr-2" /> Tambah Data
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">{formData.id ? 'Edit Data Rapor' : 'Tambah Rapor Safety'}</DialogTitle>
                  <DialogDescription>Masukkan data performa K3 karyawan untuk periode pelaporan tertentu.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-4">
                  {/* Personal Section */}
                  <div className="space-y-4 md:col-span-12 border-b pb-4">
                    <h3 className="font-bold text-primary flex items-center gap-2 text-base">
                      <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">1</span>
                      Personal Data
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="space-y-2"><Label>NIK</Label><Input value={formData.nik} onChange={e => setFormData({...formData, nik: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Nama</Label><Input value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Departemen</Label><Input value={formData.dept} onChange={e => setFormData({...formData, dept: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Jabatan</Label><Input value={formData.jabatan} onChange={e => setFormData({...formData, jabatan: e.target.value})} /></div>
                    </div>
                  </div>

                  <div className="md:col-span-12">
                     <h3 className="font-bold text-accent flex items-center gap-2 text-base">
                      <span className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs font-bold">2</span>
                      Lagging Indicator
                    </h3>
                  </div>

                  {/* Absen Sakit */}
                  <div className="space-y-4 md:col-span-6 border rounded-xl p-4">
                    <h4 className="font-semibold text-sm text-accent/80 border-b pb-2">Absen Sakit</h4>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Target</Label><Input value={formData.absenTarget} onChange={e => setFormData({...formData, absenTarget: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Aktual</Label><Input value={formData.absenAktual} onChange={e => setFormData({...formData, absenAktual: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.absenAchieve} onChange={e => setFormData({...formData, absenAchieve: e.target.value})} /></div>
                    </div>
                  </div>

                  {/* Injury */}
                  <div className="space-y-4 md:col-span-6 border rounded-xl p-4">
                    <h4 className="font-semibold text-sm text-accent/80 border-b pb-2">Injury / Property Damage</h4>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Target</Label><Input value={formData.injuryTarget} onChange={e => setFormData({...formData, injuryTarget: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Aktual</Label><Input value={formData.injuryAktual} onChange={e => setFormData({...formData, injuryAktual: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.injuryAchieve} onChange={e => setFormData({...formData, injuryAchieve: e.target.value})} /></div>
                    </div>
                  </div>

                  <div className="md:col-span-12 pt-4">
                     <h3 className="font-bold text-green-700 flex items-center gap-2 text-base">
                      <span className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-xs font-bold">3</span>
                      Leading Safety
                    </h3>
                  </div>

                  <div className="md:col-span-12 grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-4 border rounded-xl p-4 bg-green-50/30">
                      <h4 className="font-semibold text-xs text-green-800 border-b pb-2">SAP</h4>
                      <div className="space-y-3 pt-2">
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Target</Label><Input value={formData.sapTarget} onChange={e => setFormData({...formData, sapTarget: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Aktual</Label><Input value={formData.sapAktual} onChange={e => setFormData({...formData, sapAktual: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.sapAchieve} onChange={e => setFormData({...formData, sapAchieve: e.target.value})} /></div>
                      </div>
                    </div>
                    <div className="space-y-4 border rounded-xl p-4 bg-green-50/30">
                      <h4 className="font-semibold text-xs text-green-800 border-b pb-2">Narasumber P5M</h4>
                      <div className="space-y-3 pt-2">
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Target</Label><Input value={formData.p5mTarget} onChange={e => setFormData({...formData, p5mTarget: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Aktual</Label><Input value={formData.p5mAktual} onChange={e => setFormData({...formData, p5mAktual: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.p5mAchieve} onChange={e => setFormData({...formData, p5mAchieve: e.target.value})} /></div>
                      </div>
                    </div>
                    <div className="space-y-4 border rounded-xl p-4 bg-green-50/30">
                      <h4 className="font-semibold text-xs text-green-800 border-b pb-2">Coaching Anak Asuh</h4>
                      <div className="space-y-3 pt-2">
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Target</Label><Input value={formData.coachingTarget} onChange={e => setFormData({...formData, coachingTarget: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Aktual</Label><Input value={formData.coachingAktual} onChange={e => setFormData({...formData, coachingAktual: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.coachingAchieve} onChange={e => setFormData({...formData, coachingAchieve: e.target.value})} /></div>
                      </div>
                    </div>
                    <div className="space-y-4 border rounded-xl p-4 bg-green-50/30">
                      <h4 className="font-semibold text-xs text-green-800 border-b pb-2">Pelanggaran</h4>
                      <div className="space-y-3 pt-2">
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Target</Label><Input value={formData.pelanggaranTarget} onChange={e => setFormData({...formData, pelanggaranTarget: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Aktual</Label><Input value={formData.pelanggaranAktual} onChange={e => setFormData({...formData, pelanggaranAktual: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.pelanggaranAchieve} onChange={e => setFormData({...formData, pelanggaranAchieve: e.target.value})} /></div>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-6 pt-4">
                     <h3 className="font-bold text-red-700 flex items-center gap-2 text-base">
                      <span className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-xs font-bold">4</span>
                      Safety Concern
                    </h3>
                    <div className="space-y-4 border rounded-xl p-4 bg-red-50/30 mt-4">
                      <h4 className="font-semibold text-xs text-red-800 border-b pb-2">Catatan Kejadian</h4>
                      <div className="grid grid-cols-1 gap-3 pt-2">
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Kejadian</Label><Input value={formData.catatanKejadian} onChange={e => setFormData({...formData, catatanKejadian: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.catatanAchieve} onChange={e => setFormData({...formData, catatanAchieve: e.target.value})} /></div>
                        <div className="space-y-1"><Label className="text-[10px] uppercase">Keterangan</Label><Input value={formData.catatanKeterangan} onChange={e => setFormData({...formData, catatanKeterangan: e.target.value})} /></div>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-6 pt-4">
                     <h3 className="font-bold text-blue-700 flex items-center gap-2 text-base">
                      <span className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold">5</span>
                      Rekomendasi Pengembangan
                    </h3>
                    <div className="grid grid-cols-1 gap-4 mt-4">
                      <div className="space-y-2">
                        <Label>Pelatihan</Label>
                        <Input value={formData.devPelatihan} onChange={e => setFormData({...formData, devPelatihan: e.target.value})} placeholder="e.g. Training K3" />
                      </div>
                      <div className="space-y-2">
                        <Label>Coaching</Label>
                        <Input value={formData.devCoaching} onChange={e => setFormData({...formData, devCoaching: e.target.value})} placeholder="e.g. Coaching Leadership" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 md:col-span-12 pt-4 border-t mt-4">
                    <h3 className="font-bold text-gray-700 flex items-center gap-2 text-base">
                      <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold">6</span>
                      Waktu Laporan
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Bulan</Label>
                        <Input value={formData.bulan} onChange={e => setFormData({...formData, bulan: e.target.value})} placeholder="e.g. Januari" />
                      </div>
                      <div className="space-y-2">
                        <Label>Tahun</Label>
                        <Input value={formData.tahun} onChange={e => setFormData({...formData, tahun: e.target.value})} placeholder="2024" />
                      </div>
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddOpen(false)}>Batal</Button>
                  <Button onClick={handleSave}>Simpan Data</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-[3200px]">
            <TableHeader className="bg-muted/30">
              <TableRow className="hover:bg-transparent border-b">
                <TableHead colSpan={4} className="text-center font-bold text-primary border-r bg-primary/5 h-10">Personal Data</TableHead>
                <TableHead colSpan={6} className="text-center font-bold text-accent border-r bg-accent/5 h-10">Lagging Indicator</TableHead>
                <TableHead colSpan={12} className="text-center font-bold text-green-700 border-r bg-green-50 h-10">Leading Safety</TableHead>
                <TableHead colSpan={3} className="text-center font-bold text-red-700 border-r bg-red-50 h-10">Safety Concern</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-blue-700 border-r bg-blue-50 h-10">Rekomendasi Pengembangan</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-gray-600 border-r bg-gray-100 h-10">Waktu Laporan</TableHead>
                <TableHead className="bg-muted/30 w-[120px]"></TableHead>
              </TableRow>
              
              <TableRow className="hover:bg-transparent border-b text-[10px] uppercase font-semibold">
                <TableHead colSpan={4} className="border-r"></TableHead>
                <TableHead colSpan={3} className="text-center border-r text-accent/80">Absen Sakit</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-accent/80">Injury / Property Damage</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">SAP</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">Narasumber P5M</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">Coaching Anak Asuh</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-green-700">Pelanggaran</TableHead>
                <TableHead colSpan={3} className="text-center border-r text-red-700">Catatan Kejadian</TableHead>
                <TableHead className="text-center border-r text-blue-700">Pelatihan</TableHead>
                <TableHead className="text-center border-r text-blue-700">Coaching</TableHead>
                <TableHead className="text-center border-r text-gray-600">Bulan</TableHead>
                <TableHead className="text-center border-r text-gray-600">Tahun</TableHead>
                <TableHead></TableHead>
              </TableRow>

              <TableRow className="text-[9px] uppercase tracking-wider font-bold">
                <TableHead className="w-[80px]">NIK</TableHead>
                <TableHead className="w-[150px]">Nama</TableHead>
                <TableHead className="w-[100px]">Dept</TableHead>
                <TableHead className="w-[120px] border-r">Jabatan</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead><TableHead className="w-[50px] text-center">Akt</TableHead><TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[100px] text-center">Kejadian</TableHead><TableHead className="w-[80px] text-center">Achieve</TableHead><TableHead className="w-[150px] text-center border-r">Keterangan</TableHead>
                <TableHead className="w-[150px] border-r">Detail</TableHead><TableHead className="w-[150px] border-r">Detail</TableHead>
                <TableHead className="w-[100px] border-r text-center">Bulan</TableHead><TableHead className="w-[80px] border-r text-center">Tahun</TableHead>
                <TableHead className="text-right pr-6">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isDataLoading ? (
                <TableRow><TableCell colSpan={33} className="h-32 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow><TableCell colSpan={33} className="h-32 text-center text-muted-foreground">Tidak ada data ditemukan.</TableCell></TableRow>
              ) : (
                filteredData.map((item) => (
                  <TableRow key={item.id} className="group hover:bg-muted/20 text-[11px]">
                    <TableCell className="font-medium text-primary">{item.nik}</TableCell>
                    <TableCell className="font-semibold">{item.nama}</TableCell>
                    <TableCell className="text-gray-600">{item.dept}</TableCell>
                    <TableCell className="text-muted-foreground border-r">{item.jabatan}</TableCell>
                    <TableCell className="text-center">{item.absenTarget}</TableCell><TableCell className="text-center">{item.absenAktual}</TableCell><TableCell className="text-center border-r font-bold text-blue-600">{item.absenAchieve}</TableCell>
                    <TableCell className="text-center">{item.injuryTarget}</TableCell><TableCell className="text-center">{item.injuryAktual}</TableCell><TableCell className="text-center border-r font-bold text-accent">{item.injuryAchieve}</TableCell>
                    <TableCell className="text-center">{item.sapTarget}</TableCell><TableCell className="text-center">{item.sapAktual}</TableCell><TableCell className="text-center border-r font-bold text-green-700">{item.sapAchieve}</TableCell>
                    <TableCell className="text-center">{item.p5mTarget}</TableCell><TableCell className="text-center">{item.p5mAktual}</TableCell><TableCell className="text-center border-r font-bold text-green-700">{item.p5mAchieve}</TableCell>
                    <TableCell className="text-center">{item.coachingTarget}</TableCell><TableCell className="text-center">{item.coachingAktual}</TableCell><TableCell className="text-center border-r font-bold text-green-700">{item.coachingAchieve}</TableCell>
                    <TableCell className="text-center">{item.pelanggaranTarget}</TableCell><TableCell className="text-center">{item.pelanggaranAktual}</TableCell><TableCell className="text-center border-r font-bold text-green-700">{item.pelanggaranAchieve}</TableCell>
                    <TableCell className="text-center">{item.catatanKejadian || '-'}</TableCell><TableCell className="text-center">{item.catatanAchieve || '-'}</TableCell><TableCell className="text-center border-r">{item.catatanKeterangan || '-'}</TableCell>
                    <TableCell className="border-r italic">{item.devPelatihan || '-'}</TableCell><TableCell className="border-r italic">{item.devCoaching || '-'}</TableCell>
                    <TableCell className="border-r text-center">{item.bulan || '-'}</TableCell><TableCell className="border-r text-center font-medium">{item.tahun || '-'}</TableCell>
                    <TableCell className="text-right pr-4">
                      <div className="flex justify-end space-x-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 text-primary hover:bg-primary/10" 
                          onClick={() => { setSelectedReport(item); setIsReportOpen(true); }}
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-600" onClick={() => { setFormData(item); setIsAddOpen(true); }}><Edit2 className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600" onClick={() => handleDelete(item.id!)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
            <DialogTitle>Pratinjau Rapor Kinerja K3</DialogTitle>
            <DialogDescription>Halaman pratinjau untuk laporan kinerja kesehatan dan keselamatan kerja karyawan.</DialogDescription>
          </DialogHeader>
          
          <div className="flex flex-col items-center bg-transparent">
            <div 
              ref={reportRef} 
              className="bg-white p-5 mx-auto w-[210mm] h-[297mm] shadow-2xl border-[4px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col"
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
                  <p className="text-[10px] font-bold uppercase text-muted-foreground italic">Periode: {selectedReport?.bulan} {selectedReport?.tahun}</p>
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
                    <span className="text-[10px] font-black">{selectedReport?.nik}</span>
                  </div>
                  <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                    <span className="text-[9px] font-bold uppercase text-muted-foreground">Departemen</span>
                    <span className="text-[10px] font-black">{selectedReport?.dept}</span>
                  </div>
                  <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                    <span className="text-[9px] font-bold uppercase text-muted-foreground">Nama Lengkap</span>
                    <span className="text-[10px] font-black">{selectedReport?.nama}</span>
                  </div>
                  <div className="flex justify-between border-b border-dashed border-gray-200 py-0.5">
                    <span className="text-[9px] font-bold uppercase text-muted-foreground">Jabatan</span>
                    <span className="text-[10px] font-black">{selectedReport?.jabatan}</span>
                  </div>
                </div>
              </section>

              {/* Bagian: KPI */}
              <section className="mb-3">
                <h2 className="bg-accent/5 text-accent border-l-4 border-accent px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
                  <Activity className="w-3.5 h-3.5" /> INDIKATOR KINERJA (KPI) SAFETY
                </h2>
                
                <div className="space-y-3">
                  {/* Lagging */}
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
                            <TableCell className="py-0 h-7">{selectedReport?.absenTarget}</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.absenAktual}</TableCell>
                            <TableCell className="bg-accent/5 text-blue-600 py-0 h-7">{selectedReport?.absenAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-7">
                            <TableCell className="text-left font-black py-0 h-7">Injury / Property Damage</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.injuryTarget}</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.injuryAktual}</TableCell>
                            <TableCell className="bg-accent/5 text-red-600 py-0 h-7">{selectedReport?.injuryAchieve}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  {/* Leading */}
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
                            <TableCell className="py-0 h-7">{selectedReport?.sapTarget}</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.sapAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport?.sapAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-7">
                            <TableCell className="text-left font-black py-0 h-7">Narasumber P5M</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.p5mTarget}</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.p5mAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport?.p5mAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-7">
                            <TableCell className="text-left font-black py-0 h-7">Coaching Anak Asuh</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.coachingTarget}</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.coachingAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport?.coachingAchieve}</TableCell>
                          </TableRow>
                          <TableRow className="h-7">
                            <TableCell className="text-left font-black py-0 h-7">Zero Pelanggaran</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.pelanggaranTarget}</TableCell>
                            <TableCell className="py-0 h-7">{selectedReport?.pelanggaranAktual}</TableCell>
                            <TableCell className="bg-green-50 text-green-700 py-0 h-7">{selectedReport?.pelanggaranAchieve}</TableCell>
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
                    <div className="min-h-[40px] text-[10px] italic font-semibold leading-normal">{selectedReport?.catatanKejadian || 'Tidak ada kejadian menonjol.'}</div>
                  </div>
                  <div className="col-span-4 text-right border-l pl-3 border-red-200">
                    <p className="text-[9px] font-black uppercase text-red-900 mb-0.5">Safety Achieve</p>
                    <div className="text-lg font-black text-red-700 leading-none">{selectedReport?.catatanAchieve || '-'}</div>
                    <div className="mt-1.5">
                      <p className="text-[9px] font-bold text-red-900/50 uppercase">Keterangan</p>
                      <p className="text-[10px] font-bold truncate leading-tight">{selectedReport?.catatanKeterangan || '-'}</p>
                    </div>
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
                    <p className="text-[10px] font-bold leading-normal">{selectedReport?.devPelatihan || '-'}</p>
                  </div>
                  <div className="p-3 border border-blue-100 bg-blue-50/10 rounded-lg relative overflow-hidden">
                    <p className="text-[9px] font-black uppercase text-blue-900 mb-0.5">Program Coaching</p>
                    <p className="text-[10px] font-bold leading-normal">{selectedReport?.devCoaching || '-'}</p>
                  </div>
                </div>
              </section>

              {/* Bagian: Summary Performa */}
              <section className="mb-3 flex-grow">
                <h2 className="bg-gray-100 text-gray-800 border-l-4 border-gray-800 px-3 py-0.5 font-black text-[10px] uppercase tracking-wider mb-1.5 flex items-center gap-2">
                  <ClipboardList className="w-3.5 h-3.5" /> RINGKASAN PERFORMA & ANALISIS
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  {/* Strengths */}
                  <div className="p-3 border border-green-100 bg-green-50/30 rounded-lg">
                    <p className="text-[9px] font-black uppercase text-green-900 mb-1.5">Strengths (Kekuatan)</p>
                    <ul className="text-[9px] space-y-1 list-disc pl-4 font-medium leading-tight">
                      <li>Pencapaian {selectedReport?.sapAchieve} pada program SAP.</li>
                      <li>Zero accident record untuk periode berjalan.</li>
                      <li>Partisipasi aktif dalam kegiatan P5M & Coaching.</li>
                    </ul>
                  </div>
                  {/* Areas for Improvement */}
                  <div className="p-3 border border-red-100 bg-red-50/30 rounded-lg">
                    <p className="text-[9px] font-black uppercase text-red-900 mb-1.5">Areas for Improvement (Area Perbaikan)</p>
                    <ul className="text-[9px] space-y-1 list-disc pl-4 font-medium leading-tight">
                      <li>Peningkatan kedisiplinan pada {selectedReport?.catatanKeterangan || 'prosedur kerja'}.</li>
                      <li>Fokus pada {selectedReport?.devPelatihan || 'pengembangan kompetensi teknik'}.</li>
                      <li>Konsistensi dalam pelaporan observasi lapangan (SAP).</li>
                    </ul>
                  </div>
                </div>
              </section>

              {/* Bagian Tanda Tangan */}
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
              
              {/* Footer Rapor */}
              <div className="text-center mt-2 border-t pt-1.5 opacity-30">
                 <p className="text-[8px] font-bold text-muted-foreground italic">Dicetak secara sistem pada: {new Date().toLocaleDateString('id-ID')}</p>
              </div>

              {/* Elemen Dekoratif */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -z-10 pointer-events-none"></div>
            </div>
          </div>
          
          <div className="mt-6 flex justify-center gap-4 pb-10">
            <Button variant="outline" size="lg" className="bg-white rounded-xl shadow-sm hover:bg-gray-50 px-8" onClick={() => setIsReportOpen(false)}>
              Tutup
            </Button>
            <Button 
              size="lg" 
              className="rounded-xl shadow-lg shadow-primary/30 px-8 font-bold" 
              onClick={handleDownloadPDF}
              disabled={isDownloading}
            >
              {isDownloading ? (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              ) : (
                <Download className="w-5 h-5 mr-2" />
              )}
              {isDownloading ? "Menyiapkan..." : "Unduh PDF"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
