
'use client';

import { useState } from 'react';
import { doc } from 'firebase/firestore';
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  TrendingUp,
  ShieldAlert,
  Loader2,
  CheckCircle,
  FileUser,
  ExternalLink,
  Clock,
  UserPlus
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend,
  Cell
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const leadingData = [
  { name: 'Jan', safety: 85, health: 80 },
  { name: 'Feb', safety: 88, health: 82 },
  { name: 'Mar', safety: 92, health: 85 },
  { name: 'Apr', safety: 90, health: 88 },
  { name: 'Mei', safety: 94, health: 87 },
  { name: 'Jun', safety: 96, health: 89 },
];

const deptData = [
  { name: 'Produksi', value: 8 },
  { name: 'Logistik', value: 4 },
  { name: 'HSE', value: 1 },
  { name: 'Workshop', value: 6 },
  { name: 'Admin', value: 2 },
];

const ALLOWED_ADMINS = ['abxcreator@gmail.com', 'prohse388@gmail.com'];

export default function DashboardPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [isActivating, setIsActivating] = useState(false);

  const isBootstrapEligible = user?.email && ALLOWED_ADMINS.includes(user.email);

  const adminRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'roles_admin', user.uid);
  }, [db, user]);
  
  const { data: adminData, isLoading: isAdminLoading } = useDoc(adminRef);
  const isAdmin = !!adminData;

  const userRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: userData, isLoading: isUserDataLoading } = useDoc(userRef);

  const handleBecomeAdmin = () => {
    if (!user || !isBootstrapEligible) return;
    setIsActivating(true);
    
    setDocumentNonBlocking(doc(db, 'roles_admin', user.uid), {
      email: user.email,
      displayName: user.displayName,
      role: 'super-admin',
      createdAt: new Date().toISOString()
    }, { merge: true });

    toast({ title: "Akses Admin Aktif", description: "Selamat! Anda sekarang memiliki akses Administrator." });
    setIsActivating(false);
  };

  if (isAdminLoading || isUserDataLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground italic">Memproses akses...</p>
      </div>
    );
  }

  // Jika bukan admin
  if (!isAdmin) {
    if (isBootstrapEligible) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-6 bg-white rounded-3xl shadow-xl border-2 border-dashed border-primary/20 max-w-2xl mx-auto">
          <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
            <ShieldAlert className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl font-black font-headline text-gray-900 mb-2 uppercase tracking-tight">Setup Admin Master</h1>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            Halo <span className="font-bold text-primary">{user?.displayName || 'User'}</span>. Akun Anda terdeteksi sebagai Master Administrator.
          </p>
          <Button size="lg" className="rounded-2xl h-14 px-10 text-lg font-black shadow-xl" onClick={handleBecomeAdmin} disabled={isActivating}>
            {isActivating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ShieldCheck className="mr-2 h-5 w-5" />}
            AKTIFKAN AKSES ADMINISTRATOR
          </Button>
        </div>
      );
    }

    // RUANG TUNGGU untuk Karyawan yang belum diverifikasi admin
    if (userData?.verified !== true) {
      return (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black font-headline text-gray-900 uppercase tracking-tight">Ruang Tunggu Verifikasi</h1>
              <p className="text-muted-foreground italic font-medium">Langkah terakhir sebelum Anda dapat mengakses rapor HSE.</p>
            </div>
            <div className="bg-yellow-50 text-yellow-700 px-4 py-2 rounded-full border border-yellow-100 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Status: Menunggu Persetujuan Admin</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white">
              <CardContent className="p-10 space-y-8">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center">
                  <UserPlus className="h-8 w-8 text-blue-600" />
                </div>
                <div className="space-y-4">
                  <h2 className="text-2xl font-black text-gray-900 uppercase">Menunggu Tautan & Verifikasi</h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Sistem mendeteksi akun Anda ({user?.email}) dengan NIK <span className="font-bold text-primary">{userData?.nik || 'Belum Ada'}</span> sedang menunggu konfirmasi dari Admin HSE.
                  </p>
                  <div className="p-4 bg-muted/50 rounded-xl border-l-4 border-primary">
                    <p className="text-xs font-bold uppercase text-muted-foreground">ID Pendaftaran Anda:</p>
                    <p className="font-mono text-sm font-black text-primary">{user?.uid}</p>
                  </div>
                </div>
                <div className="pt-4 border-t">
                  <p className="text-xs text-muted-foreground italic">Tip: Silakan hubungi Admin HSE Anda untuk melakukan "Conteng" verifikasi pada akun Anda.</p>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="border-none shadow-md rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-white">
                <CardContent className="p-8 space-y-4">
                  <ShieldCheck className="h-10 w-10 opacity-50" />
                  <h3 className="text-xl font-black uppercase">Apa yang Bisa Dilakukan?</h3>
                  <p className="text-white/80 text-sm leading-relaxed font-medium">
                    Setelah Admin memverifikasi akun Anda, navigasi "Rapor Saya" dan "Statistik" akan muncul secara otomatis. Anda akan dapat memantau performa K3L Anda secara real-time.
                  </p>
                </CardContent>
              </Card>
              
              <Card className="border-none shadow-md rounded-2xl bg-green-50">
                <CardContent className="p-8 flex items-center gap-6">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center shrink-0">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-black text-green-900 uppercase text-sm">Pendaftaran Sukses</h4>
                    <p className="text-xs text-green-700 leading-tight">Data pendaftaran Anda sudah masuk. Tinggal satu langkah lagi!</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      );
    }

    // Dashboard Karyawan (Verified)
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black font-headline text-gray-900 uppercase tracking-tight">Selamat Datang, {user?.displayName || 'Karyawan'}</h1>
            <p className="text-muted-foreground italic">Akses dashboard performa HSE pribadi Anda.</p>
          </div>
          <Button className="rounded-xl font-bold" onClick={() => router.push('/dashboard/my-report')}>
            <FileUser className="w-4 h-4 mr-2" /> Lihat Rapor Saya
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="text-lg font-black uppercase tracking-tight">Informasi Akun</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className="bg-green-100 p-2 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-muted-foreground">NIK Terverifikasi</p>
                    <p className="font-black text-primary">{userData.nik}</p>
                  </div>
                </div>
                <Badge className="bg-green-600 text-white font-bold uppercase text-[9px]">Active</Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed italic">
                Data performa Anda sekarang disinkronkan secara real-time dengan Data Master HSE.
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br from-primary to-primary/80 text-white">
            <CardContent className="p-8 flex flex-col h-full justify-between">
              <div className="space-y-4">
                <ShieldCheck className="w-10 h-10 mb-2 opacity-50" />
                <h3 className="text-xl font-black uppercase">Budaya K3 Digital</h3>
                <p className="text-white/80 text-sm leading-relaxed font-medium">
                  Gunakan portal ini untuk memantau pencapaian KPI keselamatan dan kesehatan Anda setiap bulannya.
                </p>
              </div>
              <div className="mt-6">
                <Button variant="secondary" className="w-full font-bold rounded-xl" onClick={() => router.push('/dashboard/profile')}>
                  Statistik Performa <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Dashboard Admin
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight font-headline flex items-center gap-2">
            <TrendingUp className="text-primary h-7 w-7" /> Statistik Keselamatan Kerja
          </h1>
          <p className="text-muted-foreground italic">Ringkasan performa K3 seluruh departemen.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm rounded-2xl bg-white"><CardContent className="p-6"><div className="flex justify-between items-start"><div className="space-y-2"><p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Karyawan</p><h3 className="text-3xl font-bold">124</h3></div><div className="bg-primary/10 p-3 rounded-xl"><Users className="h-6 w-6 text-primary" /></div></div></CardContent></Card>
        <Card className="border-none shadow-sm rounded-2xl bg-white"><CardContent className="p-6"><div className="flex justify-between items-start"><div className="space-y-2"><p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Health Index</p><h3 className="text-3xl font-bold text-primary">88%</h3></div><div className="bg-blue-100 p-3 rounded-xl"><Activity className="h-6 w-6 text-blue-600" /></div></div></CardContent></Card>
        <Card className="border-none shadow-sm rounded-2xl bg-white"><CardContent className="p-6"><div className="flex justify-between items-start"><div className="space-y-2"><p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Concerns</p><h3 className="text-3xl font-bold text-accent">12</h3></div><div className="bg-accent/10 p-3 rounded-xl"><AlertTriangle className="h-6 w-6 text-accent" /></div></div></CardContent></Card>
        <Card className="border-none shadow-sm rounded-2xl bg-white"><CardContent className="p-6"><div className="flex justify-between items-start"><div className="space-y-2"><p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Accidents</p><h3 className="text-3xl font-bold text-green-600">0</h3></div><div className="bg-green-100 p-3 rounded-xl"><ShieldCheck className="h-6 w-6 text-green-600" /></div></div></CardContent></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="bg-muted/30 border-b"><CardTitle className="text-lg font-black uppercase tracking-tight">Tren Leading Indicator 2024</CardTitle></CardHeader>
          <CardContent className="pt-6"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height="100%"><LineChart data={leadingData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" /><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip contentStyle={{ borderRadius: '16px', border: 'none' }} /><Legend verticalAlign="top" /><Line type="monotone" dataKey="safety" stroke="#2273C3" strokeWidth={4} /><Line type="monotone" dataKey="health" stroke="#10b981" strokeWidth={4} /></LineChart></ResponsiveContainer></div></CardContent>
        </Card>
        <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="bg-muted/30 border-b"><CardTitle className="text-lg font-black uppercase tracking-tight text-accent">Concerns per Departement</CardTitle></CardHeader>
          <CardContent className="pt-6"><div className="h-[300px] w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={deptData}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" /><XAxis dataKey="name" axisLine={false} tickLine={false} /><YAxis axisLine={false} tickLine={false} /><Tooltip cursor={{ fill: 'transparent' }} /><Bar dataKey="value" name="Total Concerns" radius={[8, 8, 0, 0]} barSize={40}>{deptData.map((e, i) => (<Cell key={`cell-${i}`} fill={i === 0 ? '#E6801A' : '#2273C3'} />))}</Bar></BarChart></ResponsiveContainer></div></CardContent>
        </Card>
      </div>
    </div>
  );
}
