'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Nfc, ArrowRight, ShieldCheck, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('owner@chaiandchill.in');
  const [password, setPassword] = useState('tapbite123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError('Invalid credentials. Use owner@chaiandchill.in / tapbite123');
      } else {
        router.push('/dashboard');
        router.refresh();
      }
    } catch {
      setError('Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-background bg-nfc-grid p-4 sm:p-8">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-teal">
            <Nfc className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            TapBite NFC
          </span>
        </Link>
        <Link href="/menu/chai-and-chill-indiranagar/t03">
          <Button variant="outline" size="sm">
            <Smartphone className="h-3.5 w-3.5 text-primary" />
            Customer Menu Demo
          </Button>
        </Link>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-4xl gap-6 md:grid-cols-12">
        <div className="flex flex-col justify-center space-y-4 md:col-span-6">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Café Owner Control Deck
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Manage table tags, live orders &amp; Razorpay payouts.
          </h1>
          <p className="text-sm leading-relaxed text-text-secondary">
            Built for Indian fast-food cafés. Every table routes straight to a
            mobile menu with instant UPI/card checkout and real-time order updates.
          </p>
          <div className="rounded-lg border border-border bg-surface p-4 text-xs">
            <p className="font-semibold text-foreground">Demo Owner Credentials</p>
            <p className="mt-1 font-mono text-text-secondary">
              Email: owner@chaiandchill.in
            </p>
            <p className="font-mono text-text-secondary">Password: tapbite123</p>
          </div>
        </div>

        <Card className="md:col-span-6">
          <CardHeader>
            <CardTitle>Sign in to Dashboard</CardTitle>
            <CardDescription>
              Access Chai &amp; Chill + Spice Box venues and live order queue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email">Owner Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {error && (
                <p className="rounded-md bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in…' : 'Open Owner Dashboard'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="mx-auto w-full max-w-5xl text-center text-xs text-muted-foreground">
        Starter Café Plan · ₹4,999 one-time setup + ₹999/yr AMC · Pre-programmed NFC tags ₹25/card
      </div>
    </div>
  );
}
