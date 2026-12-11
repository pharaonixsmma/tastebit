import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

/** Derive a clean URL segment (e.g. "t03", "counter") from a table label. */
export function getTableCode(tableLabel: string): string {
  const primary = tableLabel.split('·')[0].trim();
  const tableMatch = primary.match(/^table\s*#?\s*(\d+)$/i);
  if (tableMatch) {
    return `t${tableMatch[1].padStart(2, '0')}`;
  }
  if (/^counter\b/i.test(primary)) return 'counter';
  if (/^pickup\b/i.test(primary)) return 'pickup';
  return (
    primary
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'table'
  );
}

function normalizeTableCode(code: string): string {
  const trimmed = code.trim().toLowerCase();
  const shortMatch = trimmed.match(/^(?:table[-_\s]*)?t?(\d+)$/i);
  if (shortMatch) {
    return `t${shortMatch[1].padStart(2, '0')}`;
  }
  return trimmed;
}

/** Match a table tag against a URL tableCode (supports t03, t3, table-03, or UID). */
export function matchesTableCode(
  tag: { tableLabel: string; uid: string },
  tableCode: string
): boolean {
  const target = normalizeTableCode(tableCode);
  const canonical = getTableCode(tag.tableLabel);
  return (
    canonical === target ||
    tag.uid.toLowerCase() === tableCode.trim().toLowerCase()
  );
}

/** Build the customer-facing QR menu path for a venue and table. */
export function getCustomerMenuPath(venueSlug: string, tableLabel: string): string {
  return `/menu/${encodeURIComponent(venueSlug)}/${encodeURIComponent(getTableCode(tableLabel))}`;
}
