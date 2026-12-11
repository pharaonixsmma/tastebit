import Link from 'next/link';
import { QrCode, ArrowRight, Smartphone, ReceiptText, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const SAMPLE_TABLES = [
  { href: '/menu/chai-and-chill-indiranagar/t03', code: 't03', venue: 'Chai & Chill', table: 'Table 03 · Center Booth', action: 'Menu + Order' },
  { href: '/menu/chai-and-chill-indiranagar/t06', code: 't06', venue: 'Chai & Chill', table: 'Table 06 · Garden', action: 'Instant Wi-Fi' },
  { href: '/menu/chai-and-chill-indiranagar/counter', code: 'counter', venue: 'Chai & Chill', table: 'Counter Stand', action: 'Google Review' },
  { href: '/menu/spice-box-koramangala/t01', code: 't01', venue: 'Spice Box', table: 'Table 01 · Entry', action: 'Menu + Order' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-teal">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-semibold tracking-tight text-foreground">
                TapBite
              </span>
              <span className="ml-2 hidden rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-text-secondary sm:inline">
                CAFÉ ORDERING PLATFORM
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/menu/chai-and-chill-indiranagar/t03">
              <Button variant="outline" size="sm">
                <Smartphone className="h-3.5 w-3.5 text-primary" />
                Try Table Menu
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm">
                Owner Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <Badge variant="default" className="px-3 py-1 text-xs">
              Scan QR → Fast-Food Menu → Razorpay UPI → Live Orders
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-tight">
              Table QR ordering with built-in café management.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-text-secondary">
              Guests scan the QR code on their table tent to browse your fast-food
              menu, pay via Razorpay UPI/Card, and send paid tickets straight to your
              owner dashboard.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard">
                <Button size="lg">
                  Launch Owner Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/menu/chai-and-chill-indiranagar/t03">
                <Button size="lg" variant="outline">
                  <Smartphone className="h-4 w-4 text-primary" />
                  Open Table 03 as Customer
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="overflow-hidden border-primary/20 shadow-md">
              <div className="border-b border-border bg-secondary/40 px-5 py-3">
                <p className="font-mono text-xs font-semibold text-foreground">
                  LIVE TABLE MENU DIRECTORY
                </p>
                <p className="text-xs text-muted-foreground">
                  Click any table to open the customer QR ordering experience
                </p>
              </div>
              <CardContent className="divide-y divide-border p-0">
                {SAMPLE_TABLES.map((t) => (
                  <Link
                    key={t.href}
                    href={t.href}
                    className="flex items-center justify-between px-5 py-3.5 transition-colors hover:bg-accent/50"
                  >
                    <div>
                      <p className="text-sm font-medium text-foreground">{t.venue}</p>
                      <p className="text-xs text-muted-foreground">{t.table}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Badge variant="neutral">{t.action}</Badge>
                      <span className="font-mono text-xs font-semibold text-primary">
                        /{t.code}
                      </span>
                    </div>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="space-y-2 p-5">
              <Zap className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Owner Control Deck</h2>
              <p className="text-xs leading-relaxed text-text-secondary">
                Overview analytics, venue &amp; table mapping, table tag inventory
                reorder, live kitchen orders, and Razorpay settings.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-5">
              <ReceiptText className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Indian Fast-Food Menu</h2>
              <p className="text-xs leading-relaxed text-text-secondary">
                16 curated items across Burgers, Chaats, Fries, Masala Chai &amp; Combos
                with Veg/Non-Veg markers, GST calculation, and table auto-fill.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-5">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Razorpay Test Checkout</h2>
              <p className="text-xs leading-relaxed text-text-secondary">
                Works out-of-the-box with interactive Razorpay Test Mode or your own
                rzp_test keys configured right inside Settings.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
