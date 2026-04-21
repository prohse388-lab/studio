
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createUserWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { ShieldCheck, UserPlus, Mail, Lock, User, Chrome, Fingerprint } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth, useFirestore, setDocumentNonBlocking } from '@/firebase';
import Link from 'next/link';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [nik, setNik] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { toast } = useToast();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      return toast({
        title: "Password Tidak Cocok",
        description: "Password dan konfirmasi password tidak sesuai.",
        variant: "destructive",
      });
    }

    if (!nik) {
      return toast({
        title: "NIK Wajib Diisi",
        description: "Silakan masukkan NIK Anda sesuai data perusahaan.",
        variant: "destructive",
      });
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      
      // Buat dokumen user di Firestore dengan status verified: false
      setDocumentNonBlocking(doc(db, 'users', userCredential.user.uid), {
        email: email,
        displayName: name,
        nik: nik,
        verified: false,
        createdAt: new Date().toISOString(),
        role: 'karyawan'
      }, { merge: true });

      toast({
        title: "Akun Berhasil Dibuat",
        description: "Pendaftaran sukses! Silakan tunggu admin memverifikasi NIK Anda.",
      });
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: "Gagal Mendaftar",
        description: error.message || "Terjadi kesalahan saat membuat akun.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      
      // Untuk Google Login, NIK mungkin perlu diupdate nanti oleh admin atau input manual
      setDocumentNonBlocking(doc(db, 'users', result.user.uid), {
        email: result.user.email,
        displayName: result.user.displayName,
        createdAt: new Date().toISOString(),
        role: 'karyawan',
        verified: false
      }, { merge: true });

      router.push('/dashboard');
    } catch (error: any) {
      toast({
        title: "Gagal Daftar dengan Google",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-md shadow-2xl border-none">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-white" />
            </div>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold font-headline">Buat Akun Baru</CardTitle>
            <CardDescription>Daftar untuk mulai mengakses rapor HSE Anda</CardDescription>
          </div>
        </CardHeader>
        <form onSubmit={handleSignup}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nama Lengkap</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="name" 
                  placeholder="Nama sesuai identitas" 
                  className="pl-10 h-11 rounded-xl" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nik">NIK Karyawan</Label>
              <div className="relative">
                <Fingerprint className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="nik" 
                  placeholder="Masukkan NIK Anda" 
                  className="pl-10 h-11 rounded-xl font-mono" 
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="name@company.com" 
                  className="pl-10 h-11 rounded-xl" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="password" 
                  type="password" 
                  className="pl-10 h-11 rounded-xl"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="confirmPassword" 
                  type="password" 
                  className="pl-10 h-11 rounded-xl"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Button className="w-full h-11 rounded-xl font-bold shadow-lg shadow-primary/20" type="submit" disabled={loading}>
              {loading ? "Mendaftarkan..." : <><UserPlus className="mr-2 h-4 w-4" /> Daftar Sekarang</>}
            </Button>
            <div className="relative w-full">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Atau daftar dengan</span>
              </div>
            </div>
            <Button variant="outline" className="w-full h-11 rounded-xl" onClick={handleGoogleLogin} type="button">
              <Chrome className="mr-2 h-4 w-4" /> Google Account
            </Button>
            <p className="text-sm text-center text-muted-foreground pt-2">
              Sudah punya akun?{' '}
              <Link href="/login" className="text-primary font-semibold hover:underline">
                Masuk di sini
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
