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
  lagging: string;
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
    nik: '', nama: '', dept: '', jabatan: '', lagging: '0', 
    leadingSafety: '0%', leadingHealth: '0%', concern: '', rekomendasi: '', periode: 'Januari 2024'
  });

  // Menunda query hingga user tersedia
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
      nik: '', nama: '', dept: '', jabatan: '', lagging: '0', 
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
          <p className="text-sm text-muted-foreground">Kelola dan pantau kinerja keselamatan individu karyawan</p>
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
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">{formData.id ? 'Edit Data Rapor' : 'Tambah Rapor Safety'}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                <div className="space-y-2">
                  <Label>NIK</Label>
                  <Input value={formData.nik} onChange={e => setFormData({...formData, nik: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Nama Lengkap</Label>
                  <Input value={formData.nama} onChange={e => setFormData({...formData, nama: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Departemen</Label>
                  <Input value={formData.dept} onChange={e => setFormData({...formData, dept: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Jabatan</Label>
                  <Input value={formData.jabatan} onChange={e => setFormData({...formData, jabatan: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Lagging Indicator (LTI)</Label>
                  <Input value={formData.lagging} onChange={e => setFormData({...formData, lagging: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Leading Safety (%)</Label>
                  <Input value={formData.leadingSafety} onChange={e => setFormData({...formData, leadingSafety: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Leading Health (%)</Label>
                  <Input value={formData.leadingHealth} onChange={e => setFormData({...formData, leadingHealth: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <Label>Periode</Label>
                  <Input value={formData.periode} onChange={e => setFormData({...formData, periode: e.target.value})} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Safety Concern</Label>
                  <Input value={formData.concern} onChange={e => setFormData({...formData, concern: e.target.value})} placeholder="e.g. Kurang disiplin APD" />
                </div>
                <div className="space-y-2 md:col-span-2">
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
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Batal</Button>
                <Button onClick={handleSave}>Simpan Perubahan</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              {/* Header Grup Utama */}
              <TableRow className="hover:bg-transparent border-b-0">
                <TableHead colSpan={4} className="text-center font-bold text-primary border-r h-10 bg-primary/5">
                  Personal Data
                </TableHead>
                <TableHead colSpan={5} className="text-center font-bold text-muted-foreground h-10 bg-muted/20">
                  Safety Performance
                </TableHead>
                <TableHead className="bg-muted/30"></TableHead>
              </TableRow>
              {/* Header Kolom Individu */}
              <TableRow>
                <TableHead className="w-[100px]">NIK</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Departemen</TableHead>
                <TableHead className="border-r">Jabatan</TableHead>
                <TableHead>Lagging</TableHead>
                <TableHead>Safety %</TableHead>
                <TableHead>Health %</TableHead>
                <TableHead>Concern</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isDataLoading ? (
                <TableRow>
                  <TableCell colSpan={10} className="h-32 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <span className="text-sm text-muted-foreground mt-2 block">Memuat data...</span>
                  </TableCell>
                </TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="h-32 text-center text-muted-foreground">Tidak ada data ditemukan.</TableCell>
                </TableRow>
              ) : (
                filteredData.map((item) => (
                  <TableRow key={item.id} className="group hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-primary">{item.nik}</TableCell>
                    <TableCell className="font-semibold">{item.nama}</TableCell>
                    <TableCell className="text-xs font-bold text-gray-700">{item.dept}</TableCell>
                    <TableCell className="text-xs text-muted-foreground border-r">{item.jabatan}</TableCell>
                    <TableCell>
                      <Badge variant={item.lagging === '0' ? 'outline' : 'destructive'} className={item.lagging === '0' ? 'border-green-200 bg-green-50 text-green-700' : ''}>
                        {item.lagging}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.leadingSafety}</TableCell>
                    <TableCell>{item.leadingHealth}</TableCell>
                    <TableCell>
                      <div className="max-w-[150px] truncate text-xs text-accent font-medium" title={item.concern}>
                        {item.concern}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{item.periode}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => { setFormData(item); setIsAddOpen(true); }}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600" onClick={() => handleDelete(item.id!)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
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