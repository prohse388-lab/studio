
'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { 
  ShieldCheck, 
  LayoutDashboard, 
  Database, 
  Settings, 
  LogOut, 
  Menu,
  X,
  FileUser,
  UserCircle,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser, useFirestore, useDoc, useMemoFirebase, useAuth } from '@/firebase';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const auth = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Cek status Admin
  const adminRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'roles_admin', user.uid);
  }, [db, user]);
  const { data: adminData, isLoading: isAdminLoading } = useDoc(adminRef);
  const isAdmin = !!adminData;

  // Cek Data User (untuk Verifikasi NIK)
  const userRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: userData, isLoading: isUserDataLoading } = useDoc(userRef);

  // Efek untuk menangani pengalihan jika pengguna tidak terautentikasi
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const settingsRef = useMemoFirebase(() => {
    return doc(db, 'company_profile', 'profile');
  }, [db]);
  const { data: settingsData } = useDoc(settingsRef);
  
  const settings = settingsData || { companyName: 'HSE Guardian', companyLogoUrl: '' };

  // Menu navigasi dinamis
  const getNavItems = () => {
    if (isAdmin) {
      return [
        { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Data Master', href: '/dashboard/master', icon: Database },
        { label: 'Pengaturan', href: '/dashboard/settings', icon: Settings },
      ];
    }
    
    // Tampilkan Ruang Tunggu jika akun belum diverifikasi oleh admin (verified !== true)
    if (!isUserDataLoading && userData && userData.verified !== true) {
      return [
        { label: 'Ruang Tunggu', href: '/dashboard', icon: Clock },
      ];
    }

    // Hanya tampilkan Rapor jika sudah diverifikasi
    if (!isUserDataLoading && userData && userData.verified === true) {
      return [
        { label: 'Statistik Performa', href: '/dashboard/profile', icon: UserCircle },
        { label: 'Rapor Saya', href: '/dashboard/my-report', icon: FileUser },
      ];
    }

    return [];
  };

  const navItems = getNavItems();

  if (isUserLoading || isAdminLoading || isUserDataLoading || !user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <ShieldCheck className="h-12 w-12 text-primary" />
          <p className="text-sm text-muted-foreground">Memverifikasi Akses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-300">
        <div className="p-6 flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center overflow-hidden shrink-0 shadow-lg">
            {settings.companyLogoUrl && !logoError ? (
              <img 
                src={settings.companyLogoUrl} 
                alt="Logo" 
                className="w-full h-full object-cover" 
                crossOrigin="anonymous"
                onError={() => setLogoError(true)}
              />
            ) : (
              <ShieldCheck className="h-6 w-6 text-white" />
            )}
          </div>
          <span className="font-bold text-lg truncate font-headline">{settings.companyName}</span>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Button
                key={item.href}
                variant={isActive ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start h-12 rounded-xl transition-all duration-200",
                  isActive && "bg-sidebar-accent text-sidebar-accent-foreground font-semibold shadow-sm"
                )}
                onClick={() => router.push(item.href)}
              >
                <Icon className="w-5 h-5 mr-3" />
                {item.label}
              </Button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border mt-auto">
          <div className="mb-4 px-2">
            <div className="bg-primary/10 rounded-lg p-3 border border-primary/20">
              <p className="text-[10px] uppercase font-bold text-primary/70 tracking-wider">Akses Sebagai</p>
              <p className="text-sm font-black text-primary">
                {isAdmin ? 'ADMINISTRATOR' : userData?.verified !== true ? 'PENDING VERIFIKASI' : 'KARYAWAN'}
              </p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            className="w-full justify-start text-sidebar-foreground/70 hover:text-red-400 hover:bg-red-400/10"
            onClick={() => signOut(auth)}
          >
            <LogOut className="w-5 h-5 mr-3" />
            Keluar
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b flex items-center justify-between px-4 md:px-8 shrink-0 sticky top-0 z-20">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsMobileMenuOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
            <h2 className="text-xl font-bold text-gray-800 font-headline hidden md:block">
              {navItems.find(i => i.href === pathname)?.label || 'Dashboard'}
            </h2>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3 bg-muted/50 px-3 py-1.5 rounded-full border">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-gray-700 leading-none">{user?.displayName || 'User'}</p>
                <p className="text-[10px] font-medium text-muted-foreground">{isAdmin ? 'Admin' : 'Employee'}</p>
              </div>
              <Avatar className="h-8 w-8 border-2 border-primary/20">
                <AvatarImage src={user?.photoURL || ''} />
                <AvatarFallback className="bg-primary text-white text-xs font-bold uppercase">
                  {user?.email?.[0] || 'U'}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}>
          <aside className="w-64 h-full bg-sidebar flex flex-col animate-in slide-in-from-left duration-300" onClick={e => e.stopPropagation()}>
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="h-6 w-6 text-primary" />
                <span className="font-bold text-white font-headline">HSE Guardian</span>
              </div>
              <Button variant="ghost" size="icon" className="text-white" onClick={() => setIsMobileMenuOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <nav className="flex-1 px-4 space-y-2 mt-4">
              {navItems.map((item) => (
                <Button
                  key={item.href}
                  variant={pathname === item.href ? "secondary" : "ghost"}
                  className="w-full justify-start text-white"
                  onClick={() => { router.push(item.href); setIsMobileMenuOpen(false); }}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  {item.label}
                </Button>
              ))}
            </nav>
            <div className="p-4 mt-auto">
              <Button variant="ghost" className="w-full justify-start text-white/70" onClick={() => signOut(auth)}>
                <LogOut className="w-5 h-5 mr-3" />
                Keluar
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
