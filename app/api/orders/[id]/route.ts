import { NextResponse } from 'next/server';
import { updateOrderStatusServer } from '@/lib/server-repo';
import type { OrderStatus } from '@/lib/types';

export async function PATCH(
  req: Request,
  context: { params: { id: string } }
) {
  try {
    const body = (await req.json()) as { status?: OrderStatus };
    if (!body.status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 });
    }
    await updateOrderStatusServer(context.params.id, body.status);
    return NextResponse.json({ ok: true, id: context.params.id, status: body.status });
  } catch {
    return NextResponse.json({ error: 'Failed to update order status' }, { status: 400 });
  }
}
