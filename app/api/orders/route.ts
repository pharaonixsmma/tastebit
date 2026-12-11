import { NextResponse } from 'next/server';
import { createOrderServer, listOrdersServer } from '@/lib/server-repo';
import type { Order } from '@/lib/types';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const venueId = searchParams.get('venueId') || undefined;
  const orders = await listOrdersServer(venueId);
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<Order>;
    if (!body.venueId || !body.nfcUid || !body.customerName || !body.items?.length) {
      return NextResponse.json({ error: 'Missing required order fields' }, { status: 400 });
    }

    const order: Order = {
      id: body.id || `ord-${Date.now()}`,
      orderNumber: body.orderNumber || `ORD-${Math.floor(2050 + Math.random() * 7900)}`,
      venueId: body.venueId,
      venueName: body.venueName || 'Chai & Chill',
      nfcUid: body.nfcUid,
      tableLabel: body.tableLabel || 'Table',
      customerName: body.customerName,
      customerPhone: body.customerPhone || '',
      notes: body.notes,
      subtotalInr: Number(body.subtotalInr || 0),
      gstInr: Number(body.gstInr || 0),
      totalInr: Number(body.totalInr || 0),
      status: body.status || 'paid',
      razorpayOrderId: body.razorpayOrderId || `order_demo_${Date.now()}`,
      razorpayPaymentId: body.razorpayPaymentId || `pay_demo_${Date.now()}`,
      paymentMethod: body.paymentMethod || 'upi',
      createdAt: new Date().toISOString(),
      items: body.items,
    };

    const created = await createOrderServer(order);
    return NextResponse.json({ order: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid order payload' }, { status: 400 });
  }
}
