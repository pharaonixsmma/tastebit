'use client';

import React, { useEffect, useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import {
  ReceiptText,
  RefreshCw,
  Clock,
  CheckCircle2,
  ChefHat,
  Bell,
  ExternalLink,
} from 'lucide-react';
import { useTapBite } from '@/lib/store';
import type { Order, OrderStatus } from '@/lib/types';
import { formatInr, formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const STATUS_BADGE: Record<OrderStatus, 'default' | 'warning' | 'success' | 'neutral' | 'danger'> = {
  pending_payment: 'warning',
  paid: 'default',
  preparing: 'warning',
  ready: 'success',
  served: 'neutral',
  cancelled: 'danger',
};

const NEXT_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  paid: { next: 'preparing', label: 'Start Preparing' },
  preparing: { next: 'ready', label: 'Mark Ready' },
  ready: { next: 'served', label: 'Mark Served' },
};

export default function OrdersPage() {
  const { venues, orders, updateOrderStatus, mergeServerOrders } = useTapBite();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [venueFilter, setVenueFilter] = useState<string>('all');

  const { data, isValidating, mutate } = useSWR<{ orders: Order[] }>(
    '/api/orders',
    fetcher,
    { refreshInterval: 4000 }
  );

  useEffect(() => {
    if (data?.orders?.length) {
      mergeServerOrders(data.orders);
    }
  }, [data, mergeServerOrders]);

  const filteredOrders = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchVenue = venueFilter === 'all' || o.venueId === venueFilter;
    return matchStatus && matchVenue;
  });

  const counts = {
    all: orders.length,
    paid: orders.filter((o) => o.status === 'paid').length,
    preparing: orders.filter((o) => o.status === 'preparing').length,
    ready: orders.filter((o) => o.status === 'ready').length,
    served: orders.filter((o) => o.status === 'served').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary">
            Live Order Feed · Auto-Sync 4s
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Customer Table Orders
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => mutate()}
            disabled={isValidating}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isValidating ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Link href="/menu/chai-and-chill-indiranagar/t03" target="_blank">
            <Button size="sm">
              Place Test Order
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'all', label: `All (${counts.all})` },
              { key: 'paid', label: `New Paid (${counts.paid})` },
              { key: 'preparing', label: `Preparing (${counts.preparing})` },
              { key: 'ready', label: `Ready (${counts.ready})` },
              { key: 'served', label: `Served (${counts.served})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface text-text-secondary hover:bg-secondary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Select
          value={venueFilter}
          onChange={(e) => setVenueFilter(e.target.value)}
          className="w-48"
          aria-label="Filter orders by venue"
        >
          <option value="all">All Venues</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </Select>
      </div>

      {/* Orders Grid */}
      {filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ReceiptText className="h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No orders in this status
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Scan a table QR code or open /menu/chai-and-chill-indiranagar/t03 to test a live Razorpay order.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredOrders.map((order) => {
            const transition = NEXT_STATUS[order.status];
            return (
              <Card key={order.id} className="flex flex-col justify-between">
                <CardHeader className="flex-row items-start justify-between space-y-0 border-b border-border pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="font-mono text-base">
                        {order.orderNumber}
                      </CardTitle>
                      <Badge variant={STATUS_BADGE[order.status]}>
                        {order.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">
                      {order.venueName} · {order.tableLabel} ·{' '}
                      <span className="font-mono">{order.nfcUid}</span>
                    </CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-base font-bold text-foreground tabular-nums">
                      {formatInr(order.totalInr)}
                    </p>
                    <p className="flex items-center justify-end gap-1 font-mono text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatRelativeTime(order.createdAt)}
                    </p>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pt-4">
                  <div className="space-y-1.5">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="text-foreground">
                          <span className="font-mono font-semibold text-primary">
                            {item.quantity}×
                          </span>{' '}
                          {item.itemName}
                        </span>
                        <span className="font-mono text-text-secondary tabular-nums">
                          {formatInr(item.lineTotalInr)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.notes && (
                    <p className="rounded bg-warning-soft px-2.5 py-1.5 text-xs text-warning">
                      Note: {order.notes}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
                    <div>
                      <p className="font-medium text-foreground">
                        {order.customerName} · {order.customerPhone}
                      </p>
                      <p className="font-mono">
                        RZP: {order.razorpayPaymentId || 'test_mode'} ({order.paymentMethod.toUpperCase()})
                      </p>
                    </div>

                    {transition ? (
                      <Button
                        size="sm"
                        onClick={() => updateOrderStatus(order.id, transition.next)}
                      >
                        {transition.next === 'preparing' && (
                          <ChefHat className="h-3.5 w-3.5" />
                        )}
                        {transition.next === 'ready' && (
                          <Bell className="h-3.5 w-3.5" />
                        )}
                        {transition.next === 'served' && (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {transition.label}
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
