import { NextResponse } from 'next/server';
import { getMenuPayloadByVenueAndTable } from '@/lib/server-repo';

export async function GET(
  _req: Request,
  context: { params: { venueSlug: string; tableCode: string } }
) {
  const payload = await getMenuPayloadByVenueAndTable(
    decodeURIComponent(context.params.venueSlug),
    decodeURIComponent(context.params.tableCode)
  );
  if (!payload) {
    return NextResponse.json({ error: 'Table menu not found' }, { status: 404 });
  }
  return NextResponse.json(payload);
}
