'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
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
import { ScrollArea } from '@/components/ui/scroll-area';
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
  FileUp,
  FileSpreadsheet,
  HeartPulse,
  Users,
  HardHat,
  Database,
  Lightbulb,
  Target,
  Save
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useDoc,
  addDocumentNonBlocking,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking
} from '@/firebase';
import { cn } from '@/lib/utils';

type KategoriKaryawan = 'Staf' | 'Non Staf' | 'HSE Officer';

interface EmployeeSafety {
  id?: string;
  nik: string;
  nama: string;
  dept: string;
  jabatan: string;
  kategori: KategoriKaryawan;
  absenTarget: string;
  absenAktual: string;
  absenAchieve: string;
  injuryTarget: string;
  injuryAktual: string;
  injuryAchieve: string;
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
  pk2bTarget: string;
  pk2bAktual: string;
  pk2bAchieve: string;
  safetyTalkTarget: string;
  safetyTalkAktual: string;
  safetyTalkAchieve: string;
  rccsTarget: string;
  rccsAktual: string;
  rccsAchieve: string;
  bmiTarget: string;
  bmiAktual: string;
  bmiAchieve: string;
  sportTarget: string;
  sportAktual: string;
  sportAchieve: string;
  smokeTarget: string;
  smokeAktual: string;
  smokeAchieve: string;
  catatanKejadian: string;
  catatanAchieve: string;
  catatanKeterangan: string;
  devPelatihan: string;
  devCoaching: string;
  bulan: string;
  tahun: string;
}

const STAF_HEADERS = [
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

const NON_STAF_HEADERS = [
  "NIK", "Nama", "Departemen", "Jabatan", 
  "Absen Target", "Absen Aktual", "Absen Achieve",
  "Injury Target", "Injury Aktual", "Injury Achieve",
  "Yellow Card Target", "Yellow Card Aktual", "Yellow Card Achieve",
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

const HSE_OFFICER_HEADERS = [
  "NIK", "Nama", "Departemen", "Jabatan",
  "Absen Target", "Absen Aktual", "Absen Achieve",
  "Injury/PD Target", "Injury/PD Aktual", "Injury/PD Achieve",
  "PK2B Target", "PK2B Aktual", "PK2B Achieve",
  "Safety Talk Target", "Safety Talk Aktual", "Safety Talk Achieve",
  "RCCS Target", "RCCS Aktual", "RCCS Achieve",
  "Pelanggaran Target", "Pelanggaran Aktual", "Pelanggaran Achieve",
  "BMI Target", "BMI Actual", "BMI Achieve",
  "Sport Target", "Sport Aktual", "Sport Achieve",
  "Smoke Target", "Smoke Aktual", "Smoke Achieve",
  "Kejadian", "Achieve Kejadian", "Keterangan Kejadian",
  "Pelatihan", "Coaching Dev",
  "Bulan", "Tahun"
];

const INITIAL_FORM_STATE: EmployeeSafety = {
  nik: '', nama: '', dept: '', jabatan: '', kategori: 'Staf',
  absenTarget: '0', absenAktual: '0', absenAchieve: '100%',
  injuryTarget: '0', injuryAktual: '0', injuryAchieve: '100%',
  yellowCardTarget: '0', yellowCardAktual: '0', yellowCardAchieve: '100%',
  sapTarget: '0', sapAktual: '0', sapAchieve: '100%',
  p5mTarget: '0', p5mAktual: '0', p5mAchieve: '100%',
  coachingTarget: '0', coachingAktual: '0', coachingAchieve: '100%',
  pelanggaranTarget: '0', pelanggaranAktual: '0', pelanggaranAchieve: '100%',
  pk2bTarget: '0', pk2bAktual: '0', pk2bAchieve: '100%',
  safetyTalkTarget: '0', safetyTalkAktual: '0', safetyTalkAchieve: '100%',
  rccsTarget: '0', rccsAktual: '0', rccsAchieve: '100%',
  bmiTarget: 'Normal', bmiAktual: '22', bmiAchieve: '100%',
  sportTarget: '12', sportAktual: '12', sportAchieve: '100%',
  smokeTarget: 'Tidak', smokeAktual: 'Tidak', smokeAchieve: '100%',
  catatanKejadian: '', catatanAchieve: '', catatanKeterangan: '',
  devPelatihan: '', devCoaching: '',
  bulan: '', tahun: ''
};

// Sub-komponen untuk Form agar performa input lancar (tidak re-render seluruh tabel saat mengetik)
function EmployeeEditForm({ 
  initialData, 
  activeTab, 
  onSave, 
  onCancel 
}: { 
  initialData: EmployeeSafety, 
  activeTab: KategoriKaryawan,
  onSave: (data: EmployeeSafety) => void,
  onCancel: () => void
}) {
  const [localFormData, setLocalFormData] = useState<EmployeeSafety>(initialData);

  const updateField = (field: keyof EmployeeSafety, value: string) => {
    setLocalFormData(prev => ({ ...prev, [field]: value }));
  };

  const FieldGroup = ({ title, children, icon: Icon }: { title: string, children: React.ReactNode, icon: any }) => (
    <div className="space-y-4 p-5 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-all">
      <h3 className="text-xs font-black uppercase text-primary tracking-widest flex items-center gap-2 pb-2 border-b">
        <Icon className="w-4 h-4" /> {title}
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {children}
      </div>
    </div>
  );

  const IndicatorInputs = ({ label, target, aktual, achieve, prefix }: { label: string, target: string, aktual: string, achieve: string, prefix: string }) => (
    <div className="md:col-span-3 grid grid-cols-3 gap-3 items-end">
      <div className="space-y-1">
        <Label className="text-[10px] font-black uppercase text-muted-foreground">{label} (Target)</Label>
        <Input 
          className="h-9 rounded-xl font-bold" 
          value={target} 
          onChange={e => updateField(`${prefix}Target` as keyof EmployeeSafety, e.target.value)} 
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-black uppercase text-muted-foreground">{label} (Aktual)</Label>
        <Input 
          className="h-9 rounded-xl font-bold" 
          value={aktual} 
          onChange={e => updateField(`${prefix}Aktual` as keyof EmployeeSafety, e.target.value)} 
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-black uppercase text-muted-foreground">{label} (Achieve)</Label>
        <Input 
          className="h-9 rounded-xl font-bold" 
          value={achieve} 
          onChange={e => updateField(`${prefix}Achieve` as keyof EmployeeSafety, e.target.value)} 
        />
      </div>
    </div>
  );

  return (
    <>
      <ScrollArea className="flex-1 px-6">
        <div className="space-y-8 pb-10">
          <FieldGroup title="Informasi Dasar" icon={User}>
            <div className="space-y-1"><Label className="text-[10px] font-black uppercase">NIK</Label><Input className="rounded-xl h-10 font-bold" value={localFormData.nik} onChange={e => updateField('nik', e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Nama Lengkap</Label><Input className="rounded-xl h-10 font-bold" value={localFormData.nama} onChange={e => updateField('nama', e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Departemen</Label><Input className="rounded-xl h-10 font-bold" value={localFormData.dept} onChange={e => updateField('dept', e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Jabatan</Label><Input className="rounded-xl h-10 font-bold" value={localFormData.jabatan} onChange={e => updateField('jabatan', e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Bulan (e.g. Januari)</Label><Input className="rounded-xl h-10 font-bold" value={localFormData.bulan} onChange={e => updateField('bulan', e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Tahun (e.g. 2024)</Label><Input className="rounded-xl h-10 font-bold" value={localFormData.tahun} onChange={e => updateField('tahun', e.target.value)} /></div>
          </FieldGroup>

          <FieldGroup title="Indikator Keselamatan (Safety)" icon={Activity}>
            <IndicatorInputs label="Absensi Sakit" target={localFormData.absenTarget} aktual={localFormData.absenAktual} achieve={localFormData.absenAchieve} prefix="absen" />
            <IndicatorInputs label="Injury / Damage" target={localFormData.injuryTarget} aktual={localFormData.injuryAktual} achieve={localFormData.injuryAchieve} prefix="injury" />
            
            {activeTab === 'Non Staf' && (
              <>
                <IndicatorInputs label="Yellow Card" target={localFormData.yellowCardTarget} aktual={localFormData.yellowCardAktual} achieve={localFormData.yellowCardAchieve} prefix="yellowCard" />
                <IndicatorInputs label="P5M" target={localFormData.p5mTarget} aktual={localFormData.p5mAktual} achieve={localFormData.p5mAchieve} prefix="p5m" />
                <IndicatorInputs label="Coaching" target={localFormData.coachingTarget} aktual={localFormData.coachingAktual} achieve={localFormData.coachingAchieve} prefix="coaching" />
              </>
            )}
            {activeTab === 'HSE Officer' && (
              <>
                <IndicatorInputs label="PK2B" target={localFormData.pk2bTarget} aktual={localFormData.pk2bAktual} achieve={localFormData.pk2bAchieve} prefix="pk2b" />
                <IndicatorInputs label="Safety Talk" target={localFormData.safetyTalkTarget} aktual={localFormData.safetyTalkAktual} achieve={localFormData.safetyTalkAchieve} prefix="safetyTalk" />
                <IndicatorInputs label="RCCS" target={localFormData.rccsTarget} aktual={localFormData.rccsAktual} achieve={localFormData.rccsAchieve} prefix="rccs" />
              </>
            )}
            {activeTab === 'Staf' && (
              <>
                <IndicatorInputs label="SAP" target={localFormData.sapTarget} aktual={localFormData.sapAktual} achieve={localFormData.sapAchieve} prefix="sap" />
                <IndicatorInputs label="P5M" target={localFormData.p5mTarget} aktual={localFormData.p5mAktual} achieve={localFormData.p5mAchieve} prefix="p5m" />
                <IndicatorInputs label="Coaching" target={localFormData.coachingTarget} aktual={localFormData.coachingAktual} achieve={localFormData.coachingAchieve} prefix="coaching" />
              </>
            )}
            <IndicatorInputs label="Pelanggaran" target={localFormData.pelanggaranTarget} aktual={localFormData.pelanggaranAktual} achieve={localFormData.pelanggaranAchieve} prefix="pelanggaran" />
          </FieldGroup>

          <FieldGroup title="Indikator Kesehatan (Health)" icon={HeartPulse}>
            <IndicatorInputs label="BMI (Body Mass Index)" target={localFormData.bmiTarget} aktual={localFormData.bmiAktual} achieve={localFormData.bmiAchieve} prefix="bmi" />
            <IndicatorInputs label="Olahraga (Sesi)" target={localFormData.sportTarget} aktual={localFormData.sportAktual} achieve={localFormData.sportAchieve} prefix="sport" />
            <IndicatorInputs label="Bebas Rokok" target={localFormData.smokeTarget} aktual={localFormData.smokeAktual} achieve={localFormData.smokeAchieve} prefix="smoke" />
          </FieldGroup>

          <FieldGroup title="Concern & Observasi" icon={AlertTriangle}>
            <div className="md:col-span-3 space-y-4">
              <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Catatan Kejadian</Label><Input className="rounded-xl h-10" value={localFormData.catatanKejadian} onChange={e => updateField('catatanKejadian', e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Analisis / Keterangan</Label><Input className="rounded-xl h-10" value={localFormData.catatanKeterangan} onChange={e => updateField('catatanKeterangan', e.target.value)} /></div>
                <div className="space-y-1"><Label className="text-[10px] font-black uppercase text-primary">Performa Akhir (Achieve)</Label><Input className="rounded-xl h-10 font-black text-primary border-primary/40" value={localFormData.catatanAchieve} onChange={e => updateField('catatanAchieve', e.target.value)} /></div>
              </div>
            </div>
          </FieldGroup>

          <FieldGroup title="Program Pengembangan" icon={Lightbulb}>
            <div className="md:col-span-3 grid grid-cols-2 gap-4">
              <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Pelatihan</Label><Input className="rounded-xl h-10" value={localFormData.devPelatihan} onChange={e => updateField('devPelatihan', e.target.value)} /></div>
              <div className="space-y-1"><Label className="text-[10px] font-black uppercase">Coaching Development</Label><Input className="rounded-xl h-10" value={localFormData.devCoaching} onChange={e => updateField('devCoaching', e.target.value)} /></div>
            </div>
          </FieldGroup>
        </div>
      </ScrollArea>

      <DialogFooter className="p-6 border-t bg-muted/20">
        <Button variant="ghost" className="rounded-xl font-bold" onClick={onCancel}>Batal</Button>
        <Button className="rounded-xl font-black px-12 shadow-xl shadow-primary/20 flex items-center gap-2" onClick={() => onSave(localFormData)}>
          <Save className="w-4 h-4" /> SIMPAN PERUBAHAN DATA
        </Button>
      </DialogFooter>
    </>
  );
}

export default function MasterDataPage() {
  const db = useFirestore();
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
  const [logoError, setLogoError] = useState(false);
  const [editingItem, setEditingItem] = useState<EmployeeSafety | null>(null);

  const employeesQuery = useMemoFirebase(() => {
    return query(collection(db, 'employees'), orderBy('nik', 'asc'));
  }, [db]);

  const { data: employeesData, isLoading: isDataLoading } = useCollection<EmployeeSafety>(employeesQuery);

  const settingsRef = useMemoFirebase(() => doc(db, 'company_profile', 'profile'), [db]);
  const { data: settingsData } = useDoc(settingsRef);

  useEffect(() => {
    setLogoError(false);
  }, [settingsData?.companyLogoUrl]);

  const handleSave = (dataToSave: EmployeeSafety) => {
    const finalData = { ...dataToSave, kategori: activeTab };
    if (finalData.id) {
      updateDocumentNonBlocking(doc(db, 'employees', finalData.id), finalData);
      toast({ title: "Berhasil", description: "Data berhasil diperbarui." });
    } else {
      addDocumentNonBlocking(collection(db, 'employees'), finalData);
      toast({ title: "Berhasil", description: `Data baru telah ditambahkan ke kategori ${activeTab}.` });
    }
    setIsAddOpen(false);
    setEditingItem(null);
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
    if (dataToDelete.length === 0) return;
    const confirmDelete = window.confirm(`Hapus SELURUH data (${dataToDelete.length}) pada kategori ${activeTab}?`);
    if (confirmDelete) {
      dataToDelete.forEach(item => { if (item.id) deleteDocumentNonBlocking(doc(db, 'employees', item.id)); });
      toast({ title: "Selesai", description: `Data kategori ${activeTab} telah dibersihkan.` });
    }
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
      const canvas = await html2canvas(reportRef.current, { scale: 2, useCORS: true, logging: false });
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
    let headers = activeTab === 'Non Staf' ? NON_STAF_HEADERS : activeTab === 'HSE Officer' ? HSE_OFFICER_HEADERS : STAF_HEADERS;
    const ws = XLSX.utils.aoa_to_sheet([headers]);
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
          let mapped: any;
          if (activeTab === 'Non Staf') {
            mapped = {
              nik: String(row[0] || ''), nama: String(row[1] || ''), dept: String(row[2] || ''), jabatan: String(row[3] || ''), kategori: 'Non Staf',
              absenTarget: String(row[4] || '0'), absenAktual: String(row[5] || '0'), absenAchieve: String(row[6] || '100%'),
              injuryTarget: String(row[7] || '0'), injuryAktual: String(row[8] || '0'), injuryAchieve: String(row[9] || '100%'),
              yellowCardTarget: String(row[10] || '0'), yellowCardAktual: String(row[11] || '0'), yellowCardAchieve: String(row[12] || '100%'),
              p5mTarget: String(row[13] || '0'), p5mAktual: String(row[14] || '0'), p5mAchieve: String(row[15] || '100%'),
              coachingTarget: String(row[16] || '0'), coachingAktual: String(row[17] || '0'), coachingAchieve: String(row[18] || '100%'),
              pelanggaranTarget: String(row[19] || '0'), pelanggaranAktual: String(row[20] || '0'), pelanggaranAchieve: String(row[21] || '100%'),
              bmiTarget: String(row[22] || 'Normal'), bmiAktual: String(row[23] || '22'), bmiAchieve: String(row[24] || '100%'),
              sportTarget: String(row[25] || '12'), sportAktual: String(row[26] || '12'), sportAchieve: String(row[27] || '100%'),
              smokeTarget: String(row[28] || 'Tidak'), smokeAktual: String(row[29] || 'Tidak'), smokeAchieve: String(row[30] || '100%'),
              catatanKejadian: String(row[31] || ''), catatanAchieve: String(row[32] || ''), catatanKeterangan: String(row[33] || ''),
              devPelatihan: String(row[34] || ''), devCoaching: String(row[35] || ''), bulan: String(row[36] || ''), tahun: String(row[37] || '')
            };
          } else if (activeTab === 'HSE Officer') {
            mapped = {
              nik: String(row[0] || ''), nama: String(row[1] || ''), dept: String(row[2] || ''), jabatan: String(row[3] || ''), kategori: 'HSE Officer',
              absenTarget: String(row[4] || '0'), absenAktual: String(row[5] || '0'), absenAchieve: String(row[6] || '100%'),
              injuryTarget: String(row[7] || '0'), injuryAktual: String(row[8] || '0'), injuryAchieve: String(row[9] || '100%'),
              pk2bTarget: String(row[10] || '0'), pk2bAktual: String(row[11] || '0'), pk2bAchieve: String(row[12] || '100%'),
              safetyTalkTarget: String(row[13] || '0'), safetyTalkAktual: String(row[14] || '0'), safetyTalkAchieve: String(row[15] || '100%'),
              rccsTarget: String(row[16] || '0'), rccsAktual: String(row[17] || '0'), rccsAchieve: String(row[18] || '100%'),
              pelanggaranTarget: String(row[19] || '0'), pelanggaranAktual: String(row[20] || '0'), pelanggaranAchieve: String(row[21] || '100%'),
              bmiTarget: String(row[22] || 'Normal'), bmiAktual: String(row[23] || '22'), bmiAchieve: String(row[24] || '100%'),
              sportTarget: String(row[25] || '12'), sportAktual: String(row[26] || '12'), sportAchieve: String(row[27] || '100%'),
              smokeTarget: String(row[28] || 'Tidak'), smokeAktual: String(row[29] || 'Tidak'), smokeAchieve: String(row[30] || '100%'),
              catatanKejadian: String(row[31] || ''), catatanAchieve: String(row[32] || ''), catatanKeterangan: String(row[33] || ''),
              devPelatihan: String(row[34] || ''), devCoaching: String(row[35] || ''), bulan: String(row[36] || ''), tahun: String(row[37] || '')
            };
          } else {
            mapped = {
              nik: String(row[0] || ''), nama: String(row[1] || ''), dept: String(row[2] || ''), jabatan: String(row[3] || ''), kategori: 'Staf',
              absenTarget: String(row[4] || '0'), absenAktual: String(row[5] || '0'), absenAchieve: String(row[6] || '100%'),
              injuryTarget: String(row[7] || '0'), injuryAktual: String(row[8] || '0'), injuryAchieve: String(row[9] || '100%'),
              sapTarget: String(row[10] || '0'), sapAktual: String(row[11] || '0'), sapAchieve: String(row[12] || '100%'),
              p5mTarget: String(row[13] || '0'), p5mAktual: String(row[14] || '0'), p5mAchieve: String(row[15] || '100%'),
              coachingTarget: String(row[16] || '0'), coachingAktual: String(row[17] || '0'), coachingAchieve: String(row[18] || '100%'),
              pelanggaranTarget: String(row[19] || '0'), pelanggaranAktual: String(row[20] || '0'), pelanggaranAchieve: String(row[21] || '100%'),
              bmiTarget: String(row[22] || 'Normal'), bmiAktual: String(row[23] || '22'), bmiAchieve: String(row[24] || '100%'),
              sportTarget: String(row[25] || '12'), sportAktual: String(row[26] || '12'), sportAchieve: String(row[27] || '100%'),
              smokeTarget: String(row[28] || 'Tidak'), smokeAktual: String(row[29] || 'Tidak'), smokeAchieve: String(row[30] || '100%'),
              catatanKejadian: String(row[31] || ''), catatanAchieve: String(row[32] || ''), catatanKeterangan: String(row[33] || ''),
              devPelatihan: String(row[34] || ''), devCoaching: String(row[35] || ''), bulan: String(row[36] || ''), tahun: String(row[37] || '')
            };
          }
          addDocumentNonBlocking(collection(db, 'employees'), mapped);
        });
        toast({ title: "Selesai", description: `Impor data Excel berhasil.` });
      } catch (err) { toast({ title: "Gagal", description: "Format file tidak valid.", variant: "destructive" }); }
      finally { setIsImporting(false); }
    };
    reader.readAsBinaryString(file);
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

  return (
    <div className="space-y-6">
      <input type="file" ref={fileInputRef} className="hidden" accept=".xlsx" onChange={handleImportExcel} />
      <div className="bg-white rounded-2xl shadow-sm border p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-black font-headline text-primary uppercase tracking-tight flex items-center gap-2">
            <Database className="h-6 w-6" /> Manajemen Data HSE
          </h1>
          <p className="text-sm text-muted-foreground italic font-medium">Kelola indikator keselamatan berdasarkan kategori.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Cari..." className="pl-10 w-[240px] rounded-xl" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Button variant="outline" className="rounded-xl" onClick={handleDownloadTemplate}><FileSpreadsheet className="h-4 w-4 mr-2" /> Template</Button>
          <Button variant="outline" className="rounded-xl" onClick={() => fileInputRef.current?.click()} disabled={isImporting}><FileUp className="h-4 w-4 mr-2" /> Impor</Button>
          <Button variant="destructive" className="rounded-xl font-bold" onClick={handleDeleteAllCategory}><Trash2 className="h-4 w-4 mr-2" /> Hapus Tab</Button>
          <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) { setEditingItem(null); } }}>
            <DialogTrigger asChild>
              <Button className="rounded-xl shadow-lg font-bold" onClick={() => setEditingItem(INITIAL_FORM_STATE)}>
                <Plus className="h-4 w-4 mr-2" /> Tambah Data
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[95vh] flex flex-col p-0 overflow-hidden bg-white">
              <DialogHeader className="p-6 pb-2">
                <DialogTitle className="text-2xl font-black uppercase flex items-center gap-2">
                  <Edit2 className="w-6 h-6 text-primary" /> {editingItem?.id ? 'Edit Data Rapor' : 'Input Data Rapor'} : {activeTab}
                </DialogTitle>
                <DialogDescription className="font-medium italic">Silakan perbarui atau lengkapi seluruh indikator performa HSE di bawah ini.</DialogDescription>
              </DialogHeader>
              
              {editingItem && (
                <EmployeeEditForm 
                  initialData={editingItem} 
                  activeTab={activeTab} 
                  onSave={handleSave} 
                  onCancel={() => { setIsAddOpen(false); setEditingItem(null); }} 
                />
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as KategoriKaryawan)}>
        <TabsList className="grid w-full grid-cols-3 h-14 bg-muted/50 p-1.5 rounded-2xl mb-6">
          <TabsTrigger value="Staf" className="rounded-xl font-black uppercase text-xs"><Users className="h-4 w-4 mr-2" /> Kategori Staf</TabsTrigger>
          <TabsTrigger value="Non Staf" className="rounded-xl font-black uppercase text-xs"><HardHat className="h-4 w-4 mr-2" /> Kategori Non Staf</TabsTrigger>
          <TabsTrigger value="HSE Officer" className="rounded-xl font-black uppercase text-xs"><ShieldCheck className="h-4 w-4 mr-2" /> HSE Officer</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="overflow-x-auto relative">
            <Table className={activeTab === 'Non Staf' ? "min-w-[4200px]" : activeTab === 'HSE Officer' ? "min-w-[3800px]" : "min-w-[2500px]"}>
              <TableHeader className="bg-muted/30">
                <TableRow className="text-[10px] font-black uppercase">
                  <TableHead className="w-[80px] border-r text-center sticky left-0 z-20 bg-muted/95">Aksi</TableHead>
                  {(activeTab === 'Non Staf' ? NON_STAF_HEADERS : activeTab === 'HSE Officer' ? HSE_OFFICER_HEADERS : STAF_HEADERS).map((h, i) => (
                    <TableHead key={i}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isDataLoading ? (
                  <TableRow><TableCell colSpan={50} className="h-32 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
                ) : filteredData.map((item) => (
                  <TableRow key={item.id} className="text-[11px]">
                    <TableCell className="border-r text-center bg-muted/5 sticky left-0 z-10 w-[80px]">
                      <div className="flex justify-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setSelectedReport(item); setIsReportOpen(true); }}><FileText className="h-4 w-4" /></Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-7 w-7 text-blue-600" 
                          onClick={() => { setEditingItem(item); setIsAddOpen(true); }}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                    <TableCell className="font-black text-primary">{item.nik}</TableCell>
                    <TableCell className="font-bold">{item.nama}</TableCell>
                    <TableCell>{item.dept}</TableCell>
                    <TableCell className="italic">{item.jabatan}</TableCell>
                    {activeTab === 'Non Staf' ? (
                      <>
                        <TableCell className="text-center">{item.absenTarget}</TableCell><TableCell className="text-center">{item.absenAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.absenAchieve))}>{item.absenAchieve}</TableCell>
                        <TableCell className="text-center">{item.injuryTarget}</TableCell><TableCell className="text-center">{item.injuryAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.injuryAchieve))}>{item.injuryAchieve}</TableCell>
                        <TableCell className="text-center">{item.yellowCardTarget}</TableCell><TableCell className="text-center">{item.yellowCardAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.yellowCardAchieve))}>{item.yellowCardAchieve}</TableCell>
                        <TableCell className="text-center">{item.p5mTarget}</TableCell><TableCell className="text-center">{item.p5mAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.p5mAchieve))}>{item.p5mAchieve}</TableCell>
                        <TableCell className="text-center">{item.coachingTarget}</TableCell><TableCell className="text-center">{item.coachingAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.coachingAchieve))}>{item.coachingAchieve}</TableCell>
                        <TableCell className="text-center">{item.pelanggaranTarget}</TableCell><TableCell className="text-center">{item.pelanggaranAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.pelanggaranAchieve))}>{item.pelanggaranAchieve}</TableCell>
                        <TableCell className="text-center">{item.bmiTarget}</TableCell><TableCell className="text-center">{item.bmiAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.bmiAchieve))}>{item.bmiAchieve}</TableCell>
                        <TableCell className="text-center">{item.sportTarget}</TableCell><TableCell className="text-center">{item.sportAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.sportAchieve))}>{item.sportAchieve}</TableCell>
                        <TableCell className="text-center">{item.smokeTarget}</TableCell><TableCell className="text-center">{item.smokeAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.smokeAchieve))}>{item.smokeAchieve}</TableCell>
                        <TableCell>{item.catatanKejadian}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.catatanAchieve))}>{item.catatanAchieve}</TableCell><TableCell className="italic text-[10px]">{item.catatanKeterangan}</TableCell>
                        <TableCell>{item.devPelatihan}</TableCell><TableCell>{item.devCoaching}</TableCell><TableCell className="font-bold">{item.bulan}</TableCell><TableCell className="font-black">{item.tahun}</TableCell>
                      </>
                    ) : activeTab === 'HSE Officer' ? (
                      <>
                        <TableCell className="text-center">{item.absenTarget}</TableCell><TableCell className="text-center">{item.absenAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.absenAchieve))}>{item.absenAchieve}</TableCell>
                        <TableCell className="text-center">{item.injuryTarget}</TableCell><TableCell className="text-center">{item.injuryAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.injuryAchieve))}>{item.injuryAchieve}</TableCell>
                        <TableCell className="text-center">{item.pk2bTarget}</TableCell><TableCell className="text-center">{item.pk2bAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.pk2bAchieve))}>{item.pk2bAchieve}</TableCell>
                        <TableCell className="text-center">{item.safetyTalkTarget}</TableCell><TableCell className="text-center">{item.safetyTalkAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.safetyTalkAchieve))}>{item.safetyTalkAchieve}</TableCell>
                        <TableCell className="text-center">{item.rccsTarget}</TableCell><TableCell className="text-center">{item.rccsAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.rccsAchieve))}>{item.rccsAchieve}</TableCell>
                        <TableCell className="text-center">{item.pelanggaranTarget}</TableCell><TableCell className="text-center">{item.pelanggaranAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.pelanggaranAchieve))}>{item.pelanggaranAchieve}</TableCell>
                        <TableCell className="text-center">{item.bmiTarget}</TableCell><TableCell className="text-center">{item.bmiAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.bmiAchieve))}>{item.bmiAchieve}</TableCell>
                        <TableCell className="text-center">{item.sportTarget}</TableCell><TableCell className="text-center">{item.sportAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.sportAchieve))}>{item.sportAchieve}</TableCell>
                        <TableCell className="text-center">{item.smokeTarget}</TableCell><TableCell className="text-center">{item.smokeAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.smokeAchieve))}>{item.smokeAchieve}</TableCell>
                        <TableCell>{item.catatanKejadian}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.catatanAchieve))}>{item.catatanAchieve}</TableCell><TableCell className="italic text-[10px]">{item.catatanKeterangan}</TableCell>
                        <TableCell>{item.devPelatihan}</TableCell><TableCell>{item.devCoaching}</TableCell><TableCell className="font-bold">{item.bulan}</TableCell><TableCell className="font-black">{item.tahun}</TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell className="text-center">{item.absenTarget}</TableCell><TableCell className="text-center">{item.absenAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.absenAchieve))}>{item.absenAchieve}</TableCell>
                        <TableCell className="text-center">{item.injuryTarget}</TableCell><TableCell className="text-center">{item.injuryAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.injuryAchieve))}>{item.injuryAchieve}</TableCell>
                        <TableCell className="text-center">{item.sapTarget}</TableCell><TableCell className="text-center">{item.sapAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.sapAchieve))}>{item.sapAchieve}</TableCell>
                        <TableCell className="text-center">{item.p5mTarget}</TableCell><TableCell className="text-center">{item.p5mAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.p5mAchieve))}>{item.p5mAchieve}</TableCell>
                        <TableCell className="text-center">{item.coachingTarget}</TableCell><TableCell className="text-center">{item.coachingAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.coachingAchieve))}>{item.coachingAchieve}</TableCell>
                        <TableCell className="text-center">{item.pelanggaranTarget}</TableCell><TableCell className="text-center">{item.pelanggaranAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.pelanggaranAchieve))}>{item.pelanggaranAchieve}</TableCell>
                        <TableCell className="text-center">{item.bmiTarget}</TableCell><TableCell className="text-center">{item.bmiAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.bmiAchieve))}>{item.bmiAchieve}</TableCell>
                        <TableCell className="text-center">{item.sportTarget}</TableCell><TableCell className="text-center">{item.sportAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.sportAchieve))}>{item.sportAchieve}</TableCell>
                        <TableCell className="text-center">{item.smokeTarget}</TableCell><TableCell className="text-center">{item.smokeAktual}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.smokeAchieve))}>{item.smokeAchieve}</TableCell>
                        <TableCell>{item.catatanKejadian}</TableCell><TableCell className={cn("text-center font-black", getAchieveColor(item.catatanAchieve))}>{item.catatanAchieve}</TableCell><TableCell className="italic text-[10px]">{item.catatanKeterangan}</TableCell>
                        <TableCell>{item.devPelatihan}</TableCell><TableCell>{item.devCoaching}</TableCell><TableCell className="font-bold">{item.bulan}</TableCell><TableCell className="font-black">{item.tahun}</TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent className="max-w-[900px] max-h-[95vh] overflow-auto p-0 bg-white">
          <DialogHeader className="sr-only">
            <DialogTitle>Pratinjau Rapor HSE</DialogTitle>
            <DialogDescription>Detail performa kesehatan dan keselamatan kerja karyawan.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center p-6 bg-muted/20">
            <div ref={reportRef} className="bg-white p-8 w-[210mm] min-h-[297mm] shadow-xl border-[6px] border-double border-primary/20 relative font-body text-gray-800 flex flex-col" style={{ boxSizing: 'border-box' }}>
              <div className="flex items-start justify-between border-b-4 border-primary pb-3 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg overflow-hidden shrink-0">
                    {settingsData?.companyLogoUrl && !logoError ? (
                      <img src={settingsData.companyLogoUrl} alt="Logo" className="w-full h-full object-cover" crossOrigin="anonymous" onError={() => setLogoError(true)} />
                    ) : ( <ShieldCheck className="w-10 h-10" /> )}
                  </div>
                  <div>
                    <h1 className="text-xl font-black uppercase tracking-tight text-primary leading-tight">{settingsData?.companyName || 'HSE GUARDIAN'}</h1>
                    <p className="text-[10px] font-black text-muted-foreground uppercase italic tracking-widest">Category: {selectedReport?.kategori}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="bg-primary text-white px-4 py-1.5 rounded-lg font-black text-xs uppercase tracking-widest mb-1 shadow-md">RAPOR KINERJA HSE</div>
                  <p className="text-[11px] font-black uppercase text-muted-foreground italic">Periode: {selectedReport?.bulan} {selectedReport?.tahun}</p>
                </div>
              </div>

              <section className="mb-6">
                <h2 className="bg-primary/5 text-primary border-l-4 border-primary px-3 py-1 font-black text-[11px] uppercase mb-4 flex items-center gap-2"><User className="w-4 h-4" /> DATA PERSONAL</h2>
                <div className="grid grid-cols-2 gap-x-12 gap-y-2 px-6">
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">NIK</span><span className="text-[11px] font-black">{selectedReport?.nik}</span></div>
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Departemen</span><span className="text-[11px] font-black">{selectedReport?.dept}</span></div>
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Nama</span><span className="text-[11px] font-black">{selectedReport?.nama}</span></div>
                  <div className="flex justify-between border-b border-dashed py-1"><span className="text-[10px] font-bold text-muted-foreground uppercase">Jabatan</span><span className="text-[11px] font-black">{selectedReport?.jabatan}</span></div>
                </div>
              </section>

              <section className="mb-6 grid grid-cols-1 gap-6">
                <div>
                  <h3 className="text-[10px] font-black uppercase text-accent mb-2 tracking-widest flex items-center gap-2"><Activity className="w-4 h-4" /> PERFORMANCE INDICATORS</h3>
                  <div className="border rounded-xl overflow-hidden shadow-sm">
                    <Table className="text-[10px] text-center">
                      <TableHeader className="bg-muted/50"><TableRow className="h-8"><TableHead className="text-left py-0 h-8 px-4">Indikator Keselamatan</TableHead><TableHead className="text-center py-0 h-8">Target</TableHead><TableHead className="text-center py-0 h-8">Aktual</TableHead><TableHead className="text-center py-0 h-8 font-black">Achieve</TableHead></TableRow></TableHeader>
                      <TableBody className="font-bold">
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Absensi Sakit</TableCell><TableCell className="py-0 h-8">{selectedReport?.absenTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.absenAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.absenAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.absenAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.absenAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Injury / Damage</TableCell><TableCell className="py-0 h-8">{selectedReport?.injuryTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.injuryAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.injuryAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.injuryAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.injuryAchieve}</TableCell></TableRow>
                        
                        {selectedReport?.kategori === 'Non Staf' && (
                          <>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Yellow Card</TableCell><TableCell className="py-0 h-8">{selectedReport?.yellowCardTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.yellowCardAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.yellowCardAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.yellowCardAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.yellowCardAchieve}</TableCell></TableRow>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">P5M</TableCell><TableCell className="py-0 h-8">{selectedReport?.p5mTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.p5mAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.p5mAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.p5mAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.p5mAchieve}</TableCell></TableRow>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Coaching</TableCell><TableCell className="py-0 h-8">{selectedReport?.coachingTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.coachingAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.coachingAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.coachingAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.coachingAchieve}</TableCell></TableRow>
                          </>
                        )}
                        {selectedReport?.kategori === 'HSE Officer' && (
                          <>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">PK2B</TableCell><TableCell className="py-0 h-8">{selectedReport?.pk2bTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.pk2bAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.pk2bAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.pk2bAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.pk2bAchieve}</TableCell></TableRow>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Safety Talk</TableCell><TableCell className="py-0 h-8">{selectedReport?.safetyTalkTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.safetyTalkAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.safetyTalkAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.safetyTalkAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.safetyTalkAchieve}</TableCell></TableRow>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">RCCS</TableCell><TableCell className="py-0 h-8">{selectedReport?.rccsTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.rccsAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.rccsAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.rccsAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.rccsAchieve}</TableCell></TableRow>
                          </>
                        )}
                        {selectedReport?.kategori === 'Staf' && (
                          <>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">SAP</TableCell><TableCell className="py-0 h-8">{selectedReport?.sapTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.sapAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.sapAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.sapAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.sapAchieve}</TableCell></TableRow>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">P5M</TableCell><TableCell className="py-0 h-8">{selectedReport?.p5mTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.p5mAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.p5mAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.p5mAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.p5mAchieve}</TableCell></TableRow>
                            <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Coaching</TableCell><TableCell className="py-0 h-8">{selectedReport?.coachingTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.coachingAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.coachingAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.coachingAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.coachingAchieve}</TableCell></TableRow>
                          </>
                        )}
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Pelanggaran</TableCell><TableCell className="py-0 h-8">{selectedReport?.pelanggaranTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.pelanggaranAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.pelanggaranAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.pelanggaranAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.pelanggaranAchieve}</TableCell></TableRow>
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
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">BMI (Body Mass Index)</TableCell><TableCell className="py-0 h-8">{selectedReport?.bmiTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.bmiAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.bmiAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.bmiAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.bmiAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Olahraga (Sesi)</TableCell><TableCell className="py-0 h-8">{selectedReport?.sportTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.sportAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.sportAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.sportAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.sportAchieve}</TableCell></TableRow>
                        <TableRow className="h-8"><TableCell className="text-left py-0 h-8 px-4">Bebas Rokok</TableCell><TableCell className="py-0 h-8">{selectedReport?.smokeTarget}</TableCell><TableCell className="py-0 h-8">{selectedReport?.smokeAktual}</TableCell><TableCell className={cn("py-0 h-8 font-black", (selectedReport?.smokeAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.smokeAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.smokeAchieve}</TableCell></TableRow>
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
                    <p className="text-[11px] font-bold italic leading-relaxed text-red-800">{selectedReport?.catatanKejadian || 'Nihil.'}</p>
                    <p className="text-[10px] font-black uppercase text-red-900 mt-3 mb-1">Analisis / Keterangan:</p>
                    <p className="text-[11px] font-bold italic leading-relaxed text-red-800">{selectedReport?.catatanKeterangan || '-'}</p>
                  </div>
                  <div className="col-span-4 text-right border-l pl-4 border-red-200">
                    <p className="text-[10px] font-black uppercase text-red-900 mb-1">Performa Akhir</p>
                    <div className={cn("text-2xl font-black", (selectedReport?.catatanAchieve?.toUpperCase() === 'TERCAPAI' || (parseFloat(selectedReport?.catatanAchieve?.replace('%','') || '0') >= 100)) ? 'text-green-600' : 'text-red-600')}>{selectedReport?.catatanAchieve || '-'}</div>
                  </div>
                </div>
              </section>

              <section className="mb-8">
                <h2 className="bg-blue-50 text-blue-700 border-l-4 border-blue-700 px-3 py-1 font-black text-[11px] uppercase mb-3 flex items-center gap-2"><Lightbulb className="w-4 h-4" /> PROGRAM PENGEMBANGAN</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 border rounded-xl bg-blue-50/20">
                    <p className="text-[9px] font-black uppercase text-blue-900 mb-1 flex items-center gap-1"><Target className="w-3 h-3" /> Pelatihan</p>
                    <p className="text-[11px] font-bold">{selectedReport?.devPelatihan || '-'}</p>
                  </div>
                  <div className="p-4 border rounded-xl bg-blue-50/20">
                    <p className="text-[9px] font-black uppercase text-blue-900 mb-1 flex items-center gap-1"><Target className="w-3 h-3" /> Coaching Development</p>
                    <p className="text-[11px] font-bold">{selectedReport?.devCoaching || '-'}</p>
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
            <div className="mt-6 flex gap-4">
              <Button variant="outline" size="lg" onClick={() => setIsReportOpen(false)}>Tutup</Button>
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
