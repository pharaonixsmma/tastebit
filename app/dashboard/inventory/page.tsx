'use client';

import React, { useState } from 'react';
import { CreditCard, PackagePlus, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { useTapBite } from '@/lib/store';
import type { TagStatus } from '@/lib/types';
import { formatInr, formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';

export default function InventoryPage() {
  const { venues, tags, reorderRequests, toggleTagStatus, submitReorder } = useTapBite();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [reorderOpen, setReorderOpen] = useState(false);

  const [reorderVenueId, setReorderVenueId] = useState(venues[0]?.id || 'ven-chai-chill');
  const [preQty, setPreQty] = useState(10);
  const [blankQty, setBlankQty] = useState(5);
  const [reorderSuccess, setReorderSuccess] = useState('');

  const filtered = tags.filter((t) => {
    const matchesSearch =
      t.uid.toLowerCase().includes(search.toLowerCase()) ||
      t.tableLabel.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const preCount = tags.filter((t) => t.cardType === 'pre_programmed').length;
  const blankCount = tags.filter((t) => t.cardType === 'blank').length;
  const damagedCount = tags.filter((t) => t.status === 'damaged').length;
  const estimatedOrderInr = preQty * 25 + blankQty * 15;

  const handleReorder = (e: React.FormEvent) => {
    e.preventDefault();
    if (preQty + blankQty <= 0) return;
    const req = submitReorder({
      venueId: reorderVenueId,
      preProgrammedQty: preQty,
      blankQty: blankQty,
    });
    setReorderSuccess(`Reorder ${req.id} logged (${formatInr(req.totalInr)}) — Demo UI only.`);
    setReorderOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary">
            Hardware Stock
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Table Tags &amp; Reorders
          </h1>
        </div>
        <Button size="sm" onClick={() => setReorderOpen(true)}>
          <PackagePlus className="h-4 w-4" />
          Reorder Table Tags
        </Button>
      </div>

      {reorderSuccess && (
        <div className="flex items-center justify-between rounded-lg border border-success/30 bg-success-soft px-4 py-3 text-xs font-medium text-success">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {reorderSuccess}
          </span>
          <button
            type="button"
            onClick={() => setReorderSuccess('')}
            className="underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Stock summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Pre-Programmed (₹25/card)</span>
              <CreditCard className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {preCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ready out-of-box with table URL locked
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Blank NTAG215 (₹15/card)</span>
              <CreditCard className="h-4 w-4 text-text-secondary" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {blankCount}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Rewritable for counters &amp; promos
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Damaged / Needs Replacement</span>
              <AlertTriangle className="h-4 w-4 text-warning" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-foreground tabular-nums">
              {damagedCount}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Toggle status below to deactivate or restore
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Card Inventory Table */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>All Table Tags ({filtered.length})</CardTitle>
            <CardDescription>
              Manage physical tag health, scan counts, and table bindings
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search UID or table..."
                className="w-48 pl-8"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-36"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="damaged">Damaged</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="pb-2.5 font-medium">Card UID</th>
                <th className="pb-2.5 font-medium">Venue &amp; Table</th>
                <th className="pb-2.5 font-medium">Hardware Tier</th>
                <th className="pb-2.5 font-medium">Lifetime Taps</th>
                <th className="pb-2.5 font-medium">Last Tapped</th>
                <th className="pb-2.5 font-medium">Health Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((tag) => {
                const venue = venues.find((v) => v.id === tag.venueId);
                return (
                  <tr key={tag.id} className="hover:bg-secondary/40">
                    <td className="py-3 font-mono text-xs font-semibold text-foreground">
                      {tag.uid}
                    </td>
                    <td className="py-3">
                      <p className="text-xs font-medium text-foreground">{tag.tableLabel}</p>
                      <p className="text-[11px] text-muted-foreground">{venue?.name}</p>
                    </td>
                    <td className="py-3">
                      <Badge variant={tag.cardType === 'pre_programmed' ? 'default' : 'neutral'}>
                        {tag.cardType === 'pre_programmed'
                          ? 'Pre-programmed · ₹25'
                          : 'Blank · ₹15'}
                      </Badge>
                    </td>
                    <td className="py-3 font-mono text-xs font-semibold tabular-nums">
                      {tag.totalTaps}
                    </td>
                    <td className="py-3 font-mono text-xs text-muted-foreground">
                      {formatRelativeTime(tag.lastTappedAt)}
                    </td>
                    <td className="py-3">
                      <Select
                        value={tag.status}
                        onChange={(e) =>
                          toggleTagStatus(tag.id, e.target.value as TagStatus)
                        }
                        className="h-8 w-32 text-xs"
                        aria-label={`Status for ${tag.uid}`}
                      >
                        <option value="active">Active</option>
                        <option value="damaged">Damaged</option>
                        <option value="inactive">Inactive</option>
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Reorder History */}
      <Card>
        <CardHeader>
          <CardTitle>Tag Reorder Requests</CardTitle>
          <CardDescription>
            Demo supplier batch log — persisted locally in your browser
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border pt-0">
          {reorderRequests.map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
            >
              <div>
                <p className="font-mono text-xs font-semibold text-foreground">
                  {req.id} · {req.venueName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {req.preProgrammedQty} pre-programmed + {req.blankQty} blank cards
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={req.status === 'dispatched' ? 'success' : 'warning'}>
                  {req.status.replace('_', ' ')}
                </Badge>
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {formatInr(req.totalInr)}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Reorder Modal */}
      <Modal
        open={reorderOpen}
        onClose={() => setReorderOpen(false)}
        title="Order Replacement Table Tags"
        description="Submit a demo hardware batch request (no supplier charge in demo)."
      >
        <form onSubmit={handleReorder} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="r-venue">Destination Venue</Label>
            <Select
              id="r-venue"
              value={reorderVenueId}
              onChange={(e) => setReorderVenueId(e.target.value)}
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.city})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="r-pre">Pre-Programmed (₹25 each)</Label>
              <Input
                id="r-pre"
                type="number"
                min={0}
                max={200}
                value={preQty}
                onChange={(e) => setPreQty(Math.max(0, Number(e.target.value)))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="r-blank">Blank NTAG215 (₹15 each)</Label>
              <Input
                id="r-blank"
                type="number"
                min={0}
                max={200}
                value={blankQty}
                onChange={(e) => setBlankQty(Math.max(0, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-border bg-secondary/50 px-4 py-3 text-sm">
            <span className="text-text-secondary">Estimated Hardware Total</span>
            <span className="font-mono text-base font-bold text-foreground tabular-nums">
              {formatInr(estimatedOrderInr)}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReorderOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Submit Demo Request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
