'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  Store,
  CreditCard,
  ReceiptText,
  Settings,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  ExternalLink,
  Nfc,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTapBite } from '@/lib/store';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/venues', label: 'Venues & Tags', icon: Store },
  { href: '/dashboard/inventory', label: 'Table Tags', icon: CreditCard },
  { href: '/dashboard/orders', label: 'Live Orders', icon: ReceiptText },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const { data: session } = useSession();
  const { orders, tags, settings } = useTapBite();

  const activeOrderCount = orders.filter(
    (o) => o.status === 'paid' || o.status === 'preparing' || o.status === 'ready'
  ).length;
  const damagedCount = tags.filter((t) => t.status === 'damaged').length;

  const isActiveRoute = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-14 items-center gap-3 border-b border-border px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-teal">
            <Nfc className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-foreground">
              TapBite
            </p>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              CAFÉ OPS &amp; POS
            </p>
          </div>
        </div>

        <nav className="space-y-1 p-3" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'group flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-text-secondary hover:bg-secondary hover:text-foreground'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                    )}
                  />
                  {item.label}
                </span>
                {item.href === '/dashboard/orders' && activeOrderCount > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground tabular-nums">
                    {activeOrderCount}
                  </span>
                )}
                {item.href === '/dashboard/inventory' && damagedCount > 0 && (
                  <span className="rounded-full bg-warning-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-warning tabular-nums">
                    {damagedCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-border p-3">
        <Link
          href="/menu/chai-and-chill-indiranagar/t03"
          target="_blank"
          className="flex items-center justify-between rounded-md border border-border bg-secondary/50 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
        >
          <span>Customer Table 03 Menu</span>
          <ExternalLink className="h-3.5 w-3.5 text-primary" />
        </Link>

        <div className="flex items-center justify-between rounded-md bg-secondary/40 px-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-foreground">
              {session?.user?.name || settings.ownerName}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {session?.user?.email || settings.email}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => signOut({ callbackUrl: '/login' })}
            title="Sign out"
            aria-label="Sign out"
            className="h-8 w-8 shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-neutral-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-64 border-r border-border bg-surface">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3.5 rounded-md p-1.5 text-muted-foreground hover:bg-secondary"
            >
              <X className="h-4 w-4" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-md border border-border p-1.5 text-foreground hover:bg-secondary lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-block h-2 w-2 rounded-full bg-success" />
              <span className="font-medium text-foreground">{settings.businessName}</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden font-mono text-[11px] sm:inline">
                {settings.razorpayTestMode ? 'RAZORPAY TEST MODE' : 'LIVE MODE'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle color theme"
              className="h-8 w-8 px-0"
            >
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </Button>
            <Link href="/menu/chai-and-chill-indiranagar/t03" target="_blank">
              <Button size="sm" variant="default" className="h-8 text-xs">
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Table 03 Menu</span>
              </Button>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
