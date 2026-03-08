
'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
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

export default function DashboardPage() {
  return (
    <div className="space-y-8">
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
                <div className="text-xs text-muted-foreground">Target 90%</div>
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
                <div className="text-xs text-accent/80 font-medium">Butuh Tindakan Segera</div>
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
                <div className="text-xs text-green-600 font-medium">Zero Accident Achieved</div>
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
        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-primary" />
              Tren Leading Indicator 2024
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={leadingData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="top" height={36}/>
                  <Line 
                    type="monotone" 
                    dataKey="safety" 
                    stroke="#2273C3" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: '#2273C3' }} 
                    activeDot={{ r: 6 }}
                    name="Safety Index"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="health" 
                    stroke="#10b981" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: '#10b981' }} 
                    name="Health Index"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-accent" />
              Safety Concerns per Departement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="value" name="Total Concerns" radius={[6, 6, 0, 0]}>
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
