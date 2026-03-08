'use client';

import { useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { ShieldCheck, Mail, ArrowLeft, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/firebase';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();
  const auth = useAuth();

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSent(true);
      toast({
        title: "Email Terkirim",
        description: "Silakan periksa kotak masuk email Anda untuk instruksi reset password.",
      });
    } catch (error: any) {
      toast({
        title: "Gagal Mengirim Email",
        description: error.message || "Pastikan email Anda benar.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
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
            <CardTitle className="text-2xl font-bold font-headline">Lupa Password?</CardTitle>
            <CardDescription>
              {sent 
                ? "Instruksi telah dikirim ke email Anda." 
                : "Masukkan email Anda untuk menerima tautan reset password."}
            </CardDescription>
          </div>
        </CardHeader>
        {!sent ? (
          <form onSubmit={handleResetRequest}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@company.com" 
                    className="pl-10" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? "Mengirim..." : <><Send className="mr-2 h-4 w-4" /> Kirim Link Reset</>}
              </Button>
              <Link href="/login" className="flex items-center text-sm text-muted-foreground hover:text-primary transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Login
              </Link>
            </CardFooter>
          </form>
        ) : (
          <CardContent className="pb-8">
            <div className="bg-green-50 border border-green-100 rounded-xl p-6 text-center space-y-4">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
                <Mail className="h-6 w-6" />
              </div>
              <p className="text-sm text-green-800">
                Kami telah mengirimkan email ke <strong>{email}</strong>. 
                Klik tautan dalam email tersebut untuk membuat password baru.
              </p>
              <Button variant="outline" className="w-full" onClick={() => setSent(false)}>
                Gunakan email lain
              </Button>
            </div>
            <div className="mt-6 text-center">
              <Link href="/login" className="flex items-center justify-center text-sm text-muted-foreground hover:text-primary transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Login
              </Link>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}