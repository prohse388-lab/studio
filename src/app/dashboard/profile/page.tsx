'use client';

import { useState, useMemo } from 'react';
import { collection, query, where, doc } from 'firebase/firestore';
import { 
  TrendingUp, 
  Activity, 
  Award, 
  AlertTriangle, 
  ChevronRight,
  Target,
  ShieldCheck,
  Loader2,
  FileSearch,
  Zap,
  ArrowUp,
  ArrowDown,
  Scale,
  Target as TargetIcon
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFirestore, useUser, useDoc, useMemoFirebase, useCollection } from '@/firebase';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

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

  // 2. Cari semua data Employee (Rapor) berdasarkan NIK
  const reportsQuery = useMemoFirebase(() => {
    if (!userData?.nik) return null;
    return query(
      collection(db, 'employees'), 
      where('nik', '==', userData.nik)
    );
  }, [db, userData]);
  const { data: reportsData, isLoading: isReportsLoading } = useCollection(reportsQuery);

  // 3. Olah data untuk Chart (Urutkan kronologis)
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
        healthIndex: parseFloat(report.bmiAchieve?.replace('%', '') || '0'),
        bmi: parseFloat(report.bmiAktual) || 0,
        sap: parseFloat(report.sapAktual || '0'),
        sapTarget: parseFloat(report.sapTarget || '0'),
        p5m: parseFloat(report.p5mAktual || '0'),
        p5mTarget: parseFloat(report.p5mTarget || '0'),
        coaching: parseFloat(report.coachingAktual || '0'),
        coachingTarget: parseFloat(report.coachingTarget || '0'),
        pelanggaran: parseFloat(report.pelanggaranAktual || '0'),
        pelanggaranTarget: parseFloat(report.pelanggaranTarget || '0'),
        fullMonth: report.bulan,
        tahun: report.tahun
      }));
  }, [reportsData]);

  // 4. Hitung Statistik Kumulatif
  const stats = useMemo(() => {
    if (!reportsData || reportsData.length === 0) return null;
    
    const sorted = [...reportsData].sort((a, b) => {
      const yearDiff = (parseInt(b.tahun) || 0) - (parseInt(a.tahun) || 0);
      if (yearDiff !== 0) return yearDiff;
      return (MONTH_MAP[b.bulan] || 0) - (MONTH_MAP[b.bulan] || 0);
    });

    const latest = sorted[0];
    const totalSap = reportsData.reduce((acc, curr) => acc + (parseFloat(curr.sapAktual) || 0), 0);
    const totalP5m = reportsData.reduce((acc, curr) => acc + (parseFloat(curr.p5mAktual) || 0), 0);
    const avgSafety = reportsData.reduce((acc, curr) => acc + parseFloat(curr.sapAchieve?.replace('%', '') || '0'), 0) / reportsData.length;
    
    return {
      latest,
      totalSap,
      totalP5m,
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
      <div className="max-w-2xl mx-auto mt-10 p-12 text-center bg-white rounded-3xl shadow-sm border space-y-6">
        <div className="w-20 h-20 bg-red-100 rounded-3xl flex items-center justify-center mx-auto">
          <AlertTriangle className="h-10 w-10 text-red-500" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-red-900 uppercase tracking-tight">Akun Belum Tertaut</h2>
          <p className="text-muted-foreground">NIK Anda belum ditautkan oleh Admin HSE.</p>
        </div>
        <p className="text-sm text-red-600 bg-red-50 p-4 rounded-xl border border-red-100">
          Silakan hubungi Administrator HSE untuk menautkan email Anda ke NIK Karyawan yang sesuai.
        </p>
      </div>
    );
  }

  if (!reportsData || reportsData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6 max-w-md mx-auto">
        <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center">
          <FileSearch className="h-12 w-12 text-blue-400" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-gray-900 uppercase">Data Belum Tersedia</h2>
          <p className="text-muted-foreground">Sistem belum menemukan riwayat rapor untuk NIK <span className="font-bold text-primary">{userData.nik}</span>.</p>
        </div>
        <Button variant="outline" className="rounded-xl" onClick={() => router.push('/dashboard')}>
          Kembali ke Beranda
        </Button>
      </div>
    );
  }

  const latestData = chartData[chartData.length - 1];

  const IndicatorStatus = ({ label, actual, target, isPenalty = false }: { label: string, actual: number, target: number, isPenalty?: boolean }) => {
    const isSuccess = isPenalty ? actual <= target : actual >= target;
    return (
      <div className="flex items-center justify-between p-4 bg-muted/20 rounded-2xl border border-transparent hover:border-muted-foreground/10 transition-all">
        <div className="space-y-1">
          <p className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">{label}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-black text-gray-900">{actual}</span>
            <span className="text-[10px] font-bold text-muted-foreground">/ Target: {target}</span>
          </div>
        </div>
        <div className={cn(
          "p-2 rounded-xl flex items-center justify-center",
          isSuccess ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
        )}>
          {isSuccess ? <ArrowUp className="w-5 h-5" /> : <ArrowDown className="w-5 h-5" />}
        </div>
      </div>
    );
  };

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
                <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Avg Safety Index</p>
                <h3 className="text-3xl font-black text-primary">{stats?.avgSafety}%</h3>
                <div className="flex items-center text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full w-fit">
                  <TrendingUp className="h-3 w-3 mr-1" /> Kumulatif {stats?.totalReports} Bulan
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
                <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">Observasi Kumulatif</div>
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
                <p className="text-xs font-black text-muted-foreground uppercase tracking-wider">Total P5M</p>
                <h3 className="text-3xl font-black text-blue-600">{stats?.totalP5m}</h3>
                <div className="text-[10px] text-blue-600/70 font-bold uppercase tracking-tighter">Sesi Narasumber</div>
              </div>
              <div className="bg-blue-50 p-3 rounded-2xl">
                <Activity className="h-5 w-5 text-blue-600" />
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
                <div className="text-[10px] text-red-600 font-bold uppercase tracking-tighter italic">Laporan Terakhir ({stats?.latest?.bulan})</div>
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
        {/* Trend Chart Performa */}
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
                    name="Index Safety" 
                    stroke="#2273C3" 
                    strokeWidth={4}
                    fillOpacity={1} 
                    fill="url(#colorSafety)" 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="healthIndex" 
                    name="Index Kesehatan" 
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

        {/* BMI Trend Chart */}
        <Card className="lg:col-span-4 border-none shadow-sm rounded-3xl overflow-hidden">
          <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center">
              <Scale className="h-5 w-5 mr-2 text-blue-600" />
              Tren BMI (Body Mass)
            </CardTitle>
            <CardDescription className="font-medium">Grafik fluktuasi berat badan ideal.</CardDescription>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fontSize: 11, fontWeight: 'bold', fill: '#888'}} 
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{fontSize: 11, fill: '#888'}} 
                  />
                  <Tooltip 
                    contentStyle={{ borderRadius: '15px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="bmi" 
                    name="BMI Aktual" 
                    stroke="#2273C3" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: '#2273C3' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Leading Indicators with Arrows */}
      <Card className="border-none shadow-sm rounded-3xl overflow-hidden">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-black uppercase tracking-tight flex items-center">
                <TargetIcon className="h-5 w-5 mr-2 text-primary" />
                Status Pencapaian Leading Indicator
              </CardTitle>
              <CardDescription className="font-medium">Perbandingan Aktual vs Target periode terakhir ({latestData?.fullMonth}).</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <IndicatorStatus 
              label="SAP" 
              actual={latestData?.sap || 0} 
              target={latestData?.sapTarget || 0} 
            />
            <IndicatorStatus 
              label="Mentor P5M" 
              actual={latestData?.p5m || 0} 
              target={latestData?.p5mTarget || 0} 
            />
            <IndicatorStatus 
              label="Coaching Anak Asuh" 
              actual={latestData?.coaching || 0} 
              target={latestData?.coachingTarget || 0} 
            />
            <IndicatorStatus 
              label="Pelanggaran" 
              actual={latestData?.pelanggaran || 0} 
              target={latestData?.pelanggaranTarget || 0} 
              isPenalty={true}
            />
          </div>
        </CardContent>
      </Card>

      {/* Summary Analysis Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm rounded-3xl bg-green-50/30 border border-green-100/50">
          <CardContent className="p-8">
            <h4 className="font-black text-sm uppercase text-green-800 mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" /> Analisis Kekuatan
            </h4>
            <ul className="space-y-4">
              <li className="text-sm font-medium text-gray-700 leading-relaxed">
                Rata-rata Safety Index Anda mencapai <span className="font-bold text-green-700">{stats?.avgSafety}%</span>, menunjukkan kepatuhan yang konsisten terhadap prosedur K3.
              </li>
              <li className="text-sm font-medium text-gray-700 leading-relaxed">
                Total kontribusi P5M sebanyak <span className="font-bold text-green-700">{stats?.totalP5m} sesi</span> merupakan pencapaian positif dalam budaya berbagi keamanan.
              </li>
            </ul>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-sm rounded-3xl bg-blue-50/30 border border-blue-100/50">
          <CardContent className="p-8">
            <h4 className="font-black text-sm uppercase text-blue-800 mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5" /> Fokus Pengembangan
            </h4>
            <ul className="space-y-4">
              <li className="text-sm font-medium text-gray-700 leading-relaxed">
                Pantau tren BMI Anda melalui grafik garis untuk memastikan kesehatan fisik tetap dalam kondisi prima.
              </li>
              <li className="text-sm font-medium text-gray-700 leading-relaxed">
                Perhatikan indikator dengan panah <span className="text-red-600 font-bold">Merah</span> untuk ditingkatkan pada periode berikutnya.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
