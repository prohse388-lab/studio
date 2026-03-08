'use client';

import { useState, useMemo } from 'react';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Award, 
  AlertTriangle, 
  Calendar,
  ChevronRight,
  Target,
  ShieldCheck,
  User,
  Loader2,
  FileSearch,
  Zap
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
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
import { useFirestore, useUser, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { useRouter } from 'next/navigation';

const MONTH_MAP: Record<string, number> = {
  'Januari': 1, 'Februari': 2, 'Maret': 3, 'April': 4, 'Mei': 5, 'Juni': 6,
  'Juli': 7, 'Agustus': 8, 'September': 9, 'Oktober': 10, 'November': 11, 'Desember': 12
};

export default function EmployeeProfilePage() {
  const db = useFirestore();
  const { user } = useUser();
  const router = useRouter();

  // 1. Ambil data User untuk dapet NIK
  const userRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: userData, isLoading: isUserLoading } = useDoc(userRef);

  // 2. Cari semua data Employee (Rapor) berdasarkan NIK untuk satu tahun
  const reportsQuery = useMemoFirebase(() => {
    if (!userData?.nik) return null;
    return query(
      collection(db, 'employees'), 
      where('nik', '==', userData.nik)
    );
  }, [db, userData]);
  const { data: reportsData, isLoading: isReportsLoading } = useCollection(reportsQuery);

  // 3. Olah data untuk Chart
  const chartData = useMemo(() => {
    if (!reportsData) return [];
    
    return [...reportsData]
      .sort((a, b) => {
        const yearDiff = (parseInt(a.tahun) || 0) - (parseInt(b.tahun) || 0);
        if (yearDiff !== 0) return yearDiff;
        return (MONTH_MAP[a.bulan] || 0) - (MONTH_MAP[b.bulan] || 0);
      })
      .map(report => ({
        name: report.bulan.substring(0, 3),
        safetyIndex: parseFloat(report.sapAchieve?.replace('%', '') || '0'),
        healthIndex: 100 - parseFloat(report.absenAktual || '0') * 10, // Simulasi index kesehatan
        sap: parseFloat(report.sapAktual || '0'),
        p5m: parseFloat(report.p5mAktual || '0'),
        coaching: parseFloat(report.coachingAktual || '0'),
        fullMonth: report.bulan,
        tahun: report.tahun
      }));
  }, [reportsData]);

  // 4. Hitung Statistik Kumulatif
  const stats = useMemo(() => {
    if (!reportsData || reportsData.length === 0) return null;
    const latest = reportsData[reportsData.length - 1];
    const totalSap = reportsData.reduce((acc, curr) => acc + (parseFloat(curr.sapAktual) || 0), 0);
    const avgSafety = reportsData.reduce((acc, curr) => acc + parseFloat(curr.sapAchieve?.replace('%', '') || '0'), 0) / reportsData.length;
    
    return {
      latest,
      totalSap,
      avgSafety: Math.round(avgSafety),
      totalReports: reportsData.length
    };
  }, [reportsData]);

  if (isUserLoading || isReportsLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium animate-pulse">Menyiapkan Dashboard Performa...</p>
      </div>
    );
  }

  if (!userData?.nik) {
    return (
      <Card className="max-w-2xl mx-auto mt-10 border-none shadow-xl bg-gradient-to-br from-red-50 to-white">
        <CardContent className="p-12 text-center space-y-6">
          <div className="w-20 h-20 bg-red-100 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
            <AlertTriangle className="h-10 w-10 text-red-500" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-red-900 uppercase tracking-tight">Akun Belum Tertaut</h2>
            <p className="text-red-700/70 font-medium">Email Anda <span className="text-red-900 font-bold">{user?.email}</span> belum ditautkan ke NIK Karyawan.</p>
          </div>
          <p className="text-sm text-red-600 bg-white/50 p-4 rounded-xl border border-red-100">
            Silakan hubungi Administrator HSE untuk menautkan akun Anda agar data performa K3 dapat ditampilkan di sini.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!reportsData || reportsData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6 max-w-md mx-auto">
        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center animate-bounce duration-[3000ms]">
          <FileSearch className="h-12 w-12 text-blue-400" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-gray-900 uppercase">Belum Ada Riwayat</h2>
          <p className="text-muted-foreground">Sistem belum menemukan data rapor untuk NIK <span className="font-bold text-primary">{userData.nik}</span>.</p>
        </div>
        <Button variant="outline" className="rounded-xl" onClick={() => router.push('/dashboard')}>
          Kembali ke Beranda
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Profile */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-bl-full -z-10 translate-x-10 -translate-y-10"></div>
        
        <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          <div className="relative">
            <div className="w-24 h-24 rounded-3xl bg-primary flex items-center justify-center text-white text-3xl font-black shadow-xl">
              {userData?.displayName?.[0] || 'U'}
            </div>
            <div className="absolute -bottom-2 -right-2 bg-green-500 p-2 rounded-xl border-4 border-white shadow-lg">
              <ShieldCheck className="h-4 w-4 text-white" />
            </div>
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-1">
              <h1 className="text-2xl font-black text-gray-900 uppercase tracking-tight">{userData?.displayName}</h1>
              <Badge variant="secondary" className="bg-primary/10 text-primary font-bold px-3 py-1 rounded-lg">NIK: {userData?.nik}</Badge>
            </div>
            <p className="text-muted-foreground font-medium italic flex items-center justify-center md:justify-start gap-2">
              <Activity className="h-4 w-4 text-primary" /> {stats?.latest?.jabatan} • {stats?.latest?.dept}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Button 
            className="rounded-2xl h-12 px-6 font-black shadow-lg shadow-primary/20"
            onClick={() => router.push('/dashboard/my-report')}
          >
            LIHAT RAPOR TERBARU <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Index Safety</p>
                <h3 className="text-3xl font-black text-primary">{stats?.avgSafety}%</h3>
                <div className="flex items-center text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full w-fit">
                  <TrendingUp className="h-3 w-3 mr-1" /> Rata-rata Tahunan
                </div>
              </div>
              <div className="bg-primary/10 p-3 rounded-2xl">
                <Zap className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Total SAP</p>
                <h3 className="text-3xl font-black text-green-600">{stats?.totalSap}</h3>
                <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">Observasi Dilakukan</div>
              </div>
              <div className="bg-green-100 p-3 rounded-2xl">
                <ShieldCheck className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Absen Sakit</p>
                <h3 className="text-3xl font-black text-accent">{stats?.latest?.absenAktual} <span className="text-sm">Hari</span></h3>
                <div className="text-[10px] text-accent font-bold uppercase tracking-tighter italic">Bulan Terakhir</div>
              </div>
              <div className="bg-accent/10 p-3 rounded-2xl">
                <Activity className="h-5 w-5 text-accent" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Record Kejadian</p>
                <h3 className="text-3xl font-black text-red-600">{stats?.latest?.injuryAktual}</h3>
                <div className="text-[10px] text-red-600 font-bold uppercase tracking-tighter">Injury / Property Damage</div>
              </div>
              <div className="bg-red-50 p-3 rounded-2xl">
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Trend Chart */}
        <Card className="lg:col-span-8 border-none shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="bg-muted/30 border-b pb-6">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-primary" />
                  Tren Performa Safety & Kesehatan
                </CardTitle>
                <CardDescription className="font-medium">Visualisasi grafik bulanan indikator K3 Anda.</CardDescription>
              </div>
              <Badge variant="outline" className="border-primary/20 text-primary font-bold">TAHUN {stats?.latest?.tahun}</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorSafety" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2273C3" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#2273C3" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorHealth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fontSize: 12, fontWeight: 'bold', fill: '#888'}} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fontSize: 12, fill: '#888'}} 
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '15px' }}
                    labelStyle={{ fontWeight: 'black', marginBottom: '5px', textTransform: 'uppercase', color: '#111' }}
                  />
                  <Legend verticalAlign="top" height={40} wrapperStyle={{paddingBottom: '30px', fontWeight: 'bold', textTransform: 'uppercase', fontSize: '10px'}} />
                  <Area 
                    type="monotone" 
                    dataKey="safetyIndex" 
                    name="Index Performa Safety" 
                    stroke="#2273C3" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorSafety)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="healthIndex" 
                    name="Index Performa Kesehatan" 
                    stroke="#10b981" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorHealth)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Breakdown Indicator Bar Chart */}
        <Card className="lg:col-span-4 border-none shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center">
              <Target className="h-5 w-5 mr-2 text-primary" />
              Leading Indicators
            </CardTitle>
            <CardDescription className="font-medium">Total aktivitas periode ini.</CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fontSize: 11, fontWeight: 'bold', fill: '#444'}} 
                  />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="top" iconType="circle" />
                  <Bar dataKey="sap" name="SAP" fill="#2273C3" radius={[0, 10, 10, 0]} barSize={20} />
                  <Bar dataKey="p5m" name="P5M" fill="#10b981" radius={[0, 10, 10, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detail Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm rounded-3xl bg-primary/5 border border-primary/10">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-xl shadow-sm"><Award className="h-5 w-5 text-primary" /></div>
              <h4 className="font-black text-sm uppercase text-primary">Strengths (Kekuatan)</h4>
            </div>
            <ul className="space-y-3">
              <li className="flex gap-3 text-xs font-semibold text-gray-700">
                <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
                Index Safety stabil di angka {stats?.avgSafety}% dalam {stats?.totalReports} bulan terakhir.
              </li>
              <li className="flex gap-3 text-xs font-semibold text-gray-700">
                <ShieldCheck className="h-4 w-4 text-green-500 shrink-0" />
                Partisipasi aktif sebagai narasumber P5M.
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl bg-accent/5 border border-accent/10">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-xl shadow-sm"><Activity className="h-5 w-5 text-accent" /></div>
              <h4 className="font-black text-sm uppercase text-accent">Area Pengembangan</h4>
            </div>
            <ul className="space-y-3">
              <li className="flex gap-3 text-xs font-semibold text-gray-700">
                <TrendingUp className="h-4 w-4 text-accent shrink-0" />
                Perlu meningkatkan kualitas observasi SAP (Safety Awareness Program).
              </li>
              <li className="flex gap-3 text-xs font-semibold text-gray-700">
                <TrendingUp className="h-4 w-4 text-accent shrink-0" />
                Optimalkan konsistensi kehadiran dalam program coaching.
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm rounded-3xl bg-gray-900 text-white">
          <CardContent className="p-6 flex flex-col h-full justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="bg-white/10 p-2 rounded-xl shadow-sm"><ShieldCheck className="h-5 w-5 text-primary" /></div>
                <h4 className="font-black text-sm uppercase">Komitmen Safety</h4>
              </div>
              <p className="text-xs text-white/70 leading-relaxed italic">
                "Keselamatan bukan hanya tentang mengikuti aturan, tapi tentang saling menjaga agar semua bisa pulang dengan sehat setiap hari."
              </p>
            </div>
            <div className="pt-6">
              <Button 
                variant="outline" 
                className="w-full rounded-2xl border-white/20 hover:bg-white/10 text-white font-bold"
                onClick={() => router.push('/dashboard/my-report')}
              >
                LIHAT DETAIL RAPOR
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
