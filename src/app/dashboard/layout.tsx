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
  X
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

  // Efek untuk menangani pengalihan jika pengguna tidak terautentikasi
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  // Menunda pembuatan referensi hingga user tersedia untuk mencegah error "auth: null"
  const settingsRef = useMemoFirebase(() => {
    if (!user) return null;
    return doc(db, 'company_profile', 'profile');
  }, [db, user]);
  
  const { data: settingsData } = useDoc(settingsRef);
  
  const settings = settingsData || { companyName: 'HSE Guardian', companyLogoUrl: '' };

  const navItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Data Master', href: '/dashboard/master', icon: Database },
    { label: 'Pengaturan', href: '/dashboard/settings', icon: Settings },
  ];

  // Tampilkan loading atau null selama status user sedang dicek
  if (isUserLoading || !user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <ShieldCheck className="h-12 w-12 text-primary" />
          <p className="text-sm text-muted-foreground">Memuat...</p>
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
            {settings.companyLogoUrl ? (
              <img src={settings.companyLogoUrl} alt="Logo" className="w-full h-full object-cover" />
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
          <Button 
            variant="ghost" 
            className="w-full justify-start text-sidebar-foreground/70 hover:text-red-400 hover:bg-red-400/10"
            onClick={() => signOut(auth)}
          >
            <LogOut className="w-5 h-5 mr-3" />
            Keluar
          </Button>
          <p className="text-[10px] text-sidebar-foreground/40 text-center mt-4">v1.0 HSE Guardian</p>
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
            <span className="text-sm text-muted-foreground hidden lg:block">
              {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <div className="flex items-center space-x-3 bg-muted/50 px-3 py-1.5 rounded-full border">
              <span className="text-sm font-medium text-gray-700 max-w-[100px] truncate">{user?.displayName || user?.email?.split('@')[0]}</span>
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
          <div className="max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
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
                  className="w-full justify-start"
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
