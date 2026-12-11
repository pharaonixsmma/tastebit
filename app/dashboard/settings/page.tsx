'use client';

import React, { useState } from 'react';
import { Save, RotateCcw, KeyRound, CreditCard, CheckCircle2, BellRing } from 'lucide-react';
import { useTapBite } from '@/lib/store';
import { formatInr } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

export default function SettingsPage() {
  const { settings, tags, updateSettings, resetDemoData } = useTapBite();
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [businessName, setBusinessName] = useState(settings.businessName);
  const [phone, setPhone] = useState(settings.phone);
  const [keyId, setKeyId] = useState(settings.razorpayKeyId);
  const [keySecret, setKeySecret] = useState(settings.razorpayKeySecret);
  const [testMode, setTestMode] = useState(settings.razorpayTestMode);
  const [soundAlert, setSoundAlert] = useState(settings.soundAlert);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      ownerName,
      businessName,
      phone,
      razorpayKeyId: keyId,
      razorpayKeySecret: keySecret,
      razorpayTestMode: testMode,
      soundAlert,
    });
    setSavedMsg('Settings saved locally and synced to API routes.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const quotaPct = Math.min(100, Math.round((tags.length / settings.cardQuota) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary">
            Workspace Configuration
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Settings, Razorpay &amp; Plan Billing
          </h1>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            resetDemoData();
            setSavedMsg('Demo dataset restored to initial 2 venues, 17 cards & 6 orders.');
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </Button>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-xs font-medium text-success">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Café Owner Profile</CardTitle>
              <CardDescription>
                Shown on customer receipts and workspace header
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="s-owner">Owner Name</Label>
                  <Input
                    id="s-owner"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-biz">Business / Brand Name</Label>
                  <Input
                    id="s-biz"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="s-email">Account Email</Label>
                  <Input id="s-email" value={settings.email} disabled />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-phone">Support Phone</Label>
                  <Input
                    id="s-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary" />
                    Razorpay Test Mode Keys
                  </CardTitle>
                  <CardDescription>
                    Keep demo placeholder keys for instant interactive test checkout, or paste your rzp_test_ keys
                  </CardDescription>
                </div>
                <Badge variant={testMode ? 'warning' : 'success'}>
                  {testMode ? 'Test Mode' : 'Live Mode'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rzp-id">Razorpay Key ID</Label>
                <Input
                  id="rzp-id"
                  value={keyId}
                  onChange={(e) => setKeyId(e.target.value)}
                  className="font-mono text-xs"
                  placeholder="rzp_test_..."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rzp-secret">Razorpay Key Secret</Label>
                <Input
                  id="rzp-secret"
                  type="password"
                  value={keySecret}
                  onChange={(e) => setKeySecret(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-secondary/40 px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-medium text-foreground">
                    Enable Razorpay Test Mode
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Processes UPI/Card payments without deducting real funds
                  </p>
                </div>
                <Switch
                  checked={testMode}
                  onCheckedChange={setTestMode}
                  aria-label="Enable Razorpay Test Mode"
                />
              </div>
              <div className="flex items-center justify-between rounded-md border border-border bg-secondary/40 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      New Paid Order Sound Chime
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Highlight incoming NFC table orders on dashboard
                    </p>
                  </div>
                </div>
                <Switch
                  checked={soundAlert}
                  onCheckedChange={setSoundAlert}
                  aria-label="Enable order sound alert"
                />
              </div>

              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Workspace Settings
              </Button>
            </CardContent>
          </Card>
        </form>

        {/* Plan & Billing Card */}
        <div className="space-y-6 lg:col-span-5">
          <Card className="border-primary/25">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{settings.planName}</CardTitle>
                <Badge variant="success">Active</Badge>
              </div>
              <CardDescription>
                Transparent hardware + software pricing for single or dual café setups
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-secondary/40 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">One-Time Setup</p>
                  <p className="mt-1 font-mono text-xl font-bold text-foreground tabular-nums">
                    {formatInr(settings.setupFeeInr)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Annual AMC</p>
                  <p className="mt-1 font-mono text-xl font-bold text-foreground tabular-nums">
                    {formatInr(settings.annualAmcInr)}/yr
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <CreditCard className="h-3.5 w-3.5 text-primary" />
                    Included NFC Card Quota
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {tags.length} / {settings.cardQuota} cards
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${quotaPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Additional pre-programmed cards ₹25/unit · Blank NTAG215 ₹15/unit.
                </p>
              </div>

              <div className="rounded-md border border-border p-3 text-xs text-text-secondary">
                <p className="font-semibold text-foreground">
                  How to plug in real Razorpay Test Keys:
                </p>
                <ol className="mt-1.5 list-inside list-decimal space-y-1">
                  <li>Create a free Razorpay account and toggle Test Mode.</li>
                  <li>Go to Account &amp; Settings → API Keys → Generate Key.</li>
                  <li>Paste <span className="font-mono">rzp_test_...</span> on the left and save.</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
