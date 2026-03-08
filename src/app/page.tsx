'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/firebase';

export default function Home() {
  const router = useRouter();
  const auth = useAuth();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.push('/dashboard');
      }
    });
    return () => unsubscribe();
  }, [router, auth]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in duration-500">
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center shadow-xl">
            <ShieldCheck className="w-12 h-12 text-white" />
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 font-headline">HSE Guardian</h1>
          <p className="text-muted-foreground text-lg">
            Professional Safety Performance Reporting System
          </p>
        </div>
        <div className="pt-4">
          <Button 
            size="lg" 
            className="w-full h-12 text-lg font-semibold"
            onClick={() => router.push('/login')}
          >
            Get Started
          </Button>
        </div>
        <p className="text-xs text-muted-foreground pt-12">
          v1.0 Safety Report System &copy; 2024
        </p>
      </div>
    </div>
  );
}