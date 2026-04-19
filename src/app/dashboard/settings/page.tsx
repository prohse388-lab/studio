
'use client';

import { useState, useEffect } from 'react';
import { doc, collection } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from '@/components/ui/badge';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { 
  ImageIcon, 
  Loader2, 
  Save, 
  ShieldCheck, 
  Users, 
  Link as LinkIcon,
  ShieldAlert,
  Edit2,
  Trash2,
  Settings2,
  User as UserIcon,
  Database,
  PenTool,
  Fingerprint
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
  updateDocumentNonBlocking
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

  // States for Edit User Dialog
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  // Signatory States
  const [signatories, setSignatories] = useState({
    preparedByName: '',
    preparedByTitle: 'HSE Officer',
    preparedBySignUrl: '',
    acknowledgedByName: '',
    acknowledgedByTitle: 'HSE Superintendent',
    acknowledgedBySignUrl: '',
    approvedByName: '',
    approvedByTitle: 'Project Manager',
    approvedBySignUrl: ''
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
        preparedBySignUrl: settingsData.preparedBySignUrl || '',
        acknowledgedByName: settingsData.acknowledgedByName || '',
        acknowledgedByTitle: settingsData.acknowledgedByTitle || 'HSE Superintendent',
        acknowledgedBySignUrl: settingsData.acknowledgedBySignUrl || '',
        approvedByName: settingsData.approvedByName || '',
        approvedByTitle: settingsData.approvedByTitle || 'Project Manager',
        approvedBySignUrl: settingsData.approvedBySignUrl || ''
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
      toast({ title: "Gagal", description: "Anda tidak bisa menghapus status admin diri sendiri.", variant: "destructive" });
      return;
    }
    deleteDocumentNonBlocking(doc(db, 'roles_admin', uid));
    toast({ title: "Akses Dicabut", description: "Status administrator telah dicabut." });
  };

  const handleEditUser = (user: any) => {
    setEditingUser({ ...user });
    setIsEditUserOpen(true);
  };

  const handleSaveUserEdit = () => {
    if (!editingUser?.id) return;
    updateDocumentNonBlocking(doc(db, 'users', editingUser.id), {
      displayName: editingUser.displayName,
      nik: editingUser.nik
    });
    toast({ title: "Berhasil", description: "Profil pengguna telah diperbarui." });
    setIsEditUserOpen(false);
  };

  const handleDeleteUser = (uid: string) => {
    if (uid === currentUser?.uid) {
      toast({ title: "Gagal", description: "Anda tidak bisa menghapus akun Anda sendiri.", variant: "destructive" });
      return;
    }
    const confirmDelete = window.confirm("Hapus pengguna ini dari database? Tindakan ini tidak dapat dibatalkan.");
    if (confirmDelete) {
      deleteDocumentNonBlocking(doc(db, 'users', uid));
      deleteDocumentNonBlocking(doc(db, 'roles_admin', uid));
      toast({ title: "Berhasil", description: "Data pengguna telah dihapus dari sistem." });
    }
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="animate-spin text-primary h-10 w-10" /></div>;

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
          <TabsTrigger value="admins" className="rounded-lg font-bold">Admin & Users</TabsTrigger>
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
                <Label className="text-sm font-black uppercase tracking-widest text-muted-foreground">Logo Digital Perusahaan (Link URL)</Label>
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
                  </div>
                </div>
              </div>
              <div className="flex justify-end"><Button size="lg" className="rounded-xl font-black px-12 shadow-lg shadow-primary/20" onClick={handleSaveAll}><Save className="mr-2 h-4 w-4" /> Simpan Perubahan</Button></div>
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
                  <CardDescription>Kelola nama, jabatan, dan link tanda tangan digital.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Disusun Oleh */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-colors">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4">Disusun Oleh</h3>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label>
                    <Input className="rounded-xl" value={signatories.preparedByName} onChange={e => setSignatories({...signatories, preparedByName: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Jabatan</Label>
                    <Input className="rounded-xl" value={signatories.preparedByTitle} onChange={e => setSignatories({...signatories, preparedByTitle: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase flex items-center gap-1"><Fingerprint className="w-3 h-3" /> Link Tanda Tangan</Label>
                    <Input className="rounded-xl text-xs" placeholder="URL Gambar TTD" value={signatories.preparedBySignUrl} onChange={e => setSignatories({...signatories, preparedBySignUrl: e.target.value})} />
                  </div>
                </div>
                {/* Diketahui */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-colors">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4">Diketahui</h3>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label>
                    <Input className="rounded-xl" value={signatories.acknowledgedByName} onChange={e => setSignatories({...signatories, acknowledgedByName: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Jabatan</Label>
                    <Input className="rounded-xl" value={signatories.acknowledgedByTitle} onChange={e => setSignatories({...signatories, acknowledgedByTitle: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase flex items-center gap-1"><Fingerprint className="w-3 h-3" /> Link Tanda Tangan</Label>
                    <Input className="rounded-xl text-xs" placeholder="URL Gambar TTD" value={signatories.acknowledgedBySignUrl} onChange={e => setSignatories({...signatories, acknowledgedBySignUrl: e.target.value})} />
                  </div>
                </div>
                {/* Disetujui */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-colors">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4">Disetujui</h3>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label>
                    <Input className="rounded-xl" value={signatories.approvedByName} onChange={e => setSignatories({...signatories, approvedByName: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase">Jabatan</Label>
                    <Input className="rounded-xl" value={signatories.approvedByTitle} onChange={e => setSignatories({...signatories, approvedByTitle: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-bold uppercase flex items-center gap-1"><Fingerprint className="w-3 h-3" /> Link Tanda Tangan</Label>
                    <Input className="rounded-xl text-xs" placeholder="URL Gambar TTD" value={signatories.approvedBySignUrl} onChange={e => setSignatories({...signatories, approvedBySignUrl: e.target.value})} />
                  </div>
                </div>
              </div>
              <div className="flex justify-end mt-8"><Button size="lg" className="rounded-xl font-black px-12 shadow-lg shadow-primary/20" onClick={handleSaveAll}><Save className="mr-2 h-4 w-4" /> Simpan Penandatangan</Button></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="admins">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-muted/30">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl font-black uppercase flex items-center gap-2"><Users className="h-6 w-6 text-primary" /> Manajemen Akun Pengguna</CardTitle>
                  <CardDescription>Kelola profil seluruh pengguna terdaftar dan otorisasi administrator.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-muted/50 text-[10px] font-black uppercase"><th className="text-left p-4">Info User</th><th className="text-center p-4">Status NIK</th><th className="text-center p-4">Akses Sistem</th><th className="text-center p-4">Terdaftar</th><th className="text-right p-4">Aksi Kontrol</th></tr></thead>
                  <tbody>
                    {allUsers?.map(u => {
                      const isAdmin = !!admins?.find(a => a.id === u.id);
                      return (
                        <tr key={u.id} className="border-b hover:bg-muted/5 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-xs uppercase">
                                {u.displayName?.[0] || 'U'}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-gray-900">{u.displayName}</span>
                                <span className="text-xs text-muted-foreground italic">{u.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            {u.nik ? (
                              <Badge variant="outline" className="border-green-200 text-green-700 bg-green-50 font-bold font-mono">{u.nik}</Badge>
                            ) : (
                              <Badge variant="secondary" className="bg-red-50 text-red-500 font-bold">BELUM TAUT</Badge>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {isAdmin ? (
                              <Badge variant="default" className="bg-primary text-white uppercase font-black text-[9px] px-2 py-0.5 flex items-center justify-center gap-1 mx-auto w-fit">
                                <ShieldCheck className="h-3 w-3" /> Administrator
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="uppercase font-bold text-[9px] px-2 py-0.5 mx-auto w-fit">Karyawan</Badge>
                            )}
                          </td>
                          <td className="p-4 text-center text-[11px] text-muted-foreground font-medium">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString('id-ID') : '-'}
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:bg-blue-50" title="Edit Profil" onClick={() => handleEditUser(u)}>
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              
                              {isAdmin ? (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-yellow-600 hover:bg-yellow-50" title="Cabut Akses Admin" onClick={() => handleRemoveAdmin(u.id)} disabled={u.id === currentUser?.uid}>
                                  <ShieldAlert className="h-4 w-4" />
                                </Button>
                              ) : (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-primary/5" title="Jadikan Admin" onClick={() => handleAddAdmin(u.id)}>
                                  <ShieldCheck className="h-4 w-4" />
                                </Button>
                              )}

                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-red-500 hover:bg-red-50" 
                                title="Hapus User" 
                                onClick={() => handleDeleteUser(u.id)} 
                                disabled={u.id === currentUser?.uid}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-blue-50/50">
              <CardTitle className="text-xl font-black uppercase flex items-center gap-2"><LinkIcon className="h-6 w-6 text-blue-600" /> Penautan Akun ke NIK</CardTitle>
              <CardDescription>Sinkronkan akun login dengan NIK Karyawan dari Data Master untuk mengaktifkan fitur laporan.</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-6">
              <div className="bg-blue-50 border border-blue-100 p-8 rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-8 shadow-inner">
                <div className="space-y-3">
                  <Label className="text-xs font-black uppercase tracking-wider flex items-center gap-2"><UserIcon className="h-4 w-4" /> Pilih Akun Pengguna</Label>
                  <select 
                    className="flex h-12 w-full rounded-xl border bg-background px-4 py-2 text-sm font-bold shadow-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all" 
                    value={selectedUserForNik} 
                    onChange={e => setSelectedUserForNik(e.target.value)}
                  >
                    <option value="">-- Cari Akun --</option>
                    {allUsers?.map(u => (<option key={u.id} value={u.id}>{u.email} {u.nik ? `(NIK: ${u.nik})` : ''}</option>))}
                  </select>
                </div>
                <div className="space-y-3">
                  <Label className="text-xs font-black uppercase tracking-wider flex items-center gap-2"><Database className="h-4 w-4" /> NIK Karyawan (Data Master)</Label>
                  <div className="flex gap-2">
                    <Input placeholder="Masukkan NIK..." value={nikInput} onChange={e => setNikInput(e.target.value)} className="rounded-xl h-12 font-mono font-bold" />
                    <Button className="rounded-xl px-10 h-12 font-black shadow-lg shadow-primary/10" onClick={handleUpdateNik}>TAUTKAN</Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit User Dialog */}
      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2 text-primary">
              <Settings2 className="h-6 w-6" /> Edit Profil Pengguna
            </DialogTitle>
            <DialogDescription>Perbarui informasi dasar untuk akun {editingUser?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground">Nama Lengkap</Label>
              <Input 
                className="rounded-xl h-11 font-bold"
                value={editingUser?.displayName || ''} 
                onChange={e => setEditingUser({...editingUser, displayName: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground">NIK Karyawan</Label>
              <Input 
                className="rounded-xl h-11 font-mono font-bold"
                value={editingUser?.nik || ''} 
                onChange={e => setEditingUser({...editingUser, nik: e.target.value})}
                placeholder="Belum tertaut"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" className="rounded-xl font-bold" onClick={() => setIsEditUserOpen(false)}>Batal</Button>
            <Button className="rounded-xl font-black px-8" onClick={handleSaveUserEdit}>Simpan Perubahan</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
