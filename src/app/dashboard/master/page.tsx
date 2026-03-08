
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc,
  query,
  orderBy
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
  const [data, setData] = useState<EmployeeSafety[]>([]);
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [formData, setFormData] = useState<EmployeeSafety>({
    nik: '', nama: '', dept: '', jabatan: '', lagging: '0', 
    leadingSafety: '0%', leadingHealth: '0%', concern: '', rekomendasi: '', periode: 'Januari 2024'
  });
  const { toast } = useToast();

  useEffect(() => {
    const q = query(collection(db, 'employees'), orderBy('nik', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: EmployeeSafety[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as EmployeeSafety);
      });
      setData(items);
    });
    return () => unsubscribe();
  }, []);

  const handleSave = async () => {
    try {
      if (formData.id) {
        await updateDoc(doc(db, 'employees', formData.id), { ...formData });
        toast({ title: "Success", description: "Record updated successfully." });
      } else {
        await addDoc(collection(db, 'employees'), { ...formData });
        toast({ title: "Success", description: "New record added." });
      }
      setIsAddOpen(false);
      resetForm();
    } catch (err) {
      toast({ title: "Error", description: "Failed to save record.", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    try {
      await deleteDoc(doc(db, 'employees', id));
      toast({ title: "Deleted", description: "Record has been removed." });
    } catch (err) {
      toast({ title: "Error", description: "Failed to delete.", variant: "destructive" });
    }
  };

  const resetForm = () => {
    setFormData({
      nik: '', nama: '', dept: '', jabatan: '', lagging: '0', 
      leadingSafety: '0%', leadingHealth: '0%', concern: '', rekomendasi: '', periode: 'Januari 2024'
    });
  };

  const generateAiRecommendation = async () => {
    if (!formData.concern) {
      toast({ title: "Input Required", description: "Please enter a safety concern first.", variant: "destructive" });
      return;
    }
    setIsAiLoading(true);
    try {
      const result = await aiSafetyRecommendationGenerator({ safetyConcern: formData.concern });
      setFormData(prev => ({ ...prev, rekomendasi: result.recommendations.join('. ') }));
      toast({ title: "AI Generation Complete", description: "Smart recommendations applied." });
    } catch (err) {
      toast({ title: "AI Error", description: "Failed to generate recommendations.", variant: "destructive" });
    } finally {
      setIsAiLoading(false);
    }
  };

  const filteredData = data.filter(item => 
    item.nama.toLowerCase().includes(search.toLowerCase()) || 
    item.nik.includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl font-bold font-headline">Daftar Rapor Safety Karyawan</h1>
          <p className="text-sm text-muted-foreground">Manage and monitor individual employee safety performance</p>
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
                      GenAI Assist
                    </Button>
                  </div>
                  <Input value={formData.rekomendasi} onChange={e => setFormData({...formData, rekomendasi: e.target.value})} className="italic text-muted-foreground" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                <Button onClick={handleSave}>Save Changes</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[100px]">NIK</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead>Dept/Jabatan</TableHead>
                <TableHead>Lagging</TableHead>
                <TableHead>Safety %</TableHead>
                <TableHead>Health %</TableHead>
                <TableHead>Concern</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-32 text-center text-muted-foreground">No records found.</TableCell>
                </TableRow>
              ) : (
                filteredData.map((item) => (
                  <TableRow key={item.id} className="group hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-primary">{item.nik}</TableCell>
                    <TableCell className="font-semibold">{item.nama}</TableCell>
                    <TableCell>
                      <div className="text-xs font-bold text-gray-700">{item.dept}</div>
                      <div className="text-[10px] text-muted-foreground">{item.jabatan}</div>
                    </TableCell>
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
