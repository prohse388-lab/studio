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
import { Badge } from '@/components/ui/badge';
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
  // Leading
  leadingSafety: string;
  leadingHealth: string;
  concern: string;
  rekomendasi: string;
  periode: string;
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
    leadingSafety: '0%', leadingHealth: '0%', concern: '', rekomendasi: '', periode: 'Januari 2024'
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
      leadingSafety: '0%', leadingHealth: '0%', concern: '', rekomendasi: '', periode: 'Januari 2024'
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
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">{formData.id ? 'Edit Data Rapor' : 'Tambah Rapor Safety'}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-4">
                {/* Personal Section */}
                <div className="space-y-4 md:col-span-3 border-b pb-4">
                  <h3 className="font-bold text-primary flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs">1</span>
                    Data Personal
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2"><Label>NIK</Label><Input value={formData.nik} onChange={e => setFormData({...formData, nik: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Nama</Label><Input value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Departemen</Label><Input value={formData.dept} onChange={e => setFormData({...formData, dept: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Jabatan</Label><Input value={formData.jabatan} onChange={e => setFormData({...formData, jabatan: e.target.value})} /></div>
                  </div>
                </div>

                {/* Lagging Section - Absen Sakit */}
                <div className="space-y-4 border-r pr-4">
                  <h3 className="font-bold text-accent flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs">2</span>
                    Absen Sakit
                  </h3>
                  <div className="space-y-3">
                    <div className="space-y-1"><Label className="text-xs">Target</Label><Input value={formData.absenTarget} onChange={e => setFormData({...formData, absenTarget: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-xs">Aktual</Label><Input value={formData.absenAktual} onChange={e => setFormData({...formData, absenAktual: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-xs">Achieve</Label><Input value={formData.absenAchieve} onChange={e => setFormData({...formData, absenAchieve: e.target.value})} /></div>
                  </div>
                </div>

                {/* Lagging Section - Injury */}
                <div className="space-y-4 border-r pr-4">
                  <h3 className="font-bold text-accent flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-xs">3</span>
                    Injury / PD
                  </h3>
                  <div className="space-y-3">
                    <div className="space-y-1"><Label className="text-xs">Target</Label><Input value={formData.injuryTarget} onChange={e => setFormData({...formData, injuryTarget: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-xs">Aktual</Label><Input value={formData.injuryAktual} onChange={e => setFormData({...formData, injuryAktual: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-xs">Achieve</Label><Input value={formData.injuryAchieve} onChange={e => setFormData({...formData, injuryAchieve: e.target.value})} /></div>
                  </div>
                </div>

                {/* Leading Section */}
                <div className="space-y-4">
                  <h3 className="font-bold text-green-600 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-xs">4</span>
                    Leading %
                  </h3>
                  <div className="space-y-3">
                    <div className="space-y-1"><Label className="text-xs">Safety (%)</Label><Input value={formData.leadingSafety} onChange={e => setFormData({...formData, leadingSafety: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-xs">Health (%)</Label><Input value={formData.leadingHealth} onChange={e => setFormData({...formData, leadingHealth: e.target.value})} /></div>
                    <div className="space-y-1"><Label className="text-xs">Periode</Label><Input value={formData.periode} onChange={e => setFormData({...formData, periode: e.target.value})} /></div>
                  </div>
                </div>

                {/* Concerns Section */}
                <div className="space-y-4 md:col-span-3 pt-4 border-t">
                  <div className="space-y-2">
                    <Label>Safety Concern</Label>
                    <Input value={formData.concern} onChange={e => setFormData({...formData, concern: e.target.value})} placeholder="e.g. Kurang disiplin APD" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Rekomendasi Tindakan</Label>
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
          <Table className="min-w-[1400px]">
            <TableHeader className="bg-muted/30">
              {/* Row 1: Kolom Utama */}
              <TableRow className="hover:bg-transparent border-b">
                <TableHead colSpan={4} className="text-center font-bold text-primary border-r bg-primary/5 h-10">Personal Data</TableHead>
                <TableHead colSpan={6} className="text-center font-bold text-accent border-r bg-accent/5 h-10">Lagging Indicator</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-green-700 border-r bg-green-50 h-10">Leading Indicator</TableHead>
                <TableHead colSpan={2} className="text-center font-bold text-muted-foreground bg-muted/20 h-10">Lainnya</TableHead>
                <TableHead className="bg-muted/30 w-[100px]"></TableHead>
              </TableRow>
              {/* Row 2: Sub-grup Lagging */}
              <TableRow className="hover:bg-transparent border-b">
                <TableHead colSpan={4} className="border-r"></TableHead>
                <TableHead colSpan={3} className="text-center font-semibold text-xs border-r">Absen Sakit</TableHead>
                <TableHead colSpan={3} className="text-center font-semibold text-xs border-r">Injury / Property Damage</TableHead>
                <TableHead colSpan={2} className="border-r"></TableHead>
                <TableHead colSpan={2}></TableHead>
                <TableHead></TableHead>
              </TableRow>
              {/* Row 3: Detail Kolom */}
              <TableRow className="text-[11px] uppercase tracking-wider font-bold">
                <TableHead className="w-[80px]">NIK</TableHead>
                <TableHead className="w-[150px]">Nama</TableHead>
                <TableHead>Dept</TableHead>
                <TableHead className="border-r">Jabatan</TableHead>
                {/* Absen */}
                <TableHead className="w-[60px] text-center">Tgt</TableHead>
                <TableHead className="w-[60px] text-center">Akt</TableHead>
                <TableHead className="w-[60px] text-center border-r">Ach</TableHead>
                {/* Injury */}
                <TableHead className="w-[60px] text-center">Tgt</TableHead>
                <TableHead className="w-[60px] text-center">Akt</TableHead>
                <TableHead className="w-[60px] text-center border-r">Ach</TableHead>
                {/* Leading */}
                <TableHead className="w-[70px] text-center">Safety</TableHead>
                <TableHead className="w-[70px] text-center border-r">Health</TableHead>
                {/* Others */}
                <TableHead className="min-w-[150px]">Concern</TableHead>
                <TableHead className="w-[100px]">Periode</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isDataLoading ? (
                <TableRow><TableCell colSpan={15} className="h-32 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></TableCell></TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow><TableCell colSpan={15} className="h-32 text-center text-muted-foreground">Tidak ada data ditemukan.</TableCell></TableRow>
              ) : (
                filteredData.map((item) => (
                  <TableRow key={item.id} className="group hover:bg-muted/20 text-xs">
                    <TableCell className="font-medium text-primary">{item.nik}</TableCell>
                    <TableCell className="font-semibold">{item.nama}</TableCell>
                    <TableCell className="font-medium text-gray-600">{item.dept}</TableCell>
                    <TableCell className="text-muted-foreground border-r">{item.jabatan}</TableCell>
                    
                    {/* Absen Data */}
                    <TableCell className="text-center">{item.absenTarget}</TableCell>
                    <TableCell className="text-center">{item.absenAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-blue-600">{item.absenAchieve}</TableCell>
                    
                    {/* Injury Data */}
                    <TableCell className="text-center">{item.injuryTarget}</TableCell>
                    <TableCell className="text-center">{item.injuryAktual}</TableCell>
                    <TableCell className="text-center border-r font-bold text-accent">{item.injuryAchieve}</TableCell>
                    
                    {/* Leading Data */}
                    <TableCell className="text-center text-green-700 font-medium">{item.leadingSafety}</TableCell>
                    <TableCell className="text-center border-r text-green-700 font-medium">{item.leadingHealth}</TableCell>
                    
                    {/* Meta Data */}
                    <TableCell><div className="truncate max-w-[150px] font-medium text-red-600" title={item.concern}>{item.concern || '-'}</div></TableCell>
                    <TableCell className="text-muted-foreground">{item.periode}</TableCell>
                    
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
