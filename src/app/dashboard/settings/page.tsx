'use client';

import { useState } from 'react';
import { doc, collection } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ImageIcon, 
  Loader2, 
  Save, 
  UploadCloud, 
  ShieldCheck, 
  Users, 
  UserPlus, 
  Trash2, 
  Link as LinkIcon,
  ShieldAlert,
  ArrowRightLeft
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  useFirestore, 
  useDoc, 
  useCollection,
  useMemoFirebase, 
  useUser,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking,
  useStorage 
} from '@/firebase';

export default function SettingsPage() {
  const db = useFirestore();
  const { user: currentUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const settingsRef = useMemoFirebase(() => {
    if (!currentUser) return null;
    return doc(db, 'company_profile', 'profile');
  }, [db, currentUser]);
  const { data: settingsData, isLoading } = useDoc(settingsRef);

  // Data User & Admin
  const usersQuery = useMemoFirebase(() => collection(db, 'users'), [db]);
  const { data: allUsers } = useCollection(usersQuery);

  const adminQuery = useMemoFirebase(() => collection(db, 'roles_admin'), [db]);
  const { data: admins } = useCollection(adminQuery);

  const [uploading, setUploading] = useState(false);
  const [localCompanyName, setLocalCompanyName] = useState('');
  const [localLogoUrl, setLocalLogoUrl] = useState('');
  
  // State untuk penautan NIK
  const [selectedUserForNik, setSelectedUserForNik] = useState('');
  const [nikInput, setNikInput] = useState('');

  const companyName = localCompanyName || settingsData?.companyName || 'HSE Guardian';
  const logoUrl = localLogoUrl || settingsData?.companyLogoUrl || '';

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;

    setUploading(true);
    try {
      const fileName = `${currentUser.uid}_${Date.now()}_${file.name}`;
      const storageRef = ref(storage, `logos/${fileName}`);
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      setLocalLogoUrl(url);
      toast({ title: "Logo Terunggah", description: "Klik simpan untuk menerapkan." });
    } catch (err: any) {
      toast({ title: "Gagal", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = () => {
    if (!settingsRef) return;
    setDocumentNonBlocking(settingsRef, {
      companyName,
      companyLogoUrl: logoUrl,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    toast({ title: "Tersimpan", description: "Profil perusahaan diperbarui." });
  };

  const handleAddAdmin = (uid: string) => {
    const userToMakeAdmin = allUsers?.find(u => u.id === uid);
    if (!userToMakeAdmin) return;
    setDocumentNonBlocking(doc(db, 'roles_admin', uid), {
      email: userToMakeAdmin.email,
      addedAt: new Date().toISOString()
    }, { merge: true });
    toast({ title: "Admin Ditambahkan", description: `${userToMakeAdmin.email} sekarang memiliki akses admin.` });
    setSelectedUserForNik('');
  };

  const handleRemoveAdmin = (uid: string) => {
    if (uid === currentUser?.uid) {
      toast({ title: "Gagal", description: "Anda tidak bisa menghapus diri sendiri.", variant: "destructive" });
      return;
    }
    deleteDocumentNonBlocking(doc(db, 'roles_admin', uid));
    toast({ title: "Akses Dicabut", description: "Email tersebut sekarang berstatus sebagai karyawan biasa." });
  };

  const handleUpdateNik = () => {
    if (!selectedUserForNik || !nikInput) return;
    setDocumentNonBlocking(doc(db, 'users', selectedUserForNik), {
      nik: nikInput
    }, { merge: true });
    toast({ title: "Berhasil", description: "Akun login berhasil ditautkan ke NIK Karyawan." });
    setSelectedUserForNik('');
    setNikInput('');
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col space-y-2 mb-4">
        <h1 className="text-3xl font-black font-headline tracking-tight">Konfigurasi Sistem</h1>
        <p className="text-muted-foreground italic">Kelola profil perusahaan, otorisasi admin, dan akses rapor karyawan.</p>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-8 h-12 rounded-xl bg-muted/50 p-1">
          <TabsTrigger value="profile" className="rounded-lg font-bold">Profil Perusahaan</TabsTrigger>
          <TabsTrigger value="admins" className="rounded-lg font-bold">Manajemen Admin</TabsTrigger>
          <TabsTrigger value="users" className="rounded-lg font-bold">Akses Rapor</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="border-none shadow-xl overflow-hidden rounded-2xl">
            <CardHeader className="bg-primary/5 pb-8">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white rounded-xl shadow-sm border">
                  <ShieldCheck className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Identitas Institusi</CardTitle>
                  <CardDescription>Informasi ini akan tercetak secara resmi di header Rapor K3.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="space-y-4">
                <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">Nama Perusahaan / Site</Label>
                <Input value={companyName} onChange={e => setLocalCompanyName(e.target.value)} className="h-12 text-lg font-bold rounded-xl" />
              </div>
              <div className="space-y-4">
                <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">Logo Digital Perusahaan</Label>
                <div className="flex items-center gap-6 p-6 rounded-2xl border-2 border-dashed bg-muted/20">
                  <div className="w-24 h-24 bg-white rounded-xl border-2 flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                    {logoUrl ? <img src={logoUrl} alt="Preview" className="w-full h-full object-cover" /> : <ImageIcon className="text-muted-foreground" />}
                  </div>
                  <div className="space-y-2">
                    <input id="logoUp" type="file" className="hidden" accept="image/*" onChange={handleLogoUpload} disabled={uploading} />
                    <Button asChild variant="outline" className="rounded-xl border-primary text-primary hover:bg-primary/5 cursor-pointer">
                      <label htmlFor="logoUp">
                        {uploading ? <Loader2 className="animate-spin mr-2" /> : <UploadCloud className="mr-2" />}
                        Ganti Logo
                      </label>
                    </Button>
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Format PNG/JPG (Maks 2MB)</p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <Button size="lg" className="rounded-xl font-black px-10 shadow-lg shadow-primary/20" onClick={handleSaveProfile}>
                  <Save className="mr-2" /> Simpan Konfigurasi
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="admins">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-accent/5">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white rounded-xl shadow-sm border">
                  <ShieldAlert className="h-8 w-8 text-accent" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Otorisasi Administrator</CardTitle>
                  <CardDescription>Tentukan email mana saja yang memiliki hak akses penuh untuk mengelola data master.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                <div className="bg-muted/30 p-4 rounded-xl space-y-4">
                  <Label className="text-xs font-black uppercase">Angkat Admin Baru dari User Terdaftar</Label>
                  <div className="flex gap-2">
                    <select 
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={selectedUserForNik}
                      onChange={e => setSelectedUserForNik(e.target.value)}
                    >
                      <option value="">Pilih email user...</option>
                      {allUsers?.filter(u => !admins?.find(a => a.id === u.id)).map(u => (
                        <option key={u.id} value={u.id}>{u.email}</option>
                      ))}
                    </select>
                    <Button disabled={!selectedUserForNik} onClick={() => handleAddAdmin(selectedUserForNik)}>
                      <UserPlus className="mr-2 h-4 w-4" /> Angkat Admin
                    </Button>
                  </div>
                </div>

                <div className="border rounded-xl">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 border-b">
                        <th className="text-left p-4 font-black uppercase text-[10px]">Email Administrator</th>
                        <th className="text-center p-4 font-black uppercase text-[10px]">Peran</th>
                        <th className="text-right p-4 font-black uppercase text-[10px]">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {admins?.map(admin => (
                        <tr key={admin.id} className="border-b">
                          <td className="p-4 font-bold">{admin.email}</td>
                          <td className="p-4 text-center">
                            <span className="text-[10px] bg-accent/10 text-accent px-2 py-1 rounded-full font-bold uppercase tracking-wider">Administrator</span>
                          </td>
                          <td className="p-4 text-right">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-red-500 hover:bg-red-50 rounded-lg"
                              onClick={() => handleRemoveAdmin(admin.id)}
                              disabled={admin.id === currentUser?.uid}
                            >
                              <ArrowRightLeft className="h-4 w-4 mr-2" /> Jadikan Karyawan
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-blue-50/50">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white rounded-xl shadow-sm border">
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Penautan Akun Peserta</CardTitle>
                  <CardDescription>Tautkan email login ke NIK Karyawan agar mereka dapat melihat Rapor K3 secara mandiri.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-6">
                <div className="bg-blue-50 border border-blue-100 p-5 rounded-xl space-y-4">
                  <h3 className="text-sm font-black text-blue-900 uppercase">Input Link NIK</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-blue-900/70">Pilih User Login</Label>
                      <select 
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={selectedUserForNik}
                        onChange={e => setSelectedUserForNik(e.target.value)}
                      >
                        <option value="">Pilih User...</option>
                        {allUsers?.map(u => (
                          <option key={u.id} value={u.id}>{u.email} {u.nik ? `(Taut: ${u.nik})` : '(Belum Taut)'}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-blue-900/70">Nomor Induk Karyawan (NIK)</Label>
                      <div className="flex gap-2">
                        <Input placeholder="Tulis NIK yang sesuai..." value={nikInput} onChange={e => setNikInput(e.target.value)} />
                        <Button className="bg-blue-600 hover:bg-blue-700 rounded-xl" onClick={handleUpdateNik}>
                          <LinkIcon className="mr-2 h-4 w-4" /> Simpan Tautan
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border rounded-xl">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 border-b text-[10px] font-black uppercase">
                        <th className="text-left p-4">Email Karyawan</th>
                        <th className="text-left p-4">NIK Terhubung</th>
                        <th className="text-center p-4">Status Akses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allUsers?.map(u => (
                        <tr key={u.id} className="border-b">
                          <td className="p-4">{u.email}</td>
                          <td className="p-4 font-black text-blue-700">{u.nik || '-'}</td>
                          <td className="p-4 text-center">
                            {admins?.find(a => a.id === u.id) ? (
                              <span className="text-[9px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-bold uppercase">ADMIN</span>
                            ) : (
                              <span className="text-[9px] bg-green-50 text-green-600 px-2 py-0.5 rounded-full font-bold uppercase">KARYAWAN</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}