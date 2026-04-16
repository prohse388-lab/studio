
'use client';

import { useState, useEffect } from 'react';
import { doc, collection } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ImageIcon, 
  Loader2, 
  Save, 
  ShieldCheck, 
  Users, 
  UserPlus, 
  Link as LinkIcon,
  ShieldAlert,
  ArrowRightLeft,
  Clock,
  UserCheck,
  Mail,
  ExternalLink,
  Info,
  PenTool,
  User as UserIcon,
  Briefcase
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { 
  useFirestore, 
  useDoc, 
  useCollection,
  useMemoFirebase, 
  useUser,
  setDocumentNonBlocking,
  deleteDocumentNonBlocking
} from '@/firebase';

export default function SettingsPage() {
  const db = useFirestore();
  const { user: currentUser } = useUser();
  const { toast } = useToast();
  
  const settingsRef = useMemoFirebase(() => {
    if (!currentUser) return null;
    return doc(db, 'company_profile', 'profile');
  }, [db, currentUser]);
  const { data: settingsData, isLoading } = useDoc(settingsRef);

  const usersQuery = useMemoFirebase(() => collection(db, 'users'), [db]);
  const { data: allUsers } = useCollection(usersQuery);

  const adminQuery = useMemoFirebase(() => collection(db, 'roles_admin'), [db]);
  const { data: admins } = useCollection(adminQuery);

  // Signatory States
  const [signatories, setSignatories] = useState({
    preparedByName: '',
    preparedByTitle: 'HSE Officer',
    acknowledgedByName: '',
    acknowledgedByTitle: 'HSE Superintendent',
    approvedByName: '',
    approvedByTitle: 'Project Manager'
  });

  const [localCompanyName, setLocalCompanyName] = useState('');
  const [localLogoUrl, setLocalLogoUrl] = useState('');
  const [testLogoError, setTestLogoError] = useState(false);
  
  const [selectedUserForNik, setSelectedUserForNik] = useState('');
  const [nikInput, setNikInput] = useState('');

  useEffect(() => {
    if (settingsData) {
      setLocalCompanyName(settingsData.companyName || '');
      setLocalLogoUrl(settingsData.companyLogoUrl || '');
      setSignatories({
        preparedByName: settingsData.preparedByName || '',
        preparedByTitle: settingsData.preparedByTitle || 'HSE Officer',
        acknowledgedByName: settingsData.acknowledgedByName || '',
        acknowledgedByTitle: settingsData.acknowledgedByTitle || 'HSE Superintendent',
        approvedByName: settingsData.approvedByName || '',
        approvedByTitle: settingsData.approvedByTitle || 'Project Manager'
      });
    }
  }, [settingsData]);

  const handleSaveAll = () => {
    if (!settingsRef) return;
    setDocumentNonBlocking(settingsRef, {
      companyName: localCompanyName || settingsData?.companyName || 'HSE Guardian',
      companyLogoUrl: localLogoUrl || settingsData?.companyLogoUrl || '',
      ...signatories,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    toast({ title: "Tersimpan", description: "Seluruh konfigurasi sistem telah diperbarui." });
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

  const handleAddAdmin = (uid: string) => {
    const userToMakeAdmin = allUsers?.find(u => u.id === uid);
    if (!userToMakeAdmin) return;
    setDocumentNonBlocking(doc(db, 'roles_admin', uid), {
      email: userToMakeAdmin.email,
      displayName: userToMakeAdmin.displayName || '',
      addedAt: new Date().toISOString()
    }, { merge: true });
    toast({ title: "Admin Ditambahkan", description: `${userToMakeAdmin.email} sekarang memiliki akses admin.` });
  };

  const handleRemoveAdmin = (uid: string) => {
    if (uid === currentUser?.uid) {
      toast({ title: "Gagal", description: "Anda tidak bisa menghapus diri sendiri.", variant: "destructive" });
      return;
    }
    deleteDocumentNonBlocking(doc(db, 'roles_admin', uid));
    toast({ title: "Akses Dicabut", description: "Email tersebut sekarang berstatus sebagai karyawan biasa." });
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col space-y-2 mb-4">
        <h1 className="text-3xl font-black font-headline tracking-tight uppercase text-primary">Konfigurasi Sistem</h1>
        <p className="text-muted-foreground italic font-medium">Kelola profil perusahaan, penandatangan rapor, dan otorisasi admin.</p>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-8 h-12 rounded-xl bg-muted/50 p-1">
          <TabsTrigger value="profile" className="rounded-lg font-bold">Profil & Logo</TabsTrigger>
          <TabsTrigger value="signatories" className="rounded-lg font-bold">Penandatangan</TabsTrigger>
          <TabsTrigger value="admins" className="rounded-lg font-bold">Admin & Waiting</TabsTrigger>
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
                <Input 
                  value={localCompanyName} 
                  onChange={e => setLocalCompanyName(e.target.value)} 
                  className="h-12 text-lg font-bold rounded-xl" 
                  placeholder="Contoh: PT. MANDIRI HSE"
                />
              </div>
              
              <div className="space-y-4">
                <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">Logo Digital Perusahaan</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed bg-muted/20">
                    <div className="w-32 h-32 bg-white rounded-xl border-2 flex items-center justify-center overflow-hidden mb-4 shadow-sm">
                      {localLogoUrl && !testLogoError ? (
                        <img 
                          src={localLogoUrl} 
                          alt="Preview" 
                          className="w-full h-full object-cover" 
                          crossOrigin="anonymous"
                          onError={() => setTestLogoError(true)}
                        />
                      ) : (
                        <ImageIcon className="text-muted-foreground h-12 w-12" />
                      )}
                    </div>
                  </div>
                  <div className="p-6 rounded-2xl border bg-muted/10 flex flex-col justify-center space-y-4">
                    <div className="space-y-2">
                      <Label className="text-xs font-black uppercase flex items-center gap-2 text-primary">
                        <LinkIcon className="h-4 w-4" /> Link Gambar Langsung
                      </Label>
                      <Input 
                        placeholder="https://example.com/logo.png" 
                        value={localLogoUrl} 
                        onChange={(e) => { setLocalLogoUrl(e.target.value); setTestLogoError(false); }}
                        className="rounded-xl h-11"
                      />
                    </div>
                    <div className="bg-white/80 p-3 rounded-xl border text-[10px] text-muted-foreground leading-tight italic">
                      Gunakan link yang berakhir dengan .png, .jpg, atau .jpeg. Jika menggunakan Google Drive, gunakan format: https://drive.google.com/uc?export=view&id=FILE_ID
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end"><Button size="lg" className="rounded-xl font-black px-12" onClick={handleSaveAll}><Save className="mr-2" /> Simpan Perubahan</Button></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="signatories">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-accent/5">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white rounded-xl shadow-sm border text-accent">
                  <PenTool className="h-8 w-8" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Penandatangan Rapor</CardTitle>
                  <CardDescription>Kelola nama dan jabatan pejabat yang akan tercantum di bagian bawah laporan PDF.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Prepared By */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4">1. Disusun Oleh</h3>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label>
                    <div className="relative"><UserIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-10" value={signatories.preparedByName} onChange={e => setSignatories({...signatories, preparedByName: e.target.value})} /></div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Jabatan</Label>
                    <div className="relative"><Briefcase className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-10" value={signatories.preparedByTitle} onChange={e => setSignatories({...signatories, preparedByTitle: e.target.value})} /></div>
                  </div>
                </div>

                {/* Acknowledged By */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4">2. Diketahui</h3>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label>
                    <div className="relative"><UserIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-10" value={signatories.acknowledgedByName} onChange={e => setSignatories({...signatories, acknowledgedByName: e.target.value})} /></div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Jabatan</Label>
                    <div className="relative"><Briefcase className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-10" value={signatories.acknowledgedByTitle} onChange={e => setSignatories({...signatories, acknowledgedByTitle: e.target.value})} /></div>
                  </div>
                </div>

                {/* Approved By */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4">3. Disetujui</h3>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label>
                    <div className="relative"><UserIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-10" value={signatories.approvedByName} onChange={e => setSignatories({...signatories, approvedByName: e.target.value})} /></div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Jabatan</Label>
                    <div className="relative"><Briefcase className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-10" value={signatories.approvedByTitle} onChange={e => setSignatories({...signatories, approvedByTitle: e.target.value})} /></div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end mt-8"><Button size="lg" className="rounded-xl font-black px-12" onClick={handleSaveAll}><Save className="mr-2" /> Simpan Nama Pejabat</Button></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="admins">
          {/* Waiting List & Admin Management Combined */}
          <div className="space-y-6">
            <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
              <CardHeader className="bg-yellow-50/50">
                <CardTitle className="text-xl font-black uppercase flex items-center gap-2"><Clock className="h-6 w-6 text-yellow-600" /> Ruang Tunggu & Otorisasi</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-muted/50 text-[10px] font-black uppercase"><th className="text-left p-4">Info User</th><th className="text-center p-4">Status Peran</th><th className="text-center p-4">Waktu Daftar</th><th className="text-right p-4">Aksi Admin</th></tr></thead>
                    <tbody>
                      {allUsers?.map(u => {
                        const isAdmin = !!admins?.find(a => a.id === u.id);
                        return (
                          <tr key={u.id} className="border-b hover:bg-muted/5 transition-colors">
                            <td className="p-4"><div className="flex flex-col"><span className="font-bold">{u.displayName}</span><span className="text-xs text-muted-foreground">{u.email}</span></div></td>
                            <td className="p-4 text-center">
                              <Badge variant={isAdmin ? "default" : "secondary"} className="uppercase font-black text-[9px]">{isAdmin ? 'Administrator' : 'Karyawan'}</Badge>
                            </td>
                            <td className="p-4 text-center text-xs text-muted-foreground">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('id-ID') : '-'}</td>
                            <td className="p-4 text-right">
                              {isAdmin ? (
                                <Button variant="ghost" size="sm" className="text-red-500 hover:bg-red-50 font-bold" onClick={() => handleRemoveAdmin(u.id)} disabled={u.id === currentUser?.uid}>Cabut Akses</Button>
                              ) : (
                                <Button variant="outline" size="sm" className="font-bold rounded-lg" onClick={() => handleAddAdmin(u.id)}>Angkat Admin</Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-blue-50/50">
              <CardTitle className="text-xl font-black uppercase flex items-center gap-2"><LinkIcon className="h-6 w-6 text-blue-600" /> Penautan Akun ke NIK</CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              <div className="bg-blue-50 border border-blue-100 p-6 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase">Pilih User Login</Label>
                  <select className="flex h-11 w-full rounded-xl border bg-background px-3 py-2 text-sm" value={selectedUserForNik} onChange={e => setSelectedUserForNik(e.target.value)}>
                    <option value="">-- Pilih Akun --</option>
                    {allUsers?.map(u => (<option key={u.id} value={u.id}>{u.email} {u.nik ? `(NIK: ${u.nik})` : ''}</option>))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase">Masukkan NIK Karyawan</Label>
                  <div className="flex gap-2">
                    <Input placeholder="Tulis NIK..." value={nikInput} onChange={e => setNikInput(e.target.value)} className="rounded-xl h-11" />
                    <Button className="rounded-xl px-8 h-11 font-black" onClick={handleUpdateNik}>Tautkan</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
