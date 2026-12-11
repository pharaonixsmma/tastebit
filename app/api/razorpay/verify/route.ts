import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { createOrderServer, getServerSettings } from '@/lib/server-repo';
import type { Order } from '@/lib/types';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      mode: 'razorpay_live_test' | 'simulated_test';
      razorpayOrderId: string;
      razorpayPaymentId?: string;
      razorpaySignature?: string;
      keySecret?: string;
      orderPayload: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status' | 'razorpayOrderId' | 'razorpayPaymentId'>;
    };

    const settings = getServerSettings();
    const keySecret = body.keySecret || process.env.RAZORPAY_KEY_SECRET || settings.razorpayKeySecret;

    if (body.mode === 'razorpay_live_test' && body.razorpaySignature && body.razorpayPaymentId) {
      const generatedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${body.razorpayOrderId}|${body.razorpayPaymentId}`)
        .digest('hex');

      if (generatedSignature !== body.razorpaySignature) {
        return NextResponse.json({ error: 'Razorpay signature verification failed' }, { status: 400 });
      }
    }

    const paymentId =
      body.razorpayPaymentId || `pay_test_${Math.random().toString(36).slice(2, 12)}`;

    const order: Order = {
      ...body.orderPayload,
      id: `ord-${Date.now()}`,
      orderNumber: `ORD-${Math.floor(2050 + Math.random() * 7900)}`,
      status: 'paid',
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: paymentId,
      createdAt: new Date().toISOString(),
    };

    const saved = await createOrderServer(order);
    return NextResponse.json({ verified: true, order: saved });
  } catch {
    return NextResponse.json({ error: 'Verification error' }, { status: 400 });
  }
}
