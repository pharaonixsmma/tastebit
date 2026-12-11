'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Store,
  CreditCard,
  Activity,
  IndianRupee,
  ArrowUpRight,
  ExternalLink,
  Plus,
  ReceiptText,
} from 'lucide-react';
import { useTapBite } from '@/lib/store';
import { HOURLY_TAP_SERIES } from '@/lib/seed-data';
import { formatInr, formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const STATUS_BADGE: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'neutral'> = {
  paid: 'default',
  preparing: 'warning',
  ready: 'success',
  served: 'neutral',
  cancelled: 'danger',
  pending_payment: 'warning',
};

export default function DashboardOverviewPage() {
  const { venues, tags, orders, tapLogs } = useTapBite();

  const stats = useMemo(() => {
    const activeTags = tags.filter((t) => t.status === 'active').length;
    const damagedTags = tags.filter((t) => t.status === 'damaged').length;
    const tapsToday = tags.reduce((acc, t) => acc + t.tapsToday, 0);
    const revenueToday = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, o) => acc + o.totalInr, 0);
    const avgTicket = orders.length > 0 ? Math.round(revenueToday / orders.length) : 0;

    return { activeTags, damagedTags, tapsToday, revenueToday, avgTicket };
  }, [tags, orders]);

  const maxTaps = Math.max(...HOURLY_TAP_SERIES.map((h) => h.taps), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary">
            Command Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Café Tap &amp; Order Telemetry
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/venues">
            <Button variant="outline" size="sm">
              <Plus className="h-3.5 w-3.5" />
              Assign Table Tag
            </Button>
          </Link>
          <Link href="/menu/chai-and-chill-indiranagar/t03" target="_blank">
            <Button size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Open Table 03 Menu
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active Venues</span>
              <Store className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {venues.length}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {venues.map((v) => v.name).join(' · ')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Table Tags</span>
              <CreditCard className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {tags.length}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {stats.activeTags} active ·{' '}
              <span className={stats.damagedTags > 0 ? 'font-medium text-warning' : ''}>
                {stats.damagedTags} damaged
              </span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Taps Today</span>
              <Activity className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {stats.tapsToday}
            </p>
            <p className="mt-1 text-xs text-success">
              ~68% menu-to-order conversion
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Revenue Today</span>
              <IndianRupee className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {formatInr(stats.revenueToday)}
            </p>
            <p className="mt-1 text-xs text-text-secondary tabular-nums">
              {orders.length} paid orders · avg {formatInr(stats.avgTicket)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Bento Grid: Hourly Chart + Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Hourly Taps vs Paid Orders</CardTitle>
              <CardDescription>
                Peak afternoon &amp; evening chai rush across all active tables
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-primary/25" /> Taps
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-primary" /> Orders
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mt-2 flex h-56 items-end gap-2 sm:gap-3">
              {HOURLY_TAP_SERIES.map((slot) => {
                const tapHeight = Math.round((slot.taps / maxTaps) * 100);
                const orderHeight = Math.round((slot.orders / maxTaps) * 100);
                return (
                  <div
                    key={slot.hour}
                    className="group flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="relative flex h-44 w-full items-end justify-center gap-1">
                      <div
                        style={{ height: `${tapHeight}%` }}
                        title={`${slot.taps} taps at ${slot.hour}`}
                        className="w-2.5 rounded-t-sm bg-primary/25 transition-all group-hover:bg-primary/40 sm:w-3.5"
                      />
                      <div
                        style={{ height: `${orderHeight}%` }}
                        title={`${slot.orders} orders (${formatInr(slot.revenue)})`}
                        className="w-2.5 rounded-t-sm bg-primary transition-all group-hover:bg-teal-700 sm:w-3.5"
                      />
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {slot.hour}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Live Table Activity</CardTitle>
              <CardDescription>Latest guest interactions across tables</CardDescription>
            </div>
            <Link
              href="/dashboard/inventory"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Manage tags <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-0">
            {tapLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {log.nfcUid}
                    </span>
                    <Badge variant="neutral" className="uppercase">
                      {log.actionType}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {log.venueName} · {log.tableLabel}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {log.convertedToOrder && log.amountInr ? (
                    <p className="font-mono text-xs font-semibold text-success tabular-nums">
                      +{formatInr(log.amountInr)}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Tapped</p>
                  )}
                  <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {formatRelativeTime(log.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Paid Orders */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Table Orders</CardTitle>
            <CardDescription>
              Orders placed from table QR menus and paid via Razorpay
            </CardDescription>
          </div>
          <Link href="/dashboard/orders">
            <Button variant="outline" size="sm">
              <ReceiptText className="h-3.5 w-3.5" />
              View All Orders
            </Button>
          </Link>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="pb-2.5 font-medium">Order</th>
                <th className="pb-2.5 font-medium">Venue &amp; Table</th>
                <th className="pb-2.5 font-medium">Customer</th>
                <th className="pb-2.5 font-medium">Items</th>
                <th className="pb-2.5 font-medium">Status</th>
                <th className="pb-2.5 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.slice(0, 5).map((order) => (
                <tr key={order.id} className="hover:bg-secondary/40">
                  <td className="py-3 font-mono text-xs font-semibold text-foreground">
                    {order.orderNumber}
                  </td>
                  <td className="py-3">
                    <p className="text-xs font-medium text-foreground">{order.venueName}</p>
                    <p className="text-[11px] text-muted-foreground">{order.tableLabel}</p>
                  </td>
                  <td className="py-3">
                    <p className="text-xs font-medium text-foreground">{order.customerName}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {order.customerPhone}
                    </p>
                  </td>
                  <td className="py-3 text-xs text-text-secondary">
                    {order.items.map((i) => `${i.quantity}× ${i.itemName}`).join(', ')}
                  </td>
                  <td className="py-3">
                    <Badge variant={STATUS_BADGE[order.status] || 'neutral'}>
                      {order.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="py-3 text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                    {formatInr(order.totalInr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
