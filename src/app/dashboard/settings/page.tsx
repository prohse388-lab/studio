
'use client';

import { useState, useEffect } from 'react';
import { db, storage } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Image as ImageIcon, Loader2, Save, UploadCloud, ShieldCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companyName, setCompanyName] = useState('SafetyCorp');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchSettings = async () => {
      const d = await getDoc(doc(db, 'settings', 'general'));
      if (d.exists()) {
        const data = d.data();
        setCompanyName(data.companyName);
        setLogoUrl(data.companyLogo);
      }
      setLoading(false);
    };
    fetchSettings();
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const storageRef = ref(storage, `logos/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setLogoUrl(url);
      toast({ title: "Logo Uploaded", description: "Save changes to apply permanently." });
    } catch (err) {
      toast({ title: "Upload Failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'general'), {
        companyName,
        companyLogo: logoUrl,
        updatedAt: new Date().toISOString()
      });
      toast({ title: "Settings Saved", description: "Company profile updated successfully." });
    } catch (err) {
      toast({ title: "Save Failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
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
            <Input 
              id="compName" 
              value={companyName} 
              onChange={e => setCompanyName(e.target.value)} 
              className="h-12 text-lg px-4 bg-muted/30 focus:bg-white transition-all"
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
                    <Button variant="ghost" className="text-red-500 hover:text-red-600" onClick={() => setLogoUrl('')}>
                      Hapus
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Format: PNG, JPG, WEBP (Maks. 2MB). Rekomendasi ukuran persegi (512x512px).</p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t flex justify-end">
            <Button size="lg" className="px-10 rounded-xl" onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Simpan Perubahan
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
