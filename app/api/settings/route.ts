import { NextResponse } from 'next/server';
import { getServerSettings, updateServerSettings } from '@/lib/server-repo';
import type { WorkspaceSettings } from '@/lib/types';

export async function GET() {
  const settings = getServerSettings();
  return NextResponse.json({
    ...settings,
    razorpayKeySecret: settings.razorpayKeySecret ? '••••••••••••' : '',
  });
}

export async function PATCH(req: Request) {
  try {
    const patch = (await req.json()) as Partial<WorkspaceSettings>;
    const updated = updateServerSettings(patch);
    return NextResponse.json({ ok: true, settings: updated });
  } catch {
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 400 });
  }
}
