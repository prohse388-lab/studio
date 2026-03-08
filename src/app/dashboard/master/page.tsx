'use client';

import { useState } from 'react';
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
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Search, Edit2, Trash2, Sparkles, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { aiSafetyRecommendationGenerator } from '@/ai/flows/ai-safety-recommendation-generator';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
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

  concern: string;
  rekomendasi: string;
  periode: string;
  bulan: string;
  tahun: string;
}

export default function MasterDataPage() {
  const db = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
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
    concern: '', rekomendasi: '', periode: 'Januari 2024',
    bulan: 'Januari', tahun: '2024'
  });

  const employeesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return query(collection(db, 'employees'), orderBy('nik', 'asc'));
  }, [db, user]);

  const { data: employeesData, isLoading: isDataLoading } = useCollection<EmployeeSafety>(employeesQuery);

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
      concern: '', rekomendasi: '', periode: 'Januari 2024',
      bulan: 'Januari', tahun: '2024'
    });
  };

  const generateAiRecommendation = async () => {
    if (!formData.concern) {
      toast({ title: "Input Diperlukan", description: "Silakan masukkan concern safety terlebih dahulu.", variant: "destructive" });
      return;
    }
    setIsAiLoading(true);
    try {
      const result = await aiSafetyRecommendationGenerator({ safetyConcern: formData.concern });
      setFormData(prev => ({ ...prev, rekomendasi: result.recommendations.join('. ') }));
      toast({ title: "AI Selesai", description: "Rekomendasi cerdas telah diterapkan." });
    } catch (err) {
      toast({ title: "Kesalahan AI", description: "Gagal menghasilkan rekomendasi.", variant: "destructive" });
    } finally {
      setIsAiLoading(false);
    }
  };

  const filteredData = (employeesData || []).filter(item => 
    item.nama.toLowerCase().includes(search.toLowerCase()) || 
    item.nik.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold font-headline">Daftar Rapor Safety Karyawan</h1>
          <p className="text-sm text-muted-foreground">Kelola kinerja keselamatan dan kesehatan kerja individu</p>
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
          <Dialog open={isAddOpen} onOpenChange={(val) => { setIsAddOpen(val); if(!val) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="rounded-xl shadow-lg shadow-primary/20">
                <Plus className="h-4 w-4 mr-2" /> Tambah Data
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">{formData.id ? 'Edit Data Rapor' : 'Tambah Rapor Safety'}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-4">
                {/* Personal Section */}
                <div className="space-y-4 md:col-span-12 border-b pb-4">
                  <h3 className="font-bold text-primary flex items-center gap-2 text-base">
                    <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs">1</span>
                    Personal Data
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label>NIK</Label><Input value={formData.nik} onChange={e => setFormData({...formData, nik: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Nama</Label><Input value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Departemen</Label><Input value={formData.dept} onChange={e => setFormData({...formData, dept: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Jabatan</Label><Input value={formData.jabatan} onChange={e => setFormData({...formData, jabatan: e.target.value})} /></div>
                  </div>
                </div>

                {/* Lagging Section Header */}
                <div className="md:col-span-12">
                   <h3 className="font-bold text-accent flex items-center gap-2 text-base">
                    <span className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs">2</span>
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

                {/* Leading Safety Section Header */}
                <div className="md:col-span-12 pt-4">
                   <h3 className="font-bold text-green-700 flex items-center gap-2 text-base">
                    <span className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-xs">3</span>
                    Leading Safety
                  </h3>
                </div>

                {/* SAP, P5M, Coaching, Pelanggaran Grid */}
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

                {/* Safety Concern Section Header */}
                <div className="md:col-span-6 pt-4">
                   <h3 className="font-bold text-red-700 flex items-center gap-2 text-base">
                    <span className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center text-xs">4</span>
                    Safety Concern
                  </h3>
                  <div className="space-y-4 border rounded-xl p-4 bg-red-50/30 mt-4">
                    <h4 className="font-semibold text-xs text-red-800 border-b pb-2">Catatan Kejadian</h4>
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Kejadian</Label><Input value={formData.catatanKejadian} onChange={e => setFormData({...formData, catatanKejadian: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Achieve</Label><Input value={formData.catatanAchieve} onChange={e => setFormData({...formData, catatanAchieve: e.target.value})} /></div>
                      <div className="space-y-1"><Label className="text-[10px] uppercase">Keterangan</Label><Input value={formData.catatanKeterangan} onChange={e => setFormData({...formData, catatanKeterangan: e.target.value})} /></div>
                    </div>
                  </div>
                </div>

                {/* Rekomendasi Pengembangan Section Header */}
                <div className="md:col-span-6 pt-4">
                   <h3 className="font-bold text-blue-700 flex items-center gap-2 text-base">
                    <span className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs">5</span>
                    Rekomendasi Pengembangan
                  </h3>
                  <div className="grid grid-cols-2 gap-4 mt-4">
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

                {/* Meta Section */}
                <div className="space-y-4 md:col-span-12 pt-4 border-t mt-4">
                  <h3 className="font-bold text-gray-700 flex items-center gap-2 text-base">
                    <span className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs">6</span>
                    Informasi Laporan
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Bulan</Label>
                      <Input value={formData.bulan} onChange={e => setFormData({...formData, bulan: e.target.value})} placeholder="e.g. Januari" />
                    </div>
                    <div className="space-y-2">
                      <Label>Tahun</Label>
                      <Input value={formData.tahun} onChange={e => setFormData({...formData, tahun: e.target.value})} placeholder="2024" />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Safety Concern (Narasi)</Label>
                      <Input value={formData.concern} onChange={e => setFormData({...formData, concern: e.target.value})} placeholder="e.g. Kurang disiplin APD" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Rekomendasi Tindakan (AI)</Label>
                      <Button 
                        type="button" 
                        variant="outline" 
                        size="sm" 
                        className="text-primary border-primary/20 bg-primary/5 hover:bg-primary/10 h-7"
                        onClick={generateAiRecommendation}
                        disabled={isAiLoading}
                      >
                        {isAiLoading ? <Loader2 className="h-3 w-3 mr-2 animate-spin" /> : <Sparkles className="h-3 w-3 mr-2" />}
                        Bantuan AI
                      </Button>
                    </div>
                    <Input value={formData.rekomendasi} onChange={e => setFormData({...formData, rekomendasi: e.target.value})} className="italic text-muted-foreground" />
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

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="min-w-[3200px]">
            <TableHeader className="bg-muted/30">
              {/* Level 1: Kolom Utama */}
              <TableRow className="hover:bg-transparent border-b">
                <TableHead colSpan={4} className="text-center font-bold text-primary border-r bg-primary/5 h-10">Personal Data</TableHead>
                <TableHead colSpan={6} className="text-center font-bold text-accent border-r bg-accent/5 h-10">Lagging Indicator</TableHead>
                <TableHead colSpan={12} className="text-center font-bold text-green-700 border-r bg-green-50 h-10">Leading Safety</TableHead>
                <TableHead colSpan={3} className="text-center font-bold text-red-700 border-r bg-red-50 h-10">Safety Concern</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-blue-700 border-r bg-blue-50 h-10">Rekomendasi Pengembangan</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-gray-600 border-r bg-gray-100 h-10">Waktu Laporan</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-muted-foreground bg-muted/20 h-10">Lainnya</TableHead>
                <TableHead className="bg-muted/30 w-[100px]"></TableHead>
              </TableRow>
              
              {/* Level 2: Sub-Groups */}
              <TableRow className="hover:bg-transparent border-b">
                <TableHead colSpan={4} className="border-r"></TableHead>
                {/* Lagging Sub */}
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-accent/80">Absen Sakit</TableHead>
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-accent/80">Injury / Property Damage</TableHead>
                {/* Leading Safety Sub */}
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-green-700">SAP</TableHead>
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-green-700">Narasumber P5M</TableHead>
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-green-700">Coaching Anak Asuh</TableHead>
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-green-700">Pelanggaran</TableHead>
                {/* Safety Concern Sub */}
                <TableHead colSpan={3} className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-red-700">Catatan Kejadian</TableHead>
                {/* Rekomendasi Sub */}
                <TableHead className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-blue-700">Pelatihan</TableHead>
                <TableHead className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-blue-700">Coaching</TableHead>
                {/* Waktu Sub */}
                <TableHead className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-gray-600">Bulan</TableHead>
                <TableHead className="text-center font-semibold text-[10px] uppercase border-r tracking-wider text-gray-600">Tahun</TableHead>
                {/* Meta */}
                <TableHead colSpan={2}></TableHead>
                <TableHead></TableHead>
              </TableRow>

              {/* Level 3: Detail Labels */}
              <TableRow className="text-[10px] uppercase tracking-wider font-bold">
                <TableHead className="w-[80px]">NIK</TableHead>
                <TableHead className="w-[150px]">Nama</TableHead>
                <TableHead className="w-[100px]">Dept</TableHead>
                <TableHead className="w-[120px] border-r">Jabatan</TableHead>
                
                {/* Detail Lagging - Absen */}
                <TableHead className="w-[50px] text-center">Tgt</TableHead>
                <TableHead className="w-[50px] text-center">Akt</TableHead>
                <TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                
                {/* Detail Lagging - Injury */}
                <TableHead className="w-[50px] text-center">Tgt</TableHead>
                <TableHead className="w-[50px] text-center">Akt</TableHead>
                <TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                
                {/* Detail Leading Safety */}
                <TableHead className="w-[50px] text-center">Tgt</TableHead>
                <TableHead className="w-[50px] text-center">Akt</TableHead>
                <TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead>
                <TableHead className="w-[50px] text-center">Akt</TableHead>
                <TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead>
                <TableHead className="w-[50px] text-center">Akt</TableHead>
                <TableHead className="w-[50px] text-center border-r">Ach</TableHead>
                <TableHead className="w-[50px] text-center">Tgt</TableHead>
                <TableHead className="w-[50px] text-center">Akt</TableHead>
                <TableHead className="w-[50px] text-center border-r">Ach</TableHead>

                {/* Detail Safety Concern */}
                <TableHead className="w-[80px] text-center">Kejadian</TableHead>
                <TableHead className="w-[80px] text-center">Achieve</TableHead>
                <TableHead className="w-[150px] text-center border-r">Keterangan</TableHead>

                {/* Rekomendasi */}
                <TableHead className="w-[150px] border-r">Pelatihan</TableHead>
                <TableHead className="w-[150px] border-r">Coaching</TableHead>

                {/* Waktu */}
                <TableHead className="w-[100px] border-r text-center">Bulan</TableHead>
                <TableHead className="w-[80px] border-r text-center">Tahun</TableHead>

                {/* Others */}
                <TableHead className="min-w-[150px]">Concern</TableHead>
                <TableHead className="w-[150px]">Rekomendasi AI</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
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
                    
                    {/* Lagging - Absen */}
                    <TableCell className="text-center">{item.absenTarget}</TableCell>
                    <TableCell className="text-center">{item.absenAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-blue-600">{item.absenAchieve}</TableCell>
                    
                    {/* Lagging - Injury */}
                    <TableCell className="text-center">{item.injuryTarget}</TableCell>
                    <TableCell className="text-center">{item.injuryAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-accent">{item.injuryAchieve}</TableCell>
                    
                    {/* Leading Safety - SAP */}
                    <TableCell className="text-center">{item.sapTarget}</TableCell>
                    <TableCell className="text-center">{item.sapAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-green-700">{item.sapAchieve}</TableCell>

                    {/* Leading Safety - P5M */}
                    <TableCell className="text-center">{item.p5mTarget}</TableCell>
                    <TableCell className="text-center">{item.p5mAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-green-700">{item.p5mAchieve}</TableCell>

                    {/* Leading Safety - Coaching */}
                    <TableCell className="text-center">{item.coachingTarget}</TableCell>
                    <TableCell className="text-center">{item.coachingAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-green-700">{item.coachingAchieve}</TableCell>

                    {/* Leading Safety - Pelanggaran */}
                    <TableCell className="text-center">{item.pelanggaranTarget}</TableCell>
                    <TableCell className="text-center">{item.pelanggaranAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-green-700">{item.pelanggaranAchieve}</TableCell>

                    {/* Safety Concern - Catatan Kejadian */}
                    <TableCell className="text-center">{item.catatanKejadian || '-'}</TableCell>
                    <TableCell className="text-center">{item.catatanAchieve || '-'}</TableCell>
                    <TableCell className="text-center border-r">{item.catatanKeterangan || '-'}</TableCell>
                    
                    {/* Rekomendasi Pengembangan */}
                    <TableCell className="border-r italic">{item.devPelatihan || '-'}</TableCell>
                    <TableCell className="border-r italic">{item.devCoaching || '-'}</TableCell>

                    {/* Waktu */}
                    <TableCell className="border-r text-center">{item.bulan || '-'}</TableCell>
                    <TableCell className="border-r text-center font-medium">{item.tahun || '-'}</TableCell>

                    {/* Meta Data */}
                    <TableCell><div className="truncate max-w-[150px] font-medium text-red-600" title={item.concern}>{item.concern || '-'}</div></TableCell>
                    <TableCell><div className="truncate max-w-[150px] italic text-muted-foreground" title={item.rekomendasi}>{item.rekomendasi || '-'}</div></TableCell>
                    
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-1">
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
    </div>
  );
}
