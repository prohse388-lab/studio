
'use client';

import { useState, useMemo } from 'react';
import { collection, query, doc } from 'firebase/firestore';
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
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Scale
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
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection, setDocumentNonBlocking } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const ALLOWED_ADMINS = ['abxcreator@gmail.com', 'prohse388@gmail.com'];

const MONTH_ORDER: Record<string, number> = {
  'Januari': 1, 'Februari': 2, 'Maret': 3, 'April': 4, 'Mei': 5, 'Juni': 6,
  'Juli': 7, 'Agustus': 8, 'September': 9, 'Oktober': 10, 'November': 11, 'Desember': 12
};

export default function DashboardPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [isActivating, setIsActivating] = useState(false);
  const [selectedDept, setSelectedDept] = useState<string>('all');

  const isBootstrapEligible = user?.email && ALLOWED_ADMINS.includes(user.email);

  // Auth & Admin Status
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

  // Data Master Employees
  const employeesQuery = useMemoFirebase(() => {
    return query(collection(db, 'employees'));
  }, [db]);
  const { data: allEmployees, isLoading: isEmployeesLoading } = useCollection(employeesQuery);

  // Derived Data & Filtering
  const departments = useMemo(() => {
    if (!allEmployees) return [];
    const depts = new Set(allEmployees.map(e => e.dept).filter(Boolean));
    return Array.from(depts).sort();
  }, [allEmployees]);

  const filteredEmployees = useMemo(() => {
    if (!allEmployees) return [];
    if (selectedDept === 'all') return allEmployees;
    return allEmployees.filter(e => e.dept === selectedDept);
  }, [allEmployees, selectedDept]);

  // Statistics Calculations
  const stats = useMemo(() => {
    const data = filteredEmployees;
    return {
      total: data.length,
      staf: data.filter(e => e.kategori === 'Staf').length,
      nonStaf: data.filter(e => e.kategori === 'Non Staf').length,
      hse: data.filter(e => e.kategori === 'HSE Officer').length,
    };
  }, [filteredEmployees]);

  // Chart Data: Pencapaian (Tercapai vs Tidak Tercapai) & BMI Bulanan
  const chartData = useMemo(() => {
    if (!filteredEmployees.length) return [];

    const monthlyMap: Record<string, { month: string, year: string, tercapai: number, tidakTercapai: number, totalBmi: number, countBmi: number }> = {};

    filteredEmployees.forEach(e => {
      const key = `${e.bulan}-${e.tahun}`;
      if (!monthlyMap[key]) {
        monthlyMap[key] = { month: e.bulan, year: e.tahun, tercapai: 0, tidakTercapai: 0, totalBmi: 0, countBmi: 0 };
      }

      // Logic Pencapaian
      const isTercapai = (e.catatanAchieve || '').toUpperCase().includes('TERCAPAI') || (e.catatanAchieve || '').includes('100%');
      if (isTercapai) monthlyMap[key].tercapai += 1;
      else monthlyMap[key].tidakTercapai += 1;

      // Logic BMI
      const bmiVal = parseFloat(e.bmiAktual);
      if (!isNaN(bmiVal)) {
        monthlyMap[key].totalBmi += bmiVal;
        monthlyMap[key].countBmi += 1;
      }
    });

    return Object.values(monthlyMap)
      .sort((a, b) => {
        const yearDiff = parseInt(a.year) - parseInt(b.year);
        if (yearDiff !== 0) return yearDiff;
        return (MONTH_ORDER[a.month] || 0) - (MONTH_ORDER[b.month] || 0);
      })
      .map(d => ({
        name: `${d.month.substring(0, 3)} ${d.year}`,
        tercapai: d.tercapai,
        tidakTercapai: d.tidakTercapai,
        avgBmi: d.countBmi > 0 ? parseFloat((d.totalBmi / d.countBmi).toFixed(1)) : 0
      }));
  }, [filteredEmployees]);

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

  if (isAdminLoading || isUserDataLoading || isEmployeesLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground italic">Memproses data dashboard...</p>
      </div>
    );
  }

  // View for Non-Admin Master Setup
  if (!isAdmin && isBootstrapEligible) {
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

  // View for Employee Waiting for Verification
  if (!isAdmin && userData?.verified !== true) {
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
        <Card className="border-none shadow-xl rounded-3xl overflow-hidden bg-white">
          <CardContent className="p-10 space-y-8">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <div className="space-y-4">
              <h2 className="text-2xl font-black text-gray-900 uppercase">Menunggu Verifikasi Admin</h2>
              <p className="text-muted-foreground leading-relaxed">Akun Anda dengan NIK <span className="font-bold text-primary">{userData?.nik || '-'}</span> sedang menunggu konfirmasi.</p>
              <div className="p-4 bg-muted/50 rounded-xl border-l-4 border-primary">
                <p className="text-xs font-bold uppercase text-muted-foreground">ID Pendaftaran:</p>
                <p className="font-mono text-sm font-black text-primary">{user?.uid}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // View for Verified Employee
  if (!isAdmin && userData?.verified === true) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black font-headline text-gray-900 uppercase tracking-tight">Selamat Datang, {user?.displayName}</h1>
            <p className="text-muted-foreground italic">Portal Performa HSE Personal.</p>
          </div>
          <Button className="rounded-xl font-bold" onClick={() => router.push('/dashboard/my-report')}>
            <FileUser className="w-4 h-4 mr-2" /> Lihat Rapor Saya
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-primary/5 border-b"><CardTitle className="text-lg font-black uppercase tracking-tight">Status Akun</CardTitle></CardHeader>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-100">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="text-xs font-bold uppercase text-muted-foreground">NIK</p>
                    <p className="font-black text-primary">{userData.nik}</p>
                  </div>
                </div>
                <Badge className="bg-green-600 text-white font-bold uppercase text-[9px]">Verified</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Main Admin Dashboard
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Top Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 p-2 rounded-lg">
            <TrendingUp className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight font-headline">Analisis Performa HSE</h1>
            <p className="text-xs text-muted-foreground font-medium">Real-time data monitoring system.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedDept} onValueChange={setSelectedDept}>
            <SelectTrigger className="w-[200px] rounded-xl font-bold bg-muted/20 border-none h-11">
              <SelectValue placeholder="Pilih Departemen" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="all" className="font-bold">Seluruh Departemen</SelectItem>
              {departments.map(dept => (
                <SelectItem key={dept} value={dept} className="font-bold">{dept}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm rounded-3xl bg-white hover:shadow-md transition-all">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Total Karyawan</p>
                <h3 className="text-4xl font-black">{stats.total}</h3>
              </div>
              <div className="bg-primary/10 p-3 rounded-2xl">
                <Users className="h-6 w-6 text-primary" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t flex items-center text-[10px] font-bold text-muted-foreground uppercase">
              <ArrowUpRight className="w-3 h-3 mr-1 text-green-500" /> Terdaftar dalam database
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl bg-white hover:shadow-md transition-all">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Kategori Staf</p>
                <h3 className="text-4xl font-black text-blue-600">{stats.staf}</h3>
              </div>
              <div className="bg-blue-50 p-3 rounded-2xl">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t text-[10px] font-bold text-muted-foreground uppercase italic">
              Monitoring Kinerja Staf
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl bg-white hover:shadow-md transition-all">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Kategori Non Staf</p>
                <h3 className="text-4xl font-black text-accent">{stats.nonStaf}</h3>
              </div>
              <div className="bg-accent/10 p-3 rounded-2xl">
                <Activity className="h-6 w-6 text-accent" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t text-[10px] font-bold text-muted-foreground uppercase italic">
              Monitoring Kinerja Lapangan
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl bg-white hover:shadow-md transition-all">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-2">
                <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">HSE Officer</p>
                <h3 className="text-4xl font-black text-green-600">{stats.hse}</h3>
              </div>
              <div className="bg-green-50 p-3 rounded-2xl">
                <ShieldCheck className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <div className="mt-4 pt-4 border-t text-[10px] font-bold text-muted-foreground uppercase italic">
              Pengawas Keselamatan
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Leading Indicator Chart: Tercapai vs Tidak Tercapai */}
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
          <CardHeader className="bg-muted/30 border-b pb-6">
            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Tren Pencapaian Target HSE
            </CardTitle>
            <CardDescription className="text-xs font-medium italic">Perbandingan jumlah laporan Tercapai vs Tidak Tercapai per bulan.</CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                    cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
                  <Bar dataKey="tercapai" name="Tercapai" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="tidakTercapai" name="Tidak Tercapai" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* BMI Trend Chart */}
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden bg-white">
          <CardHeader className="bg-muted/30 border-b pb-6">
            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
              <Scale className="h-5 w-5 text-blue-600" />
              Tren BMI Bulanan (Rata-rata)
            </CardTitle>
            <CardDescription className="text-xs font-medium italic">Pemantauan index massa tubuh rata-rata karyawan setiap bulan.</CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorBmi" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2273C3" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#2273C3" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10 }} domain={[18, 30]} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="avgBmi" 
                    name="Rata-rata BMI" 
                    stroke="#2273C3" 
                    strokeWidth={4} 
                    fillOpacity={1} 
                    fill="url(#colorBmi)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-none shadow-sm rounded-3xl bg-primary/5 border border-primary/10">
          <CardContent className="p-8 flex items-center gap-6">
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h4 className="font-black text-primary uppercase text-sm tracking-tight">Kesehatan & Keselamatan Kerja</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Sistem dashboard memproses data dari <span className="font-bold">{stats.total} karyawan</span> di departemen <span className="font-bold text-primary">{selectedDept === 'all' ? 'Seluruh Site' : selectedDept}</span>. 
                Gunakan data ini untuk tinjauan manajemen bulanan.
              </p>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-sm rounded-3xl bg-blue-50/50 border border-blue-100">
          <CardContent className="p-8 flex items-center gap-6">
            <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-sm">
              <Activity className="h-8 w-8 text-blue-600" />
            </div>
            <div>
              <h4 className="font-black text-blue-900 uppercase text-sm tracking-tight">Budaya K3 Digital</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Integrasi real-time antara input data HSE Officer dan dashboard pimpinan untuk pengambilan keputusan yang cepat dan tepat sasaran.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
