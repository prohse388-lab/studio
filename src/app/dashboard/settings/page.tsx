
'use client';

import { useState, useEffect, useMemo } from 'react';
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
  Fingerprint,
  CheckCircle2,
  UserPlus,
  Shield,
  FileSignature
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

  // Users Filtered Lists
  const verifiedUsers = useMemo(() => {
    return (allUsers || []).filter(u => u.verified === true);
  }, [allUsers]);

  const pendingUsers = useMemo(() => {
    return (allUsers || []).filter(u => u.verified !== true);
  }, [allUsers]);

  const adminList = useMemo(() => {
    return (admins || []).map(admin => {
      const userDetails = allUsers?.find(u => u.id === admin.id);
      return { ...admin, ...userDetails };
    });
  }, [admins, allUsers]);

  const nonAdminList = useMemo(() => {
    return verifiedUsers.filter(u => !admins?.find(a => a.id === u.id));
  }, [verifiedUsers, admins]);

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
    toast({ title: "Tersimpan", description: "Seluruh konfigurasi sistem telah diperbarui secara global." });
  };

  const handleVerifyUser = (uid: string) => {
    updateDocumentNonBlocking(doc(db, 'users', uid), {
      verified: true
    });
    toast({ title: "Verifikasi Berhasil", description: "Akun telah diaktifkan dan dipindahkan ke daftar pengguna aktif." });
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
    if (!uid) return;
    if (uid === currentUser?.uid) {
      toast({ title: "Gagal", description: "Anda tidak bisa menghapus akun Anda sendiri.", variant: "destructive" });
      return;
    }
    const confirmDelete = window.confirm("Hapus pengguna ini secara permanen dari database? Akun dan status adminnya akan dihilangkan.");
    if (confirmDelete) {
      deleteDocumentNonBlocking(doc(db, 'users', uid));
      deleteDocumentNonBlocking(doc(db, 'roles_admin', uid));
      toast({ title: "Terhapus", description: "Data pengguna telah dihapus dari sistem secara permanen." });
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
          <TabsTrigger value="linking" className="rounded-lg font-bold">Akses Rapor</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="border-none shadow-xl overflow-hidden rounded-2xl">
            <CardHeader className="bg-primary/5 pb-8 border-b">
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
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Pratinjau Logo</p>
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
              <div className="flex justify-end pt-4 border-t"><Button size="lg" className="rounded-xl font-black px-12 shadow-lg shadow-primary/20" onClick={handleSaveAll}><Save className="mr-2 h-4 w-4" /> Simpan Perubahan</Button></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="signatories">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-accent/5 border-b">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white rounded-xl shadow-sm border text-accent">
                  <PenTool className="h-8 w-8" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Penandatangan Rapor</CardTitle>
                  <CardDescription>Kelola nama, jabatan, dan link tanda tangan digital untuk validasi rapor.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Penyusun */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-colors flex flex-col">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4 flex items-center gap-2">
                    <FileSignature className="w-4 h-4" /> Disusun Oleh
                  </h3>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label><Input className="rounded-xl font-bold" value={signatories.preparedByName} onChange={e => setSignatories({...signatories, preparedByName: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase">Jabatan</Label><Input className="rounded-xl" value={signatories.preparedByTitle} onChange={e => setSignatories({...signatories, preparedByTitle: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase flex items-center gap-1"><LinkIcon className="w-3 h-3" /> Link Tanda Tangan</Label><Input className="rounded-xl text-xs" placeholder="https://.../sign.png" value={signatories.preparedBySignUrl} onChange={e => setSignatories({...signatories, preparedBySignUrl: e.target.value})} /></div>
                  <div className="mt-4 flex-1 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-dashed">
                    {signatories.preparedBySignUrl ? (
                      <img src={signatories.preparedBySignUrl} alt="Sign Preview" className="max-h-20 object-contain" crossOrigin="anonymous" />
                    ) : (
                      <Fingerprint className="text-muted-foreground/30 h-10 w-10" />
                    )}
                    <p className="text-[9px] font-bold text-muted-foreground uppercase mt-2">Pratinjau TTD</p>
                  </div>
                </div>

                {/* Diketahui */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-colors flex flex-col">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4 flex items-center gap-2">
                    <FileSignature className="w-4 h-4" /> Diketahui
                  </h3>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label><Input className="rounded-xl font-bold" value={signatories.acknowledgedByName} onChange={e => setSignatories({...signatories, acknowledgedByName: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase">Jabatan</Label><Input className="rounded-xl" value={signatories.acknowledgedByTitle} onChange={e => setSignatories({...signatories, acknowledgedByTitle: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase flex items-center gap-1"><LinkIcon className="w-3 h-3" /> Link Tanda Tangan</Label><Input className="rounded-xl text-xs" placeholder="https://.../sign.png" value={signatories.acknowledgedBySignUrl} onChange={e => setSignatories({...signatories, acknowledgedBySignUrl: e.target.value})} /></div>
                  <div className="mt-4 flex-1 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-dashed">
                    {signatories.acknowledgedBySignUrl ? (
                      <img src={signatories.acknowledgedBySignUrl} alt="Sign Preview" className="max-h-20 object-contain" crossOrigin="anonymous" />
                    ) : (
                      <Fingerprint className="text-muted-foreground/30 h-10 w-10" />
                    )}
                    <p className="text-[9px] font-bold text-muted-foreground uppercase mt-2">Pratinjau TTD</p>
                  </div>
                </div>

                {/* Disetujui */}
                <div className="space-y-4 p-6 bg-muted/20 rounded-2xl border border-dashed hover:border-primary/30 transition-colors flex flex-col">
                  <h3 className="text-xs font-black uppercase text-primary tracking-widest border-b pb-2 mb-4 flex items-center gap-2">
                    <FileSignature className="w-4 h-4" /> Disetujui
                  </h3>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase">Nama Lengkap</Label><Input className="rounded-xl font-bold" value={signatories.approvedByName} onChange={e => setSignatories({...signatories, approvedByName: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase">Jabatan</Label><Input className="rounded-xl" value={signatories.approvedByTitle} onChange={e => setSignatories({...signatories, approvedByTitle: e.target.value})} /></div>
                  <div className="space-y-2"><Label className="text-[10px] font-bold uppercase flex items-center gap-1"><LinkIcon className="w-3 h-3" /> Link Tanda Tangan</Label><Input className="rounded-xl text-xs" placeholder="https://.../sign.png" value={signatories.approvedBySignUrl} onChange={e => setSignatories({...signatories, approvedBySignUrl: e.target.value})} /></div>
                  <div className="mt-4 flex-1 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-dashed">
                    {signatories.approvedBySignUrl ? (
                      <img src={signatories.approvedBySignUrl} alt="Sign Preview" className="max-h-20 object-contain" crossOrigin="anonymous" />
                    ) : (
                      <Fingerprint className="text-muted-foreground/30 h-10 w-10" />
                    )}
                    <p className="text-[9px] font-bold text-muted-foreground uppercase mt-2">Pratinjau TTD</p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end mt-8 pt-4 border-t"><Button size="lg" className="rounded-xl font-black px-12 shadow-lg shadow-primary/20" onClick={handleSaveAll}><Save className="mr-2 h-4 w-4" /> Simpan Penandatangan</Button></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="admins">
          <div className="space-y-6">
            <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
              <CardHeader className="bg-primary/5 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-black uppercase flex items-center gap-2"><Shield className="h-6 w-6 text-primary" /> Daftar Administrator</CardTitle>
                    <CardDescription>Pengguna dengan hak akses kontrol penuh terhadap sistem.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-muted/50 text-[10px] font-black uppercase"><th className="text-left p-4">Admin</th><th className="text-center p-4">NIK</th><th className="text-right p-4">Kontrol</th></tr></thead>
                    <tbody>
                      {adminList.map(u => (
                        <tr key={u.id} className="border-b hover:bg-primary/5 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs uppercase">{u.displayName?.[0] || 'A'}</div>
                              <div className="flex flex-col"><span className="font-bold text-gray-900">{u.displayName}</span><span className="text-xs text-muted-foreground">{u.email}</span></div>
                            </div>
                          </td>
                          <td className="p-4 text-center"><Badge variant="outline" className="font-mono font-bold border-primary text-primary bg-primary/5">{u.nik}</Badge></td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditUser(u)} title="Edit Profil"><Edit2 className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-yellow-600" onClick={() => handleRemoveAdmin(u.id)} disabled={u.id === currentUser?.uid} title="Cabut Akses Admin"><ShieldAlert className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500" onClick={() => handleDeleteUser(u.id)} disabled={u.id === currentUser?.uid} title="Hapus User"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
              <CardHeader className="bg-muted/30 border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-black uppercase flex items-center gap-2"><Users className="h-6 w-6 text-gray-700" /> Daftar Pengguna (Karyawan)</CardTitle>
                    <CardDescription>Pengguna terverifikasi yang dapat mengakses rapor mereka sendiri.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-muted/50 text-[10px] font-black uppercase"><th className="text-left p-4">User</th><th className="text-center p-4">NIK</th><th className="text-right p-4">Kontrol</th></tr></thead>
                    <tbody>
                      {nonAdminList.length === 0 ? (
                        <tr><td colSpan={3} className="p-10 text-center italic text-muted-foreground">Tidak ada pengguna non-admin.</td></tr>
                      ) : nonAdminList.map(u => (
                        <tr key={u.id} className="border-b hover:bg-muted/5 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center font-bold text-xs uppercase">{u.displayName?.[0] || 'U'}</div>
                              <div className="flex flex-col"><span className="font-bold text-gray-900">{u.displayName}</span><span className="text-xs text-muted-foreground">{u.email}</span></div>
                            </div>
                          </td>
                          <td className="p-4 text-center"><Badge variant="outline" className="font-mono font-bold">{u.nik}</Badge></td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => handleEditUser(u)} title="Edit Profil"><Edit2 className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleAddAdmin(u.id)} title="Jadikan Admin"><ShieldCheck className="h-4 w-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500" onClick={() => handleDeleteUser(u.id)} title="Hapus User"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="linking">
          <Card className="border-none shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="bg-blue-50/50 border-b">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white rounded-xl shadow-sm border text-blue-600">
                  <UserPlus className="h-8 w-8" />
                </div>
                <div>
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Permintaan Penautan Akun</CardTitle>
                  <CardDescription>Akun yang baru mendaftar akan muncul di sini. Klik centang untuk memverifikasi.</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {pendingUsers.length === 0 ? (
                <div className="p-20 text-center text-muted-foreground italic font-medium">Tidak ada permintaan penautan akun baru.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="bg-muted/50 text-[10px] font-black uppercase"><th className="text-left p-4">Calon Pengguna</th><th className="text-center p-4">NIK Terdaftar</th><th className="text-center p-4">Tgl Daftar</th><th className="text-right p-4">Aksi Verifikasi</th></tr></thead>
                    <tbody>
                      {pendingUsers.map(u => (
                        <tr key={u.id} className="border-b bg-yellow-50/20 hover:bg-yellow-50/40 transition-colors">
                          <td className="p-4">
                            <div className="flex flex-col"><span className="font-bold text-gray-900">{u.displayName}</span><span className="text-xs text-muted-foreground">{u.email}</span></div>
                          </td>
                          <td className="p-4 text-center"><Badge variant="secondary" className="font-mono font-bold bg-white">{u.nik || 'N/A'}</Badge></td>
                          <td className="p-4 text-center text-xs text-muted-foreground">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('id-ID') : '-'}</td>
                          <td className="p-4 text-right">
                            <div className="flex justify-end gap-2">
                              <Button 
                                className="rounded-xl font-black text-[10px] h-9 bg-green-600 hover:bg-green-700 shadow-md"
                                onClick={() => handleVerifyUser(u.id)}
                                title="Verifikasi & Berikan Akses"
                              >
                                <CheckCircle2 className="w-4 h-4 mr-1" /> VERIFIKASI NIK
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-9 w-9 text-red-500" 
                                onClick={() => handleDeleteUser(u.id)}
                                title="Tolak & Hapus Permintaan"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-black uppercase flex items-center gap-2 text-primary"><Settings2 className="h-6 w-6" /> Edit Profil Pengguna</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-2"><Label className="text-[10px] font-black uppercase">Nama Lengkap</Label><Input className="rounded-xl h-11 font-bold" value={editingUser?.displayName || ''} onChange={e => setEditingUser({...editingUser, displayName: e.target.value})} /></div>
            <div className="space-y-2"><Label className="text-[10px] font-black uppercase">NIK Karyawan</Label><Input className="rounded-xl h-11 font-mono font-bold" value={editingUser?.nik || ''} onChange={e => setEditingUser({...editingUser, nik: e.target.value})} /></div>
          </div>
          <DialogFooter><Button variant="ghost" className="rounded-xl font-bold" onClick={() => setIsEditUserOpen(false)}>Batal</Button><Button className="rounded-xl font-black px-8" onClick={handleSaveUserEdit}>Simpan Perubahan</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
