'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Store, Plus, Wifi, Star, ExternalLink, Nfc, MapPin } from 'lucide-react';
import { useTapBite } from '@/lib/store';
import type { TagActionType, TagCardType } from '@/lib/types';
import { getCustomerMenuPath } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Modal } from '@/components/ui/modal';

export default function VenuesPage() {
  const { venues, tags, addVenue, addTag, updateTag } = useTapBite();
  const [selectedVenueId, setSelectedVenueId] = useState<string>('all');
  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [tagModalOpen, setTagModalOpen] = useState(false);

  // Add Venue form state
  const [vName, setVName] = useState('');
  const [vCity, setVCity] = useState('Bengaluru');
  const [vAddress, setVAddress] = useState('');
  const [vWifiSsid, setVWifiSsid] = useState('');
  const [vWifiPassword, setVWifiPassword] = useState('');
  const [vReviewUrl, setVReviewUrl] = useState('');

  // Assign NFC Tag form state
  const [tUid, setTUid] = useState(`NFC-CC-${Math.floor(11 + Math.random() * 80)}`);
  const [tVenueId, setTVenueId] = useState(venues[0]?.id || 'ven-chai-chill');
  const [tTableLabel, setTTableLabel] = useState('');
  const [tCardType, setTCardType] = useState<TagCardType>('pre_programmed');
  const [tActionType, setTActionType] = useState<TagActionType>('menu');
  const [tCustomUrl, setTCustomUrl] = useState('');

  const filteredTags =
    selectedVenueId === 'all' ? tags : tags.filter((t) => t.venueId === selectedVenueId);

  const handleCreateVenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim() || !vAddress.trim()) return;
    const created = addVenue({
      name: vName.trim(),
      city: vCity.trim() || 'Bengaluru',
      address: vAddress.trim(),
      wifiSsid: vWifiSsid.trim() || `${vName.trim().replace(/\s+/g, '')}_Guest`,
      wifiPassword: vWifiPassword.trim() || 'welcome123',
      googleReviewUrl: vReviewUrl.trim() || 'https://g.page/r/demo/review',
    });
    setSelectedVenueId(created.id);
    setVName('');
    setVAddress('');
    setVWifiSsid('');
    setVWifiPassword('');
    setVReviewUrl('');
    setVenueModalOpen(false);
  };

  const handleAssignTag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tUid.trim() || !tTableLabel.trim()) return;
    addTag({
      uid: tUid,
      venueId: tVenueId || venues[0]?.id,
      tableLabel: tTableLabel,
      cardType: tCardType,
      actionType: tActionType,
      customUrl: tActionType === 'custom' ? tCustomUrl : undefined,
    });
    setTUid(`NFC-CC-${Math.floor(11 + Math.random() * 80)}`);
    setTTableLabel('');
    setTCustomUrl('');
    setTagModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-primary">
            Venues &amp; NFC Mapping
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Café Locations &amp; Table Tags
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setVenueModalOpen(true)}>
            <Store className="h-3.5 w-3.5" />
            Add Venue
          </Button>
          <Button size="sm" onClick={() => setTagModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Assign NFC UID
          </Button>
        </div>
      </div>

      {/* Venue Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {venues.map((venue) => {
          const venueTags = tags.filter((t) => t.venueId === venue.id);
          const totalTaps = venueTags.reduce((s, t) => s + t.tapsToday, 0);
          const isSelected = selectedVenueId === venue.id;

          return (
            <Card
              key={venue.id}
              className={isSelected ? 'border-primary ring-1 ring-primary/30' : ''}
            >
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle>{venue.name}</CardTitle>
                    <Badge variant="success">Active</Badge>
                  </div>
                  <CardDescription className="mt-1 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {venue.address}, {venue.city}
                  </CardDescription>
                </div>
                <Button
                  variant={isSelected ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    setSelectedVenueId(isSelected ? 'all' : venue.id)
                  }
                >
                  {isSelected ? 'Showing Tags' : 'Filter Tags'}
                </Button>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-3 border-t border-border pt-4 text-xs">
                <div>
                  <p className="text-muted-foreground">NFC Cards</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums">
                    {venueTags.length}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Taps Today</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-foreground tabular-nums">
                    {totalTaps}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Guest Wi-Fi</p>
                  <p className="mt-0.5 truncate font-mono text-xs font-medium text-foreground">
                    {venue.wifiSsid || 'Not set'}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Table NFC UID Mapping Table */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Table NFC Assignments ({filteredTags.length})</CardTitle>
            <CardDescription>
              Switch tap actions per table in real time (Menu, Wi-Fi, Review, or Custom URL)
            </CardDescription>
          </div>
          <Select
            value={selectedVenueId}
            onChange={(e) => setSelectedVenueId(e.target.value)}
            className="w-48"
            aria-label="Filter by venue"
          >
            <option value="all">All Venues ({tags.length})</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="pb-2.5 font-medium">NFC UID</th>
                <th className="pb-2.5 font-medium">Venue &amp; Table</th>
                <th className="pb-2.5 font-medium">Tap Action</th>
                <th className="pb-2.5 font-medium">Status</th>
                <th className="pb-2.5 text-right font-medium">Today</th>
                <th className="pb-2.5 text-right font-medium">Customer Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTags.map((tag) => {
                const venue = venues.find((v) => v.id === tag.venueId);
                const customerMenuHref = getCustomerMenuPath(
                  venue?.slug || 'chai-and-chill-indiranagar',
                  tag.tableLabel
                );
                return (
                  <tr key={tag.id} className="hover:bg-secondary/40">
                    <td className="py-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                        <Nfc className="h-3.5 w-3.5 text-primary" />
                        {tag.uid}
                      </span>
                    </td>
                    <td className="py-3">
                      <p className="text-xs font-medium text-foreground">{tag.tableLabel}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {venue?.name || 'Café Venue'}
                      </p>
                    </td>
                    <td className="py-3">
                      <Select
                        value={tag.actionType}
                        onChange={(e) =>
                          updateTag(tag.id, { actionType: e.target.value as TagActionType })
                        }
                        className="h-8 w-36 text-xs"
                        aria-label={`Action for ${tag.uid}`}
                      >
                        <option value="menu">Menu + Order</option>
                        <option value="wifi">Guest Wi-Fi</option>
                        <option value="review">Google Review</option>
                        <option value="custom">Custom URL</option>
                      </Select>
                    </td>
                    <td className="py-3">
                      <Badge
                        variant={
                          tag.status === 'active'
                            ? 'success'
                            : tag.status === 'damaged'
                              ? 'danger'
                              : 'neutral'
                        }
                      >
                        {tag.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {tag.tapsToday}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={customerMenuHref}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
                      >
                        {customerMenuHref}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Add Venue Modal */}
      <Modal
        open={venueModalOpen}
        onClose={() => setVenueModalOpen(false)}
        title="Add Café Venue"
        description="Configure a new café branch for NFC table mapping."
      >
        <form onSubmit={handleCreateVenue} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="v-name">Café Name</Label>
              <Input
                id="v-name"
                placeholder="e.g., Bombay Toast Co."
                value={vName}
                onChange={(e) => setVName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="v-city">City</Label>
              <Input
                id="v-city"
                value={vCity}
                onChange={(e) => setVCity(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="v-address">Street Address</Label>
            <Input
              id="v-address"
              placeholder="12th Main Rd, Indiranagar"
              value={vAddress}
              onChange={(e) => setVAddress(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="v-wifi" className="flex items-center gap-1">
                <Wifi className="h-3 w-3" /> Guest Wi-Fi SSID
              </Label>
              <Input
                id="v-wifi"
                placeholder="Cafe_Guest_5G"
                value={vWifiSsid}
                onChange={(e) => setVWifiSsid(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="v-pass">Wi-Fi Password</Label>
              <Input
                id="v-pass"
                placeholder="chai@2026"
                value={vWifiPassword}
                onChange={(e) => setVWifiPassword(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="v-rev" className="flex items-center gap-1">
              <Star className="h-3 w-3" /> Google Review URL
            </Label>
            <Input
              id="v-rev"
              placeholder="https://g.page/r/..."
              value={vReviewUrl}
              onChange={(e) => setVReviewUrl(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setVenueModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Venue</Button>
          </div>
        </form>
      </Modal>

      {/* Assign NFC Tag Modal */}
      <Modal
        open={tagModalOpen}
        onClose={() => setTagModalOpen(false)}
        title="Assign NFC Card to Table"
        description="Bind a physical NFC UID to a table and default customer action."
      >
        <form onSubmit={handleAssignTag} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="t-uid">NFC Card UID</Label>
              <Input
                id="t-uid"
                value={tUid}
                onChange={(e) => setTUid(e.target.value)}
                className="font-mono uppercase"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="t-venue">Venue</Label>
              <Select
                id="t-venue"
                value={tVenueId}
                onChange={(e) => setTVenueId(e.target.value)}
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="t-table">Table Label</Label>
            <Input
              id="t-table"
              placeholder="e.g., Table 11 · Rooftop"
              value={tTableLabel}
              onChange={(e) => setTTableLabel(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="t-type">Card Type</Label>
              <Select
                id="t-type"
                value={tCardType}
                onChange={(e) => setTCardType(e.target.value as TagCardType)}
              >
                <option value="pre_programmed">Pre-Programmed (₹25)</option>
                <option value="blank">Blank NFC Card (₹15)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="t-action">Default Action</Label>
              <Select
                id="t-action"
                value={tActionType}
                onChange={(e) => setTActionType(e.target.value as TagActionType)}
              >
                <option value="menu">Menu + Order</option>
                <option value="wifi">Guest Wi-Fi</option>
                <option value="review">Google Review</option>
                <option value="custom">Custom URL</option>
              </Select>
            </div>
          </div>
          {tActionType === 'custom' && (
            <div className="space-y-1">
              <Label htmlFor="t-url">Custom Redirect URL</Label>
              <Input
                id="t-url"
                placeholder="https://instagram.com/yourcafe"
                value={tCustomUrl}
                onChange={(e) => setTCustomUrl(e.target.value)}
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTagModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Assign NFC Tag</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
