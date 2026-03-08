'use client';

import { useState } from 'react';
import { doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Image as ImageIcon, Loader2, Save, UploadCloud, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  useFirestore, 
  useDoc, 
  useMemoFirebase, 
  useUser,
  setDocumentNonBlocking,
  useStorage 
} from '@/firebase';

export default function SettingsPage() {
  const db = useFirestore();
  const { user } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const settingsRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'company_profile', 'profile');
  }, [db, user]);
  
  const { data: settingsData, isLoading } = useDoc(settingsRef);

  const [uploading, setUploading] = useState(false);
  const [localCompanyName, setLocalCompanyName] = useState('');
  const [localLogoUrl, setLocalLogoUrl] = useState('');

  // Sinkronisasi data awal jika belum ada input lokal
  const companyName = localCompanyName || settingsData?.companyName || 'HSE Guardian';
  const logoUrl = localLogoUrl || settingsData?.companyLogoUrl || '';

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validasi ukuran file (misal maks 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({ 
        title: "File Terlalu Besar", 
        description: "Ukuran logo maksimal adalah 2MB.", 
        variant: "destructive" 
      });
      return;
    }

    setUploading(true);
    try {
      const fileName = `${user.uid}_${Date.now()}_${file.name}`;
      const storageRef = ref(storage, `logos/${fileName}`);
      
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      
      setLocalLogoUrl(url);
      toast({ 
        title: "Logo Terunggah", 
        description: "Logo berhasil diunggah. Klik 'Simpan Perubahan' untuk menerapkan." 
      });
    } catch (err: any) {
      console.error("Upload error:", err);
      toast({ 
        title: "Gagal Mengunggah", 
        description: err.message || "Terjadi kesalahan saat mengunggah. Pastikan Firebase Storage sudah aktif di konsol.", 
        variant: "destructive" 
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = () => {
    if (!settingsRef) return;
    
    setDocumentNonBlocking(settingsRef, {
      companyName,
      companyLogoUrl: logoUrl,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    
    toast({ title: "Pengaturan Disimpan", description: "Profil perusahaan berhasil diperbarui." });
  };

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Card className="border-none shadow-sm overflow-hidden">
        <CardHeader className="bg-primary/5 pb-8 pt-10">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-white rounded-2xl shadow-sm border">
              <ShieldCheck className="h-10 w-10 text-primary" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold font-headline">Pengaturan Perusahaan</CardTitle>
              <CardDescription>Sesuaikan identitas digital HSE Guardian untuk perusahaan Anda</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-8 space-y-8">
          <div className="space-y-4">
            <Label htmlFor="compName" className="text-base font-semibold">Nama Perusahaan</Label>
            <input 
              id="compName" 
              value={companyName} 
              onChange={e => setLocalCompanyName(e.target.value)} 
              className="flex h-12 w-full rounded-md border border-input px-4 text-lg bg-muted/30 focus:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
            />
          </div>

          <div className="space-y-4">
            <Label className="text-base font-semibold">Logo Perusahaan</Label>
            <div className="flex flex-col md:flex-row items-center gap-6 p-6 rounded-2xl border-2 border-dashed border-muted bg-muted/10">
              <div className="w-24 h-24 bg-white rounded-2xl border-2 border-muted shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  <img src={logoUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="h-10 w-10 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-4 flex-1">
                <div className="flex flex-wrap gap-2">
                  <Input 
                    id="logoUpload" 
                    type="file" 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={uploading}
                  />
                  <Button asChild variant="secondary" className="cursor-pointer" disabled={uploading}>
                    <label htmlFor="logoUpload">
                      {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UploadCloud className="h-4 w-4 mr-2" />}
                      Pilih File Logo
                    </label>
                  </Button>
                  {logoUrl && (
                    <Button variant="ghost" className="text-red-500 hover:text-red-600" onClick={() => setLocalLogoUrl('')}>
                      Hapus
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Format: PNG, JPG, WEBP (Maks. 2MB). Rekomendasi ukuran persegi (512x512px).</p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t flex justify-end">
            <Button size="lg" className="px-10 rounded-xl" onClick={handleSave}>
              <Save className="h-4 w-4 mr-2" />
              Simpan Perubahan
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
