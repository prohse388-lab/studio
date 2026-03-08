'use client';

import { useState } from 'react';
import { doc } from 'firebase/firestore';
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  TrendingUp,
  ArrowUpRight,
  ShieldAlert,
  Loader2,
  CheckCircle,
  FileUser,
  ExternalLink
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

// Daftar email yang diizinkan menjadi admin pertama
const ALLOWED_ADMINS = ['abxcreator@gmail.com', 'prohse388@gmail.com'];

export default function DashboardPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [isActivating, setIsActivating] = useState(false);

  const isBootstrapEligible = user?.email && ALLOWED_ADMINS.includes(user.email);

  // Cek apakah user adalah Admin
  const adminRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'roles_admin', user.uid);
  }, [db, user]);
  
  const { data: adminData, isLoading: isAdminLoading } = useDoc(adminRef);
  const isAdmin = !!adminData;

  // Data User untuk Karyawan (cek NIK)
  const userRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: userData } = useDoc(userRef);

  const handleBecomeAdmin = () => {
    if (!user || !isBootstrapEligible) return;
    setIsActivating(true);
    
    setDocumentNonBlocking(doc(db, 'roles_admin', user.uid), {
      email: user.email,
      displayName: user.displayName,
      role: 'super-admin',
      createdAt: new Date().toISOString()
    }, { merge: true });

    toast({
      title: "Akses Admin Aktif",
      description: "Selamat! Anda sekarang memiliki akses Administrator.",
    });
    setIsActivating(false);
  };

  if (isAdminLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground italic">Memuat statistik data...</p>
      </div>
    );
  }

  // Jika bukan admin, tampilkan tampilan selamat datang karyawan atau tombol aktivasi bagi email khusus
  if (!isAdmin) {
    if (isBootstrapEligible) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-6 bg-white rounded-3xl shadow-xl border-2 border-dashed border-primary/20 max-w-2xl mx-auto">
          <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mb-6">
            <ShieldAlert className="h-10 w-10 text-primary" />
          </div>
          <h1 className="text-3xl font-black font-headline text-gray-900 mb-2 uppercase tracking-tight">Setup Admin Master</h1>
          <p className="text-muted-foreground mb-8 leading-relaxed">
            Halo <span className="font-bold text-primary">{user?.displayName || 'User'}</span>. Akun Anda terdeteksi sebagai Master Administrator. Silakan aktifkan akses Anda untuk mulai mengelola sistem.
          </p>
          <Button 
            size="lg" 
            className="rounded-2xl h-14 px-10 text-lg font-black shadow-xl shadow-primary/30 animate-bounce hover:animate-none"
            onClick={handleBecomeAdmin}
            disabled={isActivating}
          >
            {isActivating ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <ShieldCheck className="mr-2 h-5 w-5" />}
            {isActivating ? "MENGAKTIFKAN..." : "AKTIFKAN AKSES ADMINISTRATOR"}
          </Button>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black font-headline text-gray-900 uppercase tracking-tight">Selamat Datang, {user?.displayName || 'Karyawan'}</h1>
            <p className="text-muted-foreground italic">Pusat informasi kesehatan dan keselamatan kerja mandiri.</p>
          </div>
          <Button variant="outline" className="rounded-xl font-bold" onClick={() => router.push('/dashboard/my-report')}>
            <FileUser className="w-4 h-4 mr-2" /> Lihat Rapor Saya
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="bg-primary/5 border-b">
              <CardTitle className="text-lg font-black uppercase tracking-tight">Status Tautan Akun</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl border">
                <div className="flex items-center gap-3">
                  <div className={userData?.nik ? "bg-green-100 p-2 rounded-lg" : "bg-red-100 p-2 rounded-lg"}>
                    {userData?.nik ? <CheckCircle className="w-5 h-5 text-green-600" /> : <ShieldAlert className="w-5 h-5 text-red-600" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-muted-foreground">NIK Terdaftar</p>
                    <p className="font-black text-primary">{userData?.nik || 'Belum Ditautkan'}</p>
                  </div>
                </div>
                {!userData?.nik && <span className="text-[10px] bg-red-50 text-red-600 px-2 py-1 rounded-full font-bold">Butuh Admin</span>}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Jika NIK belum muncul, silakan hubungi tim HSE di departemen Anda untuk menautkan email Anda ke data master karyawan agar rapor dapat ditampilkan.
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-gradient-to-br from-primary to-primary/80 text-white">
            <CardContent className="p-8 flex flex-col h-full justify-between">
              <div className="space-y-2">
                <ShieldCheck className="w-10 h-10 mb-4" />
                <h3 className="text-xl font-black uppercase">Budaya K3 Dimulai Dari Anda</h3>
                <p className="text-white/80 text-sm leading-relaxed font-medium">
                  Selalu patuhi prosedur kerja aman (SOP) dan gunakan APD lengkap di area kerja. Keselamatan Anda adalah prioritas utama kami.
                </p>
              </div>
              <div className="mt-6">
                <Button variant="secondary" className="w-full font-bold rounded-xl" onClick={() => router.push('/dashboard/my-report')}>
                  Buka Portal Rapor <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Tampilan Dashboard untuk Admin
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight font-headline flex items-center gap-2">
            <TrendingUp className="text-primary h-7 w-7" /> Statistik Keselamatan Kerja
          </h1>
          <p className="text-muted-foreground italic">Ringkasan performa K3 seluruh departemen periode berjalan.</p>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-full border border-green-100">
          <CheckCircle className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-wider">Sistem Online & Terpantau</span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="hover:shadow-md transition-shadow border-none shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Karyawan</p>
                <h3 className="text-3xl font-bold">124</h3>
                <div className="flex items-center text-xs text-green-600 font-semibold bg-green-50 px-2 py-0.5 rounded-full w-fit">
                  <ArrowUpRight className="h-3 w-3 mr-1" /> +4.2%
                </div>
              </div>
              <div className="bg-primary/10 p-3 rounded-xl">
                <Users className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-none shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Leading Health</p>
                <h3 className="text-3xl font-bold text-primary">88%</h3>
                <div className="text-xs text-muted-foreground font-medium italic">Target 90%</div>
              </div>
              <div className="bg-blue-100 p-3 rounded-xl">
                <Activity className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-none shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Safety Concerns</p>
                <h3 className="text-3xl font-bold text-accent">12</h3>
                <div className="text-xs text-accent/80 font-black uppercase tracking-tighter">Butuh Tindakan Segera</div>
              </div>
              <div className="bg-accent/10 p-3 rounded-xl">
                <AlertTriangle className="h-6 w-6 text-accent" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-none shadow-sm">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Lagging Indicator</p>
                <h3 className="text-3xl font-bold text-green-600">0</h3>
                <div className="text-xs text-green-600 font-black uppercase tracking-tighter">Zero Accident Achieved</div>
              </div>
              <div className="bg-green-100 p-3 rounded-xl">
                <ShieldCheck className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm overflow-hidden rounded-2xl">
          <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-primary" />
              Tren Leading Indicator 2024
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={leadingData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fontWeight: 'bold'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{paddingBottom: '20px', fontWeight: 'bold'}} />
                  <Line 
                    type="monotone" 
                    dataKey="safety" 
                    stroke="#2273C3" 
                    strokeWidth={4} 
                    dot={{ r: 6, fill: '#2273C3', strokeWidth: 2, stroke: '#fff' }} 
                    activeDot={{ r: 8 }}
                    name="Safety Index"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="health" 
                    stroke="#10b981" 
                    strokeWidth={4} 
                    dot={{ r: 6, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }} 
                    name="Health Index"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm overflow-hidden rounded-2xl">
          <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-accent" />
              Safety Concerns per Departement
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 11, fontWeight: 'bold'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" name="Total Concerns" radius={[8, 8, 0, 0]} barSize={40}>
                    {deptData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#E6801A' : '#2273C3'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}