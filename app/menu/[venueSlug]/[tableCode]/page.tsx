'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Clock,
  Flame,
  ShieldCheck,
  CheckCircle2,
  Wifi,
  Star,
  ExternalLink,
  ArrowLeft,
  Smartphone,
  Copy,
  Check,
  Sparkles,
} from 'lucide-react';
import { useTapBite } from '@/lib/store';
import type { MenuCategory, MenuItem, NfcTag, Order, Venue } from '@/lib/types';
import { formatInr, matchesTableCode } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';

interface MenuApiResponse {
  tag: NfcTag;
  venue: Venue;
  categories: MenuCategory[];
  items: MenuItem[];
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

function VegMarker({ isVeg }: { isVeg: boolean }) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
        isVeg ? 'border-success' : 'border-danger'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isVeg ? 'bg-success' : 'bg-danger'
        }`}
      />
    </span>
  );
}

function CustomerMenuContent() {
  const params = useParams<{ venueSlug: string; tableCode: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const venueSlug = decodeURIComponent(
    params.venueSlug || 'chai-and-chill-indiranagar'
  );
  const tableCode = decodeURIComponent(params.tableCode || 't03');

  const {
    venues: storeVenues,
    tags: storeTags,
    categories: storeCategories,
    menuItems: storeItems,
    settings,
    addOrder,
  } = useTapBite();

  const [remoteData, setRemoteData] = useState<MenuApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [forceMenuView, setForceMenuView] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Cart & Checkout
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'wallet'>('upi');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [simModalOpen, setSimModalOpen] = useState(false);
  const [pendingOrderInfo, setPendingOrderInfo] = useState<{
    razorpayOrderId: string;
    amountPaise: number;
  } | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copiedWifi, setCopiedWifi] = useState(false);

  const viewMode = searchParams.get('success')
    ? 'success'
    : searchParams.get('checkout')
      ? 'checkout'
      : searchParams.get('cart')
        ? 'cart'
        : 'menu';

  const setQueryView = (view: 'menu' | 'cart' | 'checkout' | 'success') => {
    const base = `/menu/${encodeURIComponent(venueSlug)}/${encodeURIComponent(tableCode)}`;
    if (view === 'menu') router.push(base);
    else router.push(`${base}?${view}=1`);
  };

  useEffect(() => {
    let active = true;
    fetch(
      `/api/menu/${encodeURIComponent(venueSlug)}/${encodeURIComponent(tableCode)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: MenuApiResponse | null) => {
        if (active && data) setRemoteData(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [venueSlug, tableCode]);

  // Prefer live store data (reflects edits made in dashboard), fallback to API response
  const resolved = useMemo(() => {
    const localVenue = storeVenues.find(
      (v) => v.slug.toLowerCase() === venueSlug.toLowerCase()
    );
    if (localVenue) {
      const localTag = storeTags.find(
        (t) => t.venueId === localVenue.id && matchesTableCode(t, tableCode)
      );
      if (localTag) {
        return {
          tag: localTag,
          venue: localVenue,
          categories: storeCategories,
          items: storeItems.filter((i) => i.isAvailable),
        };
      }
    }
    return remoteData;
  }, [
    venueSlug,
    tableCode,
    remoteData,
    storeCategories,
    storeItems,
    storeTags,
    storeVenues,
  ]);

  const menuItems = useMemo(() => resolved?.items || [], [resolved]);
  const categories = useMemo(() => resolved?.categories || [], [resolved]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchCat =
        selectedCategory === 'all' || item.categoryId === selectedCategory;
      const matchVeg = !vegOnly || item.isVeg;
      const matchSearch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchVeg && matchSearch;
    });
  }, [menuItems, selectedCategory, vegOnly, searchQuery]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const item = menuItems.find((m) => m.id === itemId);
        if (!item) return null;
        return { item, qty, lineTotal: item.priceInr * qty };
      })
      .filter(Boolean) as Array<{ item: MenuItem; qty: number; lineTotal: number }>;
  }, [cart, menuItems]);

  const totalCount = cartItems.reduce((s, c) => s + c.qty, 0);
  const subtotalInr = cartItems.reduce((s, c) => s + c.lineTotal, 0);
  const gstInr = Math.round(subtotalInr * 0.05);
  const grandTotalInr = subtotalInr + gstInr;

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const finalizeVerifiedOrder = async (verifyParams: {
    mode: 'razorpay_live_test' | 'simulated_test';
    razorpayOrderId: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  }) => {
    if (!resolved) return;
    const res = await fetch('/api/razorpay/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...verifyParams,
        keySecret: settings.razorpayKeySecret,
        orderPayload: {
          venueId: resolved.venue.id,
          venueName: resolved.venue.name,
          nfcUid: resolved.tag.uid,
          tableLabel: resolved.tag.tableLabel,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          notes: notes.trim() || undefined,
          subtotalInr,
          gstInr,
          totalInr: grandTotalInr,
          paymentMethod,
          items: cartItems.map((ci, idx) => ({
            id: `oi-${Date.now()}-${idx}`,
            menuItemId: ci.item.id,
            itemName: ci.item.name,
            quantity: ci.qty,
            unitPriceInr: ci.item.priceInr,
            lineTotalInr: ci.lineTotal,
          })),
        },
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.order) {
      throw new Error(data.error || 'Payment verification failed');
    }

    addOrder(data.order as Order);
    setConfirmedOrder(data.order as Order);
    setCart({});
    setSimModalOpen(false);
    setQueryView('success');
  };

  const startRazorpayCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError('');
    if (!customerName.trim() || customerPhone.trim().length < 8) {
      setPayError('Please enter your name and a valid mobile number.');
      return;
    }
    if (cartItems.length === 0) {
      setPayError('Your cart is empty.');
      return;
    }

    setPaying(true);
    try {
      const createRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountInr: grandTotalInr,
          receipt: `order_${venueSlug}_${tableCode}_${Date.now()}`,
          keyId: settings.razorpayKeyId,
          keySecret: settings.razorpayKeySecret,
        }),
      });
      const orderInit = await createRes.json();
      if (!createRes.ok) {
        throw new Error(orderInit.error || 'Could not initiate Razorpay order');
      }

      if (orderInit.mode === 'razorpay_live_test') {
        const loaded = await new Promise<boolean>((resolve) => {
          if (window.Razorpay) return resolve(true);
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        });

        if (loaded && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: orderInit.keyId,
            amount: orderInit.amountPaise,
            currency: orderInit.currency,
            name: resolved?.venue.name || 'Café Order',
            description: `${resolved?.tag.tableLabel} Order`,
            order_id: orderInit.razorpayOrderId,
            prefill: {
              name: customerName,
              contact: customerPhone,
            },
            theme: { color: '#0D9488' },
            handler: async (resp: {
              razorpay_payment_id: string;
              razorpay_order_id: string;
              razorpay_signature: string;
            }) => {
              await finalizeVerifiedOrder({
                mode: 'razorpay_live_test',
                razorpayOrderId: resp.razorpay_order_id,
                razorpayPaymentId: resp.razorpay_payment_id,
                razorpaySignature: resp.razorpay_signature,
              });
              setPaying(false);
            },
            modal: {
              ondismiss: () => setPaying(false),
            },
          });
          rzp.open();
          return;
        }
      }

      // Interactive Test Simulator Mode
      setPendingOrderInfo({
        razorpayOrderId: orderInit.razorpayOrderId,
        amountPaise: orderInit.amountPaise,
      });
      setSimModalOpen(true);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Checkout error');
    } finally {
      setPaying(false);
    }
  };

  if (loading && !resolved) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <p className="font-mono text-xs text-muted-foreground">
          Loading menu for {tableCode.toUpperCase()}…
        </p>
      </div>
    );
  }

  if (!resolved) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6 text-center">
        <h1 className="text-xl font-bold text-foreground">Table Menu Not Found</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          We couldn&apos;t find an active menu for table{' '}
          <span className="font-mono">{tableCode}</span> at{' '}
          <span className="font-mono">{venueSlug}</span>.
        </p>
        <Link href="/menu/chai-and-chill-indiranagar/t03" className="mt-5">
          <Button>Open Demo Table 03 Menu</Button>
        </Link>
      </div>
    );
  }

  const { tag, venue } = resolved;

  return (
    <div className="min-h-screen bg-background pb-28">
      {/* Top Sticky Café Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-base font-bold text-foreground">
                {venue.name}
              </h1>
              <Badge variant="default" className="font-mono text-[10px]">
                {tag.tableLabel}
              </Badge>
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {venue.address} · Scan QR to order
            </p>
          </div>
          <Link
            href="/dashboard/orders"
            className="shrink-0 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-text-secondary hover:bg-secondary"
          >
            Owner View
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-4">
        {/* Non-menu table action cards (Wi-Fi / Review) */}
        {!forceMenuView && viewMode === 'menu' && tag.actionType === 'wifi' && (
          <Card className="mb-5 border-primary/30">
            <CardContent className="space-y-4 p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Wifi className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Connect to {venue.name} Wi-Fi
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  SSID: <span className="font-mono font-semibold">{venue.wifiSsid}</span> · Pass:{' '}
                  <span className="font-mono font-semibold text-primary">
                    {venue.wifiPassword}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(venue.wifiPassword);
                    setCopiedWifi(true);
                    setTimeout(() => setCopiedWifi(false), 1800);
                  }}
                >
                  {copiedWifi ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Password
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setForceMenuView(true)}
                >
                  Browse Food Menu
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {!forceMenuView && viewMode === 'menu' && tag.actionType === 'review' && (
          <Card className="mb-5 border-warning/40">
            <CardContent className="space-y-4 p-5 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning-soft text-warning">
                <Star className="h-6 w-6 fill-current" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Rate Your Experience at {venue.name}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Quick 10-second Google rating helps our café grow!
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <a
                  href={venue.googleReviewUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button size="sm">
                    Open Google Review <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setForceMenuView(true)}
                >
                  Order Food Instead
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* SUCCESS VIEW */}
        {viewMode === 'success' && confirmedOrder && (
          <Card className="border-success/40">
            <CardContent className="space-y-5 p-6">
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <p className="mt-3 font-mono text-xs uppercase tracking-wider text-success">
                  Payment Captured · Sent to Kitchen
                </p>
                <h2 className="mt-1 text-2xl font-bold text-foreground">
                  Order {confirmedOrder.orderNumber}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {confirmedOrder.venueName} · {confirmedOrder.tableLabel} · Est. 8–10 mins
                </p>
              </div>

              <div className="divide-y divide-border rounded-lg border border-border bg-secondary/30 p-3.5 text-xs">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-2 first:pt-0 last:pb-0"
                  >
                    <span>
                      <strong className="font-mono text-primary">
                        {item.quantity}×
                      </strong>{' '}
                      {item.itemName}
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatInr(item.lineTotalInr)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 rounded-lg border border-border p-3.5 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Razorpay Payment ID</span>
                  <span className="font-mono text-foreground">
                    {confirmedOrder.razorpayPaymentId}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-foreground">
                  <span>Total Paid (incl. 5% GST)</span>
                  <span className="font-mono tabular-nums">
                    {formatInr(confirmedOrder.totalInr)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  className="flex-1"
                  onClick={() => setQueryView('menu')}
                >
                  Order More Items
                </Button>
                <Link href="/dashboard/orders" className="flex-1">
                  <Button variant="outline" className="w-full">
                    See Live in Owner Dashboard
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* CART VIEW */}
        {viewMode === 'cart' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setQueryView('menu')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Menu
            </button>

            <h2 className="text-lg font-bold text-foreground">
              Your Table Cart ({totalCount})
            </h2>

            {cartItems.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center">
                  <ShoppingBag className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Your cart is empty
                  </p>
                  <Button
                    size="sm"
                    className="mt-4"
                    onClick={() => setQueryView('menu')}
                  >
                    Browse Fast-Food Menu
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                <Card>
                  <CardContent className="divide-y divide-border p-0">
                    {cartItems.map(({ item, qty, lineTotal }) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <VegMarker isVeg={item.isVeg} />
                            <p className="truncate text-sm font-medium text-foreground">
                              {item.name}
                            </p>
                          </div>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                            {formatInr(item.priceInr)} each
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center rounded-md border border-border">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, -1)}
                              aria-label={`Decrease ${item.name}`}
                              className="p-1.5 text-foreground hover:bg-secondary"
                            >
                              {qty === 1 ? (
                                <Trash2 className="h-3.5 w-3.5 text-danger" />
                              ) : (
                                <Minus className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              aria-label={`Increase ${item.name}`}
                              className="p-1.5 text-foreground hover:bg-secondary"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="w-14 text-right font-mono text-xs font-semibold tabular-nums">
                            {formatInr(lineTotal)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="space-y-2 p-4 text-xs">
                    <div className="flex justify-between text-text-secondary">
                      <span>Item Subtotal</span>
                      <span className="font-mono tabular-nums">{formatInr(subtotalInr)}</span>
                    </div>
                    <div className="flex justify-between text-text-secondary">
                      <span>Restaurant GST (5%)</span>
                      <span className="font-mono tabular-nums">{formatInr(gstInr)}</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-2 text-sm font-bold text-foreground">
                      <span>To Pay</span>
                      <span className="font-mono tabular-nums">{formatInr(grandTotalInr)}</span>
                    </div>
                  </CardContent>
                </Card>

                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => setQueryView('checkout')}
                >
                  Proceed to Checkout · {formatInr(grandTotalInr)}
                </Button>
              </>
            )}
          </div>
        )}

        {/* CHECKOUT VIEW */}
        {viewMode === 'checkout' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setQueryView('cart')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Cart
            </button>

            <Card>
              <CardContent className="p-5">
                <h2 className="text-lg font-bold text-foreground">
                  Table Checkout · {tag.tableLabel}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pay securely via Razorpay UPI, Card, or Wallet
                </p>

                <form onSubmit={startRazorpayCheckout} className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="c-name">Your Name</Label>
                    <Input
                      id="c-name"
                      placeholder="e.g., Aarav Sharma"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c-phone">Mobile Number (for order updates)</Label>
                    <Input
                      id="c-phone"
                      type="tel"
                      placeholder="+91 98450 12345"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="c-notes">Kitchen Instructions (Optional)</Label>
                    <Textarea
                      id="c-notes"
                      placeholder="Less spicy, extra green chutney..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Preferred Razorpay Method</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'upi', label: 'UPI / GPay' },
                          { id: 'card', label: 'Card' },
                          { id: 'wallet', label: 'Wallet' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`rounded-md border py-2 text-xs font-medium transition-colors ${
                            paymentMethod === m.id
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-surface text-text-secondary'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {payError && (
                    <p className="rounded-md bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
                      {payError}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={paying || cartItems.length === 0}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {paying
                      ? 'Initiating Razorpay…'
                      : `Pay ${formatInr(grandTotalInr)} with Razorpay`}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* MENU VIEW */}
        {viewMode === 'menu' && (
          <div className="space-y-4">
            {/* Search & Veg Filter */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search wraps, burgers, chai, chaat…"
                  className="pl-9"
                />
              </div>
              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
                  vegOnly
                    ? 'border-success bg-success-soft text-success'
                    : 'border-border bg-surface text-text-secondary'
                }`}
              >
                <VegMarker isVeg />
                Veg Only
              </button>
            </div>

            {/* Category Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-surface text-text-secondary'
                }`}
              >
                All Items ({menuItems.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border bg-surface text-text-secondary'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Menu Items */}
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const qty = cart[item.id] || 0;
                return (
                  <Card key={item.id} className="overflow-hidden">
                    <CardContent className="flex items-start justify-between gap-3 p-4">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <VegMarker isVeg={item.isVeg} />
                          <h3 className="text-sm font-semibold text-foreground">
                            {item.name}
                          </h3>
                          {item.isBestseller && (
                            <Badge variant="warning" className="text-[10px]">
                              <Sparkles className="h-2.5 w-2.5" /> Bestseller
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-text-secondary">
                          {item.description}
                        </p>
                        <div className="flex items-center gap-3 pt-1">
                          <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                            {formatInr(item.priceInr)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                            <Clock className="h-3 w-3" /> {item.prepMinutes}m
                          </span>
                          {item.spiceLevel === 'spicy' && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-danger">
                              <Flame className="h-3 w-3" /> Spicy
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 pt-1">
                        {qty === 0 ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateQty(item.id, 1)}
                            className="border-primary/40 text-primary hover:bg-primary/10"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add
                          </Button>
                        ) : (
                          <div className="flex items-center rounded-md bg-primary text-primary-foreground shadow-xs">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, -1)}
                              aria-label={`Remove one ${item.name}`}
                              className="px-2 py-1.5 hover:bg-teal-700"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-bold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              aria-label={`Add one ${item.name}`}
                              className="px-2 py-1.5 hover:bg-teal-700"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Floating Cart Bar */}
      {viewMode === 'menu' && totalCount > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-40 mx-auto max-w-xl px-4">
          <button
            type="button"
            onClick={() => setQueryView('cart')}
            className="flex w-full items-center justify-between rounded-xl bg-primary px-5 py-3.5 text-primary-foreground shadow-teal transition-transform active:scale-[0.99]"
          >
            <div className="text-left">
              <p className="font-mono text-xs uppercase opacity-90">
                {totalCount} {totalCount === 1 ? 'item' : 'items'} · {tag.tableLabel}
              </p>
              <p className="font-mono text-base font-bold tabular-nums">
                {formatInr(subtotalInr)} + GST
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              View Cart <ShoppingBag className="h-4 w-4" />
            </span>
          </button>
        </div>
      )}

      {/* Interactive Razorpay Test Checkout Modal */}
      <Modal
        open={simModalOpen}
        onClose={() => setSimModalOpen(false)}
        title="Razorpay Test Mode Checkout"
        description="Simulates Razorpay payment authorization without real money movement."
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">{venue.name}</p>
                <p className="font-mono text-lg font-bold text-foreground tabular-nums">
                  {formatInr(grandTotalInr)}
                </p>
              </div>
              <Badge variant="warning">TEST MODE</Badge>
            </div>
            <p className="mt-2 font-mono text-[11px] text-muted-foreground">
              Order Ref: {pendingOrderInfo?.razorpayOrderId}
            </p>
          </div>

          <div className="rounded-lg border border-border p-3.5 text-xs text-text-secondary">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <Smartphone className="h-4 w-4 text-primary" />
              Method: {paymentMethod.toUpperCase()} ({customerPhone})
            </p>
            <p className="mt-1">
              Click below to confirm payment and send the order directly to the kitchen queue.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setSimModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={async () => {
                if (!pendingOrderInfo) return;
                await finalizeVerifiedOrder({
                  mode: 'simulated_test',
                  razorpayOrderId: pendingOrderInfo.razorpayOrderId,
                });
              }}
            >
              Simulate Payment Success
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function CustomerMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background p-6 font-mono text-xs text-muted-foreground">
          Loading café menu…
        </div>
      }
    >
      <CustomerMenuContent />
    </Suspense>
  );
}
